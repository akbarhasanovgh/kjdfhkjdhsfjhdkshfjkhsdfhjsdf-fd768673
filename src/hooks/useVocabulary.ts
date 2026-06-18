import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

export interface VocabSet {
  id: string;
  name: string;
  exam_type: string;
  category: string;
  description: string | null;
  word_count: number;
  is_active: boolean;
  order_index: number;
}

export interface VocabWord {
  id: string;
  set_id: string;
  word: string;
  definition: string;
  uzbek_translation: string | null;
  example_sentence: string | null;
  part_of_speech: string | null;
  pronunciation: string | null;
  difficulty: string;
  order_index: number;
}

export interface UserVocabWord {
  id: string;
  user_id: string;
  word: string;
  definition: string | null;
  uzbek_translation: string | null;
  example_sentence: string | null;
  part_of_speech: string | null;
  pronunciation: string | null;
  audio_url: string | null;
  source: string;
  source_context: string | null;
  vocab_word_id: string | null;
  exam_type: string | null;
  difficulty: string | null;
  is_learned: boolean;
  created_at: string;
}

export interface UserVocabProgress {
  id: string;
  user_id: string;
  user_vocab_word_id: string | null;
  vocab_word_id: string | null;
  ease_factor: number;
  interval_days: number;
  repetitions: number;
  next_review_at: string;
  times_reviewed: number;
  times_correct: number;
  last_reviewed_at: string | null;
}

// Fetch vocab sets
export function useVocabSets(examType?: string) {
  return useQuery({
    queryKey: ["vocab-sets", examType],
    queryFn: async () => {
      let query = supabase
        .from("vocab_sets")
        .select("*")
        .eq("is_active", true)
        .order("order_index");

      if (examType) {
        query = query.eq("exam_type", examType);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as VocabSet[];
    },
  });
}

// Fetch words in a set
export function useVocabWords(setId?: string) {
  return useQuery({
    queryKey: ["vocab-words", setId],
    queryFn: async () => {
      if (!setId) return [];
      const { data, error } = await supabase
        .from("vocab_words")
        .select("*")
        .eq("set_id", setId)
        .order("order_index");

      if (error) throw error;
      return data as VocabWord[];
    },
    enabled: !!setId,
  });
}

// Fetch user's saved words — paginated to defeat Supabase's 1000-row default cap
export function useUserVocabWords() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["user-vocab-words", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { fetchAllPages } = await import("@/lib/supabaseQuery");
      const data = await fetchAllPages<UserVocabWord>((from, to) =>
        supabase
          .from("user_vocab_words")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .range(from, to)
      );
      return data;
    },
    enabled: !!user,
  });
}

// Save a word (from test or manual) — enforces tier-based monthly limit
export function useSaveVocabWord() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (word: {
      word: string;
      definition?: string;
      uzbek_translation?: string;
      example_sentence?: string;
      part_of_speech?: string;
      pronunciation?: string;
      audio_url?: string;
      source?: string;
      source_context?: string;
      vocab_word_id?: string;
      exam_type?: string;
      difficulty?: string;
      /**
       * Skip the monthly `vocab_word_save` limit. Use this for saves that
       * originate from our own curated sets (SAT/IELTS must-know, etc.) —
       * those are unlimited. The limit only applies to user-initiated saves
       * from stories / reading (where the user highlights a word).
       */
      skipLimit?: boolean;
    }) => {
      if (!user) throw new Error("Not authenticated");

      const { skipLimit, ...payload } = word;

      // Enforce monthly vocab save limit only for ad-hoc saves (stories, manual).
      if (!skipLimit) {
        const { data: canSave, error: limitErr } = await supabase.rpc("check_usage_limit", {
          target_user_id: user.id,
          limit_type: "vocab_word_save",
        });
        if (limitErr) throw limitErr;
        if (canSave === false) {
          throw new Error(
            "Lug'at saqlash limiti tugadi. Obunangizni yangilang yoki keyingi oyda qayta urinib ko'ring!"
          );
        }
      }

      // Check if word already exists
      const { data: existing } = await supabase
        .from("user_vocab_words")
        .select("id")
        .eq("user_id", user.id)
        .eq("word", payload.word.toLowerCase().trim())
        .maybeSingle();

      if (existing) {
        throw new Error("Bu so'z allaqachon saqlangan");
      }

      const { data, error } = await supabase
        .from("user_vocab_words")
        .insert({
          user_id: user.id,
          word: payload.word.toLowerCase().trim(),
          definition: payload.definition || null,
          uzbek_translation: payload.uzbek_translation || null,
          example_sentence: payload.example_sentence || null,
          part_of_speech: payload.part_of_speech || null,
          pronunciation: payload.pronunciation || null,
          audio_url: payload.audio_url || null,
          source: payload.source || "manual",
          source_context: payload.source_context || null,
          vocab_word_id: payload.vocab_word_id || null,
          exam_type: payload.exam_type || null,
          difficulty: payload.difficulty || "medium",
        })
        .select()
        .single();

      if (error) throw error;

      // Increment usage counter only when the limit applied.
      if (!skipLimit) {
        await supabase.rpc("increment_usage", {
          target_user_id: user.id,
          limit_type: "vocab_word_save",
        });
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-vocab-words"] });
      queryClient.invalidateQueries({ queryKey: ["usage"] });
      queryClient.invalidateQueries({ queryKey: ["user-stats"] });
      toast.success("So'z saqlandi!");
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}

// Delete a saved word
export function useDeleteVocabWord() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (wordId: string) => {
      const { error } = await supabase
        .from("user_vocab_words")
        .delete()
        .eq("id", wordId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-vocab-words"] });
      queryClient.invalidateQueries({ queryKey: ["user-stats"] });
      toast.success("So'z o'chirildi");
    },
  });
}

// Toggle learned status
export function useToggleLearnedWord() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ wordId, isLearned }: { wordId: string; isLearned: boolean }) => {
      const { error } = await supabase
        .from("user_vocab_words")
        .update({ is_learned: isLearned })
        .eq("id", wordId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-vocab-words"] });
      queryClient.invalidateQueries({ queryKey: ["user-stats"] });
    },
  });
}

// In-memory session cache (avoids even hitting Supabase for repeated lookups in the same session)
const sessionDictCache = new Map<string, DictLookupResult | null>();
const sessionTranslateCache = new Map<string, string>();

export interface DictLookupResult {
  definition: string;
  part_of_speech: string;
  example: string;
  pronunciation: string;
  audio_url: string;
}

// Fetch directly from the public dictionary API (used to refill cache)
async function fetchFromDictionaryAPI(word: string): Promise<DictLookupResult | null> {
  try {
    const res = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`
    );
    if (!res.ok) return null;
    const data = await res.json();
    const entry = data[0];
    if (!entry) return null;

    const meaning = entry.meanings?.[0];
    const def = meaning?.definitions?.[0];
    const phonetic = entry.phonetics?.find((p: any) => p.text)?.text || "";
    const audio = entry.phonetics?.find((p: any) => p.audio)?.audio || "";

    return {
      definition: def?.definition || "",
      part_of_speech: meaning?.partOfSpeech || "",
      example: def?.example || "",
      pronunciation: phonetic,
      audio_url: audio,
    };
  } catch {
    return null;
  }
}

/**
 * Decode HTML entities (&#39; &amp; &quot; etc.) returned by translation/dictionary APIs.
 * MyMemory and similar services HTML-escape apostrophes — without this, Uzbek words like
 * "ro'yxat" arrive as "ro&#39;yxat" and render literally in the UI.
 */
export function decodeHtmlEntities(input: string): string {
  if (!input) return "";
  // Numeric entities (decimal + hex)
  let s = input
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(parseInt(n, 10)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, n) => String.fromCodePoint(parseInt(n, 16)));
  // Common named entities
  const named: Record<string, string> = {
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": '"',
    "&apos;": "'",
    "&nbsp;": " ",
  };
  s = s.replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (m) => named[m] ?? m);
  return s;
}

async function fetchFromTranslateAPI(word: string): Promise<string> {
  try {
    const res = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(word)}&langpair=en|uz`
    );
    if (!res.ok) return "";
    const data = await res.json();
    return decodeHtmlEntities(data?.responseData?.translatedText || "");
  } catch {
    return "";
  }
}

/**
 * Dictionary lookup with shared cache.
 * 1. Session cache (instant, in-memory)
 * 2. Supabase shared cache (any user who looked up this word fills it for everyone)
 * 3. Public dictionaryapi.dev (only on miss) — result is then written back to the shared cache
 *
 * IMPORTANT: returns identical data to the original implementation. No quality / functionality loss.
 */
export async function lookupWord(word: string): Promise<DictLookupResult | null> {
  const w = word.trim().toLowerCase();
  if (!w) return null;

  if (sessionDictCache.has(w)) return sessionDictCache.get(w) ?? null;

  // 1. Try shared cache
  try {
    const { data: cached } = await supabase
      .from("dictionary_cache")
      .select("definition, part_of_speech, example, pronunciation, audio_url")
      .eq("word", w)
      .maybeSingle();

    if (cached && cached.definition) {
      const result: DictLookupResult = {
        definition: cached.definition || "",
        part_of_speech: cached.part_of_speech || "",
        example: cached.example || "",
        pronunciation: cached.pronunciation || "",
        audio_url: cached.audio_url || "",
      };
      sessionDictCache.set(w, result);
      // Fire-and-forget hit increment (best effort, don't block) — kept simple
      try {
        void supabase
          .from("dictionary_cache")
          .update({ hits: (cached as any).hits ? (cached as any).hits + 1 : 2 })
          .eq("word", w);
      } catch { /* ignore */ }
      return result;
    }
  } catch {
    // Cache lookup failed — fall through to live API
  }

  // 2. Live API
  const fresh = await fetchFromDictionaryAPI(w);
  sessionDictCache.set(w, fresh);

  // 3. Backfill shared cache (best effort, never blocks)
  if (fresh && fresh.definition) {
    void supabase
      .from("dictionary_cache")
      .upsert(
        {
          word: w,
          definition: fresh.definition,
          part_of_speech: fresh.part_of_speech || null,
          example: fresh.example || null,
          pronunciation: fresh.pronunciation || null,
          audio_url: fresh.audio_url || null,
        },
        { onConflict: "word" }
      )
      .then(() => {});
  }

  return fresh;
}

/**
 * Uzbek translation with the same shared-cache strategy.
 * Reuses the dictionary_cache row (one row per word holds both English data + Uzbek translation).
 */
export async function translateToUzbek(word: string): Promise<string> {
  const w = word.trim().toLowerCase();
  if (!w) return "";

  if (sessionTranslateCache.has(w)) return sessionTranslateCache.get(w) ?? "";

  // 1. Shared cache (cache hits are free, don't count toward the tier limit)
  try {
    const { data: cached } = await supabase
      .from("dictionary_cache")
      .select("uzbek_translation")
      .eq("word", w)
      .maybeSingle();

    if (cached?.uzbek_translation) {
      const decoded = decodeHtmlEntities(cached.uzbek_translation);
      sessionTranslateCache.set(w, decoded);
      return decoded;
    }
  } catch {
    // ignore — fall through
  }

  // 2. Cache miss → counts as a translation. Enforce the per-month tier cap.
  const uid = (await supabase.auth.getUser()).data.user?.id;
  if (uid) {
    const { data: canTranslate } = await supabase.rpc("check_usage_limit", {
      target_user_id: uid,
      limit_type: "translation",
    });
    if (canTranslate === false) {
      sessionTranslateCache.set(w, "");
      throw new Error("Tarjima limiti tugadi. Obunangizni yangilang yoki keyingi oyda urinib ko'ring.");
    }
  }

  // 3. Live API
  const fresh = await fetchFromTranslateAPI(w);
  sessionTranslateCache.set(w, fresh);

  if (fresh && uid) {
    void supabase.rpc("increment_usage", {
      target_user_id: uid,
      limit_type: "translation",
    });
    void supabase
      .from("dictionary_cache")
      .upsert(
        { word: w, uzbek_translation: fresh },
        { onConflict: "word" }
      )
      .then(() => {});
  }

  return fresh;
}

// SRS algorithm (SM-2 based)
export function calculateSRS(
  quality: number, // 0-5 rating
  currentEase: number,
  currentInterval: number,
  currentReps: number
) {
  let ease = currentEase;
  let interval = currentInterval;
  let reps = currentReps;

  if (quality >= 3) {
    // Correct
    if (reps === 0) interval = 1;
    else if (reps === 1) interval = 6;
    else interval = Math.round(currentInterval * ease);
    reps += 1;
  } else {
    // Incorrect - reset
    reps = 0;
    interval = 1;
  }

  // Update ease factor (minimum 1.3)
  ease = Math.max(1.3, ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));

  const nextReview = new Date();
  nextReview.setDate(nextReview.getDate() + interval);

  return { ease, interval, reps, nextReview };
}
