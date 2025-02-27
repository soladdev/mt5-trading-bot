/*
  Warnings:

  - A unique constraint covering the columns `[mint]` on the table `OwnedNftMint` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "OwnedNftMint_mint_key" ON "OwnedNftMint"("mint");
