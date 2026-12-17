"use server";

import { revalidatePath } from "next/cache";
import { AuthorizationError, requirePermission } from "@/lib/authorization";
import { adService } from "@/services/ad.service";
import { AppError } from "@/services/errors";

export interface AdActionResult {
  ok: boolean;
  message?: string;
  error?: string;
}

export async function saveAdSlotAction(
  formData: FormData
): Promise<AdActionResult> {
  try {
    const actor = await requirePermission("ads:manage");
    const imageEntry = formData.get("imageFile");

    await adService.saveAdSlot(actor, {
      slot: String(formData.get("slot") ?? ""),
      isActive: formData.get("isActive") === "true",
      type: String(formData.get("type") ?? "IMAGE"),
      title: String(formData.get("title") ?? ""),
      targetUrl: String(formData.get("targetUrl") ?? ""),
      scriptCode: String(formData.get("scriptCode") ?? ""),
      imageFile: imageEntry instanceof File ? imageEntry : null,
      removeImage: formData.get("removeImage") === "true",
    });

    revalidatePath("/");
    revalidatePath("/admin/ads");

    return {
      ok: true,
      message: "Pengaturan slot iklan berhasil disimpan.",
    };
  } catch (error) {
    if (error instanceof AuthorizationError || error instanceof AppError) {
      return { ok: false, error: error.message };
    }
    console.error("Save ad slot error:", error);
    return { ok: false, error: "Terjadi kesalahan pada server." };
  }
}
