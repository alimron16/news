"use server";

import { revalidatePath } from "next/cache";
import { AuthorizationError, requirePermission } from "@/lib/authorization";
import { AppError } from "@/services/errors";
import { settingsService } from "@/services/settings.service";

export interface SettingsActionResult {
  ok: boolean;
  message?: string;
  error?: string;
}

export async function updateSiteSettingsAction(
  formData: FormData
): Promise<SettingsActionResult> {
  try {
    const actor = await requirePermission("settings:manage");

    await settingsService.updateSiteSettings(actor, {
      tickerEnabled: formData.get("tickerEnabled") === "true",
      tickerMode: String(formData.get("tickerMode") ?? "AUTO"),
      tickerText: String(formData.get("tickerText") ?? ""),
      tickerBgColor: String(formData.get("tickerBgColor") ?? "#121212"),
      tickerTextColor: String(formData.get("tickerTextColor") ?? "#B8F227"),
      tickerSpeedSec: String(formData.get("tickerSpeedSec") ?? "28"),
    });

    revalidatePath("/", "layout");
    revalidatePath("/admin/settings");

    return {
      ok: true,
      message: "Pengaturan Running Text berhasil disimpan dan langsung aktif.",
    };
  } catch (error) {
    if (error instanceof AuthorizationError || error instanceof AppError) {
      return { ok: false, error: error.message };
    }
    console.error("Update site settings error:", error);
    return { ok: false, error: "Terjadi kesalahan pada server." };
  }
}
