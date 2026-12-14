BEGIN;

CREATE OR REPLACE FUNCTION public.customer_get_mystery_session()
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_user uuid := auth.uid();
  v_cycle public.loyalty_cycles%ROWTYPE;
  v_session public.mystery_sessions%ROWTYPE;
  v_reward_ids uuid[];
  v_assignment_count integer;
  v_source text;
  v_cards jsonb;
  v_selected jsonb;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = v_user AND role = 'customer' AND is_active) THEN
    RAISE EXCEPTION 'Customer access denied';
  END IF;

  -- Match the lock order used by admin_save_reward_assignment.
  -- Prevent library edits while selecting and snapshotting rewards.
  LOCK TABLE public.rewards IN SHARE MODE;
  PERFORM 1 FROM public.profiles WHERE id = v_user AND role = 'customer' AND is_active FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Customer access denied'; END IF;

  SELECT * INTO v_cycle FROM public.loyalty_cycles
  WHERE customer_id = v_user AND status IN ('collecting','available','revealed') FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'No active loyalty cycle'; END IF;

  IF v_cycle.status = 'collecting' THEN
    RETURN jsonb_build_object('status','locked','cycleId',v_cycle.id,'sessionId',NULL,'cards','[]'::jsonb,'selectedCardId',NULL,'selectedReward',NULL);
  END IF;

  IF (SELECT count(*) FROM public.stamps WHERE cycle_id = v_cycle.id AND customer_id = v_user) < v_cycle.required_stamps THEN
    RAISE EXCEPTION 'Required stamps not collected';
  END IF;

  SELECT * INTO v_session FROM public.mystery_sessions WHERE cycle_id = v_cycle.id FOR UPDATE;
  IF NOT FOUND THEN
    IF v_cycle.status <> 'available' THEN RAISE EXCEPTION 'Inconsistent reward session'; END IF;

    SELECT count(*) INTO v_assignment_count FROM public.reward_assignments WHERE customer_id = v_user;
    IF v_assignment_count > 0 THEN
      v_source := 'personalized';
      SELECT array_agg(r.id ORDER BY random()) INTO v_reward_ids
      FROM public.reward_assignments a JOIN public.rewards r ON r.id = a.reward_id
      WHERE a.customer_id = v_user AND r.deleted_at IS NULL;
      IF coalesce(cardinality(v_reward_ids),0) <> 4 THEN
        RAISE EXCEPTION 'Personalized reward configuration incomplete';
      END IF;
    ELSE
      v_source := 'default';
      SELECT array_agg(q.id ORDER BY random()) INTO v_reward_ids FROM (
        SELECT id FROM public.rewards WHERE default_enabled AND deleted_at IS NULL ORDER BY random() LIMIT 4
      ) q;
      IF coalesce(cardinality(v_reward_ids),0) <> 4 THEN
        RAISE EXCEPTION 'At least four default rewards required';
      END IF;
    END IF;

    INSERT INTO public.mystery_sessions(cycle_id,source,status)
    VALUES(v_cycle.id,v_source,'available') RETURNING * INTO v_session;

    INSERT INTO public.mystery_cards(session_id,reward_id,card_position,reward_name_en,reward_name_ar,reward_description_en,reward_description_ar)
    SELECT v_session.id,r.id,u.position::integer,r.name_en,r.name_ar,r.description_en,r.description_ar
    FROM unnest(v_reward_ids) WITH ORDINALITY AS u(id,position)
    JOIN public.rewards r ON r.id = u.id;
  END IF;

  IF v_session.status <> v_cycle.status THEN RAISE EXCEPTION 'Inconsistent reward session'; END IF;
  IF (SELECT count(*) FROM public.mystery_cards WHERE session_id = v_session.id) <> 4 THEN
    RAISE EXCEPTION 'Invalid mystery card configuration';
  END IF;

  SELECT jsonb_agg(jsonb_build_object('id',id,'position',card_position) ORDER BY card_position)
  INTO v_cards FROM public.mystery_cards WHERE session_id = v_session.id;

  -- Only the already revealed reward may be returned, never other card contents.
  IF v_session.status = 'revealed' THEN
    SELECT jsonb_build_object('id',reward_id,'nameEn',reward_name_en,'nameAr',reward_name_ar,
      'descriptionEn',reward_description_en,'descriptionAr',reward_description_ar)
    INTO v_selected FROM public.mystery_cards WHERE session_id = v_session.id AND id = v_session.selected_card_id;
  END IF;

  RETURN jsonb_build_object('status',v_session.status,'cycleId',v_cycle.id,'sessionId',v_session.id,
    'cards',v_cards,'selectedCardId',v_session.selected_card_id,'selectedReward',v_selected);
END;
$$;

REVOKE ALL ON FUNCTION public.customer_get_mystery_session() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.customer_get_mystery_session() TO authenticated;
COMMIT;
NOTIFY pgrst, 'reload schema';
