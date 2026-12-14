BEGIN;

-- Notifications only: no names, phone numbers, bill amounts or reward contents.
CREATE TABLE IF NOT EXISTS public.loyalty_refresh_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  audience text NOT NULL CHECK (audience IN ('customer','cashier','admin','settings')),
  customer_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((audience = 'customer') = (customer_id IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS loyalty_refresh_events_created_idx ON public.loyalty_refresh_events(created_at);
ALTER TABLE public.loyalty_refresh_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.loyalty_refresh_events FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.loyalty_refresh_events TO authenticated;
DROP POLICY IF EXISTS "Read authorized refresh signals" ON public.loyalty_refresh_events;
CREATE POLICY "Read authorized refresh signals" ON public.loyalty_refresh_events
FOR SELECT TO authenticated USING (
  EXISTS (
    SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.is_active
    AND (
      (audience = 'customer' AND p.role = 'customer' AND customer_id = p.id)
      OR (audience = 'cashier' AND p.role = 'cashier')
      OR (audience = 'admin' AND p.role = 'admin')
      OR audience = 'settings'
    )
  )
);

CREATE OR REPLACE FUNCTION public.emit_loyalty_refresh_event()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_customer_id uuid;
BEGIN
  IF TG_TABLE_NAME = 'restaurant_settings' THEN
    INSERT INTO public.loyalty_refresh_events(audience) VALUES ('settings');
    RETURN NEW;
  ELSIF TG_TABLE_NAME = 'profiles' THEN
    IF NEW.role = 'customer' THEN v_customer_id := NEW.id;
    ELSE RETURN NEW;
    END IF;
  ELSE
    v_customer_id := NEW.customer_id;
  END IF;
  INSERT INTO public.loyalty_refresh_events(audience, customer_id)
    VALUES ('customer', v_customer_id);
  -- Staff signals do not identify a customer. Their existing RPCs enforce access.
  INSERT INTO public.loyalty_refresh_events(audience) VALUES ('cashier'), ('admin');
  RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.emit_loyalty_refresh_event() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS loyalty_refresh_stamp ON public.stamps;
CREATE TRIGGER loyalty_refresh_stamp AFTER INSERT ON public.stamps
FOR EACH ROW EXECUTE FUNCTION public.emit_loyalty_refresh_event();
DROP TRIGGER IF EXISTS loyalty_refresh_cycle ON public.loyalty_cycles;
CREATE TRIGGER loyalty_refresh_cycle AFTER INSERT OR UPDATE OF status ON public.loyalty_cycles
FOR EACH ROW EXECUTE FUNCTION public.emit_loyalty_refresh_event();
DROP TRIGGER IF EXISTS loyalty_refresh_profile ON public.profiles;
CREATE TRIGGER loyalty_refresh_profile AFTER INSERT OR UPDATE OF full_name, is_active ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.emit_loyalty_refresh_event();
DROP TRIGGER IF EXISTS loyalty_refresh_settings ON public.restaurant_settings;
CREATE TRIGGER loyalty_refresh_settings AFTER UPDATE ON public.restaurant_settings
FOR EACH ROW EXECUTE FUNCTION public.emit_loyalty_refresh_event();

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_publication WHERE pubname='supabase_realtime') THEN
    CREATE PUBLICATION supabase_realtime;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_publication_tables WHERE pubname='supabase_realtime' AND schemaname='public' AND tablename='loyalty_refresh_events') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.loyalty_refresh_events;
  END IF;
END $$;
COMMIT;
NOTIFY pgrst, 'reload schema';
