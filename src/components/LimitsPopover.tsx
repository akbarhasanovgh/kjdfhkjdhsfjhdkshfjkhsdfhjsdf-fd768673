import type { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useSubscription, type SubscriptionLimits } from "@/hooks/useSubscription";
import edupathLogo from "@/assets/edupath-logo.png";
import {
  BookPlus,
  FolderPlus,
  Languages,
  Telescope,
  Bot,
  StickyNote,
  LayoutDashboard,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Row = {
  key: keyof SubscriptionLimits;
  label: string;
  icon: LucideIcon;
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


  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          className={cn(
            "hidden sm:inline-flex items-center gap-1.5 h-9 pl-2 pr-3 rounded-full",
            "bg-foreground/[0.05] hover:bg-foreground/[0.08]",
            "border border-border/40 hover:border-border/70",
            "transition-colors"
          )}
          aria-label="Limitlar"
        >
          <span className="w-5 h-5 rounded-full bg-accent/15 flex items-center justify-center">
            <img
              src={edupathLogo}
              alt=""
              className="h-3.5 w-3.5 object-contain"
              style={{ filter: 'brightness(0) saturate(100%) invert(47%) sepia(99%) saturate(7490%) hue-rotate(210deg)' }}
            />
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
