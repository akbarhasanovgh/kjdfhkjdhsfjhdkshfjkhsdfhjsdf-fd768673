import { Baby, Lightbulb, Loader2, PencilRuler, Sigma, Workflow, X } from "lucide-react";
import { MathBlock } from "@/components/learning/MathRenderer";
import { GraphCard } from "./GraphCard";
import { DiagramCard } from "./DiagramCard";
import type { DocNote, InsightKind, InsightLevel } from "@/hooks/useDocs";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const ACTIONS: { kind: InsightKind; label: string; icon: typeof Lightbulb }[] = [
  { kind: "explain", label: "Tushuntir", icon: Lightbulb },
  { kind: "example", label: "Misol", icon: PencilRuler },
  { kind: "graph", label: "Grafik", icon: Sigma },
  { kind: "diagram", label: "Sxema", icon: Workflow },
];

const LEVELS: { level: InsightLevel; label: string; icon?: typeof Baby }[] = [
  { level: 2, label: "Soddaroq" },
  { level: 3, label: "12 yoshli bolaga", icon: Baby },
];

interface Props {
  blockText: string;
  /** Highlighted phrase, when the user asked about part of a paragraph. */
  snippet?: string | null;
  notes: DocNote[];
  activeKind: InsightKind | null;
  activeLevel: InsightLevel;
  pending: boolean;
  onAsk: (kind: InsightKind, level: InsightLevel) => void;
  onClose?: () => void;
  className?: string;
}

export function InsightPanel({
  blockText,
  snippet,
  notes,
  activeKind,
  activeLevel,
  pending,
  onAsk,
  onClose,
  className,
}: Props) {
  const note = activeKind ? notes.find((n) => n.kind === activeKind && n.level === activeLevel) ?? null : null;
  const showLevels = activeKind === "explain" && !!note;

  return (
    <div className={cn("rounded-2xl border border-border bg-card p-4 space-y-3.5", className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[12px] leading-relaxed text-muted-foreground line-clamp-3">
          {snippet ? <span className="text-foreground">“{snippet}”</span> : blockText}
        </p>
        {onClose && (
          <button onClick={onClose} className="shrink-0 text-muted-foreground hover:text-foreground" aria-label="Yopish">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {ACTIONS.map(({ kind, label, icon: Icon }) => {
          const ready = notes.some((n) => n.kind === kind);
          return (
            <Button
              key={kind}
              size="sm"
              variant={activeKind === kind ? "default" : "outline"}
              onClick={() => onAsk(kind, 1)}
              className="h-8.5 rounded-full px-3 text-[12.5px] font-medium"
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
          {note.graph && note.kind === "diagram" ? (
            <DiagramCard spec={note.graph} />
          ) : note.graph ? (
            <GraphCard spec={note.graph} />
          ) : (
            <MathBlock text={note.content ?? ""} className="text-[14.5px] leading-[1.75]" />
          )}
        </div>
      )}

      {showLevels && (
        <div className="pt-1 border-t border-border/70 space-y-2">
          <p className="text-[11.5px] text-muted-foreground">Hali tushunmadingizmi?</p>
          <div className="flex flex-wrap gap-1.5">
            {LEVELS.map(({ level, label, icon: Icon }) => (
              <button
                key={level}
                onClick={() => onAsk("explain", level)}
                className={cn(
                  "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-medium",
                  "border transition-colors duration-150",
                  activeLevel === level
                    ? "border-primary text-primary bg-primary/[0.07]"
                    : "border-border text-muted-foreground hover:text-foreground hover:bg-secondary",
                )}
              >
                {Icon && <Icon className="h-3.5 w-3.5" />}
                {label}
                {notes.some((n) => n.kind === "explain" && n.level === level) && activeLevel !== level && (
                  <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                )}
              </button>
            ))}
            {activeLevel !== 1 && (
              <button
                onClick={() => onAsk("explain", 1)}
                className="rounded-full px-3 py-1.5 text-[12.5px] font-medium text-muted-foreground hover:text-foreground"
              >
                Asl javob
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
