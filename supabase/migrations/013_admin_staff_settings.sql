BEGIN;
CREATE OR REPLACE FUNCTION public.admin_get_staff()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id=auth.uid() AND role='admin' AND is_active) THEN
    RAISE EXCEPTION 'Admin access denied';
  END IF;
  RETURN COALESCE((SELECT jsonb_agg(jsonb_build_object('id',p.id,'fullName',p.full_name,'email',u.email,'role',p.role,'isActive',p.is_active) ORDER BY p.role,p.full_name,p.id) FROM public.profiles p JOIN auth.users u ON u.id=p.id WHERE p.role IN ('admin','cashier')), '[]'::jsonb);
END; $$;

CREATE OR REPLACE FUNCTION public.admin_set_cashier_active(p_cashier_id uuid,p_is_active boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id=auth.uid() AND role='admin' AND is_active) THEN RAISE EXCEPTION 'Admin access denied'; END IF;
  IF p_is_active IS NULL THEN RAISE EXCEPTION 'Invalid account status'; END IF;
  UPDATE public.profiles SET is_active=p_is_active, updated_at=now() WHERE id=p_cashier_id AND role='cashier';
  IF NOT FOUND THEN RAISE EXCEPTION 'Cashier not found'; END IF;
END; $$;

CREATE OR REPLACE FUNCTION public.admin_get_settings()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_result jsonb;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id=auth.uid() AND role='admin' AND is_active) THEN RAISE EXCEPTION 'Admin access denied'; END IF;
  SELECT jsonb_build_object('minimumBill',minimum_bill,'requiredStamps',required_stamps,'currency',currency,'programActive',program_active) INTO v_result FROM public.restaurant_settings WHERE id=1;
  IF NOT FOUND THEN RAISE EXCEPTION 'Restaurant settings not found'; END IF;
  RETURN v_result;
END; $$;

CREATE OR REPLACE FUNCTION public.admin_save_settings(p_minimum_bill numeric)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_result jsonb;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id=auth.uid() AND role='admin' AND is_active) THEN RAISE EXCEPTION 'Admin access denied'; END IF;
  IF p_minimum_bill IS NULL OR p_minimum_bill='NaN'::numeric OR p_minimum_bill<0.01 OR p_minimum_bill>99999999.99 OR p_minimum_bill<>round(p_minimum_bill,2) THEN RAISE EXCEPTION 'Invalid minimum bill'; END IF;
  UPDATE public.restaurant_settings SET minimum_bill=p_minimum_bill,updated_at=now() WHERE id=1 RETURNING jsonb_build_object('minimumBill',minimum_bill,'requiredStamps',required_stamps,'currency',currency,'programActive',program_active) INTO v_result;
  IF NOT FOUND THEN RAISE EXCEPTION 'Restaurant settings not found'; END IF;
  RETURN v_result;
END; $$;

CREATE OR REPLACE FUNCTION public.customer_get_minimum_bill()
RETURNS numeric LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_amount numeric;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id=auth.uid() AND role='customer' AND is_active) THEN RAISE EXCEPTION 'Customer access denied'; END IF;
  SELECT minimum_bill INTO v_amount FROM public.restaurant_settings WHERE id=1;
  IF NOT FOUND THEN RAISE EXCEPTION 'Restaurant settings not found'; END IF;
  RETURN v_amount;
END; $$;

REVOKE ALL ON FUNCTION public.admin_get_staff(),public.admin_set_cashier_active(uuid,boolean),public.admin_get_settings(),public.admin_save_settings(numeric),public.customer_get_minimum_bill() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_staff(),public.admin_set_cashier_active(uuid,boolean),public.admin_get_settings(),public.admin_save_settings(numeric),public.customer_get_minimum_bill() TO authenticated;
COMMIT;
NOTIFY pgrst, 'reload schema';
