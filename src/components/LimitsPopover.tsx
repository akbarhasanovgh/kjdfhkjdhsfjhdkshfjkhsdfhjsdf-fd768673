import { Link } from "react-router-dom";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useSubscription, type SubscriptionLimits } from "@/hooks/useSubscription";
import {
  Gauge,
  BookPlus,
  FolderPlus,
  Languages,
  Telescope,
  StickyNote,
  LayoutDashboard,
} from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * EduPathLimitsMark — unique branded gauge.
 * A red ring with a dynamic arc + central dot. Reads as "limits / fuel"
 * at a glance and is unmistakably ours.
 */
function EduPathLimitsMark({ pct = 0.5 }: { pct?: number }) {
  // Render a 3/4 arc that fills based on `pct` (0..1).
  const size = 18;
  const stroke = 2.4;
  const r = (size - stroke) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const startAngle = 135; // degrees, bottom-left
  const sweep = 270; // 3/4 circle
  const endAngle = startAngle + sweep * Math.max(0, Math.min(1, pct));
  const toXY = (a: number) => {
    const rad = (a * Math.PI) / 180;
    return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)] as const;
  };
  const [sx, sy] = toXY(startAngle);
  const [ex, ey] = toXY(endAngle);
  const [tx, ty] = toXY(startAngle + sweep);
  const largeFill = endAngle - startAngle > 180 ? 1 : 0;
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      width={size}
      height={size}
      fill="none"
      aria-hidden
    >
      {/* Track */}
      <path
        d={`M ${sx} ${sy} A ${r} ${r} 0 1 1 ${tx} ${ty}`}
        stroke="currentColor"
        strokeOpacity={0.18}
        strokeWidth={stroke}
        strokeLinecap="round"
      />
      {/* Fill */}
      <path
        d={`M ${sx} ${sy} A ${r} ${r} 0 ${largeFill} 1 ${ex} ${ey}`}
        stroke="hsl(0 84% 55%)"
        strokeWidth={stroke}
        strokeLinecap="round"
      />
      <circle cx={cx} cy={cy} r={1.6} fill="hsl(0 84% 55%)" />
    </svg>
  );
}


type Row = {
  key: keyof SubscriptionLimits;
  label: string;
  icon: typeof Gauge;
};

const ROWS: Row[] = [
  { key: "ai_recommendations", label: "AI tavsiyalar", icon: Telescope },
  { key: "translation", label: "Tarjima", icon: Languages },
  { key: "vocab_word_save", label: "Lug'atga so'z qo'shish", icon: BookPlus },
  { key: "vocab_folders_created", label: "Jild yaratish", icon: FolderPlus },
  { key: "notes_created", label: "Daftar yozuvlari", icon: StickyNote },
  { key: "boards_created", label: "Doskalar", icon: LayoutDashboard },
];

export function LimitsPopover() {
  const { getLimits, tier } = useSubscription();
  const limits = getLimits();

  // Sum across only the rows we display (avoids double-counting aliased keys like
  // extracurricular_analysis / essay_analysis which both share ai_recommendations).
  let totalUsed = 0;
  let totalMax = 0;
  for (const { key } of ROWS) {
    totalUsed += limits[key].used;
    totalMax += limits[key].max;
  }


  const pct = totalMax > 0 ? totalUsed / totalMax : 0;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          className={cn(
            "hidden sm:inline-flex items-center gap-1.5 h-9 pl-1.5 pr-3 rounded-full",
            "bg-foreground/[0.05] hover:bg-foreground/[0.08]",
            "border border-border/40 hover:border-border/70",
            "transition-colors"
          )}
          aria-label="Limitlar"
        >
          <span className="w-6 h-6 rounded-full bg-rose-500/10 flex items-center justify-center text-foreground">
            <EduPathLimitsMark pct={pct} />
          </span>
          <span className="text-[12px] font-semibold tracking-tight tabular-nums">
            <span className="text-foreground">{totalUsed}</span>
            <span className="text-muted-foreground/80">/{totalMax}</span>
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-0 overflow-hidden">
        <div className="px-4 py-3 border-b border-border/60 flex items-center justify-between">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
              Oylik limitlar
            </div>
            <div className="text-[13px] font-semibold text-foreground capitalize">
              {tier === "free" ? "Free" : tier === "premium" ? "Scholar" : "Ivy"}
            </div>
          </div>
          <Link
            to="/pricing"
            className="text-[11px] font-semibold text-accent hover:underline"
          >
            Yangilash
          </Link>
        </div>
        <div className="p-2">
          {ROWS.map(({ key, label, icon: Icon }) => {
            const v = limits[key];
            const exhausted = v.max > 0 && v.used >= v.max;
            const empty = v.max === 0;
            const pct = v.max > 0 ? Math.min(100, (v.used / v.max) * 100) : 0;
            return (
              <div
                key={key}
                className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-foreground/[0.04]"
              >
                <Icon className="h-4 w-4 text-muted-foreground shrink-0" strokeWidth={2.2} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12.5px] font-medium text-foreground truncate">
                      {label}
                    </span>
                    <span
                      className={cn(
                        "text-[11.5px] font-semibold tabular-nums shrink-0",
                        empty
                          ? "text-muted-foreground/60"
                          : exhausted
                            ? "text-rose-500"
                            : "text-muted-foreground"
                      )}
                    >
                      {empty ? "—" : `${v.used}/${v.max}`}
                    </span>
                  </div>
                  {v.max > 0 && (
                    <div className="mt-1 h-1 rounded-full bg-foreground/[0.06] overflow-hidden">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all",
                          exhausted ? "bg-rose-500" : "bg-accent"
                        )}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
