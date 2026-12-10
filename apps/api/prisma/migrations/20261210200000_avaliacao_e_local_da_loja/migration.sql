-- Avaliação (10/12/2026): os gastos do carro, texto livre que aparece na página do carro.
ALTER TABLE "Vehicle" ADD COLUMN IF NOT EXISTS "expensesNote" TEXT;

-- O local do carro é o da loja (10/12/2026): alinha os carros que ficaram com outra cidade/UF.
UPDATE "Vehicle" v
SET "city" = s."city", "state" = s."state"
FROM "Store" s
WHERE v."storeId" = s."id"
  AND s."city" <> '' AND s."state" <> ''
  AND (v."city" IS DISTINCT FROM s."city" OR v."state" IS DISTINCT FROM s."state");
