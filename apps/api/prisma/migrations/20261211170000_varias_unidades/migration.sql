-- Várias unidades (11/12/2026): o gestor e o dono podem estar em mais de uma unidade.
CREATE TYPE "StoreMemberStatus" AS ENUM ('PENDING', 'ACTIVE');

CREATE TABLE "StoreMember" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "role" "UserRole" NOT NULL,
    "status" "StoreMemberStatus" NOT NULL DEFAULT 'ACTIVE',
    "invitedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    CONSTRAINT "StoreMember_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "StoreMember_userId_storeId_key" ON "StoreMember"("userId", "storeId");
CREATE INDEX "StoreMember_storeId_idx" ON "StoreMember"("storeId");
CREATE INDEX "StoreMember_deletedAt_idx" ON "StoreMember"("deletedAt");

ALTER TABLE "StoreMember" ADD CONSTRAINT "StoreMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StoreMember" ADD CONSTRAINT "StoreMember_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- como as outras tabelas: o acesso é só pela API
ALTER TABLE "StoreMember" ENABLE ROW LEVEL SECURITY;

-- a unidade escolhida em cada aparelho e a unidade de cada convite da equipe
ALTER TABLE "Session" ADD COLUMN "storeId" TEXT;
ALTER TABLE "EmployeeInvite" ADD COLUMN "storeId" TEXT;

-- quem já está numa loja vira um vínculo (convite não aceito = PENDING)
INSERT INTO "StoreMember" ("id", "userId", "storeId", "role", "status", "invitedById", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, u."id", u."storeId", u."role",
       CASE WHEN u."status" = 'PENDING_ACTIVATION' THEN 'PENDING'::"StoreMemberStatus" ELSE 'ACTIVE'::"StoreMemberStatus" END,
       u."invitedById", u."createdAt", now()
FROM "User" u
WHERE u."storeId" IS NOT NULL
  AND u."deletedAt" IS NULL
  AND u."role" IN ('lojista', 'gestor', 'funcionario')
ON CONFLICT ("userId", "storeId") DO NOTHING;
