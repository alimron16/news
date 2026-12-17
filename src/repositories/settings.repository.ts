import { prisma } from "@/lib/prisma";

export interface SiteSettingsDTO {
  tickerEnabled: boolean;
  tickerMode: "AUTO" | "CUSTOM";
  tickerText: string | null;
  tickerBgColor: string;
  tickerTextColor: string;
  tickerSpeedSec: number;
}

export const DEFAULT_SITE_SETTINGS: SiteSettingsDTO = {
  tickerEnabled: true,
  tickerMode: "AUTO",
  tickerText: null,
  tickerBgColor: "#121212",
  tickerTextColor: "#B8F227",
  tickerSpeedSec: 28,
};

export const settingsRepository = {
  async getSiteSettings(): Promise<SiteSettingsDTO> {
    try {
      const row = await prisma.siteSettings.findUnique({
        where: { id: "default" },
        select: {
          tickerEnabled: true,
          tickerMode: true,
          tickerText: true,
          tickerBgColor: true,
          tickerTextColor: true,
          tickerSpeedSec: true,
        },
      });

      if (!row) return DEFAULT_SITE_SETTINGS;

      return {
        tickerEnabled: row.tickerEnabled,
        tickerMode: row.tickerMode === "CUSTOM" ? "CUSTOM" : "AUTO",
        tickerText: row.tickerText,
        tickerBgColor: row.tickerBgColor,
        tickerTextColor: row.tickerTextColor,
        tickerSpeedSec: row.tickerSpeedSec,
      };
    } catch {
      // Safe fallback if table hasn't been migrated yet or DB is unavailable at build
      return DEFAULT_SITE_SETTINGS;
    }
  },

  async upsertSiteSettings(data: SiteSettingsDTO): Promise<SiteSettingsDTO> {
    const saved = await prisma.siteSettings.upsert({
      where: { id: "default" },
      update: data,
      create: {
        id: "default",
        ...data,
      },
      select: {
        tickerEnabled: true,
        tickerMode: true,
        tickerText: true,
        tickerBgColor: true,
        tickerTextColor: true,
        tickerSpeedSec: true,
      },
    });

    return {
      tickerEnabled: saved.tickerEnabled,
      tickerMode: saved.tickerMode === "CUSTOM" ? "CUSTOM" : "AUTO",
      tickerText: saved.tickerText,
      tickerBgColor: saved.tickerBgColor,
      tickerTextColor: saved.tickerTextColor,
      tickerSpeedSec: saved.tickerSpeedSec,
    };
  },
};
