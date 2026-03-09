import { DrawingStroke, CanvasShape, ShapeType } from '@/types/board';
import { useMemo } from 'react';

/** Build a simple SVG path (no pressure) */
function pointsToSvgPath(points: [number, number][]): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    const [x, y] = points[0];
    return `M ${x} ${y} L ${x + 0.1} ${y + 0.1}`;
  }
  let path = `M ${points[0][0]} ${points[0][1]}`;
  if (points.length === 2) {
    path += ` L ${points[1][0]} ${points[1][1]}`;
    return path;
  }
  for (let i = 1; i < points.length - 1; i++) {
    const midX = (points[i][0] + points[i + 1][0]) / 2;
    const midY = (points[i][1] + points[i + 1][1]) / 2;
    path += ` Q ${points[i][0]} ${points[i][1]} ${midX} ${midY}`;
  }
  const last = points[points.length - 1];
  path += ` L ${last[0]} ${last[1]}`;
  return path;
}

/**
 * Build a variable-width outline from points + pressures.
 * Returns a closed SVG path that traces the stroke with varying width.
 */
function pressureStrokePath(
  points: [number, number][],
  pressures: number[],
  baseSize: number,
): string {
  if (points.length < 2) return pointsToSvgPath(points);

  const leftSide: [number, number][] = [];
  const rightSide: [number, number][] = [];

  for (let i = 0; i < points.length; i++) {
    const p = pressures[i] ?? 0.5;
    const halfW = (baseSize * (0.3 + p * 0.7)) / 2;

    let nx: number, ny: number;
    if (i === 0) {
      nx = points[1][0] - points[0][0];
      ny = points[1][1] - points[0][1];
    } else if (i === points.length - 1) {
      nx = points[i][0] - points[i - 1][0];
      ny = points[i][1] - points[i - 1][1];
    } else {
      nx = points[i + 1][0] - points[i - 1][0];
      ny = points[i + 1][1] - points[i - 1][1];
    }
    const len = Math.sqrt(nx * nx + ny * ny) || 1;
    const perpX = -ny / len;
    const perpY = nx / len;

    leftSide.push([points[i][0] + perpX * halfW, points[i][1] + perpY * halfW]);
    rightSide.push([points[i][0] - perpX * halfW, points[i][1] - perpY * halfW]);
  }

  rightSide.reverse();

  let d = `M ${leftSide[0][0]} ${leftSide[0][1]}`;
  for (let i = 1; i < leftSide.length; i++) {
    d += ` L ${leftSide[i][0]} ${leftSide[i][1]}`;
  }
  for (let i = 0; i < rightSide.length; i++) {
    d += ` L ${rightSide[i][0]} ${rightSide[i][1]}`;
  }
  d += ' Z';
  return d;
}

function renderShape(
  shape: { type: ShapeType; x1: number; y1: number; x2: number; y2: number; color: string; strokeWidth: number; fill: string },
  key: string,
  opacity?: number,
) {
  const { type, x1, y1, x2, y2, color, strokeWidth, fill } = shape;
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

  switch (type) {
    case 'rectangle':
      return <rect key={key} x={minX} y={minY} width={w} height={h} rx={2} {...commonProps} />;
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
    strokes.map(s => {
      const hasPressure = s.pressures && s.pressures.length === s.points.length && s.pressures.some(p => p !== 0.5);
      return {
        id: s.id,
        color: s.color,
        size: s.size,
        hasPressure,
        d: hasPressure
          ? pressureStrokePath(s.points, s.pressures!, s.size)
          : pointsToSvgPath(s.points),
      };
    }),
    [strokes]
  );

  const currentHasPressure = currentPressures && currentStroke && currentPressures.length === currentStroke.length && currentPressures.some(p => p !== 0.5);

  return (
    <svg
      className="absolute inset-0 pointer-events-none"
      style={{ width: '100%', height: '100%' }}
    >
      <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
        {shapes.map(sh => renderShape(sh, sh.id))}
        {renderedStrokes.map(p => (
          p.hasPressure ? (
            <path
              key={p.id}
              d={p.d}
              fill={p.color}
              stroke="none"
            />
          ) : (
            <path
              key={p.id}
              d={p.d}
              stroke={p.color}
              strokeWidth={p.size}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )
        ))}
        {currentStroke && currentStroke.length > 0 && (
          currentHasPressure ? (
            <path
              d={pressureStrokePath(currentStroke, currentPressures!, currentSize)}
              fill={currentColor}
              stroke="none"
              opacity={0.7}
            />
          ) : (
            <path
              d={pointsToSvgPath(currentStroke)}
              stroke={currentColor}
              strokeWidth={currentSize}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.7}
            />
          )
        )}
        {currentShape && renderShape(currentShape, 'current-shape', 0.7)}
      </g>
    </svg>
  );
}
