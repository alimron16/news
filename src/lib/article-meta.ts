export type ArticleCategoryValue =
  | "UMUM"
  | "POLITIK"
  | "OLAHRAGA"
  | "TEKNOLOGI"
  | "BUDAYA"
  | "SAINS";

export type ArticlePlacementValue = "HERO_MAIN" | "HERO_SIDE" | "FEED";

export const ARTICLE_CATEGORIES: ReadonlyArray<{
  value: ArticleCategoryValue;
  label: string;
  tagBg: string;
  accentHex: string;
}> = [
  { value: "POLITIK", label: "Politik", tagBg: "bg-[#FF85B3]", accentHex: "#FF85B3" },
  { value: "OLAHRAGA", label: "Olahraga", tagBg: "bg-[#B8F227]", accentHex: "#B8F227" },
  { value: "TEKNOLOGI", label: "Teknologi", tagBg: "bg-[#2CEAA3]", accentHex: "#2CEAA3" },
  { value: "BUDAYA", label: "Budaya", tagBg: "bg-[#FFC837]", accentHex: "#FFC837" },
  { value: "SAINS", label: "Sains", tagBg: "bg-[#B89CFF]", accentHex: "#B89CFF" },
  { value: "UMUM", label: "Umum", tagBg: "bg-[#FFFDF7]", accentHex: "#FFFDF7" },
] as const;

export const ARTICLE_PLACEMENTS: ReadonlyArray<{
  value: ArticlePlacementValue;
  label: string;
  shortLabel: string;
  description: string;
  badgeBg: string;
}> = [
  {
    value: "HERO_MAIN",
    label: "Sorotan Utama (Card Besar Kiri)",
    shortLabel: "SOROTAN UTAMA",
    description: "Tampil besar di kartu utama warna amber di bagian atas beranda.",
    badgeBg: "bg-[#FFC837]",
  },
  {
    value: "HERO_SIDE",
    label: "Sorotan Samping (2 Card Kanan Hero)",
    shortLabel: "SOROTAN SAMPING",
    description: "Tampil di tumpukan 2 kartu sebelah kanan sorotan utama.",
    badgeBg: "bg-[#2CEAA3]",
  },
  {
    value: "FEED",
    label: "Grid Berita Reguler (3 Kolom)",
    shortLabel: "GRID REGULER",
    description: "Tampil di daftar berita 3 kolom bagian utama.",
    badgeBg: "bg-[#FFFDF7]",
  },
] as const;

export function getCategoryMeta(category: ArticleCategoryValue) {
  return (
    ARTICLE_CATEGORIES.find((c) => c.value === category) ??
    ARTICLE_CATEGORIES[ARTICLE_CATEGORIES.length - 1]
  );
}

export function getPlacementMeta(placement: ArticlePlacementValue) {
  return (
    ARTICLE_PLACEMENTS.find((p) => p.value === placement) ??
    ARTICLE_PLACEMENTS[ARTICLE_PLACEMENTS.length - 1]
  );
}
