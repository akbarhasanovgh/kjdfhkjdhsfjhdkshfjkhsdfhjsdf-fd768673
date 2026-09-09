import { useMemo, useState } from "react";
import { compileExpr } from "@/lib/plot";
import type { GraphSpec } from "@/hooks/useDocs";
import { cn } from "@/lib/utils";

const W = 520;
const H = 320;
const PAD = 28;
const COLORS = ["hsl(var(--primary))", "hsl(24 90% 55%)", "hsl(160 70% 40%)"];

/**
 * Interactive 2D plot rendered as plain SVG — no plotting dependency.
 * Sliders re-evaluate the compiled expressions on the fly.
 */
export function GraphCard({ spec }: { spec: GraphSpec }) {
  const [values, setValues] = useState<Record<string, number>>(() =>
    Object.fromEntries((spec.sliders ?? []).map((s) => [s.name, s.value ?? 0])),
  );

  const compiled = useMemo(
    () => (spec.expressions ?? []).map((e) => ({ label: e.label, fn: compileExpr(e.expr), expr: e.expr })),
    [spec.expressions],
  );

  const xMin = Number.isFinite(spec.xMin) ? (spec.xMin as number) : -10;
  const xMax = Number.isFinite(spec.xMax) ? (spec.xMax as number) : 10;

  const { paths, yMin, yMax } = useMemo(() => {
    const samples = 240;
    const series: { pts: [number, number][]; color: string }[] = [];
    let lo = Infinity;
    let hi = -Infinity;

    compiled.forEach((c, idx) => {
      if (!c.fn) return;
      const pts: [number, number][] = [];
      for (let i = 0; i <= samples; i++) {
        const x = xMin + ((xMax - xMin) * i) / samples;
        const y = c.fn({ ...values, x });
        if (Number.isFinite(y) && Math.abs(y) < 1e6) {
          pts.push([x, y]);
          if (y < lo) lo = y;
          if (y > hi) hi = y;
        } else {
          pts.push([x, NaN]);
        }
      }
      series.push({ pts, color: COLORS[idx % COLORS.length] });
    });

    if (!Number.isFinite(lo) || !Number.isFinite(hi) || lo === hi) {
      lo = -10;
      hi = 10;
    }
    const margin = (hi - lo) * 0.1;
    const yLo = lo - margin;
    const yHi = hi + margin;

    const sx = (x: number) => PAD + ((x - xMin) / (xMax - xMin)) * (W - PAD * 2);
    const sy = (y: number) => H - PAD - ((y - yLo) / (yHi - yLo)) * (H - PAD * 2);

    const paths = series.map((s) => {
      let d = "";
      let pen = false;
      for (const [x, y] of s.pts) {
        if (!Number.isFinite(y)) {
          pen = false;
          continue;
        }
        d += `${pen ? "L" : "M"}${sx(x).toFixed(1)},${sy(y).toFixed(1)} `;
        pen = true;
      }
      return { d, color: s.color };
    });

    return { paths, yMin: yLo, yMax: yHi };
  }, [compiled, values, xMin, xMax]);

  const zeroY = H - PAD - ((0 - yMin) / (yMax - yMin)) * (H - PAD * 2);
  const zeroX = PAD + ((0 - xMin) / (xMax - xMin)) * (W - PAD * 2);

  const failed = compiled.length > 0 && compiled.every((c) => !c.fn);
  if (failed) {
    return <p className="text-[13px] text-muted-foreground">Grafikni chizib bo'lmadi.</p>;
  }

  return (
    <div className="space-y-3">
      {spec.title && <p className="text-[13px] font-semibold tracking-tight">{spec.title}</p>}

      <div className="rounded-2xl border border-border bg-background overflow-hidden">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label={spec.title ?? "Grafik"}>
          <rect x={0} y={0} width={W} height={H} className="fill-background" />
          {/* axes */}
          {zeroY > PAD && zeroY < H - PAD && (
            <line x1={PAD} y1={zeroY} x2={W - PAD} y2={zeroY} className="stroke-border" strokeWidth={1} />
          )}
          {zeroX > PAD && zeroX < W - PAD && (
            <line x1={zeroX} y1={PAD} x2={zeroX} y2={H - PAD} className="stroke-border" strokeWidth={1} />
          )}
          <rect
            x={PAD}
            y={PAD}
            width={W - PAD * 2}
            height={H - PAD * 2}
            className="fill-none stroke-border/60"
            strokeWidth={1}
          />
          {paths.map((p, i) => (
            <path key={i} d={p.d} fill="none" stroke={p.color} strokeWidth={2.2} strokeLinecap="round" />
          ))}
          <text x={PAD} y={H - 8} className="fill-muted-foreground" fontSize={11}>
            {xMin}
          </text>
          <text x={W - PAD - 16} y={H - 8} className="fill-muted-foreground" fontSize={11}>
            {xMax}
          </text>
        </svg>
      </div>

      {compiled.length > 1 && (
        <div className="flex flex-wrap gap-3">
          {compiled.map((c, i) => (
            <span key={i} className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
              <span className="w-3 h-[3px] rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
              {c.label ?? c.expr}
            </span>
          ))}
        </div>
      )}

      {(spec.sliders ?? []).length > 0 && (
        <div className="space-y-2.5">
          {(spec.sliders ?? []).map((s) => (
            <div key={s.name} className="flex items-center gap-3">
              <span className="w-8 text-[13px] font-medium tabular-nums">{s.name}</span>
              <input
                type="range"
                min={s.min}
                max={s.max}
                step={s.step ?? 0.1}
                value={values[s.name] ?? s.value}
                onChange={(e) => setValues((v) => ({ ...v, [s.name]: Number(e.target.value) }))}
                className={cn(
                  "flex-1 h-1.5 rounded-full appearance-none bg-secondary accent-primary cursor-pointer",
                )}
                aria-label={`${s.name} qiymati`}
              />
              <span className="w-12 text-right text-[12px] text-muted-foreground tabular-nums">
                {(values[s.name] ?? s.value).toFixed(1)}
              </span>
            </div>
          ))}
        </div>
      )}

      {spec.note && <p className="text-[13px] text-muted-foreground leading-relaxed">{spec.note}</p>}
    </div>
  );
}
