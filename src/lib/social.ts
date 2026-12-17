export type SocialPlatformValue =
  | "INSTAGRAM"
  | "TIKTOK"
  | "X"
  | "FACEBOOK"
  | "YOUTUBE"
  | "LINKEDIN"
  | "THREADS";

export const SOCIAL_PLATFORMS: ReadonlyArray<{
  value: SocialPlatformValue;
  label: string;
  badgeBg: string;
  baseUrl: string;
  prefixAt: boolean;
}> = [
  {
    value: "INSTAGRAM",
    label: "Instagram",
    badgeBg: "bg-[#FF85B3]",
    baseUrl: "https://instagram.com/",
    prefixAt: false,
  },
  {
    value: "TIKTOK",
    label: "TikTok",
    badgeBg: "bg-[#2CEAA3]",
    baseUrl: "https://tiktok.com/@",
    prefixAt: true,
  },
  {
    value: "X",
    label: "X (Twitter)",
    badgeBg: "bg-[#FFFDF7]",
    baseUrl: "https://x.com/",
    prefixAt: false,
  },
  {
    value: "FACEBOOK",
    label: "Facebook",
    badgeBg: "bg-[#B89CFF]",
    baseUrl: "https://facebook.com/",
    prefixAt: false,
  },
  {
    value: "YOUTUBE",
    label: "YouTube",
    badgeBg: "bg-[#FF5CA8]",
    baseUrl: "https://youtube.com/@",
    prefixAt: true,
  },
  {
    value: "LINKEDIN",
    label: "LinkedIn",
    badgeBg: "bg-[#2CEAA3]",
    baseUrl: "https://linkedin.com/in/",
    prefixAt: false,
  },
  {
    value: "THREADS",
    label: "Threads",
    badgeBg: "bg-[#FFC837]",
    baseUrl: "https://threads.net/@",
    prefixAt: true,
  },
] as const;

const SAFE_HANDLE_REGEX = /^[A-Za-z0-9._-]{1,60}$/;

/**
 * Strips leading `@` or pasted social profile URL prefixes to extract a clean username.
 */
export function normalizeSocialHandle(
  raw: string | null | undefined
): string | null {
  if (!raw) return null;
  let cleaned = raw.trim();
  if (!cleaned) return null;

  // If user pasted a full profile URL, extract the last path segment
  if (/^https?:\/\//i.test(cleaned)) {
    try {
      const parsed = new URL(cleaned);
      const parts = parsed.pathname.split("/").filter(Boolean);
      cleaned = parts[parts.length - 1] ?? "";
    } catch {
      return null;
    }
  }

  cleaned = cleaned.replace(/^@+/, "").trim();
  if (!cleaned || !SAFE_HANDLE_REGEX.test(cleaned)) {
    return null;
  }

  return cleaned;
}

export function getSocialPlatformMeta(platform: SocialPlatformValue) {
  return (
    SOCIAL_PLATFORMS.find((p) => p.value === platform) ?? SOCIAL_PLATFORMS[0]
  );
}

/**
 * Builds a strictly safe direct profile URL for the given platform and handle.
 */
export function buildSocialProfileUrl(
  platform: SocialPlatformValue | null | undefined,
  handle: string | null | undefined
): string | null {
  if (!platform) return null;
  const cleanHandle = normalizeSocialHandle(handle);
  if (!cleanHandle) return null;

  const meta = getSocialPlatformMeta(platform);
  return `${meta.baseUrl}${encodeURIComponent(cleanHandle)}`;
}
