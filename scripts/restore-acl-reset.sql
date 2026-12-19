-- PT-08: neutraliza default privileges do ambiente de destino.
-- pg_dump so emite GRANT/REVOKE relativos ao acldefault (PUBLIC); os default
-- privileges do Supabase (postgres/supabase_admin -> anon, authenticated,
-- service_role) acrescentariam grants que a origem nao tem. Executar apos
-- schema.sql e antes de grants.sql (GRANT/REVOKE de objetos extraidos do dump).
DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT c.oid::regclass AS obj FROM pg_class c
           WHERE c.relnamespace IN ('public'::regnamespace,'private'::regnamespace)
             AND c.relkind IN ('r','p','v','m','f') LOOP
    EXECUTE format('REVOKE ALL ON TABLE %s FROM anon, authenticated, service_role', r.obj);
  END LOOP;
  FOR r IN SELECT c.oid::regclass AS obj FROM pg_class c
           WHERE c.relnamespace IN ('public'::regnamespace,'private'::regnamespace)
             AND c.relkind = 'S' LOOP
    EXECUTE format('REVOKE ALL ON SEQUENCE %s FROM anon, authenticated, service_role', r.obj);
  END LOOP;
  FOR r IN SELECT p.oid::regprocedure AS obj FROM pg_proc p
           WHERE p.pronamespace IN ('public'::regnamespace,'private'::regnamespace) LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM anon, authenticated, service_role', r.obj);
  END LOOP;
END $$;
