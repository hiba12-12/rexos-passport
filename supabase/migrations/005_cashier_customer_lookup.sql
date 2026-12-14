
BEGIN;

CREATE OR REPLACE FUNCTION public.cashier_find_customer(
    p_query TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_cashier_id UUID;
    v_query TEXT;
    v_phone TEXT;
    v_customer public.profiles%ROWTYPE;
    v_cycle public.loyalty_cycles%ROWTYPE;
    v_stamps BIGINT;
    v_visits BIGINT;
    v_redeemed BIGINT;
    v_reward JSONB;
    v_minimum_bill NUMERIC;
    v_program_active BOOLEAN;

BEGIN

    -- 1. Verify cashier authentication

    v_cashier_id := auth.uid();

    IF v_cashier_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;


    -- 2. Verify cashier permissions

    IF NOT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = v_cashier_id
          AND role = 'cashier'
          AND is_active = true
    ) THEN
        RAISE EXCEPTION 'Cashier access denied';
    END IF;


    -- 3. Validate search input

    v_query := btrim(
        COALESCE(p_query, '')
    );

    IF char_length(v_query) = 0
       OR char_length(v_query) > 100
    THEN
        RAISE EXCEPTION 'Invalid search query';
    END IF;


    -- 4. Normalize phone number

    v_phone := regexp_replace(
        v_query,
        '[[:space:]()-]',
        '',
        'g'
    );

    IF v_phone ~ '^(970|972)5[0-9]{8}$' THEN
        v_phone := '+' || v_phone;
    END IF;


    -- 5. Find customer by phone or member code

    SELECT *
    INTO v_customer
    FROM public.profiles AS p
    WHERE p.role = 'customer'
      AND p.is_active = true
      AND (
          p.phone = v_phone

          OR p.member_code::TEXT = lower(v_query)
      )
    LIMIT 1;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Customer not found';
    END IF;


    -- 6. Get active loyalty cycle

    SELECT *
    INTO v_cycle
    FROM public.loyalty_cycles
    WHERE customer_id = v_customer.id
      AND status IN (
          'collecting',
          'available',
          'revealed'
      )
    ORDER BY cycle_number DESC
    LIMIT 1;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'No active loyalty cycle';
    END IF;


    -- 7. Count current stamps

    SELECT COUNT(*)
    INTO v_stamps
    FROM public.stamps
    WHERE customer_id = v_customer.id
      AND cycle_id = v_cycle.id;


    -- 8. Count eligible visits

    SELECT COUNT(*)
    INTO v_visits
    FROM public.stamps
    WHERE customer_id = v_customer.id;


    -- 9. Count redeemed rewards

    SELECT COUNT(*)
    INTO v_redeemed
    FROM public.reward_redemptions AS rr

    JOIN public.mystery_sessions AS ms
        ON ms.id = rr.session_id

    JOIN public.loyalty_cycles AS lc
        ON lc.id = ms.cycle_id

    WHERE lc.customer_id = v_customer.id;


    -- 10. Retrieve revealed reward

    SELECT jsonb_build_object(
        'id', mc.reward_id,
        'nameEn', mc.reward_name_en,
        'nameAr', mc.reward_name_ar,
        'descriptionEn',
            mc.reward_description_en,
        'descriptionAr',
            mc.reward_description_ar
    )
    INTO v_reward

    FROM public.mystery_sessions AS ms

    JOIN public.mystery_cards AS mc
        ON mc.id = ms.selected_card_id
        AND mc.session_id = ms.id

    WHERE ms.cycle_id = v_cycle.id
      AND ms.status = 'revealed';


    -- 11. Get restaurant settings

    SELECT
        minimum_bill,
        program_active
    INTO
        v_minimum_bill,
        v_program_active
    FROM public.restaurant_settings
    WHERE id = 1;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Restaurant settings not found';
    END IF;


    -- 12. Return customer details

    RETURN jsonb_build_object(

        'id', v_customer.id,

        'fullName', v_customer.full_name,

        'phone', v_customer.phone,

        'memberCode', v_customer.member_code,

        'cycleId', v_cycle.id,

        'cycleNumber', v_cycle.cycle_number,

        'requiredStamps', v_cycle.required_stamps,

        'stamps', v_stamps,

        'visits', v_visits,

        'rewardsRedeemed', v_redeemed,

        'status', v_cycle.status,

        'minimumBill', v_minimum_bill,

        'programActive', v_program_active,

        'selectedReward', v_reward

    );

END;
$$;


-- Restrict function permissions

REVOKE ALL ON FUNCTION
    public.cashier_find_customer(TEXT)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.cashier_find_customer(TEXT)
TO authenticated;

COMMIT;
