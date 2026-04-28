// StoryImporter — admin tool to bulk-create stories from pasted text or
// uploaded files. Calls the `import_ai_stories` Postgres function which
// auto-slugs, counts words, and matches vocabulary glosses server-side.

import { useRef, useState } from "react";
import { toast } from "sonner";
import { Upload, FileText, Loader2, Sparkles, ChevronDown, ChevronUp } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";

type ExamType = "sat" | "ielts" | "general";
type Difficulty = "easy" | "medium" | "hard";

interface ParsedStory {
  title: string;
  body: string;
  exam_type?: ExamType;
  difficulty?: Difficulty;
  vibe?: string;
  is_published?: boolean;
}

interface ImportResultItem {
  title: string;
  slug?: string;
  word_count?: number;
  gloss_count?: number;
  status: string;
  id?: string;
}

interface ImportResult {
  inserted: number;
  skipped: number;
  items: ImportResultItem[];
}

/** Parse the pasted/uploaded text into one or more stories.
 *  Supports two formats:
 *  1. JSON array of {title, body, ...}
 *  2. Plain text — splits on lines that look like a title (short, no period
 *     at end), or on `===` separators between stories. First non-empty
 *     line of each block is the title, rest is the body.
 */
function parseStories(raw: string): ParsedStory[] {
  const text = raw.trim();
  if (!text) return [];

  // JSON
  if (text.startsWith("[") || text.startsWith("{")) {
    try {
      const j = JSON.parse(text);
      const arr = Array.isArray(j) ? j : [j];
      return arr
        .map((s) => ({
          title: String(s.title ?? "").trim(),
          body: String(s.body ?? "").trim(),
          exam_type: s.exam_type,
          difficulty: s.difficulty,
          vibe: s.vibe,
          is_published: s.is_published,
        }))
        .filter((s) => s.title && s.body.length > 50);
    } catch {
      // Fall through to plain-text parsing
    }
  }

  // Split on === or three-dash separators (--- on its own line)
  const blocks = text
    .split(/\n\s*(?:={3,}|-{3,})\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  // If only one block but it has multiple "Title\n\nBody" sections, try
  // a softer heuristic: a short line (<80 chars, no terminal period)
  // followed by a blank line counts as a story title.
  const out: ParsedStory[] = [];
  for (const block of blocks) {
    const lines = block.split("\n");
    let title = lines[0].trim();
    // Strip leading "Title:" or markdown "# "
    title = title.replace(/^#+\s*/, "").replace(/^title:\s*/i, "").trim();
    const body = lines.slice(1).join("\n").trim();
    if (title && body.length > 50) {
      out.push({ title, body });
    }
  }
  return out;
}

interface Props {
  defaultExam?: ExamType;
  defaultDifficulty?: Difficulty;
  defaultVibe?: string;
}

export function StoryImporter({
  defaultExam = "general",
  defaultDifficulty = "hard",
  defaultVibe = "cinematic",
}: Props) {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [raw, setRaw] = useState("");
  const [examType, setExamType] = useState<ExamType>(defaultExam);
  const [difficulty, setDifficulty] = useState<Difficulty>(defaultDifficulty);
  const [vibe, setVibe] = useState(defaultVibe);
  const [publishImmediately, setPublishImmediately] = useState(true);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [showHelp, setShowHelp] = useState(false);

  const parsed = parseStories(raw);

  async function handleFile(file: File) {
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Fayl 5MB dan kichik bo'lishi kerak");
      return;
    }
    const text = await file.text();
    setRaw(text);
    toast.success(`${file.name} yuklandi`);
  }

  async function handleImport() {
    if (parsed.length === 0) {
      toast.error("Hech qanday hikoya topilmadi. Format: Sarlavha + bo'sh qator + matn. Bir nechtasi uchun '===' bilan ajrating.");
      return;
    }
    setBusy(true);
    setResult(null);
    try {
      const payload = parsed.map((p) => ({
        title: p.title,
        body: p.body,
        exam_type: p.exam_type ?? examType,
        difficulty: p.difficulty ?? difficulty,
        vibe: p.vibe ?? vibe,
        is_published: p.is_published ?? publishImmediately,
      }));
      const { data, error } = await supabase.rpc("import_ai_stories", {
        stories: payload as never,
      });
      if (error) throw error;
      const res = data as unknown as ImportResult;
      setResult(res);
      if (res.inserted > 0) {
        toast.success(`${res.inserted} ta hikoya yaratildi 🎉`);
        setRaw("");
        qc.invalidateQueries({ queryKey: ["admin-ai-stories"] });
        qc.invalidateQueries({ queryKey: ["ai-stories"] });
      } else {
        toast.warning("Hech narsa yaratilmadi");
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Import xatoligi");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="p-6 space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold">Tayyor hikoyalarni import qilish</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Matn yoki JSON-ni joylang — so'zlar bazadan avtomatik bog'lanadi.
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="rounded-full"
          onClick={() => setShowHelp((v) => !v)}
        >
          {showHelp ? <ChevronUp className="h-4 w-4 mr-1" /> : <ChevronDown className="h-4 w-4 mr-1" />}
          Format
        </Button>
      </div>

      {showHelp && (
        <div className="rounded-2xl border bg-muted/30 p-4 text-xs space-y-2">
          <p className="font-medium">Ikki format qo'llab-quvvatlanadi:</p>
          <div>
            <p className="font-medium mt-1">1) Oddiy matn</p>
            <p className="text-muted-foreground">Birinchi qator — sarlavha. So'ng bo'sh qator. So'ng matn. Bir nechta hikoya uchun ularni <code className="bg-background px-1 rounded">===</code> bilan ajrating.</p>
            <pre className="bg-background rounded-lg p-2 mt-1 overflow-x-auto text-[10px] leading-relaxed">{`The River in Winter

The old man said the river was honest...

===

The Map Maker

He drew lines no one followed...`}</pre>
          </div>
          <div>
            <p className="font-medium mt-1">2) JSON</p>
            <pre className="bg-background rounded-lg p-2 mt-1 overflow-x-auto text-[10px] leading-relaxed">{`[
  {"title": "...", "body": "...", "difficulty": "hard"},
  {"title": "...", "body": "..."}
]`}</pre>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <Label>Imtihon turi</Label>
          <Select value={examType} onValueChange={(v) => setExamType(v as ExamType)}>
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
          <Select value={difficulty} onValueChange={(v) => setDifficulty(v as Difficulty)}>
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
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <Label className="mb-0">Hikoya(lar) matni</Label>
          <div className="flex items-center gap-2">
            <Input
              ref={fileRef}
              type="file"
              accept=".txt,.md,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleFile(f);
                e.target.value = "";
              }}
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="rounded-full"
              onClick={() => fileRef.current?.click()}
            >
              <Upload className="h-3.5 w-3.5 mr-1.5" />
              Fayl yuklash (.txt/.json)
            </Button>
          </div>
        </div>
        <Textarea
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          rows={10}
          placeholder={`The River in Winter\n\nThe old man said the river was honest...\n\n===\n\nThe Map Maker\n\nHe drew lines no one followed...`}
          className="font-mono text-xs"
        />
      </div>

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 text-xs">
          <FileText className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-muted-foreground">Aniqlangan:</span>
          <Badge variant="outline" className="text-xs">{parsed.length} ta hikoya</Badge>
          <label className="flex items-center gap-1.5 ml-2 cursor-pointer">
            <input
              type="checkbox"
              checked={publishImmediately}
              onChange={(e) => setPublishImmediately(e.target.checked)}
              className="rounded"
            />
            Darhol nashr qilish
          </label>
        </div>
        <Button
          type="button"
          onClick={handleImport}
          disabled={busy || parsed.length === 0}
          className="rounded-full"
        >
          {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
          {parsed.length > 0 ? `${parsed.length} ta hikoyani import qilish` : "Import qilish"}
        </Button>
      </div>

      {result && result.items.length > 0 && (
        <div className="rounded-2xl border bg-muted/30 p-4 space-y-1.5">
          <p className="text-xs font-medium">
            Natija: {result.inserted} qo'shildi · {result.skipped} o'tkazib yuborildi
          </p>
          <div className="max-h-40 overflow-y-auto space-y-0.5 font-mono text-[11px]">
            {result.items.map((it, i) => (
              <div
                key={i}
                className={
                  it.status === "inserted"
                    ? "text-emerald-600"
                    : "text-muted-foreground"
                }
              >
                {it.status === "inserted" ? "✓" : "•"} {it.title.slice(0, 50)}
                {it.word_count != null && ` — ${it.word_count} so'z, ${it.gloss_count} ta gloss`}
                {it.status !== "inserted" && ` (${it.status})`}
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
