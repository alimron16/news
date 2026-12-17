-- CreateEnum
CREATE TYPE "ArticleCategory" AS ENUM ('UMUM', 'POLITIK', 'OLAHRAGA', 'TEKNOLOGI', 'BUDAYA', 'SAINS');

-- CreateEnum
CREATE TYPE "ArticlePlacement" AS ENUM ('HERO_MAIN', 'HERO_SIDE', 'FEED');

-- AlterTable
ALTER TABLE "Article" ADD COLUMN     "category" "ArticleCategory" NOT NULL DEFAULT 'UMUM',
ADD COLUMN     "placement" "ArticlePlacement" NOT NULL DEFAULT 'FEED';

-- CreateIndex
CREATE INDEX "Article_status_placement_publishedAt_idx" ON "Article"("status", "placement", "publishedAt");

-- CreateIndex
CREATE INDEX "Article_status_category_publishedAt_idx" ON "Article"("status", "category", "publishedAt");
