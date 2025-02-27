/*
  Warnings:

  - You are about to drop the column `ownedNftsMints` on the `UserProfile` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "UserProfile" DROP COLUMN "ownedNftsMints";

-- CreateTable
CREATE TABLE "OwnedNftMint" (
    "id" TEXT NOT NULL,
    "mint" TEXT NOT NULL,
    "streak" TIMESTAMP(3) NOT NULL,
    "neverListed" BOOLEAN NOT NULL,
    "latestSignature" TEXT NOT NULL,
    "userProfileId" TEXT NOT NULL,

    CONSTRAINT "OwnedNftMint_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "OwnedNftMint" ADD CONSTRAINT "OwnedNftMint_userProfileId_fkey" FOREIGN KEY ("userProfileId") REFERENCES "UserProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
