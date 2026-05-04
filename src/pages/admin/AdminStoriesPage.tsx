// AdminStoriesPage — generate, preview, edit, publish AI stories.

import { useState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { Loader2, Sparkles, Trash2, Eye, EyeOff, Plus, Shuffle, Zap } from "lucide-react";
import { Progress } from "@/components/ui/progress";

import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { AiStory, StoryGloss } from "@/hooks/useAiStories";
import { StoryImporter } from "@/components/admin/StoryImporter";
import { StoryAudioUploader } from "@/components/admin/StoryAudioUploader";

interface Draft {
  title: string;
  body: string;
  glosses: StoryGloss[];
  word_count: number;
  reading_time_seconds: number;
}

const DRAFT_STORAGE_KEY = "admin-story-draft-v1";
const BATCH_STATE_KEY = "admin-story-batch-state-v1";

interface PersistedState {
  draft: Draft | null;
  examType: "sat" | "ielts" | "general";
  difficulty: "easy" | "medium" | "hard";
  vibe: string;
  coverUrl: string;
  memeGifUrl: string;
}

interface PersistedBatchState {
  running: boolean;
  done: number;
  total: number;
  failed: number;
  log: string[];
  startedAt: number;
}

function loadPersisted(): Partial<PersistedState> {
  try {
    const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
}

function loadBatchState(): Partial<PersistedBatchState> {
  try {
    const raw = sessionStorage.getItem(BATCH_STATE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as PersistedBatchState;
    if (parsed.running) {
      return {
        ...parsed,
        running: false,
        log: [...(parsed.log ?? []), "✗ Generatsiya browser refresh/remount sabab to'xtadi. Qayta bosing."],
      };
    }
    return parsed;
  } catch { return {}; }
}

export default function AdminStoriesPage() {
  const qc = useQueryClient();
  const persisted = loadPersisted();
  const persistedBatch = loadBatchState();
  const batchLockRef = useRef(false);
  const [examType, setExamType] = useState<"sat" | "ielts" | "general">(persisted.examType ?? "sat");
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">(persisted.difficulty ?? "medium");
  const [vibe, setVibe] = useState(persisted.vibe ?? "cinematic");
  const [wordsText, setWordsText] = useState("");
  const [coverUrl, setCoverUrl] = useState(persisted.coverUrl ?? "");
  const [memeGifUrl, setMemeGifUrl] = useState(persisted.memeGifUrl ?? "");
  const [generating, setGenerating] = useState(false);
  const [autoCount, setAutoCount] = useState(120);
  const [pickingRandom, setPickingRandom] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(persisted.draft ?? null);
  const [editorOpen, setEditorOpen] = useState(!!persisted.draft);

  // Batch generation state
  const [batchRunning, setBatchRunning] = useState(!!persistedBatch.running);
  const [batchDone, setBatchDone] = useState(persistedBatch.done ?? 0);
  const [batchTotal, setBatchTotal] = useState(persistedBatch.total ?? 0);
  const [batchFailed, setBatchFailed] = useState(persistedBatch.failed ?? 0);
  const [batchLog, setBatchLog] = useState<string[]>(persistedBatch.log ?? []);

  // Persist draft + form choices so accidental remounts/refreshes don't
  // wipe a generated story (Gemini calls are slow + costly).
  useEffect(() => {
    try {
      sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({
        draft, examType, difficulty, vibe, coverUrl, memeGifUrl,
      }));
    } catch { /* quota or private mode — ignore */ }
  }, [draft, examType, difficulty, vibe, coverUrl, memeGifUrl]);

  useEffect(() => {
    try {
      sessionStorage.setItem(BATCH_STATE_KEY, JSON.stringify({
        running: batchRunning,
        done: batchDone,
        total: batchTotal,
        failed: batchFailed,
        log: batchLog,
        startedAt: Date.now(),
      }));
    } catch { /* ignore */ }
  }, [batchRunning, batchDone, batchTotal, batchFailed, batchLog]);

  async function pickRandomWords() {
    setPickingRandom(true);
    try {
      // Map UI examType to DB exam_type label
      const dbExam = examType === "sat" ? "SAT" : examType === "ielts" ? "IELTS" : null;

      // Find matching set ids first (small table)
      let setIds: string[] | null = null;
      if (dbExam) {
        const { data: sets, error: setErr } = await supabase
          .from("vocab_sets")
          .select("id")
          .eq("exam_type", dbExam)
          .eq("is_active", true);
        if (setErr) throw setErr;
        setIds = (sets ?? []).map((s) => s.id);
        if (setIds.length === 0) {
          toast.error(`${dbExam} bazasida so'zlar topilmadi`);
          return;
        }
      }

      // Pull a generous random pool then trim — avoids needing a custom RPC.
      const POOL = 200;
      let q = supabase.from("vocab_words").select("word, difficulty").limit(POOL);
      if (setIds) q = q.in("set_id", setIds);
      if (difficulty) q = q.eq("difficulty", difficulty);
      const { data: words, error } = await q;
      if (error) throw error;

      let pool = (words ?? []).map((w) => w.word).filter(Boolean);
      // Fallback: if difficulty filter yields too few, retry without it.
      if (pool.length < autoCount) {
        let q2 = supabase.from("vocab_words").select("word").limit(POOL);
        if (setIds) q2 = q2.in("set_id", setIds);
        const { data: words2 } = await q2;
        pool = (words2 ?? []).map((w) => w.word).filter(Boolean);
      }
      if (pool.length === 0) {
        toast.error("So'zlar topilmadi");
        return;
      }

      // Fisher–Yates shuffle, take N
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      const picked = Array.from(new Set(pool.map((w) => w.toLowerCase()))).slice(0, autoCount);
      setWordsText(picked.join(", "));
      toast.success(`${picked.length} ta so'z tanlandi`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "So'zlarni olishda xatolik");
    } finally {
      setPickingRandom(false);
    }
  }

  const { data: stories } = useQuery({
    queryKey: ["admin-ai-stories"],
    placeholderData: (previous) => previous,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ai_stories")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as AiStory[];
    },
  });

  async function handleGenerate() {
    const words = wordsText
      .split(/[\s,]+/)
      .map((w) => w.trim().toLowerCase())
      .filter(Boolean);
    setGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke<Draft>(
        "generate-story",
        { body: { examType, difficulty, vibe, words, count: autoCount } },
      );
      if (error) throw error;
      if (!data?.body) throw new Error("Bo'sh javob");
      if (words.length === 0 && Array.isArray(data.glosses)) {
        setWordsText(data.glosses.map((g) => g.word).join(", "));
      }
      setDraft(data);
      setEditorOpen(true);
      toast.success("Hikoya tayyor — ko'rib chiqing");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Generatsiya xatoligi");
    } finally {
      setGenerating(false);
    }
  }

  /**
   * Generate N stories in batches of CONCURRENCY, auto-retry coverage / transient
   * failures up to MAX_ATTEMPTS, save each successful story published immediately.
   */
  function resetBatchState() {
    batchLockRef.current = false;
    setBatchRunning(false);
    setBatchDone(0);
    setBatchFailed(0);
    setBatchTotal(0);
    setBatchLog([]);
    try { sessionStorage.removeItem(BATCH_STATE_KEY); } catch { /* ignore */ }
  }

  async function invokeStoryWithTimeout(count: number): Promise<Draft> {
    const timeoutMs = 95_000;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(() => reject(new Error("AI 95 soniyada javob bermadi — qayta uriniladi")), timeoutMs);
    });

    try {
      const result = await Promise.race([
        supabase.functions.invoke<Draft>(
          "generate-story",
          { body: { examType, difficulty, vibe, words: [], count } },
        ),
        timeout,
      ]);
      if (result.error) throw result.error;
      if (!result.data?.body) throw new Error("Bo'sh javob");
      return result.data;
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  }

  async function handleBatchGenerate(total = 10) {
    if (batchRunning || batchLockRef.current) return;
    batchLockRef.current = true;
    const CONCURRENCY = 1;
    const MAX_ATTEMPTS = 2;
    const requestedWordBankSize = 110;
    setBatchRunning(true);
    setBatchDone(0);
    setBatchFailed(0);
    setBatchTotal(total);
    setBatchLog([]);

    const log = (msg: string) =>
      setBatchLog((prev) => [...prev.slice(-9), msg]);

    const generateOne = async (index: number): Promise<boolean> => {
      for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        try {
          log(`#${index + 1}: AI yozmoqda (${attempt}/${MAX_ATTEMPTS})`);
          const data = await invokeStoryWithTimeout(requestedWordBankSize);

          const { error: insErr } = await supabase.from("ai_stories").insert({
            title: data.title,
            body: data.body,
            glosses: data.glosses as never,
            word_count: data.word_count,
            reading_time_seconds: data.reading_time_seconds,
            exam_type: examType,
            difficulty,
            vibe,
            is_published: true,
            published_at: new Date().toISOString(),
          });
          if (insErr) throw insErr;
          log(`✓ #${index + 1}: "${data.title.slice(0, 40)}" (${data.word_count} so'z)`);
          return true;
        } catch (e) {
          if (attempt >= MAX_ATTEMPTS) {
            log(`✗ #${index + 1}: ${e instanceof Error ? e.message.slice(0, 60) : "xato"}`);
            return false;
          }
          await new Promise((r) => setTimeout(r, 1200));
        }
      }
      return false;
    };

    let succeeded = 0;
    let failed = 0;
    try {
      for (let start = 0; start < total; start += CONCURRENCY) {
        const slice = Array.from(
          { length: Math.min(CONCURRENCY, total - start) },
          (_, k) => start + k,
        );
        const results = await Promise.allSettled(slice.map((i) => generateOne(i)));
        for (const res of results) {
          const ok = res.status === "fulfilled" && res.value;
          if (ok) succeeded++;
          else failed++;
          setBatchDone((d) => d + 1);
        }
        setBatchFailed(failed);
        qc.invalidateQueries({ queryKey: ["admin-ai-stories"] });
      }
    } catch (e) {
      log(`✗ umumiy xato: ${e instanceof Error ? e.message.slice(0, 80) : "noma'lum"}`);
      toast.error("Batch generatsiya to'xtadi, lekin sahifa refresh bo'lmaydi");
    } finally {
      setBatchRunning(false);
      batchLockRef.current = false;
      qc.invalidateQueries({ queryKey: ["ai-stories"] });
      if (succeeded > 0 || failed > 0) {
        if (failed === 0) toast.success(`${succeeded} ta hikoya yaratildi va nashr qilindi 🎉`);
        else toast.warning(`${succeeded} ta tayyor, ${failed} ta xato. Qayta urinib ko'ring.`);
      }
    }
  }

  async function handlePublish(publish: boolean) {
    if (!draft) return;
    const { error } = await supabase.from("ai_stories").insert({
      title: draft.title,
      body: draft.body,
      glosses: draft.glosses as never,
      word_count: draft.word_count,
      reading_time_seconds: draft.reading_time_seconds,
      exam_type: examType,
      difficulty,
      vibe,
      cover_image_url: coverUrl || null,
      meme_gif_url: memeGifUrl || null,
      is_published: publish,
      published_at: publish ? new Date().toISOString() : null,
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(publish ? "Nashr qilindi" : "Qoralama saqlandi");
    setDraft(null);
    setEditorOpen(false);
    setCoverUrl("");
    setMemeGifUrl("");
    try { sessionStorage.removeItem(DRAFT_STORAGE_KEY); } catch { /* ignore */ }
    qc.invalidateQueries({ queryKey: ["admin-ai-stories"] });
    qc.invalidateQueries({ queryKey: ["ai-stories"] });
  }

  async function togglePublish(s: AiStory) {
    const { error } = await supabase
      .from("ai_stories")
      .update({
        is_published: !s.is_published,
        published_at: !s.is_published ? new Date().toISOString() : null,
      })
      .eq("id", s.id);
    if (error) toast.error(error.message);
    else qc.invalidateQueries({ queryKey: ["admin-ai-stories"] });
  }

  async function deleteStory(id: string) {
    if (!confirm("O'chirilsinmi?")) return;
    const { error } = await supabase.from("ai_stories").delete().eq("id", id);
    if (error) toast.error(error.message);
    else qc.invalidateQueries({ queryKey: ["admin-ai-stories"] });
  }

  return (
    <AdminLayout title="AI Stories">
      <div className="space-y-6 max-w-5xl">
        {/* Generator */}
        <Card className="p-6 space-y-4">
          <h2 className="text-lg font-semibold">Yangi hikoya yaratish</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <Label>Imtihon turi</Label>
              <Select value={examType} onValueChange={(v) => setExamType(v as "sat" | "ielts" | "general")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="sat">SAT</SelectItem>
                  <SelectItem value="ielts">IELTS</SelectItem>
                  <SelectItem value="general">Umumiy</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Daraja</Label>
              <Select value={difficulty} onValueChange={(v) => setDifficulty(v as "easy" | "medium" | "hard")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="easy">Easy</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="hard">Hard</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Uslub</Label>
              <Select value={vibe} onValueChange={setVibe}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="cinematic">Cinematic</SelectItem>
                  <SelectItem value="memes">Memes</SelectItem>
                  <SelectItem value="casual">Casual</SelectItem>
                  <SelectItem value="mystery">Mystery</SelectItem>
                  <SelectItem value="romance">Romance</SelectItem>
                  <SelectItem value="sci_fi">Sci-Fi</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between gap-3 flex-wrap mb-1.5">
              <Label className="mb-0">Maqsadli so'zlar (20-140 ta)</Label>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  min={20}
                  max={140}
                  value={autoCount}
                  onChange={(e) => setAutoCount(Math.max(20, Math.min(140, Number(e.target.value) || 120)))}
                  className="h-8 w-20 text-center"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={pickRandomWords}
                  disabled={pickingRandom}
                  className="rounded-full"
                >
                  {pickingRandom
                    ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                    : <Shuffle className="h-3.5 w-3.5 mr-1.5" />}
                  Bazadan tasodifiy tanlash
                </Button>
              </div>
            </div>
            <Textarea
              value={wordsText}
              onChange={(e) => setWordsText(e.target.value)}
              placeholder="ephemeral, ubiquitous, candid, lucid, eloquent..."
              rows={3}
            />
            <p className="text-xs text-muted-foreground mt-1">
              Qo'lda yozing yoki "Bazadan tasodifiy tanlash" tugmasi bilan {examType.toUpperCase()} so'zlarini avtomatik oling.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" onClick={handleGenerate} disabled={generating || batchRunning} className="rounded-full">
              {generating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
              Hikoya yaratish
            </Button>
            <Button
              type="button"
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                void handleBatchGenerate(3);
              }}
              disabled={generating || batchRunning}
              variant="outline"
              className="rounded-full"
            >
              {batchRunning && batchTotal === 3 ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
              {batchRunning && batchTotal === 3 ? `Yaratilmoqda… ${batchDone}/${batchTotal}` : "3 ta hikoya"}
            </Button>
            <Button
              type="button"
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                void handleBatchGenerate(10);
              }}
              disabled={generating || batchRunning}
              variant="outline"
              className="rounded-full"
            >
              {batchRunning && batchTotal === 10 ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Zap className="h-4 w-4 mr-2" />}
              {batchRunning && batchTotal === 10 ? `Yaratilmoqda… ${batchDone}/${batchTotal}` : "10 ta hikoya (avto)"}
            </Button>
          </div>

          {(batchRunning || batchLog.length > 0) && (
            <div className="mt-3 space-y-2 rounded-2xl border bg-muted/30 p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium">
                  {batchDone}/{batchTotal} tayyor
                  {batchFailed > 0 && (
                    <span className="text-destructive ml-2">· {batchFailed} xato</span>
                  )}
                </span>
                <span className="text-muted-foreground">
                  Har biri 480–620 so'z · ≥20% bazadan · ketma-ket yaratiladi
                </span>
              </div>
              <Progress value={(batchDone / Math.max(1, batchTotal)) * 100} className="h-1.5" />
              {!batchRunning && batchLog.length > 0 && (
                <Button type="button" size="sm" variant="outline" onClick={resetBatchState} className="rounded-full">
                  Holatni tozalash
                </Button>
              )}
              {batchLog.length > 0 && (
                <div className="max-h-32 overflow-y-auto space-y-0.5 font-mono text-[11px] text-muted-foreground">
                  {batchLog.map((line, i) => (
                    <div key={i} className={line.startsWith("✗") ? "text-destructive" : line.startsWith("✓") ? "text-emerald-600" : ""}>
                      {line}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </Card>

        {/* Import pasted / uploaded stories */}
        <StoryImporter
          defaultExam={examType}
          defaultDifficulty={difficulty}
          defaultVibe={vibe}
        />

        {/* List */}
        <Card className="p-6">
          <h2 className="text-lg font-semibold mb-4">Mavjud hikoyalar ({stories?.length ?? 0})</h2>
          <div className="space-y-2">
            {(stories ?? []).map((s) => (
              <div key={s.id} className="flex items-center gap-3 p-3 rounded-xl border bg-card">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium truncate">{s.title}</span>
                    <Badge variant="outline" className="text-[10px]">{s.exam_type}</Badge>
                    <Badge variant="outline" className="text-[10px]">{s.difficulty}</Badge>
                    {s.is_published ? (
                      <Badge className="text-[10px] bg-emerald-500/15 text-emerald-700 border-0">Published</Badge>
                    ) : (
                      <Badge variant="secondary" className="text-[10px]">Draft</Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {s.word_count} so'z · {(s.glosses ?? []).length} ta gloss · {s.view_count} ko'rish
                  </p>
                </div>
                <StoryAudioUploader storyId={s.id} audioUrl={s.audio_url ?? null} />
                <Button type="button" size="sm" variant="ghost" onClick={() => togglePublish(s)}>
                  {s.is_published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
                <Button type="button" size="sm" variant="ghost" onClick={() => deleteStory(s.id)}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            ))}
            {(stories?.length ?? 0) === 0 && (
              <p className="text-sm text-muted-foreground text-center py-6">
                Hozircha hikoyalar yo'q. Birinchisini yarating!
              </p>
            )}
          </div>
        </Card>
      </div>

      {/* Draft preview / publish dialog */}
      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Hikoyani ko'rib chiqing</DialogTitle>
          </DialogHeader>
          {draft && (
            <div className="space-y-4">
              <div>
                <Label>Sarlavha</Label>
                <Input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
              </div>
              <div>
                <Label>Cover rasm URL (ixtiyoriy)</Label>
                <Input value={coverUrl} onChange={(e) => setCoverUrl(e.target.value)} placeholder="https://..." />
              </div>
              {vibe === "memes" && (
                <div>
                  <Label>GIPHY URL (ixtiyoriy)</Label>
                  <Input value={memeGifUrl} onChange={(e) => setMemeGifUrl(e.target.value)} placeholder="https://media.giphy.com/..." />
                </div>
              )}
              <div>
                <Label>Hikoya matni</Label>
                <Textarea
                  value={draft.body}
                  onChange={(e) => setDraft({
                    ...draft,
                    body: e.target.value,
                    word_count: e.target.value.trim().split(/\s+/).length,
                  })}
                  rows={14}
                  className="font-mono text-sm"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  {draft.word_count} so'z · ~{Math.round(draft.reading_time_seconds / 60)} daqiqa
                </p>
              </div>
              <div>
                <Label>So'zlar ({draft.glosses.length})</Label>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {draft.glosses.map((g) => (
                    <Badge key={g.word} variant="outline" className="text-xs">
                      {g.word} → {g.translation_uz}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="flex gap-2 justify-end pt-2">
                <Button type="button" variant="outline" onClick={() => handlePublish(false)} className="rounded-full">
                  Qoralama saqlash
                </Button>
                <Button type="button" onClick={() => handlePublish(true)} className="rounded-full">
                  <Plus className="h-4 w-4 mr-1" /> Nashr qilish
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
