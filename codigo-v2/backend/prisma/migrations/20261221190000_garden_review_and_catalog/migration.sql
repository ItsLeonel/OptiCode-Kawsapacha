-- Existing gardens have no independent MSP decision. Preserve their communities and plants.
ALTER TABLE "real_gardens" ADD COLUMN "reviewStatus" TEXT NOT NULL DEFAULT 'PENDING';
ALTER TABLE "real_gardens" ADD COLUMN "reviewedById" TEXT;
ALTER TABLE "real_gardens" ADD COLUMN "reviewReason" TEXT;
ALTER TABLE "real_gardens" ADD COLUMN "reviewedAt" DATETIME;
CREATE INDEX "real_gardens_reviewStatus_idx" ON "real_gardens"("reviewStatus");

-- Never delete a species referenced by historical plantings.
ALTER TABLE "medicinal_catalog" ADD COLUMN "retiredAt" DATETIME;
ALTER TABLE "medicinal_catalog" ADD COLUMN "managedAt" DATETIME;
CREATE INDEX "medicinal_catalog_retiredAt_idx" ON "medicinal_catalog"("retiredAt");
