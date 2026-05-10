import { useMemo, useState, type ComponentType } from "react";
import { motion } from "framer-motion";
import {
  Grid3x3,
  Loader2,
  Sparkles,
  FileDown,
  Plus,
  X,
  Eye,
  EyeOff,
  Trash2,
  ArrowRight,
  Pencil,
  ListChecks,
} from "lucide-react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { useSEO } from "@/hooks/useSEO";
import { supabase } from "@/integrations/supabase/client";
import { buildCrossword, getCellNumber, type CrosswordResult, type PlacedWord } from "@/lib/crossword";
import { cn } from "@/lib/utils";

interface UserWord {
  id: string;
  word: string;
  clue: string;
}

export default function CrosswordPage() {
  useSEO({
    title: "Krossword Yaratish — EduPath",
    description: "AI yordamida mavzu bo'yicha krossword yarating va PDF qilib yuklab oling.",
  });

  const { toast } = useToast();
  const [topic, setTopic] = useState("");
  const [count, setCount] = useState(14);
  const [showAnswers, setShowAnswers] = useState(false);
  const [useUserWords, setUseUserWords] = useState(false);
  const [userWords, setUserWords] = useState<UserWord[]>([]);
  const [newWord, setNewWord] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CrosswordResult | null>(null);
  const [downloading, setDownloading] = useState(false);

  const addWord = () => {
    const w = newWord.toUpperCase().replace(/[^A-Z]/g, "").trim();
    if (w.length < 3) {
      toast({ title: "So'z juda qisqa", description: "Kamida 3 ta lotin harfi bo'lsin." });
      return;
    }
    if (userWords.some((u) => u.word === w)) {
      toast({ title: "Bu so'z allaqachon qo'shilgan" });
      return;
    }
    setUserWords((prev) => [...prev, { id: crypto.randomUUID(), word: w, clue: "" }]);
    setNewWord("");
  };

  const removeWord = (id: string) => setUserWords((prev) => prev.filter((u) => u.id !== id));

  const generate = async () => {
    if (!topic.trim() && userWords.length === 0) {
      toast({ title: "Mavzu yoki so'z kiriting", variant: "destructive" });
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const userWordsPayload = useUserWords
        ? userWords.map((u) => ({ word: u.word, clue: u.clue }))
        : [];
      const cluesOnly = useUserWords && !topic.trim() && userWords.length > 0;

      const { data, error } = await supabase.functions.invoke("generate-crossword", {
        body: {
          topic: topic.trim(),
          count,
          userWords: userWordsPayload,
          cluesOnly,
        },
      });
      if (error) throw error;
      const words: { word: string; clue: string }[] = data?.words ?? [];
      if (words.length < 3) {
        toast({ title: "Yetarli so'z topilmadi", description: "Boshqa mavzu sinab ko'ring.", variant: "destructive" });
        return;
      }
      const built = buildCrossword(words);
      if (built.placed.length < 3) {
        toast({ title: "Krossword tuzilmadi", description: "Qayta urinib ko'ring.", variant: "destructive" });
        return;
      }
      setResult(built);
      if (built.unplaced.length > 0) {
        toast({
          title: "Diqqat",
          description: `${built.unplaced.length} ta so'z gridga sig'madi va o'tkazib yuborildi.`,
        });
      }
    } catch (e) {
      toast({
        title: "Xato",
        description: e instanceof Error ? e.message : "Krossword yaratib bo'lmadi",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const downloadPDF = async () => {
    if (!result) return;
    setDownloading(true);
    try {
      const { default: jsPDF } = await import("jspdf");
      const doc = new jsPDF({ unit: "mm", format: "a4" });
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();
      const margin = 15;

      // === PAGE 1: PUZZLE ===
      // Header
      doc.setFillColor(37, 99, 235);
      doc.rect(0, 0, pageW, 22, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.text("Krossword", margin, 14);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text(topic ? `Mavzu: ${topic}` : "EduPath", pageW - margin, 14, { align: "right" });

      doc.setTextColor(20, 20, 20);

      // Grid
      const gridSize = Math.max(result.rows, result.cols);
      const maxGridW = pageW - margin * 2;
      const maxGridH = 130;
      const cell = Math.min(maxGridW / result.cols, maxGridH / result.rows, 10);
      const gridW = cell * result.cols;
      const gridH = cell * result.rows;
      const gx = (pageW - gridW) / 2;
      const gy = 30;

      doc.setLineWidth(0.2);
      for (let r = 0; r < result.rows; r++) {
        for (let c = 0; c < result.cols; c++) {
          const x = gx + c * cell;
          const y = gy + r * cell;
          if (result.grid[r][c] === null) {
            doc.setFillColor(35, 35, 45);
            doc.rect(x, y, cell, cell, "F");
          } else {
            doc.setFillColor(255, 255, 255);
            doc.setDrawColor(60, 60, 60);
            doc.rect(x, y, cell, cell, "FD");
            const num = getCellNumber(result.placed, r, c);
            if (num) {
              doc.setFontSize(Math.max(4, cell * 0.32));
              doc.setFont("helvetica", "normal");
              doc.text(String(num), x + 0.5, y + cell * 0.32);
            }
          }
        }
      }

      // Clues
      const across = result.placed.filter((p) => p.dir === "across").sort((a, b) => a.number - b.number);
      const down = result.placed.filter((p) => p.dir === "down").sort((a, b) => a.number - b.number);

      let cy = gy + gridH + 12;
      const colW = (pageW - margin * 2 - 8) / 2;
      const colYStart = cy;

      const drawClueColumn = (
        title: string,
        items: PlacedWord[],
        x: number,
        startY: number
      ): number => {
        let y = startY;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.setTextColor(37, 99, 235);
        doc.text(title, x, y);
        y += 6;
        doc.setTextColor(20, 20, 20);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9.5);
        for (const it of items) {
          if (y > pageH - margin) {
            doc.addPage();
            y = margin + 5;
          }
          const text = `${it.number}. ${it.clue} (${it.word.length} harf)`;
          const lines = doc.splitTextToSize(text, colW);
          doc.text(lines, x, y);
          y += lines.length * 4.6 + 1.5;
        }
        return y;
      };

      drawClueColumn("Gorizontal", across, margin, colYStart);
      drawClueColumn("Vertikal", down, margin + colW + 8, colYStart);

      // === PAGE 2: ANSWERS ===
      doc.addPage();
      doc.setFillColor(16, 185, 129);
      doc.rect(0, 0, pageW, 22, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.text("Javoblar", margin, 14);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text(topic ? `Mavzu: ${topic}` : "EduPath", pageW - margin, 14, { align: "right" });

      doc.setTextColor(20, 20, 20);
      const gy2 = 30;

      doc.setLineWidth(0.2);
      for (let r = 0; r < result.rows; r++) {
        for (let c = 0; c < result.cols; c++) {
          const x = gx + c * cell;
          const y = gy2 + r * cell;
          const ch = result.grid[r][c];
          if (ch === null) {
            doc.setFillColor(35, 35, 45);
            doc.rect(x, y, cell, cell, "F");
          } else {
            doc.setFillColor(254, 249, 231);
            doc.setDrawColor(60, 60, 60);
            doc.rect(x, y, cell, cell, "FD");
            const num = getCellNumber(result.placed, r, c);
            if (num) {
              doc.setFontSize(Math.max(3.5, cell * 0.28));
              doc.setFont("helvetica", "normal");
              doc.text(String(num), x + 0.5, y + cell * 0.3);
            }
            doc.setFont("helvetica", "bold");
            doc.setFontSize(Math.max(6, cell * 0.55));
            doc.text(ch, x + cell / 2, y + cell * 0.72, { align: "center" });
          }
        }
      }

      // Word list with answers
      let y2 = gy2 + gridH + 12;
      const drawAnsCol = (title: string, items: PlacedWord[], x: number, startY: number) => {
        let y = startY;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.setTextColor(16, 185, 129);
        doc.text(title, x, y);
        y += 6;
        doc.setTextColor(20, 20, 20);
        doc.setFontSize(9.5);
        for (const it of items) {
          if (y > pageH - margin) {
            doc.addPage();
            y = margin + 5;
          }
          doc.setFont("helvetica", "bold");
          const head = `${it.number}. ${it.word}`;
          doc.text(head, x, y);
          doc.setFont("helvetica", "normal");
          const lines = doc.splitTextToSize(`— ${it.clue}`, colW - 2);
          doc.text(lines, x + 4, y + 4.5);
          y += 4.5 + lines.length * 4.6 + 2;
        }
      };
      drawAnsCol("Gorizontal javoblar", across, margin, y2);
      drawAnsCol("Vertikal javoblar", down, margin + colW + 8, y2);

      // Footer on every page
      const pageCount = doc.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(140, 140, 140);
        doc.text("EduPath — edupath.uz", margin, pageH - 6);
        doc.text(`${i} / ${pageCount}`, pageW - margin, pageH - 6, { align: "right" });
      }

      doc.save(`krossword-${(topic || "edupath").replace(/\s+/g, "-").toLowerCase()}.pdf`);
    } catch (e) {
      toast({ title: "PDF yaratilmadi", description: e instanceof Error ? e.message : "", variant: "destructive" });
    } finally {
      setDownloading(false);
    }
  };

  const acrossClues = useMemo(
    () => result?.placed.filter((p) => p.dir === "across").sort((a, b) => a.number - b.number) ?? [],
    [result]
  );
  const downClues = useMemo(
    () => result?.placed.filter((p) => p.dir === "down").sort((a, b) => a.number - b.number) ?? [],
    [result]
  );

  return (
    <SidebarLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-10"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-foreground/[0.04] border border-border/50 mb-4">
            <Grid3x3 className="h-3.5 w-3.5 text-primary" />
            <span className="text-[11.5px] font-semibold tracking-wide uppercase text-muted-foreground">
              Krossword studiyasi
            </span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-semibold tracking-[-0.04em] text-foreground">
            Bir mavzu.{" "}
            <span className="text-primary">Yuzta</span> so'z. Bir krossword.
          </h1>
          <p className="mt-3 text-[15px] text-muted-foreground max-w-2xl leading-relaxed">
            Mavzu kiriting, AI mos so'zlar va ta'riflar yozadi va siz uchun chiroyli krossword tuzadi.
            Tayyor bo'lganda — bir bosishda PDF.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-6">
          {/* ============== LEFT — Composer ============== */}
          <div className="space-y-4">
            {/* Step 1 — Topic */}
            <section className="rounded-3xl bg-card border border-border/60 p-5 shadow-xs">
              <div className="flex items-center gap-2 mb-3">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-[11px] font-bold text-primary">
                  1
                </span>
                <h3 className="text-[14px] font-semibold tracking-[-0.01em]">Mavzu</h3>
              </div>
              <Input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="masalan: sun'iy intellekt, hujayra, fotosintez…"
                className="h-11"
              />
              <div className="mt-3 flex flex-wrap gap-1.5">
                {["Sun'iy intellekt", "Tarix", "Biologiya", "Astronomiya", "Adabiyot"].map((s) => (
                  <button
                    key={s}
                    onClick={() => setTopic(s)}
                    className="px-2.5 py-1 rounded-full text-[11.5px] font-medium border border-border/60 text-muted-foreground hover:border-primary/40 hover:text-primary transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </section>

            {/* Step 2 — Word count */}
            <section className="rounded-3xl bg-card border border-border/60 p-5 shadow-xs">
              <div className="flex items-center gap-2 mb-3">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-[11px] font-bold text-primary">
                  2
                </span>
                <h3 className="text-[14px] font-semibold tracking-[-0.01em]">So'zlar soni</h3>
                <span className="ml-auto text-[18px] font-semibold tabular-nums text-primary">{count}</span>
              </div>
              <Slider
                min={5}
                max={20}
                step={1}
                value={[count]}
                onValueChange={(v) => setCount(v[0])}
                className="mt-1"
              />
              <div className="flex justify-between text-[11px] text-muted-foreground mt-2">
                <span>5 — qisqa</span>
                <span>20 — qiyin</span>
              </div>
            </section>

            {/* Step 3 — Custom words */}
            <section className="rounded-3xl bg-card border border-border/60 p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-[11px] font-bold text-primary">
                    3
                  </span>
                  <h3 className="text-[14px] font-semibold tracking-[-0.01em]">Mening so'zlarim</h3>
                  <span className="text-[11px] text-muted-foreground">— ixtiyoriy</span>
                </div>
                <Switch checked={useUserWords} onCheckedChange={setUseUserWords} />
              </div>

              {useUserWords ? (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <Input
                      value={newWord}
                      onChange={(e) => setNewWord(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addWord();
                        }
                      }}
                      placeholder="So'z (lotin harflari)"
                      className="h-10 uppercase tracking-wider font-mono"
                    />
                    <Button onClick={addWord} size="icon" className="shrink-0 h-10 w-10">
                      <Plus className="size-4" />
                    </Button>
                  </div>
                  {userWords.length > 0 && (
                    <div className="space-y-1 max-h-44 overflow-auto pr-1 -mr-1">
                      {userWords.map((u) => (
                        <div
                          key={u.id}
                          className="flex items-center justify-between gap-2 rounded-xl bg-secondary/60 border border-border/50 px-3 py-1.5 text-[13px]"
                        >
                          <span className="font-mono font-semibold tracking-wide">{u.word}</span>
                          <button
                            onClick={() => removeWord(u.id)}
                            className="text-muted-foreground hover:text-destructive transition-colors"
                            aria-label="O'chirish"
                          >
                            <X className="size-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <p className="text-[11.5px] text-muted-foreground leading-relaxed">
                    AI sizning so'zlaringiz uchun ta'rif yozadi va boshqa so'zlar bilan uyg'unlashtiradi.
                  </p>
                </div>
              ) : (
                <p className="text-[12.5px] text-muted-foreground leading-relaxed">
                  Yoqilsa — o'zingizning so'zlaringizni qo'shishingiz mumkin.
                </p>
              )}
            </section>

            {/* Generate */}
            <Button
              onClick={generate}
              disabled={loading}
              size="lg"
              className="w-full h-12 text-[14px] font-semibold"
            >
              {loading ? (
                <>
                  <Loader2 className="size-4 mr-2 animate-spin" />
                  Tuzilmoqda…
                </>
              ) : (
                <>
                  <Sparkles className="size-4 mr-2" />
                  Krossword yaratish
                  <ArrowRight className="size-4 ml-1" />
                </>
              )}
            </Button>

            {result && (
              <section className="rounded-3xl bg-card border border-border/60 p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-[13px] font-medium">Javoblarni ko'rsatish</Label>
                  <Switch checked={showAnswers} onCheckedChange={setShowAnswers} />
                </div>
                <Button
                  onClick={downloadPDF}
                  disabled={downloading}
                  variant="outline"
                  className="w-full h-10"
                >
                  {downloading ? (
                    <Loader2 className="size-4 mr-2 animate-spin" />
                  ) : (
                    <FileDown className="size-4 mr-2" />
                  )}
                  PDF yuklab olish
                </Button>
                <Button
                  onClick={() => setResult(null)}
                  variant="ghost"
                  className="w-full h-9 text-[12.5px] text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="size-3.5 mr-1.5" />
                  Tozalash va qaytadan
                </Button>
              </section>
            )}
          </div>

          {/* ============== RIGHT — Preview ============== */}
          <div className="rounded-3xl bg-card border border-border/60 p-5 sm:p-6 shadow-xs min-h-[560px]">
            <div className="flex items-center justify-between mb-5">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Ko'rinish
                </div>
                <h2 className="text-[18px] font-semibold tracking-[-0.02em] mt-0.5">
                  {result ? (topic || "Sizning krosswordingiz") : "Krossword bu yerda paydo bo'ladi"}
                </h2>
              </div>
              {result && (
                <button
                  onClick={() => setShowAnswers((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted-foreground hover:text-foreground transition-colors px-3 h-9 rounded-full border border-border/60 hover:border-foreground/40"
                >
                  {showAnswers ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  {showAnswers ? "Yashirish" : "Javoblar"}
                </button>
              )}
            </div>

            {!result && !loading && (
              <EmptyState />
            )}

            {loading && (
              <div className="flex flex-col items-center justify-center py-28 text-center gap-4">
                <div className="relative">
                  <Loader2 className="size-12 animate-spin text-primary" />
                  <Sparkles className="absolute inset-0 m-auto size-5 text-primary/70" />
                </div>
                <div>
                  <p className="text-[14px] font-medium text-foreground">AI so'zlar va ta'riflar yozmoqda…</p>
                  <p className="text-[12px] text-muted-foreground mt-0.5">
                    Bu odatda 5–15 soniya oladi
                  </p>
                </div>
              </div>
            )}

            {result && (
              <div className="space-y-8">
                <CrosswordGrid result={result} showAnswers={showAnswers} />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <ClueList title="Gorizontal" icon={ArrowRight} items={acrossClues} showAnswers={showAnswers} />
                  <ClueList title="Vertikal" icon={ListChecks} items={downClues} showAnswers={showAnswers} />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="relative h-32 w-32 mb-6">
        <div className="absolute inset-0 grid grid-cols-5 grid-rows-5 gap-[3px]">
          {Array.from({ length: 25 }).map((_, i) => {
            const dark = [0, 4, 6, 12, 18, 20, 24].includes(i);
            return (
              <div
                key={i}
                className={cn(
                  "rounded-[2px]",
                  dark ? "bg-foreground/85" : "bg-primary/10 border border-primary/20"
                )}
              />
            );
          })}
        </div>
      </div>
      <h3 className="text-[15px] font-semibold tracking-[-0.01em]">Hali bo'sh</h3>
      <p className="text-[12.5px] text-muted-foreground mt-1 max-w-[260px]">
        Chap tomonda mavzu kiriting va <span className="text-primary font-medium">Krossword yaratish</span> tugmasini bosing.
      </p>
    </div>
  );
}

function CrosswordGrid({ result, showAnswers }: { result: CrosswordResult; showAnswers: boolean }) {
  const { rows, cols, grid, placed } = result;
  return (
    <div className="overflow-auto rounded-2xl bg-secondary/40 border border-border/50 p-4 sm:p-6">
      <div
        className="grid mx-auto"
        style={{
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          width: `min(100%, ${cols * 40}px)`,
          aspectRatio: `${cols} / ${rows}`,
        }}
      >
        {grid.flatMap((row, r) =>
          row.map((cell, c) => {
            if (cell === null) {
              return <div key={`${r}-${c}`} className="bg-foreground/90 aspect-square rounded-[2px]" />;
            }
            const num = getCellNumber(placed, r, c);
            return (
              <div
                key={`${r}-${c}`}
                className={cn(
                  "relative aspect-square bg-background border border-border flex items-center justify-center font-semibold text-foreground rounded-[2px] transition-colors",
                  showAnswers && "bg-primary/5 border-primary/30"
                )}
                style={{ fontSize: `clamp(8px, ${Math.max(8, 22 - cols)}px, 22px)` }}
              >
                {num !== null && (
                  <span className="absolute top-0 left-0.5 text-[8px] md:text-[9px] font-medium text-muted-foreground leading-none pt-0.5">
                    {num}
                  </span>
                )}
                {showAnswers && cell}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

function ClueList({
  title,
  icon: Icon,
  items,
  showAnswers,
}: {
  title: string;
  icon?: React.ComponentType<{ className?: string }>;
  items: PlacedWord[];
  showAnswers: boolean;
}) {
  return (
    <div className="rounded-2xl bg-secondary/40 border border-border/50 p-4">
      <div className="flex items-center gap-2 mb-3">
        {Icon && (
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary/10">
            <Icon className="h-3.5 w-3.5 text-primary" />
          </span>
        )}
        <h3 className="text-[13px] font-semibold uppercase tracking-wide text-foreground">{title}</h3>
        <span className="ml-auto text-[11px] text-muted-foreground">{items.length} ta</span>
      </div>
      <ol className="space-y-1.5 text-[13.5px]">
        {items.map((item) => (
          <li key={`${item.number}-${item.dir}`} className="flex gap-2 leading-snug">
            <span className="font-semibold text-primary shrink-0 min-w-[1.5rem] tabular-nums">
              {item.number}.
            </span>
            <span className="text-foreground/90">
              {item.clue}
              <span className="text-muted-foreground ml-1.5 text-[11.5px]">
                ({item.word.length} harf)
              </span>
              {showAnswers && (
                <span className="ml-2 font-mono font-semibold text-primary">
                  → {item.word}
                </span>
              )}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
