-- Supabase's "automatically enable RLS on new tables" option creates public.rls_auto_enable(), a SECURITY DEFINER
-- event-trigger function that the public Data API roles can call. It only works as a trigger, but Supabase's security
-- advisor flags it; remove the API roles' EXECUTE. The trigger itself keeps working. Skipped where it doesn't exist.
DO $$
BEGIN
  IF to_regprocedure('public.rls_auto_enable()') IS NOT NULL THEN
    REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
      REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM anon;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
      REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM authenticated;
    END IF;
  END IF;
END $$;
