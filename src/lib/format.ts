export function formatDateTimeId(
  date: Date | null | undefined,
  dateStyle: "short" | "medium" | "long" | "full" = "medium",
  timeStyle: "short" | "medium" = "short"
): string {
  if (!date) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle,
    timeStyle,
  }).format(date);
}

export function stripHtmlTags(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}
