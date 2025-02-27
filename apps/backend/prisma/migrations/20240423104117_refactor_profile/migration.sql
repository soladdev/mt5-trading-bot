-- AlterTable
ALTER TABLE "UserBadgeCondition" ALTER COLUMN "nftMints" SET DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "UserProfile" ALTER COLUMN "diplayedNftsMints" SET DEFAULT ARRAY[]::TEXT[],
ALTER COLUMN "ownedNftsMints" SET DEFAULT ARRAY[]::TEXT[];
