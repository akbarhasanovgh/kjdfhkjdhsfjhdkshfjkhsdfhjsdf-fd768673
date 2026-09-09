import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export type InsightKind = "explain" | "example" | "graph" | "diagram";
/** 1 = normal, 2 = simpler, 3 = explained to a 12-year-old. */
export type InsightLevel = 1 | 2 | 3;

export type BlockType = "text" | "heading" | "quote" | "youtube" | "divider";

export interface Doc {
  id: string;
  user_id: string;
  title: string;
  source_type: string;
  file_path: string | null;
  page_count: number;
  created_at: string;
  updated_at: string;
}

export interface DocBlock {
  id: string;
  doc_id: string;
  page: number;
  position: number;
  content: string;
  type: BlockType;
  data: { videoId?: string; url?: string } | null;
}

export interface GraphSpec {
  title?: string;
  note?: string;
  xMin?: number;
  xMax?: number;
  expressions: { expr: string; label?: string }[];
  sliders?: { name: string; min: number; max: number; value: number; step?: number }[];
}

export interface DiagramSpec {
  title?: string;
  note?: string;
  layout?: "flow" | "columns";
  nodes: { id: string; label: string }[];
  edges?: { from: string; to: string; label?: string }[];
}

export interface DocNote {
  id: string;
  doc_id: string;
  block_id: string;
  kind: InsightKind;
  level: InsightLevel;
  snippet: string | null;
  content: string | null;
  graph: (GraphSpec & Partial<DiagramSpec>) | null;
}

const BLOCK_COLS = "id,doc_id,page,position,content,type,data";
const NOTE_COLS = "id,doc_id,block_id,kind,level,snippet,content,graph";

export function useDocs() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["docs", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("docs")
        .select("*")
        .order("updated_at", { ascending: false })
        .range(0, 99);
      if (error) throw error;
      return data as Doc[];
    },
    enabled: !!user,
  });
}

export function useDoc(docId?: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["doc", docId],
    queryFn: async () => {
      const [docRes, blocksRes, notesRes] = await Promise.all([
        supabase.from("docs").select("*").eq("id", docId!).maybeSingle(),
        supabase.from("doc_blocks").select(BLOCK_COLS).eq("doc_id", docId!).order("position"),
        supabase.from("doc_notes").select(NOTE_COLS).eq("doc_id", docId!),
      ]);
      if (docRes.error) throw docRes.error;
      if (blocksRes.error) throw blocksRes.error;
      if (notesRes.error) throw notesRes.error;
      return {
        doc: docRes.data as Doc | null,
        blocks: (blocksRes.data ?? []) as unknown as DocBlock[],
        notes: (notesRes.data ?? []) as unknown as DocNote[],
      };
    },
    enabled: !!user && !!docId,
  });
}

/** Splits raw pasted text into readable blocks (paragraphs). */
export function splitIntoBlocks(text: string): string[] {
  return text
    .split(/\n\s*\n+/)
    .map((p) => p.replace(/[ \t]+/g, " ").trim())
    .filter((p) => p.length > 1);
}

/** Accepts any YouTube link/ID and returns the bare video id. */
export function parseYouTubeId(input: string): string | null {
  const value = input.trim();
  if (/^[\w-]{11}$/.test(value)) return value;
  const match = value.match(
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/,
  );
  return match?.[1] ?? null;
}

export interface NewBlockInput {
  content: string;
  type?: BlockType;
  data?: DocBlock["data"];
}

export function useCreateDoc() {
  const { user } = useAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: { title: string; sourceType: "pdf" | "text" | "blank"; pages: NewBlockInput[][] }) => {
      if (!user) throw new Error("Not authenticated");

      const { data: doc, error } = await supabase
        .from("docs")
        .insert({
          user_id: user.id,
          title: input.title.slice(0, 200) || "Nomsiz hujjat",
          source_type: input.sourceType,
          page_count: Math.max(1, input.pages.length),
        })
        .select()
        .single();
      if (error) throw error;

      const rows: {
        doc_id: string;
        user_id: string;
        page: number;
        position: number;
        content: string;
        type: string;
        data: DocBlock["data"];
      }[] = [];
      let position = 0;
      input.pages.forEach((blocks, pageIdx) => {
        blocks.forEach((block) => {
          rows.push({
            doc_id: doc.id,
            user_id: user.id,
            page: pageIdx + 1,
            position: position++,
            content: block.content.slice(0, 4000),
            type: block.type ?? "text",
            data: block.data ?? null,
          });
        });
      });

      for (let i = 0; i < rows.length; i += 200) {
        const { error: blockErr } = await supabase.from("doc_blocks").insert(rows.slice(i, i + 200));
        if (blockErr) throw blockErr;
      }

      return doc as Doc;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["docs"] }),
  });
}

export function useDeleteDoc() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("docs").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["docs"] }),
  });
}

export function useRenameDoc(docId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (title: string) => {
      const { error } = await supabase
        .from("docs")
        .update({ title: title.trim().slice(0, 200) || "Nomsiz hujjat" })
        .eq("id", docId!);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["doc", docId] });
      qc.invalidateQueries({ queryKey: ["docs"] });
    },
  });
}

export function useUpdateBlock(docId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id: string; content?: string; type?: BlockType; data?: DocBlock["data"] }) => {
      const patch: Record<string, unknown> = {};
      if (input.content !== undefined) patch.content = input.content.slice(0, 4000);
      if (input.type !== undefined) patch.type = input.type;
      if (input.data !== undefined) patch.data = input.data;
      const { error } = await supabase.from("doc_blocks").update(patch).eq("id", input.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["doc", docId] }),
  });
}

/** Inserts a block right after `afterPosition` (or at the top when null). */
export function useInsertBlock(docId?: string) {
  const { user } = useAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: { afterPosition: number | null; block: NewBlockInput; page?: number }) => {
      if (!user || !docId) throw new Error("Not authenticated");
      const position = input.afterPosition === null ? -1 : input.afterPosition;

      const { data, error } = await supabase
        .from("doc_blocks")
        .insert({
          doc_id: docId,
          user_id: user.id,
          page: input.page ?? 1,
          // Fractional-free ordering: shift by 0 and rely on re-numbering below.
          position: position + 1,
          content: input.block.content.slice(0, 4000),
          type: input.block.type ?? "text",
          data: input.block.data ?? null,
        })
        .select(BLOCK_COLS)
        .single();
      if (error) throw error;

      // Push every following block down so ordering stays stable.
      const { data: rest } = await supabase
        .from("doc_blocks")
        .select("id,position")
        .eq("doc_id", docId)
        .gte("position", position + 1)
        .neq("id", (data as { id: string }).id)
        .order("position");

      if (rest?.length) {
        await Promise.all(
          rest.map((b, i) =>
            supabase
              .from("doc_blocks")
              .update({ position: position + 2 + i })
              .eq("id", b.id),
          ),
        );
      }

      return data as unknown as DocBlock;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["doc", docId] }),
  });
}

export function useDeleteBlock(docId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("doc_blocks").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["doc", docId] }),
  });
}

export function useDocInsight(docId?: string) {
  const { user } = useAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      blockId: string;
      kind: InsightKind;
      level?: InsightLevel;
      /** Highlighted phrase inside the block, when the user selected one. */
      snippet?: string | null;
      text: string;
      context: string;
    }) => {
      if (!user || !docId) throw new Error("Not authenticated");
      const level = input.level ?? 1;
      const snippet = input.snippet?.trim() ? input.snippet.trim().slice(0, 400) : null;

      // Cache first — a block/kind/level/snippet combination is generated once, ever.
      let cacheQuery = supabase
        .from("doc_notes")
        .select(NOTE_COLS)
        .eq("block_id", input.blockId)
        .eq("kind", input.kind)
        .eq("level", level);
      cacheQuery = snippet ? cacheQuery.eq("snippet", snippet) : cacheQuery.is("snippet", null);
      const { data: cached } = await cacheQuery.maybeSingle();
      if (cached) return cached as unknown as DocNote;

      const { data, error } = await supabase.functions.invoke("doc-insight", {
        body: { kind: input.kind, level, text: snippet ?? input.text, context: input.context },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      const { data: saved, error: saveErr } = await supabase
        .from("doc_notes")
        .insert({
          doc_id: docId,
          block_id: input.blockId,
          user_id: user.id,
          kind: input.kind,
          level,
          snippet,
          content: data?.content ?? null,
          graph: data?.graph ?? null,
        })
        .select(NOTE_COLS)
        .single();
      if (saveErr) throw saveErr;
      return saved as unknown as DocNote;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["doc", docId] }),
  });
}
