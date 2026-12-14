
BEGIN;

CREATE OR REPLACE FUNCTION public.admin_get_dashboard()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_admin_id UUID;

    v_total_customers BIGINT;
    v_active_customers BIGINT;
    v_total_stamps BIGINT;
    v_today_stamps BIGINT;
    v_total_visits BIGINT;
    v_total_revenue NUMERIC;
    v_unlocked_rewards BIGINT;
    v_redeemed_rewards BIGINT;

    v_today DATE;
    v_daily_stats JSONB;
    v_recent_activity JSONB;

BEGIN

    -- 1. Verify authentication

    v_admin_id := auth.uid();

    IF v_admin_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;


    -- 2. Verify admin permissions

    IF NOT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = v_admin_id
          AND role = 'admin'
          AND is_active = true
    ) THEN
        RAISE EXCEPTION 'Admin access denied';
    END IF;


    -- 3. Get local date in Palestine

    v_today :=
        (now() AT TIME ZONE 'Asia/Hebron')::DATE;


    -- 4. Count customers

    SELECT
        COUNT(*),
        COUNT(*) FILTER (
            WHERE is_active = true
        )
    INTO
        v_total_customers,
        v_active_customers
    FROM public.profiles
    WHERE role = 'customer';


    -- 5. Count stamps and eligible visits

    SELECT
        COUNT(*),
        COALESCE(SUM(bill_amount), 0)
    INTO
        v_total_stamps,
        v_total_revenue
    FROM public.stamps;

    v_total_visits := v_total_stamps;


    -- 6. Count today's stamps

    SELECT COUNT(*)
    INTO v_today_stamps
    FROM public.stamps
    WHERE (
        created_at AT TIME ZONE 'Asia/Hebron'
    )::DATE = v_today;


    -- 7. Count unlocked rewards

    SELECT COUNT(*)
    INTO v_unlocked_rewards
    FROM public.loyalty_cycles
    WHERE status IN ('available', 'revealed');


    -- 8. Count redeemed rewards

    SELECT COUNT(*)
    INTO v_redeemed_rewards
    FROM public.reward_redemptions;


    -- 9. Statistics for the last seven days

    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'date', days.day,
                'visits', COALESCE(stats.visits, 0),
                'revenue', COALESCE(stats.revenue, 0)
            )
            ORDER BY days.day
        ),
        '[]'::JSONB
    )
    INTO v_daily_stats

    FROM (
        SELECT
            v_today - offsets.n AS day
        FROM generate_series(0, 6) AS offsets(n)
    ) AS days

    LEFT JOIN (

        SELECT
            (
                created_at AT TIME ZONE 'Asia/Hebron'
            )::DATE AS day,

            COUNT(*) AS visits,

            SUM(bill_amount) AS revenue

        FROM public.stamps

        WHERE (
            created_at AT TIME ZONE 'Asia/Hebron'
        )::DATE BETWEEN v_today - 6 AND v_today

        GROUP BY 1

    ) AS stats

    ON stats.day = days.day;


    -- 10. Recent activity

    SELECT COALESCE(
        jsonb_agg(
            activity.item
            ORDER BY activity.event_date DESC
        ),
        '[]'::JSONB
    )
    INTO v_recent_activity

    FROM (

        SELECT
            s.created_at AS event_date,

            jsonb_build_object(
                'id', s.id,
                'type', 'stamp',
                'date', s.created_at,
                'customerName', customer.full_name,
                'cashierName', cashier.full_name,
                'invoice', s.invoice_number,
                'amount', s.bill_amount
            ) AS item

        FROM public.stamps AS s

        JOIN public.profiles AS customer
            ON customer.id = s.customer_id

        JOIN public.profiles AS cashier
            ON cashier.id = s.cashier_id

        UNION ALL

        SELECT
            rr.redeemed_at AS event_date,

            jsonb_build_object(
                'id', rr.id,
                'type', 'reward',
                'date', rr.redeemed_at,
                'customerName', customer.full_name,
                'cashierName', cashier.full_name,
                'rewardNameEn', mc.reward_name_en,
                'rewardNameAr', mc.reward_name_ar
            ) AS item

        FROM public.reward_redemptions AS rr

        JOIN public.mystery_sessions AS ms
            ON ms.id = rr.session_id

        JOIN public.loyalty_cycles AS lc
            ON lc.id = ms.cycle_id

        JOIN public.mystery_cards AS mc
            ON mc.id = rr.card_id
           AND mc.session_id = rr.session_id

        JOIN public.profiles AS customer
            ON customer.id = lc.customer_id

        JOIN public.profiles AS cashier
            ON cashier.id = rr.cashier_id

        ORDER BY event_date DESC
        LIMIT 20

    ) AS activity;


    -- 11. Return dashboard data

    RETURN jsonb_build_object(

        'totalCustomers', v_total_customers,

        'activeCustomers', v_active_customers,

        'totalStamps', v_total_stamps,

        'todayStamps', v_today_stamps,

        'totalVisits', v_total_visits,

        'eligibleRevenue', v_total_revenue,

        'unlockedRewards', v_unlocked_rewards,

        'redeemedRewards', v_redeemed_rewards,

        'dailyStats', v_daily_stats,

        'recentActivity', v_recent_activity

    );

END;
$$;


-- Restrict function permissions

REVOKE ALL ON FUNCTION
    public.admin_get_dashboard()
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.admin_get_dashboard()
TO authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';
