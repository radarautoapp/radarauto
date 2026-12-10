-- Preço do cliente (o que o dono do carro pede), separado do preço de venda ("price", o que o comprador vê).
-- Fica opcional no banco: a API exige no cadastro, e a versão anterior da API segue gravando enquanto publica.
ALTER TABLE "Vehicle" ADD COLUMN "clientPrice" INTEGER;

-- Até hoje havia um preço só: ele vale pros dois.
UPDATE "Vehicle" SET "clientPrice" = "price";
