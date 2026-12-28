-- O Supabase pode expor o schema public pela Data API, que não passa pela nossa
-- API. Com RLS ligado e nenhuma policy, só o dono das tabelas (o usuário que a
-- API usa) lê e grava. Toda tabela nova precisa ligar o RLS na própria migration.
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "reviews" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "votes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "follows" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "badges" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "user_badges" ENABLE ROW LEVEL SECURITY;
-- IF EXISTS: no banco temporário do `prisma migrate dev` esta tabela não existe.
ALTER TABLE IF EXISTS "_prisma_migrations" ENABLE ROW LEVEL SECURITY;

-- Segunda barreira: retira as permissões que o Supabase dá aos papéis públicos,
-- inclusive nas tabelas criadas depois. Fora do Supabase esses papéis não existem.
DO $$
DECLARE
  public_role text;
BEGIN
  FOR public_role IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated') LOOP
    EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA public FROM %I', public_role);
    EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM %I', public_role);
    EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM %I', public_role);
    EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM %I', public_role);
  END LOOP;
END $$;
