import { useBoardStore } from '@/stores/boardStore';

/**
 * Captures the current board's drawing content (strokes + shapes) as a base64 PNG.
 * Uses the SVG drawing layer approach: serializes strokes/shapes to an SVG, renders to canvas.
 * Returns null if board is empty.
 */
export async function captureBoardAsImage(boardId: string): Promise<string | null> {
  // Find the SVG element in the drawing layer
  const svgEl = document.querySelector('[data-board-svg]') as SVGSVGElement | null;
  if (!svgEl) return null;

  // Get bounding box of all content
  const store = useBoardStore.getState();
  const strokes = store.drawingStrokes.filter(s => s.boardId === boardId);
  const shapes = store.canvasShapes.filter(s => s.boardId === boardId);

  if (strokes.length === 0 && shapes.length === 0) return null;

  // Calculate bounds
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

  // Add padding
  const pad = 40;
  minX -= pad; minY -= pad; maxX += pad; maxY += pad;
  const w = maxX - minX;
  const h = maxY - minY;

  // Clone SVG and set viewBox to content bounds
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('viewBox', `${minX} ${minY} ${w} ${h}`);
  clone.setAttribute('width', String(Math.min(w, 1200)));
  clone.setAttribute('height', String(Math.min(h, 1200) * (h / w)));
  // White background for clarity
  const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  bg.setAttribute('x', String(minX));
  bg.setAttribute('y', String(minY));
  bg.setAttribute('width', String(w));
  bg.setAttribute('height', String(h));
  bg.setAttribute('fill', 'white');
  clone.insertBefore(bg, clone.firstChild);

  const svgData = new XMLSerializer().serializeToString(clone);
  const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  return new Promise<string | null>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const scale = Math.min(1, 1200 / Math.max(w, h));
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      // Use JPEG for smaller size (cost-effective)
      resolve(canvas.toDataURL('image/jpeg', 0.7));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}
