
BEGIN;

CREATE OR REPLACE FUNCTION public.register_customer(
    p_full_name TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id UUID;
    v_phone TEXT;
    v_name TEXT;
    v_member_code UUID;
    v_required_stamps INTEGER;
    v_existing_role TEXT;
    v_is_active BOOLEAN;

BEGIN

    -- 1. Get authenticated user

    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;


    -- 2. Get verified phone number

    SELECT '+' || ltrim(u.phone, '+')
    INTO v_phone
    FROM auth.users AS u
    WHERE u.id = v_user_id
      AND u.phone_confirmed_at IS NOT NULL
      AND u.phone IS NOT NULL
      AND u.phone <> '';

    IF v_phone IS NULL THEN
        RAISE EXCEPTION
            'Phone verification required';
    END IF;


    -- 3. Validate supported phone numbers

    IF v_phone !~ '^\+(970|972)5[0-9]{8}$' THEN
        RAISE EXCEPTION
            'Invalid phone number';
    END IF;


    -- 4. Prevent concurrent registration

    PERFORM pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(
            v_user_id::TEXT,
            0
        )
    );


    -- 5. Check existing profile

    SELECT
        p.role,
        p.is_active,
        p.member_code
    INTO
        v_existing_role,
        v_is_active,
        v_member_code
    FROM public.profiles AS p
    WHERE p.id = v_user_id;

    IF FOUND THEN

        IF v_existing_role <> 'customer' THEN
            RAISE EXCEPTION
                'Staff accounts cannot register as customers';
        END IF;

        IF NOT v_is_active THEN
            RAISE EXCEPTION
                'Account is inactive';
        END IF;

        RETURN v_member_code;

    END IF;


    -- 6. Validate customer name

    v_name := btrim(
        COALESCE(p_full_name, '')
    );

    IF char_length(v_name) < 2
       OR char_length(v_name) > 100
       OR v_name !~ '[[:alpha:]]'
    THEN
        RAISE EXCEPTION
            'Invalid full name';
    END IF;


    -- 7. Get restaurant settings

    SELECT required_stamps
    INTO v_required_stamps
    FROM public.restaurant_settings
    WHERE id = 1
      AND program_active = true;

    IF v_required_stamps IS NULL THEN
        RAISE EXCEPTION
            'Loyalty program is unavailable';
    END IF;


    -- 8. Create customer profile

    INSERT INTO public.profiles (
        id,
        full_name,
        phone,
        role,
        is_active
    )
    VALUES (
        v_user_id,
        v_name,
        v_phone,
        'customer',
        true
    )
    RETURNING member_code
    INTO v_member_code;


    -- 9. Create first loyalty cycle

    INSERT INTO public.loyalty_cycles (
        customer_id,
        cycle_number,
        required_stamps,
        status
    )
    VALUES (
        v_user_id,
        1,
        v_required_stamps,
        'collecting'
    );


    -- 10. Return customer membership code

    RETURN v_member_code;

END;
$$;


-- Restrict function permissions

REVOKE ALL ON FUNCTION
    public.register_customer(TEXT)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.register_customer(TEXT)
TO authenticated;


-- Allow customers to read their own cycles

GRANT SELECT ON public.loyalty_cycles
TO authenticated;

CREATE POLICY "Customers can read own loyalty cycles"
ON public.loyalty_cycles
FOR SELECT
TO authenticated
USING (
    customer_id = (SELECT auth.uid())

    AND EXISTS (
        SELECT 1
        FROM public.profiles AS p
        WHERE p.id = (SELECT auth.uid())
          AND p.role = 'customer'
          AND p.is_active = true
    )
);

COMMIT;
