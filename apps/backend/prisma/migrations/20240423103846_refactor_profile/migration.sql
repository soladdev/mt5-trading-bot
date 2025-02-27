/*
  Warnings:

  - You are about to drop the column `diplayednfts` on the `UserProfile` table. All the data in the column will be lost.
  - You are about to drop the column `ownednfts` on the `UserProfile` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "UserProfile" DROP COLUMN "diplayednfts",
DROP COLUMN "ownednfts",
ADD COLUMN     "diplayedNftsMints" TEXT[],
ADD COLUMN     "ownedNftsMints" TEXT[];
