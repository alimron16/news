import type { SocialPlatformValue } from "@/lib/social";

interface SocialIconProps {
  platform: SocialPlatformValue;
  className?: string;
}

export function SocialIcon({
  platform,
  className = "h-3.5 w-3.5 shrink-0",
}: SocialIconProps) {
  switch (platform) {
    case "INSTAGRAM":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={className} aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "TIKTOK":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M16.5 3h-2.8v11.1a2.7 2.7 0 1 1-2-2.6V8.6a5.5 5.5 0 1 0 4.8 5.5V8.3a7.2 7.2 0 0 0 4.2 1.3V6.8A4.3 4.3 0 0 1 16.5 3Z" />
        </svg>
      );
    case "X":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M18.2 2h3.3l-7.2 8.2L22.8 22h-6.6l-5.2-6.8L5 22H1.7l7.7-8.8L1.2 2H8l4.7 6.2L18.2 2Zm-1.2 18h1.8L7 3.9H5.1L17 20Z" />
        </svg>
      );
    case "FACEBOOK":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v7h4v-7h3l1-4h-4V8.5c0-.3.2-.5.5-.5Z" />
        </svg>
      );
    case "YOUTUBE":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M21.6 7.2a2.9 2.9 0 0 0-2-2C17.8 4.7 12 4.7 12 4.7s-5.8 0-7.6.5a2.9 2.9 0 0 0-2 2C2 9 2 12 2 12s0 3 .4 4.8a2.9 2.9 0 0 0 2 2c1.8.5 7.6.5 7.6.5s5.8 0 7.6-.5a2.9 2.9 0 0 0 2-2c.4-1.8.4-4.8.4-4.8s0-3-.4-4.8ZM10 15.2V8.8l5.3 3.2-5.3 3.2Z" />
        </svg>
      );
    case "LINKEDIN":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M6.5 8.5v11H3v-11h3.5ZM4.8 3.5a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm15.7 16H17v-5.8c0-1.4-.5-2.3-1.8-2.3-1 0-1.6.7-1.9 1.3-.1.3-.1.6-.1 1v5.8H9.7s.1-9.4 0-11h3.5v1.6c.5-.7 1.3-1.8 3.2-1.8 2.3 0 4.1 1.5 4.1 4.8v6.4Z" />
        </svg>
      );
    case "THREADS":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={className} aria-hidden="true">
          <path d="M19 12a7 7 0 1 1-2.5-5.4" strokeLinecap="round" />
          <path d="M15.5 11.5c0-2-1.4-3.3-3.4-3.3-1.6 0-2.8.8-3.1 2" strokeLinecap="round" />
          <path d="M15.5 11.5c0 2.7-1.4 4.3-3.5 4.3-1.6 0-2.7-.9-2.7-2.2 0-1.5 1.3-2.3 3.3-2.3 1.2 0 2.2.2 2.9.6" strokeLinecap="round" />
        </svg>
      );
  }
}
