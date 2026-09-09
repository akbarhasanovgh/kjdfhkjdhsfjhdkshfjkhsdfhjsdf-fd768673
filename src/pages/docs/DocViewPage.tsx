import { useCallback, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { InsightPanel } from "@/components/docs/InsightPanel";
import { MathBlock } from "@/components/learning/MathRenderer";
import { useDoc, useDocInsight, type InsightKind } from "@/hooks/useDocs";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export default function DocViewPage() {
  const { docId } = useParams<{ docId: string }>();
  const { data, isLoading } = useDoc(docId);
  const insight = useDocInsight(docId);

  const [selected, setSelected] = useState<string | null>(null);
  const [activeKind, setActiveKind] = useState<InsightKind | null>(null);

  const blocks = data?.blocks ?? [];
  const notes = data?.notes ?? [];

  const selectedBlock = useMemo(() => blocks.find((b) => b.id === selected) ?? null, [blocks, selected]);
  const selectedNotes = useMemo(() => notes.filter((n) => n.block_id === selected), [notes, selected]);

  const askedKindReady = activeKind ? selectedNotes.some((n) => n.kind === activeKind) : false;

  const handleAsk = useCallback(
    (kind: InsightKind) => {
      if (!selectedBlock) return;
      setActiveKind(kind);
      if (selectedNotes.some((n) => n.kind === kind)) return;

      const idx = blocks.findIndex((b) => b.id === selectedBlock.id);
      const context = blocks
        .slice(Math.max(0, idx - 1), idx + 2)
        .map((b) => b.content)
        .join("\n\n");

      insight.mutate(
        { blockId: selectedBlock.id, kind, text: selectedBlock.content, context },
        {
          onError: (e) =>
            toast({
              title: "Javob olinmadi",
              description: e instanceof Error ? e.message : undefined,
              variant: "destructive",
            }),
        },
      );
    },
    [blocks, insight, selectedBlock, selectedNotes],
  );

  const selectBlock = useCallback((id: string) => {
    setSelected((cur) => (cur === id ? null : id));
    setActiveKind(null);
  }, []);

  if (isLoading) {
    return (
      <SidebarLayout>
        <div className="flex justify-center py-24">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      </SidebarLayout>
    );
  }

  if (!data?.doc) {
    return (
      <SidebarLayout>
        <div className="py-24 text-center">
          <p className="text-[15px] text-muted-foreground">Hujjat topilmadi.</p>
          <Link to="/docs" className="text-primary text-[14px] mt-2 inline-block">
            Docs'ga qaytish
          </Link>
        </div>
      </SidebarLayout>
    );
  }

  const panel = selectedBlock && (
    <InsightPanel
      blockText={selectedBlock.content}
      notes={selectedNotes}
      activeKind={activeKind}
      pending={insight.isPending && !askedKindReady}
      onAsk={handleAsk}
      onClose={() => {
        setSelected(null);
        setActiveKind(null);
      }}
    />
  );

  return (
    <SidebarLayout>
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-6 sm:py-10">
        <Link
          to="/docs"
          className="inline-flex items-center gap-1.5 text-[13.5px] text-muted-foreground hover:text-foreground mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          Docs
        </Link>

        <h1 className="text-[24px] sm:text-[30px] font-semibold tracking-[-0.04em] mb-6">{data.doc.title}</h1>

        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8">
          <div className="space-y-1.5">
            {blocks.map((block) => {
              const isSelected = block.id === selected;
              const hasNotes = notes.some((n) => n.block_id === block.id);
              return (
                <div key={block.id}>
                  <button
                    onClick={() => selectBlock(block.id)}
                    className={cn(
                      "w-full text-left rounded-xl px-3 py-2 -mx-3",
                      "transition-colors duration-150",
                      isSelected ? "bg-primary/[0.07] ring-1 ring-primary/30" : "hover:bg-secondary",
                    )}
                  >
                    <MathBlock
                      text={block.content}
                      className={cn(
                        "text-[15.5px] leading-[1.8]",
                        hasNotes && !isSelected && "decoration-primary/40 underline-offset-4",
                      )}
                    />
                  </button>

                  {isSelected && <div className="lg:hidden mt-2 mb-4">{panel}</div>}
                </div>
              );
            })}
          </div>

          <aside className="hidden lg:block">
            <div className="sticky top-6">
              {panel ?? (
                <div className="rounded-2xl border border-dashed border-border p-6 text-center">
                  <p className="text-[13.5px] text-muted-foreground leading-relaxed">
                    Tushunmagan joyingizni bosing — tushuntirish, misol yoki interaktiv grafik oling.
                  </p>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </SidebarLayout>
  );
}
