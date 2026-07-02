-- Baseline das mudancas aplicadas via db push (sem migration na epoca):
-- aprovacao de venda (enum + Store.sellingStatus), refresh token
-- (Session.refreshTokenHash/refreshExpiresAt) e User.subscriptionExpiresAt.
-- Idempotente de proposito: no-op onde ja aplicado (local/prod via push).

DO $$ BEGIN
  CREATE TYPE "StoreSellingStatus" AS ENUM ('NONE', 'PENDING', 'APPROVED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "Session" ADD COLUMN IF NOT EXISTS "refreshExpiresAt" TIMESTAMP(3);
ALTER TABLE "Session" ADD COLUMN IF NOT EXISTS "refreshTokenHash" TEXT;

ALTER TABLE "Store" ADD COLUMN IF NOT EXISTS "sellingStatus" "StoreSellingStatus" NOT NULL DEFAULT 'NONE';

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "subscriptionExpiresAt" TIMESTAMP(3);
