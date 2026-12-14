BEGIN;

-- Preserve historical transactions without retaining a live authentication link.
-- Existing accounts keep their original FK through the generated auth_user_id.
ALTER TABLE public.profiles ADD COLUMN deleted_at timestamptz;
ALTER TABLE public.profiles ADD COLUMN auth_user_id uuid GENERATED ALWAYS AS
  (CASE WHEN deleted_at IS NULL THEN id ELSE NULL END) STORED;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_auth_user_id_fkey
  FOREIGN KEY (auth_user_id) REFERENCES auth.users(id);
ALTER TABLE public.profiles DROP CONSTRAINT profiles_id_fkey;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_deleted_guard CHECK (
  deleted_at IS NULL OR (role = 'customer' AND NOT is_active AND phone IS NULL AND full_name = 'Deleted customer')
);

-- Old JWTs must not be able to read a deleted customer's profile.
CREATE POLICY "Hide deleted profiles" ON public.profiles AS RESTRICTIVE
  FOR SELECT TO authenticated USING (deleted_at IS NULL);

-- Keep invoices and completed redemptions; cancel any open loyalty cycle.
ALTER TABLE public.loyalty_cycles DROP CONSTRAINT loyalty_cycles_status_check;
ALTER TABLE public.loyalty_cycles ADD CONSTRAINT loyalty_cycles_status_check
  CHECK (status IN ('collecting','available','revealed','redeemed','cancelled'));

CREATE OR REPLACE FUNCTION public.customer_update_full_name(p_full_name text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_name text := btrim(coalesce(p_full_name, ''));
BEGIN
  IF char_length(v_name) < 2 OR char_length(v_name) > 100 OR v_name !~ '[[:alpha:]]' THEN
    RAISE EXCEPTION 'Invalid full name';
  END IF;
  UPDATE public.profiles SET full_name = v_name, updated_at = now()
  WHERE id = auth.uid() AND role = 'customer' AND is_active AND deleted_at IS NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'Customer access denied'; END IF;
  RETURN v_name;
END;
$$;
REVOKE ALL ON FUNCTION public.customer_update_full_name(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.customer_update_full_name(text) TO authenticated;

-- This RPC is SERVER ONLY. The API must verify a fresh SMS OTP belonging
-- to the currently authenticated customer before calling it.
-- A direct auth.users delete is deliberate: all changes commit or roll back together.
CREATE OR REPLACE FUNCTION public.server_delete_customer_account(p_customer_id uuid, p_verified_phone text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_profile public.profiles%ROWTYPE;
BEGIN
  SELECT * INTO v_profile FROM public.profiles
  WHERE id = p_customer_id AND role = 'customer' AND is_active AND deleted_at IS NULL
  FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Customer access denied'; END IF;
  IF v_profile.phone IS DISTINCT FROM p_verified_phone OR NOT EXISTS (
    SELECT 1 FROM auth.users u WHERE u.id = p_customer_id
    AND u.phone_confirmed_at IS NOT NULL
    AND '+' || ltrim(u.phone, '+') = p_verified_phone
  ) THEN RAISE EXCEPTION 'Phone verification required'; END IF;

  -- Remove personalized future rewards. Retain completed redemption records.
  DELETE FROM public.reward_assignments WHERE customer_id = p_customer_id;

  -- Clear the selected-card FK first, then remove unclaimed cards/sessions.
  -- The check constraint allows NULL selected_card_id only in available status.
  UPDATE public.mystery_sessions ms SET selected_card_id = NULL,
    status = 'available', revealed_at = NULL
  WHERE ms.cycle_id IN (SELECT id FROM public.loyalty_cycles
    WHERE customer_id = p_customer_id AND status IN ('collecting','available','revealed'))
    AND NOT EXISTS (SELECT 1 FROM public.reward_redemptions rr WHERE rr.session_id = ms.id);
  DELETE FROM public.mystery_cards mc WHERE mc.session_id IN (
    SELECT ms.id FROM public.mystery_sessions ms JOIN public.loyalty_cycles c ON c.id = ms.cycle_id
    WHERE c.customer_id = p_customer_id AND c.status IN ('collecting','available','revealed')
    AND NOT EXISTS (SELECT 1 FROM public.reward_redemptions rr WHERE rr.session_id = ms.id)
  );
  DELETE FROM public.mystery_sessions ms WHERE ms.cycle_id IN (
    SELECT id FROM public.loyalty_cycles WHERE customer_id = p_customer_id
    AND status IN ('collecting','available','revealed'))
    AND NOT EXISTS (SELECT 1 FROM public.reward_redemptions rr WHERE rr.session_id = ms.id);

  UPDATE public.loyalty_cycles SET status = 'cancelled'
  WHERE customer_id = p_customer_id AND status IN ('collecting','available','revealed');

  UPDATE public.profiles SET full_name = 'Deleted customer', phone = NULL,
    member_code = pg_catalog.gen_random_uuid(), is_active = false,
    deleted_at = now(), updated_at = now()
  WHERE id = p_customer_id;

  DELETE FROM public.loyalty_refresh_events WHERE customer_id = p_customer_id;

  -- The generated FK is now NULL. Removing the auth user releases the phone
  -- and revokes refresh sessions. Remaining old access tokens cannot act as an active customer.
  DELETE FROM auth.users WHERE id = p_customer_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Authentication account not found'; END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.server_delete_customer_account(uuid,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.server_delete_customer_account(uuid,text) TO service_role;

-- Deleted historical records must not appear in the editable customer list.


CREATE OR REPLACE FUNCTION public.admin_get_customers()
RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin' AND is_active) THEN
        RAISE EXCEPTION 'Admin access denied';
    END IF;
    RETURN (
        SELECT coalesce(jsonb_agg(jsonb_build_object(
            'id', p.id, 'name', p.full_name, 'nameAr', p.full_name,
            'phone', coalesce(p.phone, ''), 'memberCode', p.member_code,
            'isActive', p.is_active, 'joinedAt', p.created_at,
            'requiredStamps', coalesce(lc.required_stamps, rs.required_stamps),
            'stamps', (SELECT count(*) FROM public.stamps s WHERE s.cycle_id = lc.id),
            'visits', (SELECT count(*) FROM public.stamps s WHERE s.customer_id = p.id),
            'rewardsRedeemed', (SELECT count(*) FROM public.reward_redemptions rr
                JOIN public.mystery_sessions ms ON ms.id = rr.session_id
                JOIN public.loyalty_cycles c ON c.id = ms.cycle_id WHERE c.customer_id = p.id)
        ) ORDER BY p.created_at DESC, p.id), '[]'::jsonb)
        FROM public.profiles p
        CROSS JOIN public.restaurant_settings rs
        LEFT JOIN public.loyalty_cycles lc ON lc.customer_id = p.id AND lc.status IN ('collecting','available','revealed')
        WHERE p.role = 'customer' AND p.deleted_at IS NULL AND rs.id = 1
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_set_customer_active(p_customer_id UUID, p_is_active BOOLEAN)
RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin' AND is_active) THEN
        RAISE EXCEPTION 'Admin access denied';
    END IF;
    IF p_is_active IS NULL THEN RAISE EXCEPTION 'Invalid account status'; END IF;
    UPDATE public.profiles SET is_active = p_is_active, updated_at = now()
    WHERE id = p_customer_id AND role = 'customer' AND deleted_at IS NULL;
    IF NOT FOUND THEN RAISE EXCEPTION 'Customer not found'; END IF;
    RETURN p_is_active;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_customers() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_set_customer_active(UUID, BOOLEAN) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_customers() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_customer_active(UUID, BOOLEAN) TO authenticated;

-- Keep historical registration and visit analytics, but omit deleted recent members.


CREATE OR REPLACE FUNCTION public.admin_get_engagement()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_today DATE := (now() AT TIME ZONE 'Asia/Hebron')::DATE;
    v_returning BIGINT;
    v_daily JSONB;
    v_customers JSONB;
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'admin' AND is_active
    ) THEN
        RAISE EXCEPTION 'Admin access denied';
    END IF;

    SELECT count(*) INTO v_returning
    FROM (
        SELECT customer_id FROM public.stamps
        GROUP BY customer_id HAVING count(*) >= 2
    ) AS returning_customers;

    WITH ranked_visits AS (
        SELECT created_at, row_number() OVER (
            PARTITION BY customer_id ORDER BY created_at, id
        ) AS visit_number
        FROM public.stamps
    ), registrations AS (
        SELECT (created_at AT TIME ZONE 'Asia/Hebron')::DATE AS day,
               count(*) AS total
        FROM public.profiles WHERE role = 'customer'
        GROUP BY 1
    ), repeat_visits AS (
        SELECT (created_at AT TIME ZONE 'Asia/Hebron')::DATE AS day,
               count(*) AS total
        FROM ranked_visits WHERE visit_number > 1
        GROUP BY 1
    )
    SELECT jsonb_agg(jsonb_build_object(
        'date', days.day,
        'newCustomers', coalesce(registrations.total, 0),
        'returningVisits', coalesce(repeat_visits.total, 0)
    ) ORDER BY days.day)
    INTO v_daily
    FROM (SELECT v_today - n AS day FROM generate_series(0, 6) AS g(n)) AS days
    LEFT JOIN registrations ON registrations.day = days.day
    LEFT JOIN repeat_visits ON repeat_visits.day = days.day;

    SELECT coalesce(jsonb_agg(item ORDER BY created_at DESC, id), '[]'::JSONB)
    INTO v_customers
    FROM (
        SELECT p.created_at, p.id, jsonb_build_object(
            'id', p.id,
            'name', p.full_name,
            'nameAr', p.full_name,
            'phone', coalesce(p.phone, ''),
            'memberCode', p.member_code,
            'stamps', (SELECT count(*) FROM public.stamps s WHERE s.cycle_id = lc.id),
            'visits', (SELECT count(*) FROM public.stamps s WHERE s.customer_id = p.id),
            'requiredStamps', coalesce(lc.required_stamps, rs.required_stamps),
            'isActive', p.is_active
        ) AS item
        FROM public.profiles p
        CROSS JOIN public.restaurant_settings rs
        LEFT JOIN public.loyalty_cycles lc ON lc.customer_id = p.id
            AND lc.status IN ('collecting', 'available', 'revealed')
        WHERE p.role = 'customer' AND p.deleted_at IS NULL AND rs.id = 1
        ORDER BY p.created_at DESC, p.id
        LIMIT 3
    ) AS recent;

    RETURN jsonb_build_object(
        'returningCustomers', v_returning,
        'weeklyData', v_daily,
        'recentCustomers', v_customers
    );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_engagement() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_engagement() TO authenticated;

COMMIT;
NOTIFY pgrst, 'reload schema';
