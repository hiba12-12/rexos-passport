BEGIN;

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
        WHERE p.role = 'customer' AND rs.id = 1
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
