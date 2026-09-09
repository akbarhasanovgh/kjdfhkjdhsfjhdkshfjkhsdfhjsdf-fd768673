import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export type InsightKind = "explain" | "example" | "graph" | "diagram";
/** 1 = normal, 2 = simpler, 3 = explained to a 12-year-old. */
export type InsightLevel = 1 | 2 | 3;

export type BlockType = "text" | "heading" | "quote" | "youtube" | "divider";

export interface QuizQuestion {
  q: string;
  options: string[];
  answer: number;
  why?: string;
}

export interface Doc {
  id: string;
  user_id: string;
  title: string;
  source_type: string;
  file_path: string | null;
  summary: string | null;
  quiz: { questions: QuizQuestion[] } | null;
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
  graph: (GraphSpec & DiagramSpec) | null;
}

const BLOCK_COLS = "id,doc_id,page,position,content,type,data";
const NOTE_COLS = "id,doc_id,block_id,kind,level,snippet,content,graph";
/** Storage bucket limit for the original PDF. */
export const MAX_PDF_BYTES = 20 * 1024 * 1024;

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
      return data as unknown as Doc[];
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
        doc: (docRes.data ?? null) as unknown as Doc | null,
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
    mutationFn: async (input: {
      title: string;
      sourceType: "pdf" | "text" | "blank";
      pages: NewBlockInput[][];
      /** Original PDF, kept so the reader can show the real pages. */
      file?: File | null;
    }) => {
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

      // Store the original PDF privately so the left pane can show real pages.
      let filePath: string | null = null;
      if (input.file && input.file.size <= MAX_PDF_BYTES) {
        const path = `${user.id}/${doc.id}.pdf`;
        const { error: upErr } = await supabase.storage
          .from("docs")
          .upload(path, input.file, { contentType: "application/pdf", upsert: true });
        if (!upErr) {
          filePath = path;
          await supabase.from("docs").update({ file_path: path }).eq("id", doc.id);
        }
      }

      return { ...(doc as unknown as Doc), file_path: filePath };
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

/** Signed URL for the stored original PDF (private bucket). */
export function useDocFileUrl(filePath?: string | null) {
  return useQuery({
    queryKey: ["doc-file", filePath],
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("docs").createSignedUrl(filePath!, 60 * 60);
      if (error) throw error;
      return data.signedUrl;
    },
    enabled: !!filePath,
    staleTime: 50 * 60 * 1000,
  });
}

export interface ChatMessage {
  id: string;
  doc_id: string;
  role: "user" | "assistant";
  content: string;
  snippet: string | null;
  created_at: string;
}

export function useDocChat(docId?: string) {
  const { user } = useAuth();
  const qc = useQueryClient();

  const messages = useQuery({
    queryKey: ["doc-chat", docId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("doc_chat_messages")
        .select("id,doc_id,role,content,snippet,created_at")
        .eq("doc_id", docId!)
        .order("created_at", { ascending: true })
        .range(0, 199);
      if (error) throw error;
      return (data ?? []) as unknown as ChatMessage[];
    },
    enabled: !!user && !!docId,
  });

  const send = useMutation({
    mutationFn: async (input: { question: string; snippet?: string | null }) => {
      if (!user || !docId) throw new Error("Not authenticated");
      const question = input.question.trim().slice(0, 1000);
      const snippet = input.snippet?.trim() ? input.snippet.trim().slice(0, 1200) : null;

      await supabase
        .from("doc_chat_messages")
        .insert({ doc_id: docId, user_id: user.id, role: "user", content: question, snippet });
      qc.invalidateQueries({ queryKey: ["doc-chat", docId] });

      const history = (messages.data ?? []).slice(-8).map((m) => ({ role: m.role, content: m.content }));
      const { data, error } = await supabase.functions.invoke("doc-chat", {
        body: { docId, mode: "chat", question, snippet, history },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      const answer = String(data?.content ?? "").trim();
      if (!answer) throw new Error("Javob kelmadi");

      await supabase
        .from("doc_chat_messages")
        .insert({ doc_id: docId, user_id: user.id, role: "assistant", content: answer, snippet: null });
      return answer;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["doc-chat", docId] }),
  });

  const clear = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("doc_chat_messages").delete().eq("doc_id", docId!);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["doc-chat", docId] }),
  });

  return { messages, send, clear };
}

/** Generates the summary once and stores it on the document. */
export function useDocSummary(docId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("doc-chat", { body: { docId, mode: "summary" } });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      const summary = String(data?.content ?? "").trim();
      if (!summary) throw new Error("Konspekt tuzilmadi");
      await supabase.from("docs").update({ summary }).eq("id", docId!);
      return summary;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["doc", docId] });
      qc.invalidateQueries({ queryKey: ["docs"] });
    },
  });
}

/** Generates the 5-question quiz once and stores it on the document. */
export function useDocQuiz(docId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("doc-chat", { body: { docId, mode: "quiz" } });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      const quiz = data?.quiz as { questions: QuizQuestion[] } | undefined;
      if (!quiz?.questions?.length) throw new Error("Test tuzilmadi");
      await supabase.from("docs").update({ quiz: quiz as never }).eq("id", docId!);
      return quiz;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["doc", docId] }),
  });
}

/**
 * Insight for a snippet that has no block behind it (original PDF pane).
 * Result lives in component state instead of doc_notes.
 */
export function useAdhocInsight() {
  return useMutation({
    mutationFn: async (input: { kind: InsightKind; level?: InsightLevel; text: string; context?: string }) => {
      const { data, error } = await supabase.functions.invoke("doc-insight", {
        body: {
          kind: input.kind,
          level: input.level ?? 1,
          text: input.text.slice(0, 1200),
          context: (input.context ?? input.text).slice(0, 2000),
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      return {
        content: (data?.content as string | null) ?? null,
        graph: (data?.graph as (GraphSpec & DiagramSpec) | null) ?? null,
      };
    },
  });
}
