-- AlterTable
ALTER TABLE "OwnedNftMint" ALTER COLUMN "streak" DROP NOT NULL,
ALTER COLUMN "neverListed" DROP NOT NULL,
ALTER COLUMN "latestSignature" DROP NOT NULL;
