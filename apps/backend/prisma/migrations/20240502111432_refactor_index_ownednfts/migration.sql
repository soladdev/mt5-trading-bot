/*
  Warnings:

  - A unique constraint covering the columns `[mint,userProfileId]` on the table `OwnedNftMint` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "OwnedNftMint_mint_key";

-- CreateIndex
CREATE UNIQUE INDEX "OwnedNftMint_mint_userProfileId_key" ON "OwnedNftMint"("mint", "userProfileId");
