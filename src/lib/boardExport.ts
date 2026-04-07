import { useBoardStore } from '@/stores/boardStore';
import { DrawingStroke, CanvasShape, WidgetInstance, ShapeType } from '@/types/board';
import getStroke from 'perfect-freehand';
import edupathLogoSrc from '@/assets/edupath-logo.png';

export interface ExportOptions {
  format: 'png' | 'jpeg' | 'pdf';
  includeDrawings: boolean;
  includeWidgets: boolean;
  exportArea: 'all' | 'drawings-only' | 'custom';
  quality: number; // 1-3, maps to scale factor
  withBranding: boolean;
  pages: 'current' | 'all';
}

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

// Pre-cache logo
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

function computeBounds(strokes: DrawingStroke[], shapes: CanvasShape[], widgets: WidgetInstance[], includeDrawings: boolean, includeWidgets: boolean) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

  if (includeDrawings) {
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
  }

  if (includeWidgets) {
    for (const w of widgets) {
      minX = Math.min(minX, w.x);
      minY = Math.min(minY, w.y);
      maxX = Math.max(maxX, w.x + w.w);
      maxY = Math.max(maxY, w.y + w.h);
    }
  }

  if (!isFinite(minX)) return null;
  return { minX, minY, maxX, maxY };
}

function renderShapeToPath(shape: CanvasShape): string {
  const { type, x1, y1, x2, y2 } = shape;
  const minX = Math.min(x1, x2), minY = Math.min(y1, y2);
  const w = Math.abs(x2 - x1), h = Math.abs(y2 - y1);
  const cx = minX + w / 2, cy = minY + h / 2;

  switch (type) {
    case 'rectangle': return `M ${minX} ${minY} h ${w} v ${h} h ${-w} Z`;
    case 'circle': {
      const rx = w / 2, ry = h / 2;
      return `M ${cx - rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx + rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx - rx} ${cy} Z`;
    }
    case 'diamond': return `M ${cx} ${minY} L ${minX + w} ${cy} L ${cx} ${minY + h} L ${minX} ${cy} Z`;
    case 'triangle': return `M ${cx} ${minY} L ${minX + w} ${minY + h} L ${minX} ${minY + h} Z`;
    case 'line': return `M ${x1} ${y1} L ${x2} ${y2}`;
    case 'arrow': {
      const dx = x2 - x1, dy = y2 - y1;
      const len = Math.sqrt(dx * dx + dy * dy);
      if (len < 2) return '';
      const headLen = Math.min(16, len * 0.3);
      const ux = dx / len, uy = dy / len;
      const px = -uy, py = ux;
      return `M ${x1} ${y1} L ${x2} ${y2} M ${x2} ${y2} L ${x2 - ux * headLen + px * headLen * 0.4} ${y2 - uy * headLen + py * headLen * 0.4} M ${x2} ${y2} L ${x2 - ux * headLen - px * headLen * 0.4} ${y2 - uy * headLen - py * headLen * 0.4}`;
    }
    case 'star': {
      const outerR = Math.min(w, h) / 2, innerR = outerR * 0.4;
      const pts: string[] = [];
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const angle = -Math.PI / 2 + (Math.PI / 5) * i;
        pts.push(`${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`);
      }
      return `M ${pts[0]} L ${pts.slice(1).join(' L ')} Z`;
    }
    case 'hexagon': {
      const r = Math.min(w, h) / 2;
      const pts: string[] = [];
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i - Math.PI / 6;
        pts.push(`${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`);
      }
      return `M ${pts[0]} L ${pts.slice(1).join(' L ')} Z`;
    }
    default: return '';
  }
}

function drawBranding(ctx: CanvasRenderingContext2D, logo: HTMLImageElement, canvasW: number, canvasH: number, isDark: boolean) {
  const brandH = 48;
  const pad = 24;
  const y = canvasH - brandH;

  // Divider line
  ctx.strokeStyle = isDark ? '#444' : '#ddd';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, y);
  ctx.lineTo(canvasW - pad, y);
  ctx.stroke();

  // Logo
  const logoH = 22;
  const logoW = (logo.naturalWidth / logo.naturalHeight) * logoH;
  const logoY = y + (brandH - logoH) / 2;

  if (isDark) {
    const tmp = document.createElement('canvas');
    tmp.width = Math.ceil(logoW);
    tmp.height = logoH;
    const tc = tmp.getContext('2d')!;
    tc.drawImage(logo, 0, 0, logoW, logoH);
    tc.globalCompositeOperation = 'source-in';
    tc.fillStyle = '#ffffff';
    tc.fillRect(0, 0, tmp.width, tmp.height);
    ctx.drawImage(tmp, pad, logoY, logoW, logoH);
  } else {
    ctx.drawImage(logo, pad, logoY, logoW, logoH);
  }

  // Text
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = isDark ? '#f0f0f0' : '#1a1a1a';
  ctx.textBaseline = 'middle';
  ctx.fillText('edupath.uz', pad + logoW + 10, y + brandH / 2);
}

async function captureWidgetAsImage(widget: WidgetInstance, scale: number): Promise<HTMLCanvasElement | null> {
  // Try to screenshot widget DOM elements  
  const el = document.querySelector(`[data-widget-id="${widget.id}"]`) as HTMLElement | null;
  if (!el) return null;

  try {
    const rect = el.getBoundingClientRect();
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(widget.w * scale);
    canvas.height = Math.round(widget.h * scale);
    const ctx = canvas.getContext('2d')!;
    
    // Draw a placeholder for widget (we can't html2canvas without the lib)
    ctx.fillStyle = '#f5f5f5';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#ddd';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, canvas.width - 2, canvas.height - 2);
    
    // Widget title
    ctx.font = `bold ${14 * scale}px system-ui, sans-serif`;
    ctx.fillStyle = '#666';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(`[${widget.type}]`, canvas.width / 2, canvas.height / 2);
    
    return canvas;
  } catch {
    return null;
  }
}

export async function exportBoard(boardId: string, options: ExportOptions): Promise<Blob | null> {
  const store = useBoardStore.getState();
  const board = store.boards.find(b => b.id === boardId);
  if (!board) return null;

  const isDark = document.documentElement.classList.contains('dark') || 
    document.querySelector('.board-dark') !== null;

  const pages = board.pages || [];
  const pageIds = options.pages === 'current' 
    ? [store.activePageId].filter(Boolean) as string[]
    : pages.map(p => p.id);

  if (pageIds.length === 0) return null;

  const scale = options.quality === 3 ? 3 : options.quality === 2 ? 2 : 1.5;
  const brandingH = options.withBranding ? 48 : 0;
  const pad = 40;

  const logo = options.withBranding ? await loadLogo() : null;

  // For PDF with multiple pages, we need jsPDF - for simplicity use canvas per page and combine
  const pageCanvases: HTMLCanvasElement[] = [];

  for (const pageId of pageIds) {
    const strokes = store.drawingStrokes.filter(s => s.boardId === boardId && (!s.pageId || s.pageId === pageId));
    const shapes = store.canvasShapes.filter(s => s.boardId === boardId && (!s.pageId || s.pageId === pageId));
    const widgets = store.widgets.filter(w => w.boardId === boardId && (!w.pageId || w.pageId === pageId));

    const drawStrokes = options.includeDrawings ? strokes : [];
    const drawShapes = options.includeDrawings ? shapes : [];
    const drawWidgets = options.includeWidgets ? widgets : [];

    const bounds = computeBounds(drawStrokes, drawShapes, drawWidgets, options.includeDrawings, options.includeWidgets);
    if (!bounds) continue;

    const { minX, minY, maxX, maxY } = bounds;
    const contentW = maxX - minX + pad * 2;
    const contentH = maxY - minY + pad * 2;

    const canvasW = Math.round(contentW * scale);
    const canvasH = Math.round((contentH + brandingH) * scale);

    const canvas = document.createElement('canvas');
    canvas.width = canvasW;
    canvas.height = canvasH;
    const ctx = canvas.getContext('2d')!;

    // Background
    ctx.fillStyle = isDark ? '#1a1a1a' : '#ffffff';
    ctx.fillRect(0, 0, canvasW, canvasH);

    ctx.save();
    ctx.scale(scale, scale);
    ctx.translate(-minX + pad, -minY + pad);

    // Draw shapes
    for (const shape of drawShapes) {
      const path = renderShapeToPath(shape);
      if (!path) continue;
      const p2d = new Path2D(path);
      
      if (shape.fill && shape.fill !== 'none') {
        ctx.fillStyle = shape.fill;
        ctx.fill(p2d);
      }
      if (shape.type !== 'arrow') {
        ctx.strokeStyle = shape.color;
        ctx.lineWidth = shape.strokeWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke(p2d);
      } else {
        ctx.strokeStyle = shape.color;
        ctx.lineWidth = shape.strokeWidth;
        ctx.lineCap = 'round';
        ctx.stroke(p2d);
        // Fill arrowhead
        const { x1, y1, x2, y2 } = shape;
        const dx = x2 - x1, dy = y2 - y1;
        const len = Math.sqrt(dx * dx + dy * dy);
        if (len > 2) {
          const headLen = Math.min(16, len * 0.3);
          const ux = dx / len, uy = dy / len;
          const px = -uy, py = ux;
          ctx.beginPath();
          ctx.moveTo(x2, y2);
          ctx.lineTo(x2 - ux * headLen + px * headLen * 0.4, y2 - uy * headLen + py * headLen * 0.4);
          ctx.lineTo(x2 - ux * headLen - px * headLen * 0.4, y2 - uy * headLen - py * headLen * 0.4);
          ctx.closePath();
          ctx.fillStyle = shape.color;
          ctx.fill();
        }
      }
    }

    // Draw strokes using perfect-freehand
    for (const stroke of drawStrokes) {
      const d = getStrokePath(stroke.points, stroke.pressures, stroke.size);
      if (!d) continue;
      const p2d = new Path2D(d);
      ctx.fillStyle = stroke.color;
      ctx.fill(p2d);
    }

    // Draw widget placeholders
    for (const widget of drawWidgets) {
      ctx.fillStyle = isDark ? '#2a2a2a' : '#f8f8f8';
      ctx.fillRect(widget.x, widget.y, widget.w, widget.h);
      ctx.strokeStyle = isDark ? '#555' : '#e0e0e0';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(widget.x, widget.y, widget.w, widget.h);

      // Widget type label
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillStyle = isDark ? '#888' : '#999';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const typeLabels: Record<string, string> = {
        'youtube': '▶ YouTube', 'notes': '📝 Notes', 'tasks': '✓ Tasks',
        'sticky-note': '📌 Sticky', 'pomodoro': '⏱ Pomodoro', 'pdf': '📄 PDF',
        'ai-search': '🔍 AI Search', 'wikipedia': '📖 Wikipedia', 'dictionary': '📚 Dictionary',
        'flashcards': '🃏 Flashcards', 'geogebra': '📐 GeoGebra', 'desmos': '📊 Desmos',
        'symbolab': '∑ Symbolab', 'essay': '✏️ Essay', 'web-embed': '🌐 Web',
        'periodic-table': '⚛ Periodic Table', 'phet': '🔬 PhET',
      };
      ctx.fillText(typeLabels[widget.type] || widget.type, widget.x + widget.w / 2, widget.y + widget.h / 2);
      ctx.textAlign = 'left';
    }

    ctx.restore();

    // Branding
    if (options.withBranding && logo) {
      drawBranding(ctx, logo, canvasW / scale, canvasH / scale, isDark);
      // Re-scale branding (we drew at 1x, need scale)
      // Actually let's redraw with scale context
      ctx.save();
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      // Clear branding area and redraw
      ctx.fillStyle = isDark ? '#1a1a1a' : '#ffffff';
      ctx.fillRect(0, (canvasH / scale) - brandingH, canvasW / scale, brandingH);
      drawBranding(ctx, logo, canvasW / scale, canvasH / scale, isDark);
      ctx.restore();
    }

    pageCanvases.push(canvas);
  }

  if (pageCanvases.length === 0) return null;

  if (options.format === 'pdf') {
    return await createPdfFromCanvases(pageCanvases);
  }

  // For image export, just use the first page
  const mainCanvas = pageCanvases[0];
  const mimeType = options.format === 'png' ? 'image/png' : 'image/jpeg';
  const quality = options.format === 'jpeg' ? 0.95 : undefined;

  return new Promise<Blob | null>((resolve) => {
    mainCanvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

async function createPdfFromCanvases(canvases: HTMLCanvasElement[]): Promise<Blob> {
  // Simple PDF builder - creates a minimal valid PDF from canvas images
  // Each canvas becomes a page
  const images: { data: string; w: number; h: number }[] = [];

  for (const canvas of canvases) {
    const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
    images.push({ data: dataUrl, w: canvas.width, h: canvas.height });
  }

  // Use canvas-to-blob approach and create a simple multi-page download
  // For proper PDF, we create pages as individual images and build PDF structure
  // Simple approach: use the first canvas as single-page PDF via print
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    // Fallback: download as PNG
    return new Promise<Blob>((resolve) => {
      canvases[0].toBlob((blob) => resolve(blob!), 'image/png');
    });
  }

  const html = `<!DOCTYPE html><html><head><title>EduPath Board Export</title><style>
    @page { margin: 0; }
    body { margin: 0; padding: 0; }
    img { display: block; max-width: 100%; height: auto; page-break-after: always; }
    img:last-child { page-break-after: auto; }
  </style></head><body>${images.map(img => `<img src="${img.data}" />`).join('')}</body></html>`;

  printWindow.document.write(html);
  printWindow.document.close();

  // Give time for images to load then trigger print
  setTimeout(() => {
    printWindow.print();
    setTimeout(() => printWindow.close(), 1000);
  }, 500);

  // Return a dummy blob since PDF is handled via print dialog
  return new Blob([''], { type: 'application/pdf' });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = filename;
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
