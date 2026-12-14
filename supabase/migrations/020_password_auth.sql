BEGIN;
-- Phone confirmation is disabled in Auth for this demo. The confirmed timestamp
-- can be auto-populated by Supabase and is not evidence of phone ownership.
-- Migration 019 remains installed: its server-only deletion RPC is reused.
CREATE OR REPLACE FUNCTION public.register_customer(p_full_name text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_id uuid := auth.uid(); v_phone text; v_name text := btrim(coalesce(p_full_name,'')); v_code uuid; v_required integer; v_role text; v_active boolean;
BEGIN
  IF v_id IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  SELECT '+' || ltrim(phone,'+') INTO v_phone FROM auth.users WHERE id=v_id AND phone_confirmed_at IS NOT NULL AND coalesce(encrypted_password,'') <> '';
  IF v_phone IS NULL OR v_phone !~ '^\+(970|972)5[0-9]{8}$' THEN RAISE EXCEPTION 'Password account required'; END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_id::text,0));
  SELECT role,is_active INTO v_role,v_active FROM public.profiles WHERE id=v_id;
  IF FOUND THEN
    IF v_role <> 'customer' THEN RAISE EXCEPTION 'STAFF_ACCOUNT'; END IF;
    IF NOT v_active THEN RAISE EXCEPTION 'ACCOUNT_INACTIVE'; END IF;
    RAISE EXCEPTION 'ACCOUNT_ALREADY_EXISTS';
  END IF;
  IF char_length(v_name)<2 OR char_length(v_name)>100 OR v_name !~ '[[:alpha:]]' THEN RAISE EXCEPTION 'Invalid full name'; END IF;
  SELECT required_stamps INTO v_required FROM public.restaurant_settings WHERE id=1 AND program_active;
  IF NOT FOUND THEN RAISE EXCEPTION 'Loyalty program unavailable'; END IF;
  INSERT INTO public.profiles(id,full_name,phone,role,is_active) VALUES(v_id,v_name,v_phone,'customer',true) RETURNING member_code INTO v_code;
  INSERT INTO public.loyalty_cycles(customer_id,cycle_number,required_stamps,status) VALUES(v_id,1,v_required,'collecting');
  RETURN v_code;
END; $$;
REVOKE ALL ON FUNCTION public.register_customer(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.register_customer(text) TO authenticated;
COMMIT;
NOTIFY pgrst, 'reload schema';
