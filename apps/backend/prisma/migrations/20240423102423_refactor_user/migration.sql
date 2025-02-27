/*
  Warnings:

  - You are about to drop the column `nfts` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `points` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `rarestBadgeId` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `twitterId` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `twitterUsername` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `username` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `userId` on the `UserBadge` table. All the data in the column will be lost.
  - You are about to drop the column `background` on the `UserProfile` table. All the data in the column will be lost.
  - You are about to drop the column `color` on the `UserProfile` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[userProfileId,badgeId]` on the table `UserBadge` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[username]` on the table `UserProfile` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[twitterId]` on the table `UserProfile` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[twitterUsername]` on the table `UserProfile` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `userProfileId` to the `UserBadge` table without a default value. This is not possible if the table is not empty.
  - Added the required column `username` to the `UserProfile` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "User" DROP CONSTRAINT "User_rarestBadgeId_fkey";

-- DropForeignKey
ALTER TABLE "UserBadge" DROP CONSTRAINT "UserBadge_userId_fkey";

-- DropIndex
DROP INDEX "User_twitterId_key";

-- DropIndex
DROP INDEX "User_twitterUsername_key";

-- DropIndex
DROP INDEX "User_username_key";

-- DropIndex
DROP INDEX "UserBadge_userId_badgeId_key";

-- AlterTable
ALTER TABLE "User" DROP COLUMN "nfts",
DROP COLUMN "points",
DROP COLUMN "rarestBadgeId",
DROP COLUMN "twitterId",
DROP COLUMN "twitterUsername",
DROP COLUMN "username";

-- AlterTable
ALTER TABLE "UserBadge" DROP COLUMN "userId",
ADD COLUMN     "userProfileId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "UserProfile" DROP COLUMN "background",
DROP COLUMN "color",
ADD COLUMN     "points" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "rarestBadgeId" TEXT,
ADD COLUMN     "twitterId" TEXT,
ADD COLUMN     "twitterUsername" TEXT,
ADD COLUMN     "username" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "UserBadge_userProfileId_badgeId_key" ON "UserBadge"("userProfileId", "badgeId");

-- CreateIndex
CREATE UNIQUE INDEX "UserProfile_username_key" ON "UserProfile"("username");

-- CreateIndex
CREATE UNIQUE INDEX "UserProfile_twitterId_key" ON "UserProfile"("twitterId");

-- CreateIndex
CREATE UNIQUE INDEX "UserProfile_twitterUsername_key" ON "UserProfile"("twitterUsername");

-- AddForeignKey
ALTER TABLE "UserBadge" ADD CONSTRAINT "UserBadge_userProfileId_fkey" FOREIGN KEY ("userProfileId") REFERENCES "UserProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserProfile" ADD CONSTRAINT "UserProfile_rarestBadgeId_fkey" FOREIGN KEY ("rarestBadgeId") REFERENCES "Badge"("id") ON DELETE SET NULL ON UPDATE CASCADE;
