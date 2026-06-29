const FACE_CACHE = new Map<string, string>();

/** Max font size so rotated lines fill the face (canvasW × canvasH). */
function fitFontPx(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  lines: string[],
): number {
  const padH = canvasH * 0.04;
  const padW = canvasW * 0.06;
  const maxH = canvasH - padH * 2;
  const maxW = canvasW - padW * 2;

  for (let fontPx = 220; fontPx >= 10; fontPx--) {
    ctx.font = `700 ${fontPx}px Poppins, ui-sans-serif, system-ui, sans-serif`;
    const verticalSpan = Math.max(...lines.map((l) => ctx.measureText(l).width));
    const colGap = fontPx * 1.15;
    const horizontalSpan =
      lines.length > 1 ? colGap + fontPx * 0.85 : fontPx * 0.85;

    if (verticalSpan <= maxH && horizontalSpan <= maxW) return fontPx;
  }
  return 12;
}

/**
 * Canvas texture for a vertical bar face — text rotated 90° so it reads upward
 * in 3D along the bar height (not a screen billboard).
 */
export function getBarFaceLabelTexture(
  category: string,
  pct: number,
  faceWidthM: number,
  faceHeightM: number,
): string {
  const pctStr = `${Math.round(pct)}%`;
  const key = `${category}|${pctStr}|${faceWidthM.toFixed(1)}|${faceHeightM.toFixed(1)}|v2`;
  const cached = FACE_CACHE.get(key);
  if (cached) return cached;

  const canvasW = 384;
  const canvasH = Math.max(480, Math.round(canvasW * (faceHeightM / faceWidthM)));

  const canvas = document.createElement("canvas");
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvasW, canvasH);

  const label = `${category}  ${pctStr}`;
  const lines = [label];
  const fontPx = fitFontPx(ctx, canvasW, canvasH, lines);
  const font = `700 ${fontPx}px Poppins, ui-sans-serif, system-ui, sans-serif`;

  const stripW = canvasW * 0.94;
  ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
  ctx.fillRect((canvasW - stripW) / 2, canvasH * 0.02, stripW, canvasH * 0.96);

  ctx.save();
  ctx.translate(canvasW / 2, canvasH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.font = font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(2.5, fontPx * 0.14);
  ctx.strokeStyle = "#000000";
  ctx.fillStyle = "#ffffff";

  const colGap = fontPx * 1.15;
  lines.forEach((line, i) => {
    const x = i * colGap - ((lines.length - 1) * colGap) / 2;
    ctx.strokeText(line, x, 0);
    ctx.fillText(line, x, 0);
  });
  ctx.restore();

  const url = canvas.toDataURL();
  FACE_CACHE.set(key, url);
  return url;
}
