export type ShareCardFormat = "STORY" | "FEED";

export interface ShareCardInput {
  title: string;
  excerpt?: string;
  categoryLabel: string;
  categoryAccentHex?: string;
  senderName: string;
  publishedAtLabel: string;
  coverImageUrl?: string | null;
  articleUrl: string;
  format: ShareCardFormat;
}

const FORMAT_DIMENSIONS: Record<
  ShareCardFormat,
  { width: number; height: number }
> = {
  STORY: { width: 1080, height: 1920 }, // 9:16 for IG Story & TikTok Story
  FEED: { width: 1080, height: 1350 }, // 4:5 for IG Feed & TikTok Photo Post
};

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawNeoBrutalBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  shadowOffset = 14,
  borderWidth = 7
) {
  // Hard shadow
  ctx.fillStyle = "#121212";
  drawRoundedRect(ctx, x + shadowOffset, y + shadowOffset, w, h, r);
  ctx.fill();

  // Main fill
  ctx.fillStyle = fill;
  drawRoundedRect(ctx, x, y, w, h, r);
  ctx.fill();

  // Border
  ctx.strokeStyle = "#121212";
  ctx.lineWidth = borderWidth;
  drawRoundedRect(ctx, x, y, w, h, r);
  ctx.stroke();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        if (lines.length >= maxLines) break;
      }
      current = word;
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }

  // Add ellipsis if truncated
  const consumedWords = lines.join(" ").split(/\s+/).length;
  if (consumedWords < words.length && lines.length > 0) {
    let last = lines[lines.length - 1];
    while (last.length > 3 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1).trimEnd();
    }
    lines[lines.length - 1] = `${last}…`;
  }

  return lines;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, r);
  ctx.clip();

  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let drawW = w;
  let drawH = h;
  let offsetX = x;
  let offsetY = y;

  if (imgRatio > boxRatio) {
    drawH = h;
    drawW = h * imgRatio;
    offsetX = x - (drawW - w) / 2;
  } else {
    drawW = w;
    drawH = w / imgRatio;
    offsetY = y - (drawH - h) / 2;
  }

  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  ctx.restore();

  ctx.strokeStyle = "#121212";
  ctx.lineWidth = 6;
  drawRoundedRect(ctx, x, y, w, h, r);
  ctx.stroke();
}

function drawDottedBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
) {
  ctx.fillStyle = "#F6F1E3";
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "rgba(18, 18, 18, 0.12)";
  const step = 36;
  for (let y = 18; y < height; y += step) {
    for (let x = 18; x < width; x += step) {
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/**
 * Generates a high-resolution Neo-Brutalist PNG share card for IG/TikTok Story (9:16) or Feed (4:5).
 */
export async function generateShareCardBlob(
  input: ShareCardInput
): Promise<{ blob: Blob; dataUrl: string; filename: string }> {
  const { width, height } = FORMAT_DIMENSIONS[input.format];
  const isStory = input.format === "STORY";

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context tidak tersedia.");
  }

  // 1. Dotted paper background
  drawDottedBackground(ctx, width, height);

  // 2. Top ticker bar
  const topBarH = isStory ? 92 : 76;
  ctx.fillStyle = "#121212";
  ctx.fillRect(0, 0, width, topBarH);
  ctx.fillStyle = "#B8F227";
  ctx.font = `800 ${isStory ? 26 : 24}px "IBM Plex Mono", monospace`;
  ctx.textBaseline = "middle";
  ctx.fillText(
    "⚡ WARTA GARDU  •  INDEPENDEN · TERVERIFIKASI · ANTI-KAKU",
    54,
    topBarH / 2
  );

  // 3. Brand row
  const padX = 64;
  const brandY = topBarH + (isStory ? 64 : 46);
  ctx.fillStyle = "#121212";
  ctx.font = `900 ${isStory ? 54 : 48}px Georgia, "Times New Roman", serif`;
  ctx.textBaseline = "top";
  ctx.fillText("WARTA", padX, brandY);
  const wartaWidth = ctx.measureText("WARTA").width;

  const pillX = padX + wartaWidth + 16;
  const pillY = brandY - 6;
  const pillW = isStory ? 230 : 206;
  const pillH = isStory ? 68 : 60;
  drawNeoBrutalBox(ctx, pillX, pillY, pillW, pillH, 14, "#FF5CA8", 8, 6);
  ctx.fillStyle = "#121212";
  ctx.font = `900 ${isStory ? 44 : 40}px Georgia, "Times New Roman", serif`;
  ctx.textBaseline = "middle";
  ctx.fillText("GARDU", pillX + 22, pillY + pillH / 2 + 2);

  // Format badge on right
  const formatText = isStory ? "STORY EDITION" : "FEED EDITION";
  ctx.font = `800 22px "IBM Plex Mono", monospace`;
  const formatBadgeW = ctx.measureText(formatText).width + 44;
  const formatBadgeX = width - padX - formatBadgeW;
  drawNeoBrutalBox(
    ctx,
    formatBadgeX,
    brandY + 2,
    formatBadgeW,
    52,
    26,
    "#FFC837",
    6,
    5
  );
  ctx.fillStyle = "#121212";
  ctx.textBaseline = "middle";
  ctx.fillText(formatText, formatBadgeX + 22, brandY + 28);

  // 4. Main Article Card
  const cardX = padX;
  const cardY = brandY + (isStory ? 110 : 88);
  const cardW = width - padX * 2;
  const footerReserve = isStory ? 230 : 170;
  const cardH = height - cardY - footerReserve;

  drawNeoBrutalBox(ctx, cardX, cardY, cardW, cardH, 28, "#FFFDF7", 16, 7);

  const innerX = cardX + 46;
  const innerW = cardW - 92;
  let cursorY = cardY + 46;

  // Category tag + Date
  const catLabel = input.categoryLabel.toUpperCase();
  ctx.font = `800 24px "IBM Plex Mono", monospace`;
  const catW = ctx.measureText(catLabel).width + 44;
  const catBg = input.categoryAccentHex || "#FFC837";
  drawNeoBrutalBox(ctx, innerX, cursorY, catW, 50, 25, catBg, 5, 4);
  ctx.fillStyle = "#121212";
  ctx.textBaseline = "middle";
  ctx.fillText(catLabel, innerX + 22, cursorY + 26);

  ctx.fillStyle = "#333333";
  ctx.font = `700 22px "IBM Plex Mono", monospace`;
  ctx.textAlign = "right";
  ctx.fillText(input.publishedAtLabel, innerX + innerW, cursorY + 26);
  ctx.textAlign = "left";

  cursorY += 80;

  // Cover Image (if available)
  const coverImg = input.coverImageUrl
    ? await loadImage(input.coverImageUrl)
    : null;

  if (coverImg) {
    const imgH = isStory ? 540 : 370;
    drawCoverImage(ctx, coverImg, innerX, cursorY, innerW, imgH, 20);
    cursorY += imgH + (isStory ? 38 : 28);
  } else {
    // Decorative accent bar when article has no cover image
    const bannerH = isStory ? 160 : 110;
    drawNeoBrutalBox(ctx, innerX, cursorY, innerW, bannerH, 20, "#FFC837", 8, 5);
    ctx.fillStyle = "#121212";
    ctx.font = `900 ${isStory ? 34 : 28}px "IBM Plex Mono", monospace`;
    ctx.textBaseline = "middle";
    ctx.fillText("★ KABAR PILIHAN REDAKSI", innerX + 32, cursorY + bannerH / 2);
    cursorY += bannerH + (isStory ? 38 : 28);
  }

  // Author badge pinned near bottom of card
  const authorBarY = cardY + cardH - 102;
  const contentBottomLimit = authorBarY - 40;

  // Article Title
  const titleFontSize = isStory
    ? coverImg
      ? 50
      : 60
    : coverImg
      ? 40
      : 50;
  const lineHeight = Math.round(titleFontSize * 1.22);
  const maxLines = isStory ? (coverImg ? 4 : 5) : coverImg ? 3 : 4;

  ctx.fillStyle = "#121212";
  ctx.font = `900 ${titleFontSize}px Georgia, "Times New Roman", serif`;
  ctx.textBaseline = "top";
  const titleLines = wrapTextLines(ctx, input.title, innerW, maxLines);

  for (const line of titleLines) {
    ctx.fillText(line, innerX, cursorY);
    cursorY += lineHeight;
  }

  // Article Excerpt / Content Preview (dynamically sized to never overlap author bar)
  const cleanExcerpt = input.excerpt?.replace(/\s+/g, " ").trim() ?? "";
  if (cleanExcerpt) {
    const excerptGap = isStory ? 24 : 16;
    cursorY += excerptGap;
    const excerptFontSize = isStory ? (coverImg ? 30 : 34) : coverImg ? 25 : 29;
    const excerptLineHeight = Math.round(excerptFontSize * 1.45);
    const remainingHeight = contentBottomLimit - cursorY;
    const maxExcerptLines = Math.min(
      isStory ? (coverImg ? 5 : 8) : coverImg ? 3 : 5,
      Math.floor(remainingHeight / excerptLineHeight)
    );

    if (maxExcerptLines >= 1) {
      ctx.fillStyle = "#333333";
      ctx.font = `500 ${excerptFontSize}px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif`;
      ctx.textBaseline = "top";
      const excerptLines = wrapTextLines(
        ctx,
        cleanExcerpt,
        innerW,
        maxExcerptLines
      );
      for (const line of excerptLines) {
        ctx.fillText(line, innerX, cursorY);
        cursorY += excerptLineHeight;
      }
    }
  }

  // Dashed divider & Author badge
  ctx.strokeStyle = "#121212";
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.moveTo(innerX, authorBarY - 22);
  ctx.lineTo(innerX + innerW, authorBarY - 22);
  ctx.stroke();
  ctx.setLineDash([]);

  const authorText = `OLEH: ${input.senderName.toUpperCase()}`.slice(0, 34);
  ctx.font = `800 24px "IBM Plex Mono", monospace`;
  const authorPillW = Math.min(innerW, ctx.measureText(authorText).width + 44);
  drawNeoBrutalBox(ctx, innerX, authorBarY, authorPillW, 56, 28, "#B8F227", 5, 4);
  ctx.fillStyle = "#121212";
  ctx.textBaseline = "middle";
  ctx.fillText(authorText, innerX + 22, authorBarY + 29);

  // 5. Footer CTA Banner
  const footerY = cardY + cardH + (isStory ? 54 : 36);
  const footerH = isStory ? 116 : 92;
  drawNeoBrutalBox(ctx, cardX, footerY, cardW, footerH, 20, "#2CEAA3", 10, 6);

  let hostLabel = "wartagardu.id";
  try {
    hostLabel = new URL(input.articleUrl).host;
  } catch {
    // keep default
  }

  ctx.fillStyle = "#121212";
  ctx.font = `900 ${isStory ? 30 : 26}px "IBM Plex Mono", monospace`;
  ctx.textBaseline = "middle";
  ctx.fillText(
    "BACA SELENGKAPNYA DI LINK BERITA",
    cardX + 36,
    footerY + footerH * 0.36
  );
  ctx.font = `700 ${isStory ? 24 : 22}px "IBM Plex Mono", monospace`;
  ctx.fillText(hostLabel, cardX + 36, footerY + footerH * 0.72);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Gagal membuat gambar PNG."))),
      "image/png",
      0.95
    );
  });

  const dataUrl = canvas.toDataURL("image/png");
  const safeSlug = input.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  const filename = `warta-gardu-${input.format.toLowerCase()}-${safeSlug || "berita"}.png`;

  return { blob, dataUrl, filename };
}
