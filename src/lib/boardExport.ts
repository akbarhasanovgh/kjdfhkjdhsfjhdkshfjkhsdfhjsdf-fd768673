import { useBoardStore } from '@/stores/boardStore';
import { DrawingStroke, CanvasShape } from '@/types/board';
import getStroke from 'perfect-freehand';
import edupathLogoSrc from '@/assets/edupath-logo.png';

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

const logoCache: { img: HTMLImageElement | null } = { img: null };
function loadLogo(): Promise<HTMLImageElement> {
  if (logoCache.img) return Promise.resolve(logoCache.img);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => { logoCache.img = img; resolve(img); };
    img.onerror = reject;
    img.src = edupathLogoSrc;
  });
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

function drawBranding(ctx: CanvasRenderingContext2D, logo: HTMLImageElement, canvasW: number, canvasH: number, isDark: boolean) {
  const logoH = 16;
  const logoW = (logo.naturalWidth / logo.naturalHeight) * logoH;
  const pad = 14;
  const textStr = 'edupath.uz';

  // Measure text width
  ctx.font = '600 12px system-ui, sans-serif';
  const textWidth = ctx.measureText(textStr).width;
  const gap = 6;

  // Position: bottom-right, logo then text
  const totalW = logoW + gap + textWidth;
  const logoX = canvasW - pad - totalW;
  const logoY = canvasH - pad - logoH;

  if (isDark) {
    const tmp = document.createElement('canvas');
    tmp.width = Math.ceil(logoW);
    tmp.height = Math.ceil(logoH);
    const tc = tmp.getContext('2d')!;
    tc.drawImage(logo, 0, 0, logoW, logoH);
    tc.globalCompositeOperation = 'source-in';
    tc.fillStyle = '#ffffff';
    tc.fillRect(0, 0, tmp.width, tmp.height);
    ctx.globalAlpha = 0.5;
    ctx.drawImage(tmp, logoX, logoY, logoW, logoH);
    ctx.globalAlpha = 1;
  } else {
    ctx.globalAlpha = 0.45;
    ctx.drawImage(logo, logoX, logoY, logoW, logoH);
    ctx.globalAlpha = 1;
  }

  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillStyle = isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.35)';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(textStr, logoX + logoW + gap, logoY + logoH / 2);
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
  const pad = 40;
  const scale = 3;
  const contentW = maxX - minX + pad * 2;
  const contentH = maxY - minY + pad * 2;
  const canvasW = Math.round(contentW * scale);
  const canvasH = Math.round(contentH * scale);

  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isDark ? '#1a1a1a' : '#ffffff';
  ctx.fillRect(0, 0, canvasW, canvasH);

  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(-minX + pad, -minY + pad);

  // Shapes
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
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    } else if (type === 'arrow') {
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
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
      ctx.moveTo(cx, sMinY); ctx.lineTo(sMinX + w, cy); ctx.lineTo(cx, sMinY + h); ctx.lineTo(sMinX, cy); ctx.closePath();
      if (fill && fill !== 'none') { ctx.fillStyle = fill; ctx.fill(); }
      ctx.stroke();
    } else if (type === 'triangle') {
      ctx.beginPath();
      ctx.moveTo(cx, sMinY); ctx.lineTo(sMinX + w, sMinY + h); ctx.lineTo(sMinX, sMinY + h); ctx.closePath();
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

  // Strokes
  for (const stroke of strokes) {
    const d = getStrokePath(stroke.points, stroke.pressures, stroke.size);
    if (!d) continue;
    const p2d = new Path2D(d);
    ctx.fillStyle = stroke.color;
    ctx.fill(p2d);
  }

  ctx.restore();

  // Branding
  const logo = await loadLogo();
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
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
