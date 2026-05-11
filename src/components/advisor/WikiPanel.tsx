// WikiPanel — inline Wikipedia reader for the AI Advisor.
//
// Two display modes driven by `target`:
//   • { kind: "search", query }  → server-side hits (up to 10), pick to read
//   • { kind: "page", title }    → full sanitized article, scrollable
//
// The reader is deep-link aware: any internal article link inside the rendered
// HTML is rewritten by the edge function to `wiki:Slug`. We intercept clicks
// on those links and load the next article in-place — so users can navigate
// the encyclopedia without ever leaving the chat.
//
// Language follows the picker on the composer (uz | en). Switching languages
// re-fetches the same target.

import { useEffect, useMemo, useRef, useState } from "react";
import { sanitizeHtml } from "@/lib/sanitizeHtml";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, ArrowLeft, ExternalLink, Search as SearchIcon, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type WikiTarget =
  | { kind: "search"; query: string }
  | { kind: "page"; title: string };

interface SearchHit {
  title: string;
  snippet: string;
  pageid: number;
  url: string;
}

interface WikiPage {
  title: string;
  pageid: number | null;
  summary: string | null;
  description: string | null;
  thumbnail: string | null;
  canonicalUrl: string;
  html: string;
  sections: Array<{ level: number; line: string; anchor?: string }>;
}

interface Props {
  target: WikiTarget;
  lang: "uz" | "en";
  onClose?: () => void;
}

export function WikiPanel({ target, lang, onClose }: Props) {
  // History stack so a Back button can step through articles the user opened.
  const [stack, setStack] = useState<WikiTarget[]>([target]);
  const current = stack[stack.length - 1];

  // Reset stack whenever the parent passes a *new* root target
  useEffect(() => {
    setStack([target]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target.kind === "search" ? `s:${target.query}` : `p:${target.title}`]);

  const goBack = () => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s));
  const openPage = (title: string) =>
    setStack((s) => [...s, { kind: "page", title }]);

  return (
    <div className="rounded-2xl border border-border/70 bg-card overflow-hidden">
      {/* header */}
      <div className="flex items-center gap-2 px-3.5 py-2.5 border-b border-border/60 bg-secondary/30">
        {stack.length > 1 ? (
          <button
            onClick={goBack}
            aria-label="Orqaga"
            className="h-7 w-7 rounded-full hover:bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.4} />
          </button>
        ) : (
          <div className="h-7 w-7 rounded-full bg-foreground text-background flex items-center justify-center text-[10px] font-bold tracking-tight">
            W
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            Wikipedia · {lang.toUpperCase()}
          </div>
          <div className="text-[13px] font-semibold tracking-tight text-foreground truncate">
            {current.kind === "search" ? `"${current.query}"` : current.title}
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            aria-label="Yopish"
            className="h-7 w-7 rounded-full hover:bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="h-3.5 w-3.5" strokeWidth={2.4} />
          </button>
        )}
      </div>

      {current.kind === "search" ? (
        <SearchView
          query={current.query}
          lang={lang}
          onPick={(title) => openPage(title)}
        />
      ) : (
        <PageView title={current.title} lang={lang} onInternalLink={openPage} />
      )}
    </div>
  );
}

// ─── Search results ─────────────────────────────────────────────────────────
function SearchView({
  query,
  lang,
  onPick,
}: {
  query: string;
  lang: "uz" | "en";
  onPick: (title: string) => void;
}) {
  const [hits, setHits] = useState<SearchHit[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setHits(null);
    setError(null);
    (async () => {
      try {
        const { data, error } = await supabase.functions.invoke("wiki", {
          body: { mode: "search", query, lang },
        });
        if (!alive) return;
        if (error) throw error;
        setHits(Array.isArray(data?.results) ? data.results : []);
      } catch (e: any) {
        if (!alive) return;
        setError(e?.message || "Qidiruvda xatolik");
      }
    })();
    return () => {
      alive = false;
    };
  }, [query, lang]);

  if (error) {
    return (
      <div className="px-4 py-6 text-sm text-muted-foreground">
        <SearchIcon className="h-4 w-4 inline mr-1.5 -mt-0.5" />
        {error}
      </div>
    );
  }
  if (hits === null) {
    return (
      <div className="flex items-center gap-2 px-4 py-6 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        Qidirilmoqda…
      </div>
    );
  }
  if (hits.length === 0) {
    return (
      <div className="px-4 py-6 text-sm text-muted-foreground">
        Hech narsa topilmadi.
      </div>
    );
  }
  return (
    <ul className="divide-y divide-border/60 max-h-[60vh] overflow-y-auto scrollbar-thin">
      {hits.map((h) => (
        <li key={h.pageid}>
          <button
            type="button"
            onClick={() => onPick(h.title)}
            className="w-full text-left px-4 py-3 hover:bg-secondary/60 transition-colors"
          >
            <div className="text-sm font-semibold tracking-tight text-foreground">
              {h.title}
            </div>
            {h.snippet && (
              <div className="text-[12px] leading-snug text-muted-foreground mt-0.5 line-clamp-2">
                {h.snippet}…
              </div>
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}

// ─── Article reader ─────────────────────────────────────────────────────────
function PageView({
  title,
  lang,
  onInternalLink,
}: {
  title: string;
  lang: "uz" | "en";
  onInternalLink: (title: string) => void;
}) {
  const [page, setPage] = useState<WikiPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const articleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    setPage(null);
    setError(null);
    (async () => {
      try {
        const { data, error } = await supabase.functions.invoke("wiki", {
          body: { mode: "page", title, lang },
        });
        if (!alive) return;
        if (error) throw error;
        if (!data?.page) throw new Error("Maqola topilmadi");
        setPage(data.page);
      } catch (e: any) {
        if (!alive) return;
        setError(e?.message || "Maqolani yuklashda xatolik");
      }
    })();
    return () => {
      alive = false;
    };
  }, [title, lang]);

  // Intercept clicks on internal `wiki:Slug` links to navigate in-place.
  useEffect(() => {
    const root = articleRef.current;
    if (!root) return;
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.("a") as HTMLAnchorElement | null;
      if (!a) return;
      const href = a.getAttribute("href") || "";
      if (href.startsWith("wiki:")) {
        e.preventDefault();
        const slug = decodeURIComponent(href.slice(5).split("#")[0]).replace(/_/g, " ");
        if (slug) onInternalLink(slug);
      }
    };
    root.addEventListener("click", onClick);
    return () => root.removeEventListener("click", onClick);
  }, [page, onInternalLink]);

  const sections = useMemo(
    () => (page?.sections ?? []).filter((s) => s.level <= 2 && s.line),
    [page],
  );

  if (error) {
    return (
      <div className="px-4 py-6 text-sm text-muted-foreground">{error}</div>
    );
  }
  if (!page) {
    return (
      <div className="flex items-center gap-2 px-4 py-6 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        Maqola yuklanmoqda…
      </div>
    );
  }

  return (
    <div className="max-h-[70vh] overflow-y-auto scrollbar-thin">
      {/* Hero */}
      <div className="px-4 pt-4 pb-3">
        <div className="flex items-start gap-3">
          {page.thumbnail && (
            <img
              src={page.thumbnail}
              alt=""
              className="w-16 h-16 rounded-lg object-cover border border-border/60 shrink-0"
              loading="lazy"
            />
          )}
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold tracking-tight text-foreground leading-tight">
              {page.title}
            </h2>
            {page.description && (
              <p className="text-[12px] text-muted-foreground mt-0.5">
                {page.description}
              </p>
            )}
            <a
              href={page.canonicalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 mt-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              wikipedia.org
              <ExternalLink className="h-3 w-3" strokeWidth={2.2} />
            </a>
          </div>
        </div>

        {page.summary && (
          <p className="text-sm leading-relaxed text-foreground/90 mt-3">
            {page.summary}
          </p>
        )}

        {sections.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {sections.slice(0, 8).map((s) => (
              <a
                key={s.anchor}
                href={`#${s.anchor}`}
                className="text-[11px] px-2 py-0.5 rounded-full bg-secondary/60 hover:bg-secondary text-muted-foreground hover:text-foreground border border-border/50 transition-colors"
              >
                {s.line}
              </a>
            ))}
          </div>
        )}
      </div>

      {/* Article body — the sanitized HTML we got from /wiki */}
      <div
        ref={articleRef}
        className={cn(
          "px-4 pb-5 wiki-article",
          // Prose-like styling without pulling in @tailwindcss/typography
          "text-[13.5px] leading-[1.65] text-foreground/90",
          "[&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2",
          "[&_a:hover]:text-primary/80",
          "[&_h2]:text-base [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:mt-5 [&_h2]:mb-2 [&_h2]:text-foreground [&_h2]:border-b [&_h2]:border-border/60 [&_h2]:pb-1",
          "[&_h3]:text-sm [&_h3]:font-semibold [&_h3]:tracking-tight [&_h3]:mt-4 [&_h3]:mb-1.5 [&_h3]:text-foreground",
          "[&_h4]:text-[13px] [&_h4]:font-semibold [&_h4]:mt-3 [&_h4]:mb-1 [&_h4]:text-foreground",
          "[&_p]:my-2",
          "[&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-2",
          "[&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-2",
          "[&_li]:my-0.5",
          "[&_img]:my-2 [&_img]:rounded-lg [&_img]:max-w-full [&_img]:h-auto [&_img]:border [&_img]:border-border/40",
          "[&_table]:my-3 [&_table]:text-[12px] [&_table]:border-collapse [&_table]:w-full",
          "[&_th]:bg-secondary [&_th]:px-2 [&_th]:py-1 [&_th]:text-left [&_th]:border [&_th]:border-border/60",
          "[&_td]:px-2 [&_td]:py-1 [&_td]:border [&_td]:border-border/60 [&_td]:align-top",
          "[&_.thumb]:my-2 [&_.thumbcaption]:text-[11px] [&_.thumbcaption]:text-muted-foreground [&_.thumbcaption]:mt-1",
          "[&_.infobox]:hidden",
          "[&_.navbox]:hidden",
          "[&_.reference]:hidden",
          "[&_.mw-empty-elt]:hidden",
          "[&_.hatnote]:text-[12px] [&_.hatnote]:text-muted-foreground [&_.hatnote]:italic [&_.hatnote]:my-1.5",
        )}
        dangerouslySetInnerHTML={{ __html: sanitizeHtml(page.html) }}
      />
    </div>
  );
}
