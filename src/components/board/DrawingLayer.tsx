import { DrawingStroke, CanvasShape, ShapeType } from '@/types/board';
import { useMemo, memo, useCallback } from 'react';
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

  let shapeEl: JSX.Element | null = null;

  switch (type) {
    case 'rectangle':
      shapeEl = <rect x={minX} y={minY} width={w} height={h} {...commonProps} />;
      break;
    case 'circle':
      shapeEl = <ellipse cx={cx} cy={cy} rx={w / 2} ry={h / 2} {...commonProps} />;
      break;
    case 'diamond': {
      const d = `M ${cx} ${minY} L ${minX + w} ${cy} L ${cx} ${minY + h} L ${minX} ${cy} Z`;
      shapeEl = <path d={d} {...commonProps} />;
      break;
    }
    case 'triangle': {
      const d = `M ${cx} ${minY} L ${minX + w} ${minY + h} L ${minX} ${minY + h} Z`;
      shapeEl = <path d={d} {...commonProps} />;
      break;
    }
    case 'star': {
      const outerR = Math.min(w, h) / 2, innerR = outerR * 0.4;
      const pts: string[] = [];
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const angle = (Math.PI / 2) * -1 + (Math.PI / 5) * i;
        pts.push(`${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`);
      }
      shapeEl = <polygon points={pts.join(' ')} {...commonProps} />;
      break;
    }
    case 'hexagon': {
      const r = Math.min(w, h) / 2;
      const pts: string[] = [];
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i - Math.PI / 6;
        pts.push(`${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`);
      }
      shapeEl = <polygon points={pts.join(' ')} {...commonProps} />;
      break;
    }
    case 'line':
      shapeEl = <line x1={x1} y1={y1} x2={x2} y2={y2} {...commonProps} fill="none" />;
      break;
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
      shapeEl = (
        <g {...commonProps}>
          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={strokeWidth} fill="none" strokeLinecap="round" />
          <polygon
            points={`${x2},${y2} ${x2 - ux * headLen + px * headLen * 0.4},${y2 - uy * headLen + py * headLen * 0.4} ${x2 - ux * headLen - px * headLen * 0.4},${y2 - uy * headLen - py * headLen * 0.4}`}
            fill={color}
            stroke="none"
          />
        </g>
      );
      break;
    }
    default:
      return null;
  }

  return wrapRotation(shapeEl);
}

/** Compute bounding box for a stroke */
function getStrokeBounds(stroke: DrawingStroke) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [px, py] of stroke.points) {
    if (px < minX) minX = px;
    if (py < minY) minY = py;
    if (px > maxX) maxX = px;
    if (py > maxY) maxY = py;
  }
  const pad = stroke.size + 8;
  return { x: minX - pad, y: minY - pad, w: maxX - minX + pad * 2, h: maxY - minY + pad * 2 };
}

/** Compute bounding box for a shape */
function getShapeBounds(shape: CanvasShape) {
  const sx = Math.min(shape.x1, shape.x2);
  const sy = Math.min(shape.y1, shape.y2);
  const sw = Math.abs(shape.x2 - shape.x1);
  const sh = Math.abs(shape.y2 - shape.y1);
  const pad = 6;
  return { x: sx - pad, y: sy - pad, w: sw + pad * 2, h: sh + pad * 2 };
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
  selectedShapeIds: Set<string>;
  selectedStrokeIds: Set<string>;
  marquee?: { x1: number; y1: number; x2: number; y2: number } | null;
}

/** Memoized individual stroke path */
const StrokePath = memo(function StrokePath({ id, color, points, pressures, size }: {
  id: string; color: string; points: [number, number][]; pressures?: number[]; size: number;
}) {
  const d = useMemo(() => getStrokePath(points, pressures, size), [points, pressures, size]);
  return <path d={d} fill={color} stroke="none" />;
});

export const DrawingLayer = memo(function DrawingLayer({
  strokes, shapes, currentStroke, currentPressures, currentColor, currentSize,
  currentShape, pan, zoom, selectedShapeIds, selectedStrokeIds, marquee,
}: DrawingLayerProps) {

  const currentStrokePath = useMemo(() => {
    if (!currentStroke || currentStroke.length === 0) return null;
    return getStrokePath(
      currentStroke,
      currentPressures || undefined,
      currentSize,
    );
  }, [currentStroke, currentPressures, currentSize]);

  // Single-shape selection handles (only when exactly 1 shape selected, no strokes)
  const singleSelectedShape = selectedShapeIds.size === 1 && selectedStrokeIds.size === 0
    ? shapes.find(s => s.id === [...selectedShapeIds][0]) : null;

  const invZoom = 1 / zoom;

  return (
    <svg
      data-board-svg
      className="absolute inset-0 pointer-events-none"
      style={{ width: '100%', height: '100%', willChange: 'transform' }}
    >
      <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
        {shapes.map(sh => renderShape(sh, sh.id))}

        {/* Committed strokes - each individually memoized */}
        {strokes.map(s => (
          <StrokePath
            key={s.id}
            id={s.id}
            color={s.color}
            points={s.points}
            pressures={s.pressures}
            size={s.size}
          />
        ))}

        {/* Selected stroke highlights */}
        {strokes.filter(s => selectedStrokeIds.has(s.id)).map(stroke => {
          const b = getStrokeBounds(stroke);
          return (
            <rect
              key={`sel-stroke-${stroke.id}`}
              x={b.x} y={b.y} width={b.w} height={b.h}
              fill="none" stroke="hsl(217, 91%, 60%)" strokeWidth={1.5 * invZoom}
              strokeDasharray={`${4 * invZoom}`}
              rx={4 * invZoom}
            />
          );
        })}

        {/* Selected shape highlights (non-single) */}
        {shapes.filter(s => selectedShapeIds.has(s.id) && !singleSelectedShape).map(shape => {
          const b = getShapeBounds(shape);
          return (
            <rect
              key={`sel-shape-${shape.id}`}
              x={b.x} y={b.y} width={b.w} height={b.h}
              fill="none" stroke="hsl(217, 91%, 60%)" strokeWidth={1.5 * invZoom}
              strokeDasharray={`${4 * invZoom}`}
              rx={4 * invZoom}
            />
          );
        })}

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

        {/* Marquee selection rectangle */}
        {marquee && (() => {
          const mx = Math.min(marquee.x1, marquee.x2);
          const my = Math.min(marquee.y1, marquee.y2);
          const mw = Math.abs(marquee.x2 - marquee.x1);
          const mh = Math.abs(marquee.y2 - marquee.y1);
          return (
            <rect
              x={mx} y={my} width={mw} height={mh}
              fill="hsl(217, 91%, 60%, 0.08)"
              stroke="hsl(217, 91%, 60%)"
              strokeWidth={invZoom}
              rx={2 * invZoom}
            />
          );
        })()}

        {/* Selection handles for single selected shape */}
        {singleSelectedShape && (() => {
          const sx = Math.min(singleSelectedShape.x1, singleSelectedShape.x2);
          const sy = Math.min(singleSelectedShape.y1, singleSelectedShape.y2);
          const sw = Math.abs(singleSelectedShape.x2 - singleSelectedShape.x1);
          const sh = Math.abs(singleSelectedShape.y2 - singleSelectedShape.y1);
          const scx = sx + sw / 2;
          const scy = sy + sh / 2;
          const rot = singleSelectedShape.rotation || 0;
          const pad = 6;
          const handleR = 4;
          const rotHandleOffset = 28;

          return (
            <g transform={`rotate(${rot * 180 / Math.PI} ${scx} ${scy})`}>
              {/* Bounding box */}
              <rect
                x={sx - pad} y={sy - pad}
                width={sw + pad * 2} height={sh + pad * 2}
                fill="none" stroke="hsl(217, 91%, 60%)" strokeWidth={1.5 * invZoom}
                strokeDasharray={`${4 * invZoom}`}
                rx={2 * invZoom}
              />
              {/* Corner handles */}
              {[
                [sx - pad, sy - pad],
                [sx + sw + pad, sy - pad],
                [sx + sw + pad, sy + sh + pad],
                [sx - pad, sy + sh + pad],
              ].map(([hx, hy], i) => (
                <rect
                  key={`handle-${i}`}
                  x={hx - handleR * invZoom} y={hy - handleR * invZoom}
                  width={handleR * 2 * invZoom} height={handleR * 2 * invZoom}
                  fill="white" stroke="hsl(217, 91%, 60%)" strokeWidth={1.5 * invZoom}
                  rx={invZoom}
                />
              ))}
              {/* Rotation handle line */}
              <line
                x1={scx} y1={sy - pad}
                x2={scx} y2={sy - pad - rotHandleOffset}
                stroke="hsl(217, 91%, 60%)" strokeWidth={1.5 * invZoom}
              />
              {/* Rotation handle circle */}
              <circle
                cx={scx} cy={sy - pad - rotHandleOffset}
                r={6 * invZoom}
                fill="white" stroke="hsl(217, 91%, 60%)" strokeWidth={1.5 * invZoom}
                data-rotation-handle="true"
              />
              {/* Rotation icon inside handle */}
              <path
                d={(() => {
                  const hcx = scx;
                  const hcy = sy - pad - rotHandleOffset;
                  const r = 3.5 * invZoom;
                  return `M ${hcx - r} ${hcy} A ${r} ${r} 0 1 1 ${hcx + r * 0.7} ${hcy - r * 0.7}`;
                })()}
                fill="none" stroke="hsl(217, 91%, 60%)" strokeWidth={invZoom}
                strokeLinecap="round"
                markerEnd="none"
              />
            </g>
          );
        })()}
      </g>
    </svg>
  );
});
