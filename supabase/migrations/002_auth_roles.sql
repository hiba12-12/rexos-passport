BEGIN;

GRANT SELECT ON public.profiles
TO authenticated;

CREATE POLICY "Users can read own profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (
    id = (SELECT auth.uid())
);

COMMIT;