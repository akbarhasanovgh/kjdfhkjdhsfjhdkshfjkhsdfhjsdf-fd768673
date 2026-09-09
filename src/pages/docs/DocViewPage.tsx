import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Check, Loader2, MessageSquare, Pencil, Plus } from "lucide-react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { PdfViewer } from "@/components/docs/PdfViewer";
import { DocAiPanel } from "@/components/docs/DocAiPanel";
import { BlockRow } from "@/components/docs/BlockRow";
import { InsertMenu } from "@/components/docs/InsertMenu";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  useDeleteBlock,
  useDoc,
  useDocFileUrl,
  useInsertBlock,
  useRenameDoc,
  useUpdateBlock,
  type NewBlockInput,
} from "@/hooks/useDocs";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export default function DocViewPage() {
  const { docId } = useParams<{ docId: string }>();
  const { data, isLoading } = useDoc(docId);
  const updateBlock = useUpdateBlock(docId);
  const insertBlock = useInsertBlock(docId);
  const deleteBlock = useDeleteBlock(docId);
  const renameDoc = useRenameDoc(docId);

  const doc = data?.doc ?? null;
  const { data: fileUrl } = useDocFileUrl(doc?.file_path);
  const isMobile = useIsMobile();

  const [editing, setEditing] = useState(false);
  const [snippet, setSnippet] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [insertAfter, setInsertAfter] = useState<number | null | undefined>(undefined);
  const [title, setTitle] = useState("");
  const readerRef = useRef<HTMLDivElement>(null);

  const blocks = useMemo(() => data?.blocks ?? [], [data?.blocks]);

  useEffect(() => {
    if (doc) setTitle(doc.title);
  }, [doc]);

  /** Any selection inside the left pane becomes the AI panel's context. */
  const captureSelection = useCallback(() => {
    if (editing) return;
    const sel = window.getSelection();
    const text = sel?.toString().trim() ?? "";
    if (!text || text.length < 2) return;
    const anchor = sel?.anchorNode instanceof Element ? sel.anchorNode : sel?.anchorNode?.parentElement;
    if (!anchor || !readerRef.current?.contains(anchor)) return;
    setSnippet(text.slice(0, 1200));
    if (window.innerWidth < 1024) setPanelOpen(true);
  }, [editing]);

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

  if (!doc) {
    return (
      <SidebarLayout>
        <div className="py-24 text-center">
          <p className="text-[15px] text-muted-foreground">Hujjat topilmadi.</p>
          <Link to="/docs" className="mt-2 inline-block text-[14px] text-primary">
            Docs'ga qaytish
          </Link>
        </div>
      </SidebarLayout>
    );
  }

  const aiPanel = <DocAiPanel doc={doc} snippet={snippet} onClearSnippet={() => setSnippet(null)} />;

  const reader = fileUrl ? (
    <PdfViewer url={fileUrl} className="bg-secondary/60" />
  ) : (
    <div className="h-full overflow-y-auto px-4 py-6 sm:px-8">
      <div className="mx-auto w-full max-w-[46rem] space-y-0.5">
        {editing && <InsertRow onClick={() => setInsertAfter(null)} />}

        {blocks.map((block) => (
          <div key={block.id}>
            <BlockRow
              block={block}
              editing={editing}
              selected={false}
              hasNotes={false}
              onSelect={() => undefined}
              onChange={(content) => updateBlock.mutate({ id: block.id, content })}
              onDelete={() => deleteBlock.mutate(block.id)}
              onSlash={() => setInsertAfter(block.position)}
            />
            {editing && <InsertRow onClick={() => setInsertAfter(block.position)} />}
          </div>
        ))}

        {blocks.length === 0 && (
          <button
            onClick={() => {
              setEditing(true);
              setInsertAfter(null);
            }}
            className="w-full rounded-2xl border border-dashed border-border p-10 text-center transition-colors hover:border-primary"
          >
            <Plus className="mx-auto mb-2 h-5 w-5 text-muted-foreground" />
            <p className="text-[14px] text-muted-foreground">Yozishni boshlang</p>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <SidebarLayout>
      <div className="flex h-[calc(100svh-3.5rem)] flex-col">
        {/* header */}
        <div className="flex shrink-0 items-center gap-3 border-b border-border px-4 py-2.5 sm:px-5">
          <Link
            to="/docs"
            className="inline-flex items-center gap-1.5 text-[13.5px] text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Docs</span>
          </Link>

          <div className="min-w-0 flex-1">
            {editing && !fileUrl ? (
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={() => title.trim() !== doc.title && renameDoc.mutate(title)}
                placeholder="Sarlavha"
                className="w-full bg-transparent text-[15px] font-semibold tracking-[-0.02em] outline-none"
              />
            ) : (
              <h1 className="truncate text-[15px] font-semibold tracking-[-0.02em]">{doc.title}</h1>
            )}
          </div>

          {!fileUrl && (
            <Button
              variant={editing ? "default" : "ghost"}
              size="sm"
              onClick={() => {
                setEditing((v) => !v);
                setSnippet(null);
              }}
              className="h-9 shrink-0 rounded-full px-3.5 text-[13px]"
            >
              {editing ? <Check className="mr-1.5 h-3.5 w-3.5" /> : <Pencil className="mr-1.5 h-3.5 w-3.5" />}
              {editing ? "Tayyor" : "Tahrirlash"}
            </Button>
          )}
        </div>

        {/* workspace */}
        <div className="flex min-h-0 flex-1">
          <div
            ref={readerRef}
            onMouseUp={captureSelection}
            onTouchEnd={captureSelection}
            className="min-w-0 flex-1"
          >
            {reader}
          </div>

          <aside className="hidden w-[380px] shrink-0 border-l border-border lg:block xl:w-[420px]">{aiPanel}</aside>
        </div>
      </div>

      {/* mobile AI panel */}
      {isMobile && (
      <button
        onClick={() => setPanelOpen(true)}
        className="fixed bottom-20 right-4 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg lg:hidden"
        aria-label="AI yordamchi"
      >
        <MessageSquare className="h-5 w-5" />
      </button>
      )}

      {isMobile && (
        <Sheet open={panelOpen} onOpenChange={setPanelOpen}>
          <SheetContent side="bottom" className="h-[85svh] rounded-t-2xl p-0">
            <div className="h-full pt-6">{aiPanel}</div>
          </SheetContent>
        </Sheet>
      )}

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
    <div className="group relative flex h-3 items-center">
      <button
        onClick={onClick}
        className={cn(
          "flex w-full items-center gap-1.5 opacity-0 transition-opacity group-hover:opacity-100",
          "text-[11.5px] text-muted-foreground",
        )}
      >
        <Plus className="h-3.5 w-3.5" />
        <span className="h-px flex-1 bg-border" />
      </button>
    </div>
  );
}
