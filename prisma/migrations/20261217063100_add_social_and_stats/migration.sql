-- CreateEnum
CREATE TYPE "SocialPlatform" AS ENUM ('INSTAGRAM', 'TIKTOK', 'X', 'FACEBOOK', 'YOUTUBE', 'LINKEDIN', 'THREADS');

-- AlterTable
ALTER TABLE "Article"
ALTER COLUMN "senderEmail" DROP NOT NULL,
ADD COLUMN "senderSocialPlatform" "SocialPlatform",
ADD COLUMN "senderSocialHandle" TEXT,
ADD COLUMN "viewCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "shareCount" INTEGER NOT NULL DEFAULT 0;
