BEGIN;

CREATE OR REPLACE FUNCTION public.cashier_customer_activity(p_customer_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_result JSONB;
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'cashier' AND is_active = true
    ) THEN
        RAISE EXCEPTION 'Cashier access denied';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = p_customer_id AND role = 'customer' AND is_active = true
    ) THEN
        RAISE EXCEPTION 'Customer not found';
    END IF;

    SELECT COALESCE(jsonb_agg(a.item ORDER BY a.event_date DESC), '[]'::JSONB)
    INTO v_result
    FROM (
        SELECT s.created_at AS event_date,
            jsonb_build_object('id', s.id, 'type', 'stamp',
                'date', s.created_at, 'invoice', s.invoice_number,
                'amount', s.bill_amount) AS item
        FROM public.stamps AS s
        WHERE s.customer_id = p_customer_id
        UNION ALL
        SELECT rr.redeemed_at AS event_date,
            jsonb_build_object('id', rr.id, 'type', 'reward',
                'date', rr.redeemed_at) AS item
        FROM public.reward_redemptions AS rr
        JOIN public.mystery_sessions AS ms ON ms.id = rr.session_id
        JOIN public.loyalty_cycles AS lc ON lc.id = ms.cycle_id
        WHERE lc.customer_id = p_customer_id
        ORDER BY event_date DESC
        LIMIT 30
    ) AS a;

    RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.cashier_customer_activity(UUID)
FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cashier_customer_activity(UUID)
TO authenticated;

COMMIT;
NOTIFY pgrst, 'reload schema';
