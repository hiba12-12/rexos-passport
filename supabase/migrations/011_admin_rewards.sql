BEGIN;

CREATE OR REPLACE FUNCTION public.admin_get_rewards()
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin' AND is_active) THEN
    RAISE EXCEPTION 'Admin access denied';
  END IF;
  RETURN COALESCE((SELECT jsonb_agg(jsonb_build_object(
    'id', r.id, 'nameEn', r.name_en, 'nameAr', r.name_ar,
    'descriptionEn', r.description_en, 'descriptionAr', r.description_ar,
    'enabled', r.default_enabled
  ) ORDER BY r.created_at, r.id) FROM public.rewards r WHERE r.deleted_at IS NULL), '[]'::jsonb);
END;
$$;

-- NULL id creates a reward; existing id edits its text only.
CREATE OR REPLACE FUNCTION public.admin_save_reward(
  p_reward_id uuid, p_name_en text, p_name_ar text,
  p_description_en text, p_description_ar text
)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_id uuid;
  v_ne text := btrim(coalesce(p_name_en, ''));
  v_na text := btrim(coalesce(p_name_ar, ''));
  v_de text := btrim(coalesce(p_description_en, ''));
  v_da text := btrim(coalesce(p_description_ar, ''));
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin' AND is_active) THEN
    RAISE EXCEPTION 'Admin access denied';
  END IF;
  IF char_length(v_ne) NOT BETWEEN 1 AND 80 OR char_length(v_na) NOT BETWEEN 1 AND 80
     OR char_length(v_de) NOT BETWEEN 1 AND 500 OR char_length(v_da) NOT BETWEEN 1 AND 500 THEN
    RAISE EXCEPTION 'Invalid reward details';
  END IF;
  -- Require letters of the intended script; allow digits and punctuation.
  IF v_ne !~ '[A-Za-z]' OR v_de !~ '[A-Za-z]'
     OR regexp_replace(v_ne, '[A-Za-z]', '', 'g') ~ '[[:alpha:]]'
     OR regexp_replace(v_de, '[A-Za-z]', '', 'g') ~ '[[:alpha:]]'
     OR v_na !~ '[ء-غف-ي]' OR v_da !~ '[ء-غف-ي]'
     OR regexp_replace(v_na, '[ء-غف-يآأإؤئاةىـً-ٟ]', '', 'g') ~ '[[:alpha:]]'
     OR regexp_replace(v_da, '[ء-غف-يآأإؤئاةىـً-ٟ]', '', 'g') ~ '[[:alpha:]]' THEN
    RAISE EXCEPTION 'Invalid reward language';
  END IF;
  IF p_reward_id IS NULL THEN
    INSERT INTO public.rewards(name_en, name_ar, description_en, description_ar, default_enabled)
    VALUES(v_ne, v_na, v_de, v_da, true) RETURNING id INTO v_id;
  ELSE
    UPDATE public.rewards SET name_en = v_ne, name_ar = v_na,
      description_en = v_de, description_ar = v_da, updated_at = now()
    WHERE id = p_reward_id AND deleted_at IS NULL RETURNING id INTO v_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Reward not found'; END IF;
  END IF;
  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_set_reward_enabled(p_reward_id uuid, p_enabled boolean)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin' AND is_active) THEN
    RAISE EXCEPTION 'Admin access denied';
  END IF;
  IF p_enabled IS NULL THEN RAISE EXCEPTION 'Invalid enabled value'; END IF;
  UPDATE public.rewards SET default_enabled = p_enabled, updated_at = now()
  WHERE id = p_reward_id AND deleted_at IS NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'Reward not found'; END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_delete_reward(p_reward_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin' AND is_active) THEN
    RAISE EXCEPTION 'Admin access denied';
  END IF;
  UPDATE public.rewards SET deleted_at = now(), default_enabled = false, updated_at = now()
  WHERE id = p_reward_id AND deleted_at IS NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'Reward not found'; END IF;
  -- Only future configurations change; existing mystery cards retain snapshots.
  DELETE FROM public.reward_assignments WHERE reward_id = p_reward_id;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_rewards() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_save_reward(uuid,text,text,text,text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_set_reward_enabled(uuid,boolean) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_delete_reward(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_rewards() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_save_reward(uuid,text,text,text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_reward_enabled(uuid,boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_delete_reward(uuid) TO authenticated;
COMMIT;
NOTIFY pgrst, 'reload schema';
