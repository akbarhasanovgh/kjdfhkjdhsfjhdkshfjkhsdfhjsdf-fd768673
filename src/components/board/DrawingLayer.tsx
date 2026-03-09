import { DrawingStroke, CanvasShape, ShapeType } from '@/types/board';
import { useMemo } from 'react';
import getStroke from 'perfect-freehand';

/**
 * Convert perfect-freehand outline points to an SVG path.
 * Uses quadratic curves for ultra-smooth rendering.
 */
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

/** Options for mouse/touch (simulate pressure) */
const MOUSE_STROKE_OPTIONS = {
  size: 8,
  thinning: 0.5,
  smoothing: 0.5,
  streamline: 0.5,
  simulatePressure: true,
  easing: (t: number) => t,
  start: { cap: true, taper: 0 },
  end: { cap: true, taper: 0 },
};

/** Options for stylus/pen (real pressure) */
const PEN_STROKE_OPTIONS = {
  size: 8,
  thinning: 0.6,
  smoothing: 0.4,
  streamline: 0.4,
  simulatePressure: false,
  easing: (t: number) => t,
  start: { cap: true, taper: 0 },
  end: { cap: true, taper: 0 },
};

function getStrokePath(
  points: [number, number][],
  pressures: number[] | undefined,
  baseSize: number,
): string {
  const hasPressure = pressures && pressures.length === points.length && pressures.some(p => p !== 0.5);

  const inputPoints = points.map((pt, i) => [
    pt[0],
    pt[1],
    hasPressure ? (pressures![i] ?? 0.5) : 0.5,
  ]);

  const options = hasPressure
    ? { ...PEN_STROKE_OPTIONS, size: baseSize * 2 }
    : { ...MOUSE_STROKE_OPTIONS, size: baseSize * 2 };

  const outlinePoints = getStroke(inputPoints, options);
  return getSvgPathFromStroke(outlinePoints);
}

function renderShape(
  shape: { type: ShapeType; x1: number; y1: number; x2: number; y2: number; color: string; strokeWidth: number; fill: string; rotation?: number },
  key: string,
  opacity?: number,
) {
  const { type, x1, y1, x2, y2, color, strokeWidth, fill, rotation } = shape;
  const commonProps = {
    stroke: color,
    strokeWidth,
    fill: fill === 'none' ? 'none' : fill,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    opacity: opacity ?? 1,
  };
  const minX = Math.min(x1, x2);
  const minY = Math.min(y1, y2);
  const w = Math.abs(x2 - x1);
  const h = Math.abs(y2 - y1);
  const cx = minX + w / 2;
  const cy = minY + h / 2;
  const rot = rotation || 0;
  const wrapRotation = (el: JSX.Element | null) => {
    if (!el || rot === 0) return el;
    return <g key={key} transform={`rotate(${rot * 180 / Math.PI} ${cx} ${cy})`}>{el}</g>;
  };

  switch (type) {
    case 'rectangle':
      return <rect key={key} x={minX} y={minY} width={w} height={h} {...commonProps} />;
    case 'circle':
      return <ellipse key={key} cx={minX + w / 2} cy={minY + h / 2} rx={w / 2} ry={h / 2} {...commonProps} />;
    case 'diamond': {
      const cx = minX + w / 2, cy = minY + h / 2;
      const d = `M ${cx} ${minY} L ${minX + w} ${cy} L ${cx} ${minY + h} L ${minX} ${cy} Z`;
      return <path key={key} d={d} {...commonProps} />;
    }
    case 'triangle': {
      const cx = minX + w / 2;
      const d = `M ${cx} ${minY} L ${minX + w} ${minY + h} L ${minX} ${minY + h} Z`;
      return <path key={key} d={d} {...commonProps} />;
    }
    case 'star': {
      const cx = minX + w / 2, cy = minY + h / 2;
      const outerR = Math.min(w, h) / 2, innerR = outerR * 0.4;
      const pts: string[] = [];
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const angle = (Math.PI / 2) * -1 + (Math.PI / 5) * i;
        pts.push(`${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`);
      }
      return <polygon key={key} points={pts.join(' ')} {...commonProps} />;
    }
    case 'hexagon': {
      const cx = minX + w / 2, cy = minY + h / 2;
      const r = Math.min(w, h) / 2;
      const pts: string[] = [];
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i - Math.PI / 6;
        pts.push(`${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`);
      }
      return <polygon key={key} points={pts.join(' ')} {...commonProps} />;
    }
    case 'circle':
      return <ellipse key={key} cx={minX + w / 2} cy={minY + h / 2} rx={w / 2} ry={h / 2} {...commonProps} />;
    case 'line':
      return <line key={key} x1={x1} y1={y1} x2={x2} y2={y2} {...commonProps} fill="none" />;
    case 'arrow': {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.sqrt(dx * dx + dy * dy);
      if (len < 2) return null;
      const headLen = Math.min(16, len * 0.3);
      const ux = dx / len;
      const uy = dy / len;
      const px = -uy;
      const py = ux;
      return (
        <g key={key} {...commonProps}>
          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={strokeWidth} fill="none" strokeLinecap="round" />
          <polygon
            points={`${x2},${y2} ${x2 - ux * headLen + px * headLen * 0.4},${y2 - uy * headLen + py * headLen * 0.4} ${x2 - ux * headLen - px * headLen * 0.4},${y2 - uy * headLen - py * headLen * 0.4}`}
            fill={color}
            stroke="none"
          />
        </g>
      );
    }
    default:
      return null;
  }
}

interface DrawingLayerProps {
  strokes: DrawingStroke[];
  shapes: CanvasShape[];
  currentStroke: [number, number][] | null;
  currentPressures?: number[] | null;
  currentColor: string;
  currentSize: number;
  currentShape: { type: ShapeType; x1: number; y1: number; x2: number; y2: number; color: string; strokeWidth: number; fill: string } | null;
  pan: { x: number; y: number };
  zoom: number;
}

export function DrawingLayer({
  strokes, shapes, currentStroke, currentPressures, currentColor, currentSize,
  currentShape, pan, zoom,
}: DrawingLayerProps) {
  const renderedStrokes = useMemo(() =>
    strokes.map(s => ({
      id: s.id,
      color: s.color,
      d: getStrokePath(s.points, s.pressures, s.size),
    })),
    [strokes]
  );

  const currentStrokePath = useMemo(() => {
    if (!currentStroke || currentStroke.length === 0) return null;
    return getStrokePath(
      currentStroke,
      currentPressures || undefined,
      currentSize,
    );
  }, [currentStroke, currentPressures, currentSize]);

  return (
    <svg
      className="absolute inset-0 pointer-events-none"
      style={{ width: '100%', height: '100%' }}
    >
      <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
        {shapes.map(sh => renderShape(sh, sh.id))}

        {/* Committed strokes */}
        {renderedStrokes.map(p => (
          <path
            key={p.id}
            d={p.d}
            fill={p.color}
            stroke="none"
          />
        ))}

        {/* Current stroke being drawn */}
        {currentStrokePath && (
          <path
            d={currentStrokePath}
            fill={currentColor}
            stroke="none"
            opacity={0.85}
          />
        )}

        {currentShape && renderShape(currentShape, 'current-shape', 0.7)}
      </g>
    </svg>
  );
}
