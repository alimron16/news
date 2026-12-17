const ALLOWED_YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "youtu.be",
  "www.youtube-nocookie.com",
  "youtube-nocookie.com",
]);

const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

/**
 * Strictly parses a YouTube URL and extracts its 11-character video ID.
 * Rejects non-HTTP(S) schemes, non-YouTube domains, and malformed video IDs.
 */
export function extractYouTubeVideoId(
  rawUrl: string | null | undefined
): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_YOUTUBE_HOSTS.has(host)) {
    return null;
  }

  let candidateId: string | null = null;

  if (host === "youtu.be") {
    candidateId = parsed.pathname.split("/").filter(Boolean)[0] ?? null;
  } else if (parsed.pathname === "/watch") {
    candidateId = parsed.searchParams.get("v");
  } else if (
    parsed.pathname.startsWith("/embed/") ||
    parsed.pathname.startsWith("/shorts/") ||
    parsed.pathname.startsWith("/live/")
  ) {
    candidateId = parsed.pathname.split("/").filter(Boolean)[1] ?? null;
  }

  if (!candidateId || !YOUTUBE_ID_REGEX.test(candidateId)) {
    return null;
  }

  return candidateId;
}

/**
 * Normalizes any valid YouTube URL to a canonical watch URL for DB storage.
 */
export function normalizeYouTubeUrl(
  rawUrl: string | null | undefined
): string | null {
  const videoId = extractYouTubeVideoId(rawUrl);
  if (!videoId) return null;
  return `https://www.youtube.com/watch?v=${videoId}`;
}

/**
 * Builds a privacy-enhanced YouTube embed URL from a validated YouTube URL.
 */
export function getYouTubeEmbedUrl(
  rawUrl: string | null | undefined
): string | null {
  const videoId = extractYouTubeVideoId(rawUrl);
  if (!videoId) return null;
  return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`;
}

export interface YouTubeChannelInfo {
  channelName: string;
  channelUrl: string | null;
}

/**
 * Validates that a channel URL returned by oEmbed strictly points to an official YouTube HTTPS origin.
 */
export function sanitizeYouTubeChannelUrl(
  rawUrl: string | null | undefined
): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return null;
    if (!ALLOWED_YOUTUBE_HOSTS.has(parsed.hostname.toLowerCase())) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function parseYouTubeOEmbedResponse(
  payload: unknown
): YouTubeChannelInfo | null {
  if (!payload || typeof payload !== "object") return null;
  const record = payload as Record<string, unknown>;
  const rawName =
    typeof record.author_name === "string" ? record.author_name.trim() : "";
  if (!rawName) return null;

  const channelName = rawName.slice(0, 120);
  const channelUrl =
    typeof record.author_url === "string"
      ? sanitizeYouTubeChannelUrl(record.author_url)
      : null;

  return { channelName, channelUrl };
}

/**
 * Fetches channel owner metadata via YouTube's official oEmbed endpoint.
 * SSRF-safe: only calls the hardcoded `https://www.youtube.com/oembed` endpoint
 * with a strictly validated 11-character video ID.
 */
export async function fetchYouTubeChannelInfo(
  rawUrl: string | null | undefined
): Promise<YouTubeChannelInfo | null> {
  const videoId = extractYouTubeVideoId(rawUrl);
  if (!videoId) return null;

  const canonicalWatchUrl = `https://www.youtube.com/watch?v=${videoId}`;
  const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(
    canonicalWatchUrl
  )}&format=json`;

  try {
    const response = await fetch(oembedUrl, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(2500),
      next: { revalidate: 86400 },
    });

    if (!response.ok) return null;
    const data: unknown = await response.json();
    return parseYouTubeOEmbedResponse(data);
  } catch {
    return null;
  }
}
