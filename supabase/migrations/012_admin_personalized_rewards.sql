BEGIN;
CREATE OR REPLACE FUNCTION public.admin_get_reward_assignments()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin' AND is_active) THEN
    RAISE EXCEPTION 'Admin access denied';
  END IF;
  RETURN COALESCE((SELECT jsonb_agg(jsonb_build_object('customerId', a.customer_id, 'rewardIds', a.ids) ORDER BY a.customer_id)
    FROM (SELECT customer_id, jsonb_agg(reward_id ORDER BY reward_id) AS ids FROM public.reward_assignments GROUP BY customer_id) a), '[]'::jsonb);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_save_reward_assignment(p_customer_id uuid, p_reward_ids uuid[])
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_admin uuid := auth.uid();
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = v_admin AND role = 'admin' AND is_active) THEN
    RAISE EXCEPTION 'Admin access denied';
  END IF;
  IF coalesce(cardinality(p_reward_ids),0) <> 4 OR (SELECT count(DISTINCT x) FROM unnest(p_reward_ids) AS u(x)) <> 4 THEN
    RAISE EXCEPTION 'Exactly four distinct rewards required';
  END IF;
  -- Serialize against library edits/deletion; lock customer before replacing assignment.
  LOCK TABLE public.rewards IN SHARE ROW EXCLUSIVE MODE;
  PERFORM 1 FROM public.profiles WHERE id = p_customer_id AND role = 'customer' AND is_active FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Customer not found or inactive'; END IF;
  IF (SELECT count(*) FROM public.rewards WHERE id = ANY(p_reward_ids) AND deleted_at IS NULL) <> 4 THEN
    RAISE EXCEPTION 'Reward not found or deleted';
  END IF;
  DELETE FROM public.reward_assignments WHERE customer_id = p_customer_id;
  INSERT INTO public.reward_assignments(customer_id,reward_id,assigned_by)
  SELECT p_customer_id, x, v_admin FROM unnest(p_reward_ids) AS u(x);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_remove_reward_assignment(p_customer_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin' AND is_active) THEN
    RAISE EXCEPTION 'Admin access denied';
  END IF;
  PERFORM 1 FROM public.profiles WHERE id = p_customer_id AND role = 'customer' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Customer not found'; END IF;
  DELETE FROM public.reward_assignments WHERE customer_id = p_customer_id;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_get_reward_assignments() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_save_reward_assignment(uuid,uuid[]) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_remove_reward_assignment(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_reward_assignments() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_save_reward_assignment(uuid,uuid[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_remove_reward_assignment(uuid) TO authenticated;
COMMIT;
NOTIFY pgrst, 'reload schema';
