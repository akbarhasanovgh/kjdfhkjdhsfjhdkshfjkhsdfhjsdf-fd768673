import { DrawingStroke, CanvasShape, ShapeType } from '@/types/board';
import { useMemo } from 'react';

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

function renderShape(
  shape: { type: ShapeType; x1: number; y1: number; x2: number; y2: number; color: string; strokeWidth: number; fill: string },
  key: string,
  eraserMode?: boolean,
  onErase?: () => void,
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
    className: eraserMode ? 'cursor-pointer hover:opacity-40' : '',
    style: eraserMode ? { pointerEvents: 'stroke' as const } : undefined,
    onClick: eraserMode && onErase ? (e: React.MouseEvent) => { e.stopPropagation(); onErase(); } : undefined,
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
  currentColor: string;
  currentSize: number;
  currentShape: { type: ShapeType; x1: number; y1: number; x2: number; y2: number; color: string; strokeWidth: number; fill: string } | null;
  eraserMode?: boolean;
  onEraseStroke?: (id: string) => void;
  onEraseShape?: (id: string) => void;
  pan: { x: number; y: number };
  zoom: number;
}

export function DrawingLayer({
  strokes, shapes, currentStroke, currentColor, currentSize,
  currentShape, eraserMode, onEraseStroke, onEraseShape, pan, zoom,
}: DrawingLayerProps) {
  const paths = useMemo(() =>
    strokes.map(s => ({ id: s.id, d: pointsToSvgPath(s.points), color: s.color, size: s.size })),
    [strokes]
  );

  return (
    <svg
      className={eraserMode ? "absolute inset-0 z-20" : "absolute inset-0 pointer-events-none"}
      style={{ width: '100%', height: '100%', cursor: eraserMode ? 'pointer' : undefined }}
    >
      <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
        {shapes.map(sh => renderShape(sh, sh.id, eraserMode, onEraseShape ? () => onEraseShape(sh.id) : undefined))}
        {paths.map(p => (
          <path
            key={p.id}
            d={p.d}
            stroke={p.color}
            strokeWidth={p.size}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={eraserMode ? 'pointer-events-stroke cursor-pointer hover:opacity-40' : ''}
            style={eraserMode ? { pointerEvents: 'stroke' } : undefined}
            onClick={eraserMode && onEraseStroke ? (e) => { e.stopPropagation(); onEraseStroke(p.id); } : undefined}
          />
        ))}
        {currentStroke && currentStroke.length > 0 && (
          <path d={pointsToSvgPath(currentStroke)} stroke={currentColor} strokeWidth={currentSize} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.7} />
        )}
        {currentShape && renderShape(currentShape, 'current-shape', false, undefined, 0.7)}
      </g>
    </svg>
  );
}
