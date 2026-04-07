import { useBoardStore } from '@/stores/boardStore';
import { DrawingStroke, CanvasShape } from '@/types/board';
import getStroke from 'perfect-freehand';
import edupathLogoSrc from '@/assets/edupath-logo.png';

const EXPORT_PADDING = 40;
const EXPORT_SCALE = 3;
const BRANDING_FOOTER_HEIGHT = 36;
const BRANDING_TEXT = 'edupath.uz';

const MOUSE_STROKE_OPTIONS = {
  size: 8, thinning: 0.5, smoothing: 0.5, streamline: 0.5,
  simulatePressure: true, easing: (t: number) => t,
  start: { cap: true, taper: 0 }, end: { cap: true, taper: 0 },
};

const PEN_STROKE_OPTIONS = {
  size: 8, thinning: 0.6, smoothing: 0.4, streamline: 0.4,
  simulatePressure: false, easing: (t: number) => t,
  start: { cap: true, taper: 0 }, end: { cap: true, taper: 0 },
};

function getSvgPathFromStroke(stroke: number[][]): string {
  if (!stroke.length) return '';
  const d: string[] = [];
  const [first, ...rest] = stroke;
  d.push(`M ${first[0].toFixed(2)} ${first[1].toFixed(2)}`);
  for (let i = 0; i < rest.length; i++) {
    const [x0, y0] = stroke[i];
    const [x1, y1] = rest[i];
    d.push(`Q ${x0.toFixed(2)} ${y0.toFixed(2)} ${((x0 + x1) / 2).toFixed(2)} ${((y0 + y1) / 2).toFixed(2)}`);
  }
  d.push('Z');
  return d.join(' ');
}

function getStrokePath(points: [number, number][], pressures: number[] | undefined, baseSize: number): string {
  const hasPressure = pressures && pressures.length === points.length && pressures.some(p => p !== 0.5);
  const inputPoints = points.map((pt, i) => [pt[0], pt[1], hasPressure ? (pressures![i] ?? 0.5) : 0.5]);
  const options = hasPressure
    ? { ...PEN_STROKE_OPTIONS, size: baseSize * 2 }
    : { ...MOUSE_STROKE_OPTIONS, size: baseSize * 2 };
  const outlinePoints = getStroke(inputPoints, options);
  return getSvgPathFromStroke(outlinePoints);
}

const logoCache: {
  img: HTMLImageElement | null;
  lightVariant: HTMLCanvasElement | null;
  darkVariant: HTMLCanvasElement | null;
} = {
  img: null,
  lightVariant: null,
  darkVariant: null,
};

function loadLogo(): Promise<HTMLImageElement> {
  if (logoCache.img?.complete && logoCache.img.naturalWidth > 0) {
    return Promise.resolve(logoCache.img);
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = async () => {
      try {
        if (typeof img.decode === 'function') {
          await img.decode().catch(() => undefined);
        }
      } finally {
        logoCache.img = img;
        logoCache.lightVariant = null;
        logoCache.darkVariant = null;
        resolve(img);
      }
    };
    img.onerror = reject;
    img.src = edupathLogoSrc;
  });
}

function getLogoVariant(logo: HTMLImageElement, isDark: boolean): HTMLCanvasElement {
  const cacheKey = isDark ? 'darkVariant' : 'lightVariant';
  const cachedVariant = logoCache[cacheKey];
  if (cachedVariant) return cachedVariant;

  const variant = document.createElement('canvas');
  variant.width = logo.naturalWidth;
  variant.height = logo.naturalHeight;

  const variantCtx = variant.getContext('2d');
  if (!variantCtx) return variant;

  variantCtx.drawImage(logo, 0, 0, variant.width, variant.height);
  variantCtx.globalCompositeOperation = 'source-in';
  variantCtx.fillStyle = isDark
    ? 'hsla(0, 0%, 100%, 0.96)'
    : 'hsla(222, 47%, 11%, 0.88)';
  variantCtx.fillRect(0, 0, variant.width, variant.height);

  logoCache[cacheKey] = variant;
  return variant;
}

loadLogo();

function computeBounds(strokes: DrawingStroke[], shapes: CanvasShape[]) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const stroke of strokes) {
    for (const [x, y] of stroke.points) {
      minX = Math.min(minX, x - stroke.size);
      minY = Math.min(minY, y - stroke.size);
      maxX = Math.max(maxX, x + stroke.size);
      maxY = Math.max(maxY, y + stroke.size);
    }
  }
  for (const shape of shapes) {
    minX = Math.min(minX, shape.x1, shape.x2);
    minY = Math.min(minY, shape.y1, shape.y2);
    maxX = Math.max(maxX, shape.x1, shape.x2);
    maxY = Math.max(maxY, shape.y1, shape.y2);
  }
  if (!isFinite(minX)) return null;
  return { minX, minY, maxX, maxY };
}

function drawRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawBranding(ctx: CanvasRenderingContext2D, logo: HTMLImageElement, canvasW: number, canvasH: number, isDark: boolean) {
  const logoH = 16;
  const logoW = (logo.naturalWidth / logo.naturalHeight) * logoH;
  const gap = 6;
  const badgePaddingX = 8;
  const badgePaddingY = 6;

  ctx.font = '600 12px system-ui, sans-serif';
  const textWidth = ctx.measureText(BRANDING_TEXT).width;

  const badgeW = Math.ceil(logoW + gap + textWidth + badgePaddingX * 2);
  const badgeH = Math.ceil(Math.max(logoH, 12) + badgePaddingY * 2);
  const badgeX = Math.max(12, canvasW - EXPORT_PADDING - badgeW);
  const badgeY = Math.max(12, canvasH - EXPORT_PADDING - badgeH);

  drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 10);
  ctx.fillStyle = isDark
    ? 'hsla(0, 0%, 100%, 0.08)'
    : 'hsla(222, 47%, 11%, 0.06)';
  ctx.fill();
  ctx.strokeStyle = isDark
    ? 'hsla(0, 0%, 100%, 0.14)'
    : 'hsla(222, 47%, 11%, 0.10)';
  ctx.lineWidth = 1;
  ctx.stroke();

  const logoVariant = getLogoVariant(logo, isDark);
  const logoX = badgeX + badgePaddingX;
  const logoY = badgeY + (badgeH - logoH) / 2;
  ctx.drawImage(logoVariant, logoX, logoY, logoW, logoH);

  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillStyle = isDark
    ? 'hsla(0, 0%, 100%, 0.92)'
    : 'hsla(222, 47%, 11%, 0.82)';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(BRANDING_TEXT, logoX + logoW + gap, badgeY + badgeH / 2);
}

async function renderPageAsPng(
  boardId: string,
  pageId: string,
  isDark: boolean
): Promise<Blob | null> {
  const store = useBoardStore.getState();
  const strokes = store.drawingStrokes.filter(s => s.boardId === boardId && (!s.pageId || s.pageId === pageId));
  const shapes = store.canvasShapes.filter(s => s.boardId === boardId && (!s.pageId || s.pageId === pageId));

  const bounds = computeBounds(strokes, shapes);
  if (!bounds) return null;

  const { minX, minY, maxX, maxY } = bounds;
  const contentW = maxX - minX + EXPORT_PADDING * 2;
  const contentH = maxY - minY + EXPORT_PADDING * 2 + BRANDING_FOOTER_HEIGHT;
  const canvasW = Math.round(contentW * EXPORT_SCALE);
  const canvasH = Math.round(contentH * EXPORT_SCALE);

  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isDark ? 'hsl(0, 0%, 10%)' : 'hsl(0, 0%, 100%)';
  ctx.fillRect(0, 0, canvasW, canvasH);

  ctx.save();
  ctx.scale(EXPORT_SCALE, EXPORT_SCALE);
  ctx.translate(-minX + EXPORT_PADDING, -minY + EXPORT_PADDING);

  for (const shape of shapes) {
    const { type, x1, y1, x2, y2, color, strokeWidth, fill } = shape;
    const sMinX = Math.min(x1, x2), sMinY = Math.min(y1, y2);
    const w = Math.abs(x2 - x1), h = Math.abs(y2 - y1);
    const cx = sMinX + w / 2, cy = sMinY + h / 2;

    ctx.strokeStyle = color;
    ctx.lineWidth = strokeWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (type === 'rectangle') {
      if (fill && fill !== 'none') { ctx.fillStyle = fill; ctx.fillRect(sMinX, sMinY, w, h); }
      ctx.strokeRect(sMinX, sMinY, w, h);
    } else if (type === 'circle') {
      ctx.beginPath();
      ctx.ellipse(cx, cy, w / 2, h / 2, 0, 0, Math.PI * 2);
      if (fill && fill !== 'none') { ctx.fillStyle = fill; ctx.fill(); }
      ctx.stroke();
    } else if (type === 'line') {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    } else if (type === 'arrow') {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      const dx = x2 - x1, dy = y2 - y1, len = Math.sqrt(dx * dx + dy * dy);
      if (len > 2) {
        const headLen = Math.min(16, len * 0.3);
        const ux = dx / len, uy = dy / len, px = -uy, py = ux;
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - ux * headLen + px * headLen * 0.4, y2 - uy * headLen + py * headLen * 0.4);
        ctx.lineTo(x2 - ux * headLen - px * headLen * 0.4, y2 - uy * headLen - py * headLen * 0.4);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
      }
    } else if (type === 'diamond') {
      ctx.beginPath();
      ctx.moveTo(cx, sMinY);
      ctx.lineTo(sMinX + w, cy);
      ctx.lineTo(cx, sMinY + h);
      ctx.lineTo(sMinX, cy);
      ctx.closePath();
      if (fill && fill !== 'none') { ctx.fillStyle = fill; ctx.fill(); }
      ctx.stroke();
    } else if (type === 'triangle') {
      ctx.beginPath();
      ctx.moveTo(cx, sMinY);
      ctx.lineTo(sMinX + w, sMinY + h);
      ctx.lineTo(sMinX, sMinY + h);
      ctx.closePath();
      if (fill && fill !== 'none') { ctx.fillStyle = fill; ctx.fill(); }
      ctx.stroke();
    } else if (type === 'star') {
      const outerR = Math.min(w, h) / 2, innerR = outerR * 0.4;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const angle = -Math.PI / 2 + (Math.PI / 5) * i;
        const px2 = cx + r * Math.cos(angle), py2 = cy + r * Math.sin(angle);
        i === 0 ? ctx.moveTo(px2, py2) : ctx.lineTo(px2, py2);
      }
      ctx.closePath();
      if (fill && fill !== 'none') { ctx.fillStyle = fill; ctx.fill(); }
      ctx.stroke();
    } else if (type === 'hexagon') {
      const r = Math.min(w, h) / 2;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i - Math.PI / 6;
        const px2 = cx + r * Math.cos(angle), py2 = cy + r * Math.sin(angle);
        i === 0 ? ctx.moveTo(px2, py2) : ctx.lineTo(px2, py2);
      }
      ctx.closePath();
      if (fill && fill !== 'none') { ctx.fillStyle = fill; ctx.fill(); }
      ctx.stroke();
    }
  }

  for (const stroke of strokes) {
    const d = getStrokePath(stroke.points, stroke.pressures, stroke.size);
    if (!d) continue;
    const p2d = new Path2D(d);
    ctx.fillStyle = stroke.color;
    ctx.fill(p2d);
  }

  ctx.restore();

  const logo = await loadLogo();
  ctx.save();
  ctx.setTransform(EXPORT_SCALE, 0, 0, EXPORT_SCALE, 0, 0);
  drawBranding(ctx, logo, contentW, contentH, isDark);
  ctx.restore();

  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

export async function exportBoardAsPng(boardId: string): Promise<Blob | null> {
  const store = useBoardStore.getState();
  const board = store.boards.find(b => b.id === boardId);
  if (!board) return null;

  const isDark = document.documentElement.classList.contains('dark') ||
    document.querySelector('.board-dark') !== null;

  const pageId = store.activePageId;
  return renderPageAsPng(boardId, pageId, isDark);
}

export async function exportAllPagesAsZip(boardId: string): Promise<Blob | null> {
  const JSZip = (await import('jszip')).default;
  const store = useBoardStore.getState();
  const board = store.boards.find(b => b.id === boardId);
  if (!board) return null;

  const isDark = document.documentElement.classList.contains('dark') ||
    document.querySelector('.board-dark') !== null;

  const pages = board.pages || [];
  if (pages.length === 0) return null;

  const zip = new JSZip();
  let hasContent = false;

  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    const blob = await renderPageAsPng(boardId, page.id, isDark);
    if (blob) {
      zip.file(`${board.title || 'board'}-sahifa-${i + 1}.png`, blob);
      hasContent = true;
    }
  }

  if (!hasContent) return null;
  return zip.generateAsync({ type: 'blob' });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = filename;
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
