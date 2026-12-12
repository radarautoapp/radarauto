-- Ajustes de 12/12/2026: dois campos na ficha do carro e a ordem de Meus veículos.
ALTER TABLE "Vehicle" ADD COLUMN "singleOwner" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Vehicle" ADD COLUMN "dealerServiceKm" INTEGER;

-- quando o carro voltou pro topo da lista da loja (criar, ativar, tirar da pausa, aprovar, salvar no ar)
ALTER TABLE "Listing" ADD COLUMN "bumpedAt" TIMESTAMP(3);

-- os anúncios que já existem começam pela última vez que foram pro ar (ou pela criação)
UPDATE "Listing" l
SET "bumpedAt" = COALESCE(l."publishedAt", v."createdAt")
FROM "Vehicle" v
WHERE v."id" = l."vehicleId" AND l."bumpedAt" IS NULL;
