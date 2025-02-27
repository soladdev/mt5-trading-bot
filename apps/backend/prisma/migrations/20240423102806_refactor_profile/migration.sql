/*
  Warnings:

  - You are about to drop the column `nfts` on the `UserProfile` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "UserProfile" DROP COLUMN "nfts",
ADD COLUMN     "diplayednfts" TEXT[],
ADD COLUMN     "ownednfts" TEXT[];
