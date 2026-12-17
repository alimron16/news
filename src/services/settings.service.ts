import { logAudit } from "@/lib/audit";
import type { AuthenticatedAdmin } from "@/lib/authorization";
import { siteSettingsSchema } from "@/lib/security/sanitize";
import {
  settingsRepository,
  type SiteSettingsDTO,
} from "@/repositories/settings.repository";
import { ValidationError } from "@/services/errors";

export const settingsService = {
  async updateSiteSettings(
    actor: AuthenticatedAdmin,
    input: {
      tickerEnabled: boolean;
      tickerMode: string;
      tickerText?: string;
      tickerBgColor: string;
      tickerTextColor: string;
      tickerSpeedSec: number | string;
    }
  ): Promise<SiteSettingsDTO> {
    const parsed = siteSettingsSchema.safeParse(input);
    if (!parsed.success) {
      const firstError =
        Object.values(parsed.error.flatten().fieldErrors).flat()[0] ??
        "Pengaturan running text tidak valid.";
      throw new ValidationError(firstError);
    }

    if (
      parsed.data.tickerMode === "CUSTOM" &&
      (!parsed.data.tickerText || parsed.data.tickerText.trim().length < 5)
    ) {
      throw new ValidationError(
        "Kalimat custom running text minimal 5 karakter saat mode CUSTOM aktif."
      );
    }

    const updated = await settingsRepository.upsertSiteSettings(parsed.data);

    await logAudit({
      adminId: actor.id,
      action: "SETTINGS_UPDATE",
      targetType: "SETTINGS",
      targetId: "default",
      metadata: {
        tickerEnabled: updated.tickerEnabled,
        tickerMode: updated.tickerMode,
        tickerBgColor: updated.tickerBgColor,
        tickerTextColor: updated.tickerTextColor,
        tickerSpeedSec: updated.tickerSpeedSec,
      },
    });

    return updated;
  },
};
