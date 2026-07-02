-- CreateTable
CREATE TABLE "FipeCache" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "referenceCode" INTEGER NOT NULL,
    "payload" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FipeCache_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FipeCache_key_idx" ON "FipeCache"("key");

-- CreateIndex
CREATE UNIQUE INDEX "FipeCache_key_referenceCode_key" ON "FipeCache"("key", "referenceCode");
