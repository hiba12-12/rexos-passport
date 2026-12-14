BEGIN;

CREATE OR REPLACE FUNCTION public.customer_reveal_card(
  p_session_id uuid,
  p_card_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_cycle public.loyalty_cycles%ROWTYPE;
  v_session public.mystery_sessions%ROWTYPE;
  v_card public.mystery_cards%ROWTYPE;
  v_cards jsonb;
  v_selected jsonb;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF p_session_id IS NULL OR p_card_id IS NULL THEN
    RAISE EXCEPTION 'Invalid card selection';
  END IF;

  -- Serialize with stamp, account and session operations.
  PERFORM 1 FROM public.profiles
  WHERE id = v_user AND role = 'customer' AND is_active FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Customer access denied'; END IF;

  SELECT * INTO v_cycle FROM public.loyalty_cycles
  WHERE customer_id = v_user AND status IN ('available','revealed') FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Reward is not available'; END IF;

  IF (SELECT count(*) FROM public.stamps WHERE cycle_id = v_cycle.id AND customer_id = v_user) < v_cycle.required_stamps THEN
    RAISE EXCEPTION 'Required stamps not collected';
  END IF;

  SELECT * INTO v_session FROM public.mystery_sessions
  WHERE id = p_session_id AND cycle_id = v_cycle.id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Invalid mystery session'; END IF;
  IF v_session.status <> v_cycle.status THEN
    RAISE EXCEPTION 'Inconsistent reward session';
  END IF;
  IF (SELECT count(*) FROM public.mystery_cards WHERE session_id = v_session.id) <> 4 THEN
    RAISE EXCEPTION 'Invalid mystery card configuration';
  END IF;

  IF v_session.status = 'revealed' AND v_session.selected_card_id IS DISTINCT FROM p_card_id THEN
    RAISE EXCEPTION 'Reward already revealed';
  END IF;

  SELECT * INTO v_card FROM public.mystery_cards
  WHERE id = p_card_id AND session_id = v_session.id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Invalid card selection'; END IF;

  -- A retry of the same card returns the same result without changing timestamps.
  IF v_session.status = 'available' THEN
    UPDATE public.mystery_sessions
    SET status = 'revealed', selected_card_id = v_card.id, revealed_at = now()
    WHERE id = v_session.id RETURNING * INTO v_session;

    UPDATE public.loyalty_cycles SET status = 'revealed'
    WHERE id = v_cycle.id;
  ELSIF v_session.status <> 'revealed' THEN
    RAISE EXCEPTION 'Reward is not available';
  END IF;

  SELECT jsonb_agg(jsonb_build_object('id', id, 'position', card_position) ORDER BY card_position)
  INTO v_cards FROM public.mystery_cards WHERE session_id = v_session.id;

  v_selected := jsonb_build_object(
    'id', v_card.reward_id,
    'nameEn', v_card.reward_name_en,
    'nameAr', v_card.reward_name_ar,
    'descriptionEn', v_card.reward_description_en,
    'descriptionAr', v_card.reward_description_ar
  );

  RETURN jsonb_build_object(
    'status', v_session.status,
    'cycleId', v_cycle.id,
    'sessionId', v_session.id,
    'cards', v_cards,
    'selectedCardId', v_session.selected_card_id,
    'selectedReward', v_selected
  );
END;
$$;

REVOKE ALL ON FUNCTION public.customer_reveal_card(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.customer_reveal_card(uuid, uuid) TO authenticated;
COMMIT;
NOTIFY pgrst, 'reload schema';
