-- CreateEnum
CREATE TYPE "AdSlot" AS ENUM ('HERO_AD_1', 'HERO_AD_2');

-- CreateEnum
CREATE TYPE "AdType" AS ENUM ('IMAGE', 'SCRIPT');

-- CreateTable
CREATE TABLE "AdBanner" (
    "id" TEXT NOT NULL,
    "slot" "AdSlot" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "type" "AdType" NOT NULL DEFAULT 'IMAGE',
    "title" TEXT NOT NULL,
    "imageUrl" TEXT,
    "targetUrl" TEXT,
    "scriptCode" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdBanner_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AdBanner_slot_key" ON "AdBanner"("slot");
