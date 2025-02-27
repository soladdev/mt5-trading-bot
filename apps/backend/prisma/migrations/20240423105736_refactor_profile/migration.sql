/*
  Warnings:

  - Added the required column `background` to the `UserProfile` table without a default value. This is not possible if the table is not empty.
  - Added the required column `color` to the `UserProfile` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "UserProfile" ADD COLUMN     "background" TEXT NOT NULL,
ADD COLUMN     "color" TEXT NOT NULL;
