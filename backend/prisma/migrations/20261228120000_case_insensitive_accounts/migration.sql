-- "Ana@x.com" e "ana@x.com" passam a ser a mesma conta, e "Artur" e "artur" o
-- mesmo username. Os índices únicos existentes são refeitos com a nova regra.
--
-- Se já houver duplicados, a migration falha sem alterar nada. Para conferir:
--   SELECT lower(email), count(*) FROM users GROUP BY 1 HAVING count(*) > 1;
--   SELECT lower(username), count(*) FROM users GROUP BY 1 HAVING count(*) > 1;
CREATE EXTENSION IF NOT EXISTS citext;

-- AlterTable
ALTER TABLE "users"
  ALTER COLUMN "username" SET DATA TYPE CITEXT,
  ALTER COLUMN "email" SET DATA TYPE CITEXT;
