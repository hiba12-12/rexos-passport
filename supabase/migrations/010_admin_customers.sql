BEGIN;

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
        WHERE p.role = 'customer' AND rs.id = 1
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
    WHERE id = p_customer_id AND role = 'customer';
    IF NOT FOUND THEN RAISE EXCEPTION 'Customer not found'; END IF;
    RETURN p_is_active;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_customers() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_set_customer_active(UUID, BOOLEAN) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_customers() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_customer_active(UUID, BOOLEAN) TO authenticated;
COMMIT;
NOTIFY pgrst, 'reload schema';
