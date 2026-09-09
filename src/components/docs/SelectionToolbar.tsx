import { Lightbulb, PencilRuler, Sigma, Workflow } from "lucide-react";
import type { InsightKind } from "@/hooks/useDocs";
import { cn } from "@/lib/utils";

export interface SelectionTarget {
  blockId: string;
  text: string;
  x: number;
  y: number;
}

const ACTIONS: { kind: InsightKind; label: string; icon: typeof Lightbulb }[] = [
  { kind: "explain", label: "Tushuntir", icon: Lightbulb },
  { kind: "example", label: "Misol", icon: PencilRuler },
  { kind: "graph", label: "Grafik", icon: Sigma },
  { kind: "diagram", label: "Sxema", icon: Workflow },
];

interface Props {
  target: SelectionTarget;
  onPick: (kind: InsightKind) => void;
}

/** Floating bar that appears right where the user highlighted text. */
export function SelectionToolbar({ target, onPick }: Props) {
  return (
    <div
      style={{ left: target.x, top: target.y }}
      className={cn(
        "fixed z-50 -translate-x-1/2 -translate-y-full",
        "flex items-center gap-0.5 rounded-full border border-border bg-card p-1",
        "shadow-lg shadow-foreground/[0.08]",
        "animate-in fade-in zoom-in-95 duration-150",
      )}
      onMouseDown={(e) => e.preventDefault()}
    >
      {ACTIONS.map(({ kind, label, icon: Icon }) => (
        <button
          key={kind}
          onClick={() => onPick(kind)}
          className={cn(
            "flex items-center gap-1.5 rounded-full px-3 py-1.5",
            "text-[12.5px] font-medium whitespace-nowrap",
            "text-muted-foreground hover:text-foreground hover:bg-secondary",
            "transition-colors duration-150",
          )}
        >
          <Icon className="h-3.5 w-3.5" />
          {label}
        </button>
      ))}
    </div>
  );
}
