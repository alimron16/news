export function formatDateTimeId(
  date: Date | null | undefined,
  dateStyle: "short" | "medium" | "long" | "full" = "medium",
  timeStyle: "short" | "medium" = "short"
): string {
  if (!date) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle,
    timeStyle,
    timeZone: "Asia/Jakarta",
  }).format(date);
}

/**
 * Formats a Date into `YYYY-MM-DD` in Asia/Jakarta (WIB) timezone for date-picker filtering.
 */
export function formatDateIsoJakarta(
  date: Date | null | undefined
): string | null {
  if (!date) return null;
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Asia/Jakarta",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  const day = parts.find((p) => p.type === "day")?.value;
  if (!year || !month || !day) return null;
  return `${year}-${month}-${day}`;
}

/**
 * Builds a lowercase searchable date string covering multiple common Indonesian & numeric date formats.
 */
export function formatDateSearchTokens(date: Date | null | undefined): string {
  if (!date) return "";
  const iso = formatDateIsoJakarta(date);
  const [year, month, day] = iso ? iso.split("-") : ["", "", ""];
  const longId = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "full",
    timeZone: "Asia/Jakarta",
  }).format(date);
  const medId = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeZone: "Asia/Jakarta",
  }).format(date);

  const numericVariants =
    year && month && day
      ? `${iso} ${day}/${month}/${year} ${day}-${month}-${year}`
      : "";

  return `${longId} ${medId} ${numericVariants}`.toLowerCase();
}

export function stripHtmlTags(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}
