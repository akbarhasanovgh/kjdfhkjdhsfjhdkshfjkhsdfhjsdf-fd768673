import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export type InsightKind = "explain" | "example" | "graph";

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
}

export interface GraphSpec {
  title?: string;
  note?: string;
  xMin?: number;
  xMax?: number;
  expressions: { expr: string; label?: string }[];
  sliders?: { name: string; min: number; max: number; value: number; step?: number }[];
}

export interface DocNote {
  id: string;
  doc_id: string;
  block_id: string;
  kind: InsightKind;
  content: string | null;
  graph: GraphSpec | null;
}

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
        supabase.from("doc_blocks").select("id,doc_id,page,position,content").eq("doc_id", docId!).order("position"),
        supabase.from("doc_notes").select("id,doc_id,block_id,kind,content,graph").eq("doc_id", docId!),
      ]);
      if (docRes.error) throw docRes.error;
      if (blocksRes.error) throw blocksRes.error;
      if (notesRes.error) throw notesRes.error;
      return {
        doc: docRes.data as Doc | null,
        blocks: (blocksRes.data ?? []) as DocBlock[],
        notes: (notesRes.data ?? []) as unknown as DocNote[],
      };
    },
    enabled: !!user && !!docId,
  });
}

/** Splits raw document text into readable blocks (paragraphs). */
export function splitIntoBlocks(text: string): string[] {
  return text
    .split(/\n\s*\n+/)
    .map((p) => p.replace(/[ \t]+/g, " ").trim())
    .filter((p) => p.length > 1);
}

export function useCreateDoc() {
  const { user } = useAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: { title: string; sourceType: "pdf" | "text"; pages: string[][] }) => {
      if (!user) throw new Error("Not authenticated");

      const { data: doc, error } = await supabase
        .from("docs")
        .insert({
          user_id: user.id,
          title: input.title.slice(0, 200) || "Nomsiz hujjat",
          source_type: input.sourceType,
          page_count: input.pages.length,
        })
        .select()
        .single();
      if (error) throw error;

      const rows: { doc_id: string; user_id: string; page: number; position: number; content: string }[] = [];
      let position = 0;
      input.pages.forEach((blocks, pageIdx) => {
        blocks.forEach((content) => {
          rows.push({
            doc_id: doc.id,
            user_id: user.id,
            page: pageIdx + 1,
            position: position++,
            content: content.slice(0, 4000),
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

export function useDocInsight(docId?: string) {
  const { user } = useAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: { blockId: string; kind: InsightKind; text: string; context: string }) => {
      if (!user || !docId) throw new Error("Not authenticated");

      // Cache first — a block/kind pair is only ever generated once.
      const { data: cached } = await supabase
        .from("doc_notes")
        .select("id,doc_id,block_id,kind,content,graph")
        .eq("block_id", input.blockId)
        .eq("kind", input.kind)
        .maybeSingle();
      if (cached) return cached as unknown as DocNote;

      const { data, error } = await supabase.functions.invoke("doc-insight", {
        body: { kind: input.kind, text: input.text, context: input.context },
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
          content: data?.content ?? null,
          graph: data?.graph ?? null,
        })
        .select("id,doc_id,block_id,kind,content,graph")
        .single();
      if (saveErr) throw saveErr;
      return saved as unknown as DocNote;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["doc", docId] }),
  });
}
