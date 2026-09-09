import { Lightbulb, Loader2, PencilRuler, Sigma, X } from "lucide-react";
import { MathBlock } from "@/components/learning/MathRenderer";
import { GraphCard } from "./GraphCard";
import type { DocNote, InsightKind } from "@/hooks/useDocs";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const ACTIONS: { kind: InsightKind; label: string; icon: typeof Lightbulb }[] = [
  { kind: "explain", label: "Tushuntir", icon: Lightbulb },
  { kind: "example", label: "Misol", icon: PencilRuler },
  { kind: "graph", label: "Grafik", icon: Sigma },
];

interface Props {
  blockText: string;
  notes: DocNote[];
  activeKind: InsightKind | null;
  pending: boolean;
  onAsk: (kind: InsightKind) => void;
  onClose?: () => void;
  className?: string;
}

export function InsightPanel({ blockText, notes, activeKind, pending, onAsk, onClose, className }: Props) {
  const note = activeKind ? notes.find((n) => n.kind === activeKind) ?? null : null;

  return (
    <div className={cn("rounded-2xl border border-border bg-card p-4 space-y-4", className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[12px] leading-relaxed text-muted-foreground line-clamp-3">{blockText}</p>
        {onClose && (
          <button onClick={onClose} className="shrink-0 text-muted-foreground hover:text-foreground" aria-label="Yopish">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {ACTIONS.map(({ kind, label, icon: Icon }) => {
          const ready = notes.some((n) => n.kind === kind);
          return (
            <Button
              key={kind}
              size="sm"
              variant={activeKind === kind ? "default" : "outline"}
              onClick={() => onAsk(kind)}
              className="h-9 rounded-full px-3.5 text-[13px] font-medium"
            >
              <Icon className="h-3.5 w-3.5 mr-1.5" />
              {label}
              {ready && activeKind !== kind && <span className="ml-1.5 w-1.5 h-1.5 rounded-full bg-primary" />}
            </Button>
          );
        })}
      </div>

      {pending && (
        <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          O'ylanmoqda...
        </div>
      )}

      {!pending && note && (
        <div className="space-y-3">
          {note.graph ? (
            <GraphCard spec={note.graph} />
          ) : (
            <MathBlock text={note.content ?? ""} className="text-[14.5px] leading-[1.75]" />
          )}
        </div>
      )}
    </div>
  );
}
