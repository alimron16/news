import type { AdSlot, AdType } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface AdBannerDTO {
  id: string;
  slot: AdSlot;
  isActive: boolean;
  type: AdType;
  title: string;
  imageUrl: string | null;
  targetUrl: string | null;
  scriptCode: string | null;
}

export const adRepository = {
  async listAll(): Promise<AdBannerDTO[]> {
    try {
      return await prisma.adBanner.findMany({
        orderBy: { slot: "asc" },
        select: {
          id: true,
          slot: true,
          isActive: true,
          type: true,
          title: true,
          imageUrl: true,
          targetUrl: true,
          scriptCode: true,
        },
      });
    } catch {
      return [];
    }
  },

  async findActiveAds(): Promise<AdBannerDTO[]> {
    try {
      return await prisma.adBanner.findMany({
        where: { isActive: true },
        orderBy: { slot: "asc" },
        select: {
          id: true,
          slot: true,
          isActive: true,
          type: true,
          title: true,
          imageUrl: true,
          targetUrl: true,
          scriptCode: true,
        },
      });
    } catch {
      return [];
    }
  },

  async findBySlot(slot: AdSlot): Promise<AdBannerDTO | null> {
    return prisma.adBanner.findUnique({
      where: { slot },
      select: {
        id: true,
        slot: true,
        isActive: true,
        type: true,
        title: true,
        imageUrl: true,
        targetUrl: true,
        scriptCode: true,
      },
    });
  },

  async upsertBySlot(
    slot: AdSlot,
    data: {
      isActive: boolean;
      type: AdType;
      title: string;
      imageUrl: string | null;
      targetUrl: string | null;
      scriptCode: string | null;
    }
  ): Promise<AdBannerDTO> {
    return prisma.adBanner.upsert({
      where: { slot },
      update: data,
      create: {
        slot,
        ...data,
      },
      select: {
        id: true,
        slot: true,
        isActive: true,
        type: true,
        title: true,
        imageUrl: true,
        targetUrl: true,
        scriptCode: true,
      },
    });
  },
};
