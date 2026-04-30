// ActivityHeatmap — GitHub-style 53-week × 7-day grid.
// Uses a 5-step blue ramp keyed off the user's max-day count so the calendar
// stays legible whether they answer 5 or 500 questions a day.
import { memo, useMemo } from "react";
import { cn } from "@/lib/utils";
import type { DayBucket } from "@/hooks/useStats";

interface Props {
  daily: DayBucket[];          // chronological, oldest first, exactly 365 entries
  weeks?: number;              // how many trailing weeks to render (default 53)
  cellSize?: number;           // px
  showMonths?: boolean;
  className?: string;
}

const MONTH_LABELS = ["Yan","Fev","Mar","Apr","May","Iyn","Iyl","Avg","Sen","Okt","Noy","Dek"];
const DAY_LABELS = ["", "Du", "", "Ch", "", "Sh", ""];

function colorClass(count: number, max: number): string {
  if (count <= 0) return "bg-foreground/[0.06] dark:bg-foreground/10";
  if (max <= 0) return "bg-primary/30";
  const pct = count / max;
  if (pct < 0.2) return "bg-primary/25";
  if (pct < 0.45) return "bg-primary/45";
  if (pct < 0.7) return "bg-primary/70";
  return "bg-primary";
}

function ActivityHeatmapInner({ daily, weeks = 53, cellSize = 11, showMonths = true, className }: Props) {
  const { columns, max, monthMarkers } = useMemo(() => {
    // Align so the rightmost column is the current week (Mon→Sun rows).
    // Pad the leading week with empty cells so it still renders a column.
    const totalCells = weeks * 7;
    const trimmed = daily.slice(-totalCells); // safe even if shorter
    const padCount = totalCells - trimmed.length;
    const padded: (DayBucket | null)[] = Array.from({ length: padCount }, () => null).concat(trimmed);

    // Now offset further so the FIRST cell of column 0 sits on a Monday.
    const firstReal = trimmed[0] ? new Date(trimmed[0].date) : new Date();
    const firstDow = (firstReal.getDay() + 6) % 7; // Mon=0..Sun=6
    const leading: (DayBucket | null)[] = Array.from({ length: firstDow }, () => null);

    const grid = leading.concat(padded);
    const cols: (DayBucket | null)[][] = [];
    for (let i = 0; i < grid.length; i += 7) cols.push(grid.slice(i, i + 7));

    let m = 0;
    for (const b of trimmed) if (b.count > m) m = b.count;

    // Month markers: column index where a new month starts in the top row.
    const markers: { col: number; label: string }[] = [];
    let lastMonth = -1;
    cols.forEach((col, idx) => {
      const cell = col.find((c) => c !== null) ?? null;
      if (!cell) return;
      const month = new Date(cell.date).getMonth();
      if (month !== lastMonth) {
        markers.push({ col: idx, label: MONTH_LABELS[month] });
        lastMonth = month;
      }
    });

    return { columns: cols, max: m, monthMarkers: markers };
  }, [daily, weeks]);

  return (
    <div className={cn("inline-block", className)}>
      {showMonths && (
        <div
          className="relative mb-1.5 text-[10px] tracking-wide text-muted-foreground"
          style={{ height: 12, paddingLeft: 18 }}
        >
          {monthMarkers.map((m, i) => (
            <span
              key={`${m.label}-${i}`}
              className="absolute"
              style={{ left: 18 + m.col * (cellSize + 2) }}
            >
              {m.label}
            </span>
          ))}
        </div>
      )}
      <div className="flex gap-[2px]">
        {/* Day-of-week labels */}
        <div className="flex flex-col gap-[2px] mr-1.5 text-[10px] text-muted-foreground tracking-tight">
          {DAY_LABELS.map((l, i) => (
            <div key={i} style={{ height: cellSize, lineHeight: `${cellSize}px` }} className="w-3">
              {l}
            </div>
          ))}
        </div>
        {columns.map((col, i) => (
          <div key={i} className="flex flex-col gap-[2px]">
            {col.map((cell, j) => (
              <div
                key={j}
                title={cell ? `${cell.date} — ${cell.count} ta savol${cell.count ? `, ${cell.correct} to'g'ri` : ""}` : ""}
                style={{ width: cellSize, height: cellSize }}
                className={cn(
                  "rounded-[3px] transition-colors",
                  cell ? colorClass(cell.count, max) : "bg-transparent",
                )}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-1.5 text-[10px] text-muted-foreground">
        <span>Kam</span>
        <div className="bg-foreground/[0.06] dark:bg-foreground/10 rounded-[3px]" style={{ width: cellSize, height: cellSize }} />
        <div className="bg-primary/25 rounded-[3px]" style={{ width: cellSize, height: cellSize }} />
        <div className="bg-primary/45 rounded-[3px]" style={{ width: cellSize, height: cellSize }} />
        <div className="bg-primary/70 rounded-[3px]" style={{ width: cellSize, height: cellSize }} />
        <div className="bg-primary rounded-[3px]" style={{ width: cellSize, height: cellSize }} />
        <span>Ko'p</span>
      </div>
    </div>
  );
}

export const ActivityHeatmap = memo(ActivityHeatmapInner);
