import { useState } from "react";
import { Sparkles, Loader2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAllUsage, CAPABILITY_LABELS, type UsageCapability } from "@/hooks/useAllUsage";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";

function formatReset(reset_at: string | null): string {
  if (!reset_at) return "Joriy oy";
  try {
    const d = new Date(reset_at);
    return d.toLocaleDateString("uz-UZ", { day: "numeric", month: "short" });
  } catch {
    return "Joriy oy";
  }
}

export function UsageDropdown() {
  const [open, setOpen] = useState(false);
  const { data: rows, isLoading } = useAllUsage();

  const aiRow = rows?.find((r) => r.capability === "ai_requests");
  const aiTotal = (aiRow?.max_limit ?? 0) + (aiRow?.bonus ?? 0);
  const aiUsed = aiRow?.used ?? 0;
  const aiLeft = Math.max(0, aiTotal - aiUsed);

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <button
          className={cn(
            "h-9 inline-flex items-center gap-1.5 rounded-full px-3",
            "bg-card/60 backdrop-blur-xl border border-border/60",
            "text-xs font-medium text-foreground/80 hover:text-foreground",
            "transition-colors"
          )}
          aria-label="Limitlar"
        >
          <Sparkles className="w-3.5 h-3.5 text-primary" />
          <span className="tabular-nums">
            {isLoading ? "…" : `${aiLeft}/${aiTotal}`}
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-[300px] p-2 rounded-2xl border-border/60 bg-popover/95 backdrop-blur-xl"
      >
        <div className="px-2 py-2 flex items-center justify-between">
          <p className="text-[13px] font-semibold tracking-tight">Limitlar</p>
          <Link
            to="/pricing"
            onClick={() => setOpen(false)}
            className="text-[11px] font-medium text-primary hover:underline"
          >
            Yangilash
          </Link>
        </div>
        <div className="space-y-1">
          {isLoading && (
            <div className="flex justify-center py-6">
              <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
            </div>
          )}
          {!isLoading &&
            rows?.map((r) => {
              const total = r.max_limit + r.bonus;
              const pct = total > 0 ? Math.min(100, (r.used / total) * 100) : 0;
              const exhausted = r.used >= total;
              return (
                <div
                  key={r.capability}
                  className="px-2 py-1.5 rounded-lg hover:bg-muted/40 transition-colors"
                >
                  <div className="flex items-baseline justify-between gap-2 mb-1">
                    <span className="text-[12px] font-medium text-foreground/85 truncate">
                      {CAPABILITY_LABELS[r.capability as UsageCapability] ?? r.capability}
                    </span>
                    <span
                      className={cn(
                        "text-[11px] font-semibold tabular-nums shrink-0",
                        exhausted ? "text-destructive" : "text-foreground/70"
                      )}
                    >
                      {r.used}/{total}
                      {r.bonus > 0 && (
                        <span className="ml-1 text-[10px] font-normal text-primary">
                          (+{r.bonus})
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="h-1 rounded-full bg-muted overflow-hidden">
                    <div
                      className={cn(
                        "h-full transition-all",
                        exhausted ? "bg-destructive" : pct > 80 ? "bg-amber-500" : "bg-primary"
                      )}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
        </div>
        <div className="px-2 py-2 border-t border-border/60 mt-1">
          <p className="text-[10.5px] text-muted-foreground leading-relaxed">
            Limitlar har 30 kunda yangilanadi. Do'stlarni taklif qilib bir martalik bonus oling.
          </p>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
