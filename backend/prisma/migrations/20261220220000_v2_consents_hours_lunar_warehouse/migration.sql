-- Migración aditiva Kawsapacha V2 (Iteración 2)
-- Agrega:
--   1. Consentimientos legales obligatorios al registrarse en users (nullable para cuentas previas).
--   2. Horas trabajadas y fase lunar orientativa en garden_activities (nullable).
--   3. Índices de rendimiento/escalabilidad en real_gardens y community_resources.

ALTER TABLE "users" ADD COLUMN "termsAcceptedAt" DATETIME;
ALTER TABLE "users" ADD COLUMN "termsVersion" TEXT;
ALTER TABLE "users" ADD COLUMN "privacyAcceptedAt" DATETIME;
ALTER TABLE "users" ADD COLUMN "privacyVersion" TEXT;
ALTER TABLE "users" ADD COLUMN "forumRulesAcceptedAt" DATETIME;
ALTER TABLE "users" ADD COLUMN "forumRulesVersion" TEXT;

ALTER TABLE "garden_activities" ADD COLUMN "hoursWorked" REAL;
ALTER TABLE "garden_activities" ADD COLUMN "lunarPhase" TEXT;

CREATE INDEX IF NOT EXISTS "real_gardens_province_kind_idx" ON "real_gardens"("province", "kind");
CREATE INDEX IF NOT EXISTS "community_resources_communityId_category_idx" ON "community_resources"("communityId", "category");
