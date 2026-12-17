export type UiIconName =
  | "search"
  | "eye"
  | "share"
  | "external"
  | "whatsapp"
  | "link"
  | "smartphone"
  | "image"
  | "loader"
  | "zap"
  | "star"
  | "play"
  | "menu"
  | "close"
  | "plus"
  | "check"
  | "alert"
  | "edit"
  | "chevronDown"
  | "code";

interface UiIconProps {
  name: UiIconName;
  className?: string;
}

export function UiIcon({ name, className = "h-4 w-4" }: UiIconProps) {
  const baseProps = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2.3,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
    className: `inline-block shrink-0 ${className}`,
  };

  switch (name) {
    case "search":
      return (
        <svg {...baseProps}>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
      );
    case "eye":
      return (
        <svg {...baseProps}>
          <path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case "share":
      return (
        <svg {...baseProps}>
          <circle cx="18" cy="5" r="2.5" />
          <circle cx="6" cy="12" r="2.5" />
          <circle cx="18" cy="19" r="2.5" />
          <path d="m8.2 13.3 7.6 4.4" />
          <path d="m15.8 6.3-7.6 4.4" />
        </svg>
      );
    case "external":
      return (
        <svg {...baseProps}>
          <path d="M15 3h6v6" />
          <path d="M10 14 21 3" />
          <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
        </svg>
      );
    case "whatsapp":
      return (
        <svg {...baseProps}>
          <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21Z" />
          <path d="M9.5 9.5c.3 1.4 1.6 3.1 3.2 4 .5.3 1 .4 1.4.2l1-.6c.3-.2.7-.1.9.2l.8 1.2c.2.3.1.8-.2 1-.9.7-2.2.8-3.4.3-2.3-.9-4.5-3.1-5.4-5.4-.5-1.2-.4-2.5.3-3.4.2-.3.7-.4 1-.2l1.2.8c.3.2.4.6.2.9l-.6 1c-.2.3-.2.7-.4 1Z" />
        </svg>
      );
    case "link":
      return (
        <svg {...baseProps}>
          <path d="M10 13a5 5 0 0 0 7.07 0l2.83-2.83a5 5 0 0 0-7.07-7.07L11.2 4.7" />
          <path d="M14 11a5 5 0 0 0-7.07 0L4.1 13.83a5 5 0 0 0 7.07 7.07l1.6-1.6" />
        </svg>
      );
    case "smartphone":
      return (
        <svg {...baseProps}>
          <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
          <path d="M10.5 18h3" />
        </svg>
      );
    case "image":
      return (
        <svg {...baseProps}>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <circle cx="9" cy="10" r="1.5" />
          <path d="m21 16-5-5-7 7" />
        </svg>
      );
    case "loader":
      return (
        <svg
          {...baseProps}
          className={`inline-block shrink-0 animate-spin ${className}`}
        >
          <path d="M21 12a9 9 0 1 1-6.22-8.56" />
        </svg>
      );
    case "zap":
      return (
        <svg {...baseProps} fill="currentColor">
          <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
        </svg>
      );
    case "star":
      return (
        <svg {...baseProps} fill="currentColor">
          <path d="m12 2.5 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.5Z" />
        </svg>
      );
    case "play":
      return (
        <svg {...baseProps} fill="currentColor">
          <polygon points="6,4 20,12 6,20" />
        </svg>
      );
    case "menu":
      return (
        <svg {...baseProps}>
          <path d="M4 6h16" />
          <path d="M4 12h16" />
          <path d="M4 18h16" />
        </svg>
      );
    case "close":
      return (
        <svg {...baseProps}>
          <path d="M18 6 6 18" />
          <path d="m6 6 12 12" />
        </svg>
      );
    case "plus":
      return (
        <svg {...baseProps}>
          <path d="M12 5v14" />
          <path d="M5 12h14" />
        </svg>
      );
    case "check":
      return (
        <svg {...baseProps}>
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
      );
    case "alert":
      return (
        <svg {...baseProps}>
          <path d="M10.3 3.9 2.6 17.3A2 2 0 0 0 4.3 20h15.4a2 2 0 0 0 1.7-2.7L13.7 3.9a2 2 0 0 0-3.4 0Z" />
          <path d="M12 9v4" />
          <path d="M12 16.5h.01" />
        </svg>
      );
    case "edit":
      return (
        <svg {...baseProps}>
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
        </svg>
      );
    case "chevronDown":
      return (
        <svg {...baseProps}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      );
    case "code":
      return (
        <svg {...baseProps}>
          <path d="m16 18 6-6-6-6" />
          <path d="m8 6-6 6 6 6" />
        </svg>
      );
  }
}
