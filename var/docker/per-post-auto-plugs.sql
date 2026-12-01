-- Apply once before deploying the new Prisma schema on an existing database.
-- The old unique index guarantees that the new, initially empty name is unique.
BEGIN;
ALTER TABLE "Plugs" ADD COLUMN IF NOT EXISTS "name" TEXT NOT NULL DEFAULT '';
CREATE UNIQUE INDEX IF NOT EXISTS "Plugs_plugFunction_integrationId_name_key"
  ON "Plugs" ("plugFunction", "integrationId", "name");
DROP INDEX IF EXISTS "Plugs_plugFunction_integrationId_key";
COMMIT;
