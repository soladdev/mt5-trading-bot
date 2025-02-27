/*
  Warnings:

  - You are about to drop the column `hadChangedUsername` on the `UserProfile` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "UserProfile" DROP COLUMN "hadChangedUsername",
ADD COLUMN     "changedUsername" BOOLEAN NOT NULL DEFAULT false;
