import { GAMES, type Game } from "@/lib/games";

export interface ChallengePayload {
  gameId: string;
  score: number;
  playerName: string;
}

export function findGameBySlug(slug: string): Game | undefined {
  const normalized = slug.trim().toLowerCase();
  return GAMES.find((g) => g.slug.toLowerCase() === normalized);
}

export function buildChallengePath({ gameId, score, playerName }: ChallengePayload): string {
  const params = new URLSearchParams();
  params.set("game", gameId);
  params.set("score", String(Math.round(score)));
  const cleanName = playerName.trim().slice(0, 20);
  if (cleanName) params.set("by", cleanName);
  return `/challenge?${params.toString()}`;
}

export function buildChallengeUrl(origin: string, payload: ChallengePayload): string {
  return `${origin.replace(/\/$/, "")}${buildChallengePath(payload)}`;
}

export function buildChallengeShareText({
  gameTitle,
  score,
  playerName,
}: {
  gameTitle: string;
  score: number;
  playerName: string;
}): string {
  const who = playerName.trim() || "I";
  return `${who} scored ${Math.round(score)} in ${gameTitle} on EG ZONE! Can you beat this score?`;
}

/**
 * Loads PNG/JPG/SVG reliably for Canvas rendering.
 * For SVGs without explicit width/height attributes, injects them from viewBox
 * so browsers always rasterize them at crisp resolution instead of 0x0.
 */
async function loadImageForCanvas(
  src: string
): Promise<{ img: HTMLImageElement; width: number; height: number } | null> {
  try {
    const isSvg = src.toLowerCase().split("?")[0].endsWith(".svg");

    if (isSvg) {
      const res = await fetch(src);
      if (!res.ok) return null;
      let svgText = await res.text();

      const viewBoxMatch = svgText.match(/viewBox=["']\s*([\d.\-]+)\s+([\d.\-]+)\s+([\d.]+)\s+([\d.]+)\s*["']/i);
      const vbW = viewBoxMatch ? Math.max(1, parseFloat(viewBoxMatch[3])) : 800;
      const vbH = viewBoxMatch ? Math.max(1, parseFloat(viewBoxMatch[4])) : 600;

      // Scale up SVG render target for sharp PNG output
      const renderW = Math.round(vbW * 2);
      const renderH = Math.round(vbH * 2);

      // Ensure explicit width/height on root <svg> tag
      if (!/<svg[^>]*\swidth=/i.test(svgText)) {
        svgText = svgText.replace(/<svg\b/i, `<svg width="${renderW}" height="${renderH}"`);
      }

      const blob = new Blob([svgText], { type: "image/svg+xml;charset=utf-8" });
      const blobUrl = URL.createObjectURL(blob);

      return await new Promise((resolve) => {
        const img = new window.Image();
        img.onload = () => {
          URL.revokeObjectURL(blobUrl);
          resolve({ img, width: renderW, height: renderH });
        };
        img.onerror = () => {
          URL.revokeObjectURL(blobUrl);
          resolve(null);
        };
        img.src = blobUrl;
      });
    }

    return await new Promise((resolve) => {
      const img = new window.Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        resolve({
          img,
          width: img.naturalWidth || 800,
          height: img.naturalHeight || 600,
        });
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });
  } catch {
    return null;
  }
}

/**
 * Generates a crisp, complete 1200x630 PNG challenge card.
 * Uses a split horizontal layout so 4:3 and 16:9 game thumbnails show in full
 * without awkward top/bottom cropping.
 */
export async function generateScoreCardBlob({
  gameId,
  gameTitle,
  category,
  score,
  playerName,
  gameImage,
}: {
  gameId?: string;
  gameTitle: string;
  category: string;
  score: number;
  playerName: string;
  gameImage?: string;
}): Promise<Blob | null> {
  if (typeof document === "undefined") return null;

  const width = 1200;
  const height = 630;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // Soft light background matching EG ZONE
  ctx.fillStyle = "#f3f4f6";
  ctx.fillRect(0, 0, width, height);

  // Main white card
  const cardX = 48;
  const cardY = 44;
  const cardW = width - 96;
  const cardH = height - 88;
  const cardRadius = 32;

  ctx.save();
  ctx.shadowColor = "rgba(15, 23, 42, 0.08)";
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = "#ffffff";
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, cardRadius);
  ctx.fill();
  ctx.restore();

  // Clip inner card contents
  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, cardRadius);
  ctx.clip();

  // LEFT PANEL: Full game artwork (no awkward ultra-wide crop!)
  const artW = 490;
  const artX = cardX + 24;
  const artY = cardY + 24;
  const artH = cardH - 48;
  const artInnerW = artW - 24;

  ctx.save();
  drawRoundedRect(ctx, artX, artY, artInnerW, artH, 22);
  ctx.clip();

  const resolvedImage = gameImage ?? (gameId ? findGameBySlug(gameId)?.image : undefined);
  const loaded = resolvedImage ? await loadImageForCanvas(resolvedImage) : null;

  if (loaded) {
    drawCoverImage(ctx, loaded.img, loaded.width, loaded.height, artX, artY, artInnerW, artH);
  } else {
    const fallbackGrad = ctx.createLinearGradient(artX, artY, artX + artInnerW, artY + artH);
    fallbackGrad.addColorStop(0, "#4f46e5");
    fallbackGrad.addColorStop(1, "#0ea5e9");
    ctx.fillStyle = fallbackGrad;
    ctx.fillRect(artX, artY, artInnerW, artH);
  }

  // Category pill on top-left of game art
  ctx.textBaseline = "middle";
  ctx.font = "700 16px system-ui, -apple-system, Segoe UI, sans-serif";
  const catW = ctx.measureText(category).width + 32;
  ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
  drawRoundedRect(ctx, artX + 18, artY + 18, catW, 34, 17);
  ctx.fill();
  ctx.fillStyle = "#4338ca";
  ctx.textAlign = "center";
  ctx.fillText(category, artX + 18 + catW / 2, artY + 35);

  ctx.restore();

  // Thin border around artwork panel
  ctx.strokeStyle = "#e5e7eb";
  ctx.lineWidth = 1.5;
  drawRoundedRect(ctx, artX, artY, artInnerW, artH, 22);
  ctx.stroke();

  // RIGHT PANEL: Score Challenge details
  const rightX = artX + artInnerW + 38;
  const rightW = cardX + cardW - rightX - 38;
  const rightCenter = rightX + rightW / 2;

  // Brand row
  ctx.textAlign = "left";
  ctx.font = "900 24px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillStyle = "#111827";
  ctx.fillText("EG ZONE", rightX, cardY + 64);

  const badgeText = "Score Challenge";
  ctx.font = "700 14px system-ui, -apple-system, Segoe UI, sans-serif";
  const badgeW = ctx.measureText(badgeText).width + 28;
  ctx.fillStyle = "#eef2ff";
  drawRoundedRect(ctx, rightX + rightW - badgeW, cardY + 48, badgeW, 32, 16);
  ctx.fill();
  ctx.fillStyle = "#4338ca";
  ctx.textAlign = "center";
  ctx.fillText(badgeText, rightX + rightW - badgeW / 2, cardY + 64);

  // Divider
  ctx.strokeStyle = "#f3f4f6";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(rightX, cardY + 96);
  ctx.lineTo(rightX + rightW, cardY + 96);
  ctx.stroke();

  // Challenger text
  const displayName = playerName.trim() || "A Challenger";
  ctx.textAlign = "center";
  ctx.font = "600 22px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillStyle = "#4b5563";
  ctx.fillText(`${displayName} challenged you to beat`, rightCenter, cardY + 146);

  // High Score box
  const boxY = cardY + 178;
  const boxH = 166;
  ctx.fillStyle = "#f9fafb";
  drawRoundedRect(ctx, rightX, boxY, rightW, boxH, 22);
  ctx.fill();
  ctx.strokeStyle = "#e5e7eb";
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, rightX, boxY, rightW, boxH, 22);
  ctx.stroke();

  ctx.font = "700 14px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillStyle = "#9ca3af";
  ctx.fillText("HIGH SCORE", rightCenter, boxY + 34);

  const scoreText = Math.round(score).toLocaleString();
  ctx.font = "900 92px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillStyle = "#111827";
  ctx.fillText(scoreText, rightCenter, boxY + 102);

  // Game title
  ctx.font = "800 32px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillStyle = "#111827";
  ctx.fillText(gameTitle, rightCenter, cardY + 394);

  // CTA Button graphic
  const ctaH = 54;
  const ctaY = cardY + 428;
  ctx.fillStyle = "#4f46e5";
  drawRoundedRect(ctx, rightX + 40, ctaY, rightW - 80, ctaH, 14);
  ctx.fill();
  ctx.font = "700 19px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.fillText("Accept Challenge  →", rightCenter, ctaY + ctaH / 2);

  // Footer URL
  ctx.font = "600 16px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillStyle = "#6b7280";
  ctx.fillText("egzone.vercel.app", rightCenter, cardY + 508);

  ctx.restore();

  // Outer crisp border
  ctx.strokeStyle = "#e5e7eb";
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, cardRadius);
  ctx.stroke();

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png");
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  srcW: number,
  srcH: number,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const imgRatio = srcW / srcH;
  const targetRatio = w / h;
  let drawW = w;
  let drawH = h;
  let offsetX = x;
  let offsetY = y;

  if (imgRatio > targetRatio) {
    drawH = h;
    drawW = h * imgRatio;
    offsetX = x - (drawW - w) / 2;
  } else {
    drawW = w;
    drawH = w / imgRatio;
    offsetY = y - (drawH - h) / 2;
  }

  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
