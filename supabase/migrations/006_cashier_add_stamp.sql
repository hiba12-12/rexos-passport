
BEGIN;

CREATE OR REPLACE FUNCTION public.cashier_add_stamp(
    p_customer_id UUID,
    p_cycle_id UUID,
    p_invoice_number TEXT,
    p_bill_amount NUMERIC
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_cashier_id UUID;
    v_customer public.profiles%ROWTYPE;
    v_cycle public.loyalty_cycles%ROWTYPE;

    v_invoice TEXT;
    v_minimum_bill NUMERIC;
    v_program_active BOOLEAN;

    v_stamps BIGINT;
    v_stamp_id UUID;

BEGIN

    -- 1. Verify authentication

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


    -- 3. Validate invoice number

    v_invoice := upper(
        btrim(COALESCE(p_invoice_number, ''))
    );

    IF char_length(v_invoice) = 0
       OR char_length(v_invoice) > 100
    THEN
        RAISE EXCEPTION 'Invalid invoice number';
    END IF;


    -- 4. Validate bill amount

    IF p_bill_amount IS NULL
       OR p_bill_amount = 'NaN'::NUMERIC
       OR p_bill_amount <= 0
       OR p_bill_amount > 99999999.99
       OR p_bill_amount <> round(p_bill_amount, 2)
    THEN
        RAISE EXCEPTION 'Invalid bill amount';
    END IF;


    -- 5. Get restaurant settings

    SELECT
        minimum_bill,
        program_active
    INTO
        v_minimum_bill,
        v_program_active
    FROM public.restaurant_settings
    WHERE id = 1
    FOR SHARE;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Restaurant settings not found';
    END IF;

    IF NOT v_program_active THEN
        RAISE EXCEPTION
            'Loyalty program is inactive';
    END IF;


    -- 6. Check minimum bill

    IF p_bill_amount < v_minimum_bill THEN
        RAISE EXCEPTION
            'Bill amount is below the minimum required';
    END IF;


    -- 7. Verify customer

    SELECT *
    INTO v_customer
    FROM public.profiles
    WHERE id = p_customer_id
      AND role = 'customer'
      AND is_active = true
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Customer not found or inactive';
    END IF;


    -- 8. Lock current loyalty cycle

    SELECT *
    INTO v_cycle
    FROM public.loyalty_cycles
    WHERE id = p_cycle_id
      AND customer_id = v_customer.id
      AND status IN (
          'collecting',
          'available',
          'revealed'
      )
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Loyalty cycle changed. Refresh customer details';
    END IF;


    -- 9. Prevent duplicate invoices

    IF EXISTS (
        SELECT 1
        FROM public.stamps
        WHERE invoice_number = v_invoice
    ) THEN
        RAISE EXCEPTION
            'Invoice already used';
    END IF;


    -- 10. Verify cycle status

    IF v_cycle.status <> 'collecting' THEN
        RAISE EXCEPTION
            'Customer must redeem the current reward first';
    END IF;


    -- 11. Count existing stamps

    SELECT COUNT(*)
    INTO v_stamps
    FROM public.stamps
    WHERE customer_id = v_customer.id
      AND cycle_id = v_cycle.id;

    IF v_stamps >= v_cycle.required_stamps THEN
        RAISE EXCEPTION
            'Required stamps already collected';
    END IF;


    -- 12. Insert new stamp

    INSERT INTO public.stamps (
        customer_id,
        cycle_id,
        cashier_id,
        invoice_number,
        bill_amount,
        minimum_bill_at_issue
    )
    VALUES (
        v_customer.id,
        v_cycle.id,
        v_cashier_id,
        v_invoice,
        p_bill_amount,
        v_minimum_bill
    )
    ON CONFLICT (invoice_number)
    DO NOTHING

    RETURNING id INTO v_stamp_id;

    IF v_stamp_id IS NULL THEN
        RAISE EXCEPTION
            'Invoice already used';
    END IF;


    -- 13. Update stamp count

    v_stamps := v_stamps + 1;


    -- 14. Unlock reward at completion

    IF v_stamps = v_cycle.required_stamps THEN

        UPDATE public.loyalty_cycles
        SET
            status = 'available',
            completed_at = now()
        WHERE id = v_cycle.id;

    END IF;


    -- 15. Return updated customer details

    RETURN public.cashier_find_customer(
        v_customer.member_code::TEXT
    );

END;
$$;


-- Restrict function access

REVOKE ALL ON FUNCTION
    public.cashier_add_stamp(
        UUID,
        UUID,
        TEXT,
        NUMERIC
    )
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.cashier_add_stamp(
        UUID,
        UUID,
        TEXT,
        NUMERIC
    )
TO authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';
