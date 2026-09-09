import { useEffect, useRef, useState } from "react";
import { GripVertical, Trash2, Youtube } from "lucide-react";
import { MathBlock } from "@/components/learning/MathRenderer";
import type { BlockType, DocBlock } from "@/hooks/useDocs";
import { cn } from "@/lib/utils";

interface Props {
  block: DocBlock;
  editing: boolean;
  selected: boolean;
  hasNotes: boolean;
  onSelect: () => void;
  onChange: (content: string) => void;
  onDelete: () => void;
  onSlash: () => void;
}

function AutoTextarea({
  value,
  onChange,
  onSlash,
  className,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  onSlash: () => void;
  className?: string;
  placeholder?: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState(value);

  useEffect(() => setDraft(value), [value]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [draft]);

  return (
    <textarea
      ref={ref}
      value={draft}
      placeholder={placeholder}
      onChange={(e) => {
        const next = e.target.value;
        if (next === "/") {
          onSlash();
          return;
        }
        setDraft(next);
      }}
      onBlur={() => draft !== value && onChange(draft)}
      rows={1}
      className={cn(
        "w-full resize-none bg-transparent outline-none",
        "rounded-xl px-3 py-2 -mx-3 focus:bg-secondary/60",
        "transition-colors duration-150",
        className,
      )}
    />
  );
}

export function BlockRow({ block, editing, selected, hasNotes, onSelect, onChange, onDelete, onSlash }: Props) {
  if (block.type === "divider") {
    return (
      <div className="group relative py-3">
        <div className="h-px bg-border" />
        {editing && (
          <button
            onClick={onDelete}
            className="absolute right-0 top-1 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-opacity"
            aria-label="O'chirish"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    );
  }

  if (block.type === "youtube") {
    const id = block.data?.videoId;
    return (
      <div className="group relative my-3">
        {id ? (
          <div className="overflow-hidden rounded-2xl border border-border aspect-video">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${id}`}
              title={block.content || "YouTube"}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              loading="lazy"
              className="w-full h-full"
            />
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-border p-6 text-center text-[13px] text-muted-foreground">
            <Youtube className="h-4 w-4 mx-auto mb-1.5" />
            Video havolasi noto'g'ri
          </div>
        )}
        {block.content && <p className="text-[12.5px] text-muted-foreground mt-1.5">{block.content}</p>}
        {editing && (
          <button
            onClick={onDelete}
            className="absolute -right-1 -top-1 rounded-full bg-background border border-border p-1.5 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-opacity"
            aria-label="O'chirish"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    );
  }

  const isHeading = block.type === "heading";
  const isQuote = block.type === "quote";

  const textClass = cn(
    isHeading && "text-[19px] sm:text-[21px] font-semibold tracking-[-0.03em] leading-snug",
    isQuote && "text-[15px] leading-[1.8] italic text-muted-foreground",
    !isHeading && !isQuote && "text-[16px] leading-[1.85]",
  );

  if (editing) {
    return (
      <div className="group relative flex items-start gap-1">
        <GripVertical className="h-4 w-4 mt-2.5 shrink-0 text-transparent group-hover:text-muted-foreground/40 transition-colors" />
        <AutoTextarea
          value={block.content}
          onChange={onChange}
          onSlash={onSlash}
          placeholder="Yozing yoki / bosing..."
          className={textClass}
        />
        <button
          onClick={onDelete}
          className="mt-2 shrink-0 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-opacity"
          aria-label="O'chirish"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div
      data-block-id={block.id}
      onClick={onSelect}
      className={cn(
        "cursor-text rounded-xl px-3 py-1.5 -mx-3",
        "transition-colors duration-150",
        isQuote && "border-l-2 border-border pl-4",
        selected ? "bg-primary/[0.06] ring-1 ring-primary/25" : "hover:bg-secondary/70",
      )}
    >
      <MathBlock text={block.content} className={cn(textClass, hasNotes && !selected && "decoration-primary/40")} />
    </div>
  );
}

export const BLOCK_LABELS: Record<BlockType, string> = {
  text: "Matn",
  heading: "Sarlavha",
  quote: "Iqtibos",
  youtube: "YouTube video",
  divider: "Ajratuvchi chiziq",
};
