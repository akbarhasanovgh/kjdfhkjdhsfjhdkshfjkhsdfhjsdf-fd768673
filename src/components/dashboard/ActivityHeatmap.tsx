import { useMemo } from 'react';
import { useMockTestResults } from '@/hooks/useMockTests';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

const WEEKS = 20;
const DAYS = 7;
const DAY_LABELS = ['', 'Du', '', 'Cho', '', 'Ju', ''];
const MONTH_LABELS = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyn', 'Iyl', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek'];

function getDateKey(d: Date) {
  return d.toISOString().slice(0, 10);
}

function getLevelClass(count: number) {
  if (count === 0) return 'bg-muted/60 dark:bg-muted/30';
  if (count <= 2) return 'bg-green-brand/30';
  if (count <= 5) return 'bg-green-brand/55';
  if (count <= 10) return 'bg-green-brand/80';
  return 'bg-green-brand';
}

export function ActivityHeatmap() {
  const { data: results } = useMockTestResults();

  const { grid, monthMarkers, totalQuestions, activeDays, currentStreak } = useMemo(() => {
    // Build activity map from test results
    const activityMap = new Map<string, number>();
    let totalQ = 0;

    (results || []).forEach(r => {
      const key = r.created_at.slice(0, 10);
      activityMap.set(key, (activityMap.get(key) || 0) + r.total_questions);
      totalQ += r.total_questions;
    });

    // Build grid: WEEKS columns × 7 rows
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dayOfWeek = today.getDay(); // 0=Sun
    const startDate = new Date(today);
    startDate.setDate(startDate.getDate() - (WEEKS * 7 - 1) - dayOfWeek);

    const cells: { date: Date; count: number; key: string }[][] = [];
    const months: { label: string; col: number }[] = [];
    let prevMonth = -1;
    let active = 0;
    let streak = 0;
    let streakBroken = false;

    for (let w = 0; w < WEEKS; w++) {
      const week: typeof cells[0] = [];
      for (let d = 0; d < DAYS; d++) {
        const date = new Date(startDate);
        date.setDate(startDate.getDate() + w * 7 + d);
        const key = getDateKey(date);
        const count = activityMap.get(key) || 0;
        if (count > 0) active++;

        // Track month labels
        if (date.getMonth() !== prevMonth && date.getDate() <= 7) {
          months.push({ label: MONTH_LABELS[date.getMonth()], col: w });
          prevMonth = date.getMonth();
        }

        week.push({ date, count, key });
      }
      cells.push(week);
    }

    // Calculate current streak (from today backwards)
    for (let i = 0; i <= WEEKS * 7; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = getDateKey(d);
      const count = activityMap.get(key) || 0;
      if (count > 0) {
        streak++;
      } else if (i > 0) {
        break;
      }
    }

    return { grid: cells, monthMarkers: months, totalQuestions: totalQ, activeDays: active, currentStreak: streak };
  }, [results]);

  return (
    <div className="space-y-3">
      {/* Stats row */}
      <div className="flex items-center gap-4 text-xs font-bold uppercase tracking-wide">
        <div className="flex items-center gap-1.5">
          <span className="text-muted-foreground">Jami savollar:</span>
          <span className="text-foreground tabular-nums">{totalQuestions}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-muted-foreground">Faol kunlar:</span>
          <span className="text-foreground tabular-nums">{activeDays}</span>
        </div>
        {currentStreak > 0 && (
          <div className="flex items-center gap-1.5">
            <span className="text-muted-foreground">Streak:</span>
            <span className="text-green-brand tabular-nums">🔥 {currentStreak} kun</span>
          </div>
        )}
      </div>

      {/* Heatmap grid */}
      <div className="overflow-x-auto">
        <div className="inline-flex flex-col gap-0.5 min-w-0">
          {/* Month labels */}
          <div className="flex gap-0.5 ml-7 mb-1">
            {monthMarkers.map((m, i) => (
              <span
                key={`${m.label}-${i}`}
                className="text-[10px] text-muted-foreground font-semibold"
                style={{ position: 'relative', left: `${m.col * 13}px` }}
              >
                {i === 0 || monthMarkers[i - 1]?.label !== m.label ? m.label : ''}
              </span>
            ))}
          </div>

          {/* Grid rows */}
          {Array.from({ length: DAYS }).map((_, dayIdx) => (
            <div key={dayIdx} className="flex items-center gap-0.5">
              <span className="text-[10px] text-muted-foreground w-6 text-right font-medium shrink-0">
                {DAY_LABELS[dayIdx]}
              </span>
              {grid.map((week, wIdx) => {
                const cell = week[dayIdx];
                if (!cell || cell.date > new Date()) {
                  return <div key={wIdx} className="w-[11px] h-[11px]" />;
                }
                return (
                  <Tooltip key={wIdx}>
                    <TooltipTrigger asChild>
                      <div
                        className={cn(
                          'w-[11px] h-[11px] rounded-[2px] transition-colors cursor-pointer',
                          'hover:ring-1 hover:ring-foreground/30',
                          getLevelClass(cell.count)
                        )}
                      />
                    </TooltipTrigger>
                    <TooltipContent side="top" className="text-xs border-2 border-foreground">
                      <p className="font-bold">{cell.count} savol yechildi</p>
                      <p className="text-muted-foreground">{cell.date.toLocaleDateString('uz-UZ', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                    </TooltipContent>
                  </Tooltip>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-medium">
        <span>Kam</span>
        <div className="w-[11px] h-[11px] rounded-[2px] bg-muted/60 dark:bg-muted/30" />
        <div className="w-[11px] h-[11px] rounded-[2px] bg-green-brand/30" />
        <div className="w-[11px] h-[11px] rounded-[2px] bg-green-brand/55" />
        <div className="w-[11px] h-[11px] rounded-[2px] bg-green-brand/80" />
        <div className="w-[11px] h-[11px] rounded-[2px] bg-green-brand" />
        <span>Ko'p</span>
      </div>
    </div>
  );
}
