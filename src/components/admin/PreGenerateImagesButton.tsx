// PreGenerateImagesButton — admin tool that pre-generates AI illustrations for
// every word in a vocab set. Skips words already cached in vocabulary_images,
// runs N parallel calls to the flashcard-image edge function with throttling,
// and shows live progress. The cache is shared across users — once seeded, all
// learners see the same illustration for free.

import { useState, useRef } from "react";
import { Sparkles, Loader2, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

interface Props {
  setId: string;
  setName: string;
  className?: string;
}

const PARALLEL = 4;
const THROTTLE_MS = 200;

// Mirror of the client + server fingerprint logic so we can pre-check cache.
const STOPWORDS = new Set([
  "the","a","an","of","to","in","on","at","by","for","with","and","or","but",
  "is","are","was","were","be","been","being","as","that","this","these",
  "those","it","its","such","any","some","from","into","than","then","so",
  "very","more","most","less","least","not","no","do","does","did","have",
  "has","had","having","can","may","might","will","would","should","shall",
  "could","one","two","many","much","other","another","also","esp",
  "especially","often","usually","typically","something","someone","somebody",
  "anything","anyone","everyone","everything","person","people","thing",
  "things","way","kind","sort","type",
]);

function fingerprint(def: string | null | undefined): string {
  if (!def) return "";
  const cleaned = def
    .replace(/\([^)]*\)/g, " ")
    .replace(/\b(noun|verb|adjective|adverb|n\.|v\.|adj\.|adv\.)\b/gi, " ")
    .replace(/[;:].*$/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
  const tokens = cleaned
    .split(/[^a-z'-]+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
  if (tokens.length === 0) return "";
  return Array.from(new Set(tokens)).sort().slice(0, 8).join(" ").slice(0, 80);
}

interface JobStatus {
  total: number;
  done: number;
  cached: number;
  generated: number;
  failed: number;
  current: string | null;
}

export function PreGenerateImagesButton({ setId, setName, className }: Props) {
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState<JobStatus | null>(null);
  const cancelRef = useRef(false);

  async function handleRun() {
    if (running) return;
    cancelRef.current = false;
    setRunning(true);
    setStatus({ total: 0, done: 0, cached: 0, generated: 0, failed: 0, current: null });

    try {
      // 1) Load all words in this set.
      const { data: words, error: wordsErr } = await supabase
        .from("vocab_words")
        .select("id, word, definition, example_sentence, part_of_speech")
        .eq("set_id", setId);
      if (wordsErr) throw wordsErr;
      if (!words || words.length === 0) {
        toast.info("Bu to'plamda so'z yo'q");
        setRunning(false);
        setStatus(null);
        return;
      }

      // 2) Check which (word, fingerprint) pairs are already cached.
      const wordsLc = Array.from(new Set(words.map((w) => w.word.toLowerCase())));
      const { data: cachedRows } = await supabase
        .from("vocabulary_images")
        .select("word, definition_fingerprint, image_url")
        .in("word", wordsLc);
      const cachedSet = new Set(
        (cachedRows ?? [])
          .filter((r) => r.image_url)
          .map((r) => `${r.word}|${r.definition_fingerprint ?? ""}`),
      );

      const queue = words.filter(
        (w) => !cachedSet.has(`${w.word.toLowerCase()}|${fingerprint(w.definition)}`),
      );

      const cachedCount = words.length - queue.length;
      setStatus({
        total: words.length,
        done: cachedCount,
        cached: cachedCount,
        generated: 0,
        failed: 0,
        current: null,
      });

      if (queue.length === 0) {
        toast.success(`Hammasi keshda — ${cachedCount} ta rasm tayyor`);
        setRunning(false);
        return;
      }

      toast.info(`${queue.length} ta yangi rasm generatsiya qilinmoqda…`);

      // 3) Process queue with bounded parallelism.
      let cursor = 0;
      const workers = Array.from({ length: PARALLEL }, async () => {
        while (true) {
          if (cancelRef.current) return;
          const idx = cursor++;
          if (idx >= queue.length) return;
          const w = queue[idx];

          setStatus((s) => (s ? { ...s, current: w.word } : s));

          try {
            const { data, error } = await supabase.functions.invoke<{
              url: string | null;
              source: string;
            }>("flashcard-image", {
              body: {
                term: w.word,
                definition: w.definition,
                example: w.example_sentence,
                partOfSpeech: w.part_of_speech,
                vocabWordId: w.id,
                allowGenerate: true,
              },
            });

            const ok = !error && data?.url;
            setStatus((s) =>
              s
                ? {
                    ...s,
                    done: s.done + 1,
                    generated: ok ? s.generated + 1 : s.generated,
                    failed: ok ? s.failed : s.failed + 1,
                  }
                : s,
            );
          } catch {
            setStatus((s) =>
              s ? { ...s, done: s.done + 1, failed: s.failed + 1 } : s,
            );
          }

          await new Promise((r) => setTimeout(r, THROTTLE_MS));
        }
      });

      await Promise.all(workers);

      if (cancelRef.current) {
        toast.info("Generatsiya to'xtatildi");
      } else {
        setStatus((s) => {
          if (s) {
            toast.success(
              `Tugadi: ${s.generated} ta yangi, ${s.cached} ta keshda, ${s.failed} ta xato`,
            );
          }
          return s ? { ...s, current: null } : s;
        });
      }
    } catch (e) {
      toast.error("Xatolik: " + (e instanceof Error ? e.message : "noma'lum"));
    } finally {
      setRunning(false);
    }
  }

  function handleCancel() {
    cancelRef.current = true;
  }

  const pct = status && status.total > 0
    ? Math.round((status.done / status.total) * 100)
    : 0;

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={handleRun}
          disabled={running}
          title={`"${setName}" to'plamidagi barcha so'zlar uchun rasm generatsiya qilish`}
        >
          {running ? (
            <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
          ) : (
            <Sparkles className="h-3.5 w-3.5 mr-1.5" />
          )}
          {running ? "Generatsiya..." : "Rasmlarni generatsiya qilish"}
        </Button>
        {running && (
          <Button
            size="sm"
            variant="ghost"
            onClick={handleCancel}
            className="text-destructive"
          >
            <X className="h-3.5 w-3.5 mr-1" />
            To'xtatish
          </Button>
        )}
      </div>

      {status && status.total > 0 && (
        <div className="space-y-1.5 text-xs">
          <Progress value={pct} className="h-1.5" />
          <div className="flex items-center justify-between text-muted-foreground">
            <span>
              {status.done}/{status.total} ({pct}%)
            </span>
            <span className="flex items-center gap-2">
              {status.generated > 0 && (
                <span className="text-emerald-600">+{status.generated} yangi</span>
              )}
              {status.cached > 0 && (
                <span>{status.cached} keshda</span>
              )}
              {status.failed > 0 && (
                <span className="text-destructive">{status.failed} xato</span>
              )}
            </span>
          </div>
          {status.current && (
            <div className="text-muted-foreground truncate">
              <span className="opacity-60">Hozir: </span>
              <span className="font-mono">{status.current}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
