-- AlterTable
ALTER TABLE "Session" ADD COLUMN     "prevRefreshTokenHash" TEXT,
ADD COLUMN     "refreshRotatedAt" TIMESTAMP(3),
ADD COLUMN     "reuseDetectedAt" TIMESTAMP(3);
