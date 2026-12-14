
BEGIN;

CREATE OR REPLACE FUNCTION public.get_customer_passport()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id UUID;
    v_profile public.profiles%ROWTYPE;
    v_cycle public.loyalty_cycles%ROWTYPE;
    v_stamps BIGINT;
    v_visits BIGINT;
    v_redeemed BIGINT;
    v_activities JSONB;
    v_reward JSONB;

BEGIN

    -- 1. Check authentication

    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;


    -- 2. Get active customer profile

    SELECT *
    INTO v_profile
    FROM public.profiles
    WHERE id = v_user_id
      AND role = 'customer'
      AND is_active = true;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Customer access denied';
    END IF;


    -- 3. Get current loyalty cycle

    SELECT *
    INTO v_cycle
    FROM public.loyalty_cycles
    WHERE customer_id = v_user_id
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


    -- 4. Count current stamps

    SELECT COUNT(*)
    INTO v_stamps
    FROM public.stamps
    WHERE customer_id = v_user_id
      AND cycle_id = v_cycle.id;


    -- 5. Count all eligible visits

    SELECT COUNT(*)
    INTO v_visits
    FROM public.stamps
    WHERE customer_id = v_user_id;


    -- 6. Count redeemed rewards

    SELECT COUNT(*)
    INTO v_redeemed
    FROM public.reward_redemptions AS rr

    JOIN public.mystery_sessions AS ms
        ON ms.id = rr.session_id

    JOIN public.loyalty_cycles AS lc
        ON lc.id = ms.cycle_id

    WHERE lc.customer_id = v_user_id;


    -- 7. Get revealed reward only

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


    -- 8. Get customer activity history

    SELECT COALESCE(
        jsonb_agg(
            activity.item
            ORDER BY activity.event_date DESC
        ),
        '[]'::JSONB
    )
    INTO v_activities

    FROM (

        SELECT
            s.created_at AS event_date,

            jsonb_build_object(
                'id', s.id,
                'type', 'stamp',
                'date', s.created_at,
                'amount', s.bill_amount
            ) AS item

        FROM public.stamps AS s
        WHERE s.customer_id = v_user_id

        UNION ALL

        SELECT
            rr.redeemed_at AS event_date,

            jsonb_build_object(
                'id', rr.id,
                'type', 'reward',
                'date', rr.redeemed_at,
                'rewardNameEn',
                    mc.reward_name_en,
                'rewardNameAr',
                    mc.reward_name_ar
            ) AS item

        FROM public.reward_redemptions AS rr

        JOIN public.mystery_sessions AS ms
            ON ms.id = rr.session_id

        JOIN public.loyalty_cycles AS lc
            ON lc.id = ms.cycle_id

        JOIN public.mystery_cards AS mc
            ON mc.id = rr.card_id
            AND mc.session_id = rr.session_id

        WHERE lc.customer_id = v_user_id

    ) AS activity;


    -- 9. Return complete customer passport

    RETURN jsonb_build_object(

        'id', v_profile.id,

        'fullName', v_profile.full_name,

        'phone', v_profile.phone,

        'memberCode', v_profile.member_code,

        'joinedAt', v_profile.created_at,

        'cycleId', v_cycle.id,

        'cycleNumber', v_cycle.cycle_number,

        'requiredStamps', v_cycle.required_stamps,

        'stamps', v_stamps,

        'visits', v_visits,

        'rewardsRedeemed', v_redeemed,

        'status', v_cycle.status,

        'selectedReward', v_reward,

        'activities', v_activities

    );

END;
$$;


-- Restrict function access

REVOKE ALL ON FUNCTION
    public.get_customer_passport()
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.get_customer_passport()
TO authenticated;

COMMIT;
