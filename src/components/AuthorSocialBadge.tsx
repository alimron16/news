import { SocialIcon } from "@/components/SocialIcon";
import {
  buildSocialProfileUrl,
  getSocialPlatformMeta,
  type SocialPlatformValue,
} from "@/lib/social";

interface AuthorSocialBadgeProps {
  platform: SocialPlatformValue | null | undefined;
  handle: string | null | undefined;
  compact?: boolean;
}

export function AuthorSocialBadge({
  platform,
  handle,
  compact = false,
}: AuthorSocialBadgeProps) {
  if (!platform || !handle) return null;
  const url = buildSocialProfileUrl(platform, handle);
  if (!url) return null;

  const meta = getSocialPlatformMeta(platform);

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      title={`${meta.label}: @${handle}`}
      className={`font-mono-nb inline-flex items-center gap-1.5 rounded-full border-2 border-[#121212] font-bold text-[#121212] transition-transform hover:-translate-y-0.5 ${meta.badgeBg} ${
        compact ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs"
      }`}
    >
      <SocialIcon
        platform={platform}
        className={compact ? "h-3 w-3 shrink-0" : "h-3.5 w-3.5 shrink-0"}
      />
      <span className="max-w-[130px] truncate">@{handle}</span>
      <span aria-hidden="true">↗</span>
    </a>
  );
}
