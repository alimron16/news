import type { AdSlot, AdType } from "@prisma/client";
import { logAudit } from "@/lib/audit";
import type { AuthenticatedAdmin } from "@/lib/authorization";
import { adBannerSchema, validateImageFile } from "@/lib/security/sanitize";
import { getStorageProvider } from "@/lib/storage";
import { adRepository, type AdBannerDTO } from "@/repositories/ad.repository";
import { ValidationError } from "@/services/errors";

export const adService = {
  async saveAdSlot(
    actor: AuthenticatedAdmin,
    input: {
      slot: string;
      isActive: boolean;
      type: string;
      title: string;
      targetUrl?: string;
      scriptCode?: string;
      imageFile?: File | null;
      removeImage?: boolean;
    }
  ): Promise<AdBannerDTO> {
    const parsed = adBannerSchema.safeParse({
      slot: input.slot,
      isActive: input.isActive,
      type: input.type,
      title: input.title,
      targetUrl: input.targetUrl,
      scriptCode: input.scriptCode,
    });

    if (!parsed.success) {
      const firstError =
        Object.values(parsed.error.flatten().fieldErrors).flat()[0] ??
        "Data slot iklan tidak valid.";
      throw new ValidationError(firstError);
    }

    const slot = parsed.data.slot as AdSlot;
    const type = parsed.data.type as AdType;
    const existing = await adRepository.findBySlot(slot);

    const storage = getStorageProvider();
    let newImageUrl: string | null = null;

    if (input.imageFile && input.imageFile.size > 0) {
      const validated = await validateImageFile(input.imageFile);
      if (!validated.ok) {
        throw new ValidationError(validated.error);
      }
      const saved = await storage.saveImage(validated.data);
      newImageUrl = saved.url;
    }

    const finalImageUrl = newImageUrl
      ? newImageUrl
      : input.removeImage
        ? null
        : (existing?.imageUrl ?? null);

    // Enforce completeness when activating an ad slot
    if (parsed.data.isActive) {
      if (type === "IMAGE" && !finalImageUrl) {
        await storage.deleteImage(newImageUrl);
        throw new ValidationError(
          "Upload banner gambar terlebih dahulu sebelum mengaktifkan iklan tipe IMAGE."
        );
      }
      if (type === "SCRIPT" && !parsed.data.scriptCode) {
        await storage.deleteImage(newImageUrl);
        throw new ValidationError(
          "Isi kode script iklan terlebih dahulu sebelum mengaktifkan iklan tipe SCRIPT."
        );
      }
    }

    try {
      const saved = await adRepository.upsertBySlot(slot, {
        isActive: parsed.data.isActive,
        type,
        title: parsed.data.title,
        imageUrl: finalImageUrl,
        targetUrl: parsed.data.targetUrl,
        scriptCode: parsed.data.scriptCode,
      });

      // Clean up old replaced or removed banner image
      if ((newImageUrl || input.removeImage) && existing?.imageUrl) {
        await storage.deleteImage(existing.imageUrl);
      }

      await logAudit({
        adminId: actor.id,
        action: "AD_UPDATE",
        targetType: "AD",
        targetId: saved.id,
        metadata: {
          slot: saved.slot,
          isActive: saved.isActive,
          type: saved.type,
          title: saved.title,
          hasImage: Boolean(saved.imageUrl),
          hasScript: Boolean(saved.scriptCode),
        },
      });

      return saved;
    } catch (error) {
      await storage.deleteImage(newImageUrl);
      throw error;
    }
  },
};
