BEGIN;
CREATE OR REPLACE FUNCTION public.cashier_redeem_reward(p_customer_id uuid, p_cycle_id uuid, p_reward_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_cashier uuid := auth.uid();
  v_customer public.profiles%ROWTYPE;
  v_cycle public.loyalty_cycles%ROWTYPE;
  v_session public.mystery_sessions%ROWTYPE;
  v_card public.mystery_cards%ROWTYPE;
  v_required integer;
  v_now timestamptz := now();
BEGIN
  PERFORM 1 FROM public.profiles WHERE id=v_cashier AND role='cashier' AND is_active FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Cashier access denied'; END IF;
  -- Same settings/customer/cycle lock order as stamp issuance.
  SELECT required_stamps INTO v_required FROM public.restaurant_settings WHERE id=1 FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Restaurant settings not found'; END IF;
  SELECT * INTO v_customer FROM public.profiles WHERE id=p_customer_id AND role='customer' AND is_active FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Customer not found or inactive'; END IF;
  SELECT * INTO v_cycle FROM public.loyalty_cycles WHERE id=p_cycle_id AND customer_id=v_customer.id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Invalid loyalty cycle'; END IF;
  IF v_cycle.status='redeemed' THEN RAISE EXCEPTION 'Reward already redeemed'; END IF;
  IF v_cycle.status<>'revealed' THEN RAISE EXCEPTION 'Reward must be revealed first'; END IF;
  IF (SELECT count(*) FROM public.stamps WHERE cycle_id=v_cycle.id AND customer_id=v_customer.id) <> v_cycle.required_stamps THEN
    RAISE EXCEPTION 'Invalid stamp count';
  END IF;
  SELECT * INTO v_session FROM public.mystery_sessions WHERE cycle_id=v_cycle.id FOR UPDATE;
  IF NOT FOUND OR v_session.status<>'revealed' OR v_session.selected_card_id IS NULL THEN
    RAISE EXCEPTION 'Reward must be revealed first';
  END IF;
  SELECT * INTO v_card FROM public.mystery_cards WHERE id=v_session.selected_card_id AND session_id=v_session.id;
  IF NOT FOUND OR v_card.reward_id IS DISTINCT FROM p_reward_id THEN RAISE EXCEPTION 'Reward changed. Refresh customer details'; END IF;
  INSERT INTO public.reward_redemptions(session_id,card_id,cashier_id,redeemed_at)
  VALUES(v_session.id,v_card.id,v_cashier,v_now);
  UPDATE public.mystery_sessions SET status='redeemed',redeemed_at=v_now WHERE id=v_session.id;
  UPDATE public.loyalty_cycles SET status='redeemed',redeemed_at=v_now WHERE id=v_cycle.id;
  INSERT INTO public.loyalty_cycles(customer_id,cycle_number,required_stamps,status)
  VALUES(v_customer.id,v_cycle.cycle_number+1,v_required,'collecting');
  RETURN public.cashier_find_customer(v_customer.member_code::text);
END;
$$;
REVOKE ALL ON FUNCTION public.cashier_redeem_reward(uuid,uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.cashier_redeem_reward(uuid,uuid,uuid) TO authenticated;
COMMIT;
NOTIFY pgrst, 'reload schema';
