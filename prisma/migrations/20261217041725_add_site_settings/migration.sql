-- CreateTable
CREATE TABLE "SiteSettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "tickerEnabled" BOOLEAN NOT NULL DEFAULT true,
    "tickerMode" TEXT NOT NULL DEFAULT 'AUTO',
    "tickerText" TEXT,
    "tickerBgColor" TEXT NOT NULL DEFAULT '#121212',
    "tickerTextColor" TEXT NOT NULL DEFAULT '#B8F227',
    "tickerSpeedSec" INTEGER NOT NULL DEFAULT 28,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteSettings_pkey" PRIMARY KEY ("id")
);
