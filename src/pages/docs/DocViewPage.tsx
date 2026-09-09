import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Check, Loader2, Pencil, Plus } from "lucide-react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { InsightPanel } from "@/components/docs/InsightPanel";
import { BlockRow } from "@/components/docs/BlockRow";
import { InsertMenu } from "@/components/docs/InsertMenu";
import { SelectionToolbar, type SelectionTarget } from "@/components/docs/SelectionToolbar";
import { Button } from "@/components/ui/button";
import {
  useDeleteBlock,
  useDoc,
  useDocInsight,
  useInsertBlock,
  useRenameDoc,
  useUpdateBlock,
  type InsightKind,
  type InsightLevel,
  type NewBlockInput,
} from "@/hooks/useDocs";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface AskTarget {
  blockId: string;
  snippet: string | null;
}

export default function DocViewPage() {
  const { docId } = useParams<{ docId: string }>();
  const { data, isLoading } = useDoc(docId);
  const insight = useDocInsight(docId);
  const updateBlock = useUpdateBlock(docId);
  const insertBlock = useInsertBlock(docId);
  const deleteBlock = useDeleteBlock(docId);
  const renameDoc = useRenameDoc(docId);

  const [editing, setEditing] = useState(false);
  const [target, setTarget] = useState<AskTarget | null>(null);
  const [activeKind, setActiveKind] = useState<InsightKind | null>(null);
  const [activeLevel, setActiveLevel] = useState<InsightLevel>(1);
  const [selection, setSelection] = useState<SelectionTarget | null>(null);
  const [insertAfter, setInsertAfter] = useState<number | null | undefined>(undefined);
  const [title, setTitle] = useState("");
  const readerRef = useRef<HTMLDivElement>(null);

  const blocks = useMemo(() => data?.blocks ?? [], [data?.blocks]);
  const notes = useMemo(() => data?.notes ?? [], [data?.notes]);

  useEffect(() => {
    if (data?.doc) setTitle(data.doc.title);
  }, [data?.doc]);

  const targetBlock = useMemo(
    () => (target ? blocks.find((b) => b.id === target.blockId) ?? null : null),
    [blocks, target],
  );

  const targetNotes = useMemo(
    () =>
      target
        ? notes.filter((n) => n.block_id === target.blockId && (n.snippet ?? null) === (target.snippet ?? null))
        : [],
    [notes, target],
  );

  const answerReady = activeKind ? targetNotes.some((n) => n.kind === activeKind && n.level === activeLevel) : false;

  /* ---------------- selection → floating toolbar ---------------- */

  const captureSelection = useCallback(() => {
    if (editing) return;
    const sel = window.getSelection();
    const text = sel?.toString().trim() ?? "";
    if (!sel || sel.isCollapsed || text.length < 2) {
      setSelection(null);
      return;
    }
    const anchor = sel.anchorNode instanceof Element ? sel.anchorNode : sel.anchorNode?.parentElement;
    const blockEl = anchor?.closest("[data-block-id]") as HTMLElement | null;
    if (!blockEl || !readerRef.current?.contains(blockEl)) {
      setSelection(null);
      return;
    }
    const rect = sel.getRangeAt(0).getBoundingClientRect();
    setSelection({
      blockId: blockEl.dataset.blockId!,
      text: text.slice(0, 400),
      x: Math.min(Math.max(rect.left + rect.width / 2, 130), window.innerWidth - 130),
      y: Math.max(rect.top - 8, 56),
    });
  }, [editing]);

  useEffect(() => {
    const clear = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) setSelection(null);
    };
    document.addEventListener("selectionchange", clear);
    return () => document.removeEventListener("selectionchange", clear);
  }, []);

  /* ---------------- asking ---------------- */

  const ask = useCallback(
    (next: AskTarget, kind: InsightKind, level: InsightLevel) => {
      const block = blocks.find((b) => b.id === next.blockId);
      if (!block) return;

      setTarget(next);
      setActiveKind(kind);
      setActiveLevel(level);

      const existing = notes.find(
        (n) =>
          n.block_id === next.blockId &&
          (n.snippet ?? null) === (next.snippet ?? null) &&
          n.kind === kind &&
          n.level === level,
      );
      if (existing) return;

      const idx = blocks.findIndex((b) => b.id === block.id);
      const context = blocks
        .slice(Math.max(0, idx - 1), idx + 2)
        .filter((b) => b.type === "text" || b.type === "heading" || b.type === "quote")
        .map((b) => b.content)
        .join("\n\n");

      insight.mutate(
        { blockId: block.id, kind, level, snippet: next.snippet, text: block.content, context },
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
    [blocks, insight, notes],
  );

  const handlePanelAsk = useCallback(
    (kind: InsightKind, level: InsightLevel) => {
      if (!target) return;
      ask(target, kind, level);
    },
    [ask, target],
  );

  const handleSelectionPick = useCallback(
    (kind: InsightKind) => {
      if (!selection) return;
      ask({ blockId: selection.blockId, snippet: selection.text }, kind, 1);
      setSelection(null);
      window.getSelection()?.removeAllRanges();
    },
    [ask, selection],
  );

  const selectBlock = useCallback((id: string) => {
    setTarget((cur) => (cur?.blockId === id && !cur.snippet ? null : { blockId: id, snippet: null }));
    setActiveKind(null);
    setActiveLevel(1);
  }, []);

  const handleInsert = useCallback(
    (block: NewBlockInput) => {
      insertBlock.mutate(
        { afterPosition: insertAfter ?? null, block },
        { onError: () => toast({ title: "Qo'shib bo'lmadi", variant: "destructive" }) },
      );
      setInsertAfter(undefined);
    },
    [insertAfter, insertBlock],
  );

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

  const panel = targetBlock && (
    <InsightPanel
      blockText={targetBlock.content}
      snippet={target?.snippet}
      notes={targetNotes}
      activeKind={activeKind}
      activeLevel={activeLevel}
      pending={insight.isPending && !answerReady}
      onAsk={handlePanelAsk}
      onClose={() => {
        setTarget(null);
        setActiveKind(null);
      }}
    />
  );

  return (
    <SidebarLayout>
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-6 sm:py-10">
        <div className="flex items-center justify-between gap-3 mb-4">
          <Link
            to="/docs"
            className="inline-flex items-center gap-1.5 text-[13.5px] text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Docs
          </Link>

          <Button
            variant={editing ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setEditing((v) => !v);
              setTarget(null);
              setSelection(null);
            }}
            className="h-9 rounded-full px-3.5 text-[13px]"
          >
            {editing ? <Check className="h-3.5 w-3.5 mr-1.5" /> : <Pencil className="h-3.5 w-3.5 mr-1.5" />}
            {editing ? "Tayyor" : "Tahrirlash"}
          </Button>
        </div>

        {editing ? (
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={() => title.trim() !== data.doc!.title && renameDoc.mutate(title)}
            placeholder="Sarlavha"
            className="w-full bg-transparent outline-none text-[24px] sm:text-[30px] font-semibold tracking-[-0.04em] mb-5"
          />
        ) : (
          <h1 className="text-[24px] sm:text-[30px] font-semibold tracking-[-0.04em] mb-5">{data.doc.title}</h1>
        )}

        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8">
          <div ref={readerRef} onMouseUp={captureSelection} onTouchEnd={captureSelection} className="space-y-0.5">
            {editing && (
              <InsertRow onClick={() => setInsertAfter(null)} />
            )}

            {blocks.map((block) => (
              <div key={block.id}>
                <BlockRow
                  block={block}
                  editing={editing}
                  selected={target?.blockId === block.id}
                  hasNotes={notes.some((n) => n.block_id === block.id)}
                  onSelect={() => selectBlock(block.id)}
                  onChange={(content) => updateBlock.mutate({ id: block.id, content })}
                  onDelete={() => deleteBlock.mutate(block.id)}
                  onSlash={() => setInsertAfter(block.position)}
                />

                {editing && <InsertRow onClick={() => setInsertAfter(block.position)} />}

                {!editing && target?.blockId === block.id && <div className="lg:hidden mt-2 mb-4">{panel}</div>}
              </div>
            ))}

            {blocks.length === 0 && (
              <button
                onClick={() => {
                  setEditing(true);
                  setInsertAfter(null);
                }}
                className="w-full rounded-2xl border border-dashed border-border p-10 text-center hover:border-primary transition-colors"
              >
                <Plus className="h-5 w-5 mx-auto text-muted-foreground mb-2" />
                <p className="text-[14px] text-muted-foreground">Yozishni boshlang</p>
              </button>
            )}
          </div>

          <aside className="hidden lg:block">
            <div className="sticky top-6">
              {panel ?? (
                <div className="rounded-2xl border border-dashed border-border p-6 text-center">
                  <p className="text-[13.5px] text-muted-foreground leading-relaxed">
                    Tushunmagan so'z yoki jumlani belgilang — tushuntirish, misol, grafik yoki sxema oling.
                  </p>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>

      {selection && !editing && <SelectionToolbar target={selection} onPick={handleSelectionPick} />}

      <InsertMenu
        open={insertAfter !== undefined}
        onOpenChange={(open) => !open && setInsertAfter(undefined)}
        onInsert={handleInsert}
      />
    </SidebarLayout>
  );
}

function InsertRow({ onClick }: { onClick: () => void }) {
  return (
    <div className="group relative h-3 flex items-center">
      <button
        onClick={onClick}
        className={cn(
          "flex items-center gap-1.5 w-full opacity-0 group-hover:opacity-100 transition-opacity",
          "text-[11.5px] text-muted-foreground",
        )}
      >
        <Plus className="h-3.5 w-3.5" />
        <span className="h-px flex-1 bg-border" />
      </button>
    </div>
  );
}
