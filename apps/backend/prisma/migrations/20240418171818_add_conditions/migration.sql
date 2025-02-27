/*
  Warnings:

  - You are about to drop the column `criteria` on the `Badge` table. All the data in the column will be lost.
  - You are about to drop the column `points` on the `Badge` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Badge" DROP COLUMN "criteria",
DROP COLUMN "points";

-- CreateTable
CREATE TABLE "Condition" (
    "id" TEXT NOT NULL,
    "badgeId" TEXT NOT NULL,
    "description" TEXT,
    "points" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Condition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserBadgeCondition" (
    "id" TEXT NOT NULL,
    "userBadgeId" TEXT NOT NULL,
    "conditionId" TEXT NOT NULL,
    "nftMints" TEXT[],
    "totalPoints" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserBadgeCondition_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UserBadgeCondition_userBadgeId_conditionId_key" ON "UserBadgeCondition"("userBadgeId", "conditionId");

-- AddForeignKey
ALTER TABLE "Condition" ADD CONSTRAINT "Condition_badgeId_fkey" FOREIGN KEY ("badgeId") REFERENCES "Badge"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserBadgeCondition" ADD CONSTRAINT "UserBadgeCondition_userBadgeId_fkey" FOREIGN KEY ("userBadgeId") REFERENCES "UserBadge"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserBadgeCondition" ADD CONSTRAINT "UserBadgeCondition_conditionId_fkey" FOREIGN KEY ("conditionId") REFERENCES "Condition"("id") ON DELETE CASCADE ON UPDATE CASCADE;
