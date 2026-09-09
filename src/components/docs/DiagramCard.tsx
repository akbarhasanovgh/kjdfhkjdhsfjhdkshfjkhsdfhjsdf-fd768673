import { useMemo } from "react";
import type { DiagramSpec } from "@/hooks/useDocs";
import { cn } from "@/lib/utils";

/**
 * Renders an AI-authored diagram spec as plain SVG in the browser.
 * No image generation, no external library — zero extra cost per view.
 */

const NODE_W = 168;
const NODE_H = 56;
const GAP_Y = 44;
const GAP_X = 32;

interface Props {
  spec: DiagramSpec;
  className?: string;
}

function wrap(label: string, max = 22): string[] {
  const words = label.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if ((line + " " + w).trim().length > max) {
      if (line) lines.push(line.trim());
      line = w;
    } else {
      line += " " + w;
    }
  }
  if (line.trim()) lines.push(line.trim());
  return lines.slice(0, 3);
}

export function DiagramCard({ spec, className }: Props) {
  const layout = spec.layout === "columns" ? "columns" : "flow";
  const nodes = spec.nodes ?? [];
  const edges = spec.edges ?? [];

  const placed = useMemo(() => {
    if (layout === "columns") {
      const perRow = Math.min(3, Math.max(1, nodes.length));
      return nodes.map((n, i) => ({
        ...n,
        x: (i % perRow) * (NODE_W + GAP_X),
        y: Math.floor(i / perRow) * (NODE_H + GAP_Y),
      }));
    }
    return nodes.map((n, i) => ({ ...n, x: 0, y: i * (NODE_H + GAP_Y) }));
  }, [layout, nodes]);

  if (!placed.length) return null;

  const cols = layout === "columns" ? Math.min(3, placed.length) : 1;
  const width = cols * NODE_W + (cols - 1) * GAP_X;
  const height = Math.max(...placed.map((n) => n.y)) + NODE_H;
  const byId = new Map(placed.map((n) => [n.id, n]));

  return (
    <div className={cn("rounded-xl border border-border bg-secondary/40 p-3", className)}>
      {spec.title && <p className="text-[13px] font-semibold tracking-tight mb-2">{spec.title}</p>}

      <svg
        role="img"
        aria-label={spec.title || "Sxema"}
        viewBox={`-8 -8 ${width + 16} ${height + 16}`}
        className="w-full h-auto"
      >
        {edges.map((e, i) => {
          const from = byId.get(e.from);
          const to = byId.get(e.to);
          if (!from || !to) return null;
          const x1 = from.x + NODE_W / 2;
          const y1 = from.y + NODE_H;
          const x2 = to.x + NODE_W / 2;
          const y2 = to.y;
          const mid = (y1 + y2) / 2;
          const path =
            x1 === x2
              ? `M ${x1} ${y1} L ${x2} ${y2 - 6}`
              : `M ${x1} ${y1} C ${x1} ${mid}, ${x2} ${mid}, ${x2} ${y2 - 6}`;
          return (
            <g key={i}>
              <path d={path} fill="none" stroke="hsl(var(--primary))" strokeWidth={1.5} opacity={0.55} />
              <polygon
                points={`${x2},${y2} ${x2 - 4},${y2 - 7} ${x2 + 4},${y2 - 7}`}
                fill="hsl(var(--primary))"
                opacity={0.7}
              />
              {e.label && (
                <text
                  x={(x1 + x2) / 2 + 6}
                  y={mid}
                  fontSize={10}
                  fill="hsl(var(--muted-foreground))"
                  dominantBaseline="middle"
                >
                  {e.label.slice(0, 24)}
                </text>
              )}
            </g>
          );
        })}

        {placed.map((n) => {
          const lines = wrap(n.label ?? "");
          return (
            <g key={n.id}>
              <rect
                x={n.x}
                y={n.y}
                width={NODE_W}
                height={NODE_H}
                rx={12}
                fill="hsl(var(--card))"
                stroke="hsl(var(--border))"
                strokeWidth={1}
              />
              {lines.map((line, li) => (
                <text
                  key={li}
                  x={n.x + NODE_W / 2}
                  y={n.y + NODE_H / 2 + (li - (lines.length - 1) / 2) * 13}
                  fontSize={11.5}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="hsl(var(--foreground))"
                >
                  {line}
                </text>
              ))}
            </g>
          );
        })}
      </svg>

      {spec.note && <p className="text-[12px] text-muted-foreground mt-2 leading-relaxed">{spec.note}</p>}
    </div>
  );
}
