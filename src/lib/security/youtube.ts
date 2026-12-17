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
