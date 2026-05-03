import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Grid3x3, Loader2, Sparkles, FileDown, Plus, X, Eye, EyeOff, Trash2 } from "lucide-react";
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
      <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl bg-gradient-to-br from-blue-500/10 via-indigo-500/5 to-violet-500/10 border border-border/50 p-6 backdrop-blur-xl"
        >
          <div className="flex items-start gap-4">
            <div className="size-12 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/30">
              <Grid3x3 className="size-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-semibold tracking-[-0.03em]">Krossword Yaratish</h1>
              <p className="text-muted-foreground text-sm md:text-base mt-1">
                AI yordamida mavzu bo'yicha krossword yarating va PDF qilib yuklab oling
              </p>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6">
          {/* Settings */}
          <div className="space-y-4">
            <div className="rounded-3xl bg-card/60 backdrop-blur-xl border border-border/50 p-5 space-y-4">
              <div>
                <Label className="text-base font-semibold">Mavzu kiritish</Label>
                <Input
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="masalan: sun'iy intellekt"
                  className="mt-2 rounded-xl"
                />
              </div>
              <div>
                <div className="flex justify-between items-center">
                  <Label className="text-base font-semibold">So'zlar soni</Label>
                  <span className="text-primary font-bold text-lg">{count}</span>
                </div>
                <Slider
                  min={5}
                  max={20}
                  step={1}
                  value={[count]}
                  onValueChange={(v) => setCount(v[0])}
                  className="mt-3"
                />
                <div className="flex justify-between text-xs text-muted-foreground mt-1">
                  <span>5</span>
                  <span>20</span>
                </div>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-border/50 px-3 py-2">
                <Label className="cursor-pointer text-sm font-medium">O'z so'zlarimni ham qo'shaman</Label>
                <Switch checked={useUserWords} onCheckedChange={setUseUserWords} />
              </div>

              {useUserWords && (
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
                      placeholder="So'z (faqat lotin harflari)"
                      className="rounded-xl uppercase"
                    />
                    <Button onClick={addWord} size="icon" className="rounded-xl shrink-0">
                      <Plus className="size-4" />
                    </Button>
                  </div>
                  {userWords.length > 0 && (
                    <div className="space-y-1 max-h-44 overflow-auto pr-1">
                      {userWords.map((u) => (
                        <div key={u.id} className="flex items-center justify-between gap-2 rounded-lg bg-muted/40 px-3 py-1.5 text-sm">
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
                  <p className="text-xs text-muted-foreground">
                    AI sizning so'zlaringiz uchun ta'rif yozadi va boshqa so'zlar bilan birlashtiradi.
                  </p>
                </div>
              )}

              <Button
                onClick={generate}
                disabled={loading}
                className="w-full rounded-xl h-12 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold shadow-lg shadow-blue-500/30"
              >
                {loading ? <Loader2 className="size-4 mr-2 animate-spin" /> : <Sparkles className="size-4 mr-2" />}
                Krossword yaratish
              </Button>
            </div>

            {result && (
              <div className="rounded-3xl bg-card/60 backdrop-blur-xl border border-border/50 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium">Javoblarni ko'rsatish</Label>
                  <Switch checked={showAnswers} onCheckedChange={setShowAnswers} />
                </div>
                <Button
                  onClick={downloadPDF}
                  disabled={downloading}
                  variant="outline"
                  className="w-full rounded-xl h-11"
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
                  className="w-full rounded-xl h-10 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="size-4 mr-2" /> Tozalash
                </Button>
              </div>
            )}
          </div>

          {/* Preview */}
          <div className="rounded-3xl bg-card/60 backdrop-blur-xl border border-border/50 p-5 min-h-[500px]">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Ko'rish</h2>
              {result && (
                <button
                  onClick={() => setShowAnswers((v) => !v)}
                  className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showAnswers ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  {showAnswers ? "Yashirish" : "Javoblar"}
                </button>
              )}
            </div>

            {!result && !loading && (
              <div className="flex flex-col items-center justify-center py-24 text-center text-muted-foreground">
                <Grid3x3 className="size-16 opacity-30 mb-4" />
                <p>Krossword bu yerda paydo bo'ladi</p>
              </div>
            )}

            {loading && (
              <div className="flex flex-col items-center justify-center py-24 text-center text-muted-foreground gap-3">
                <Loader2 className="size-10 animate-spin text-primary" />
                <p>AI so'zlar va ta'riflar yaratmoqda...</p>
              </div>
            )}

            {result && (
              <div className="space-y-6">
                <CrosswordGrid result={result} showAnswers={showAnswers} />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <ClueList title="Gorizontal" items={acrossClues} showAnswers={showAnswers} />
                  <ClueList title="Vertikal" items={downClues} showAnswers={showAnswers} />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}

function CrosswordGrid({ result, showAnswers }: { result: CrosswordResult; showAnswers: boolean }) {
  const { rows, cols, grid, placed } = result;
  return (
    <div className="overflow-auto rounded-2xl bg-muted/20 p-4 border border-border/40">
      <div
        className="grid mx-auto"
        style={{
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          width: `min(100%, ${cols * 38}px)`,
          aspectRatio: `${cols} / ${rows}`,
        }}
      >
        {grid.flatMap((row, r) =>
          row.map((cell, c) => {
            if (cell === null) {
              return <div key={`${r}-${c}`} className="bg-foreground/85 aspect-square" />;
            }
            const num = getCellNumber(placed, r, c);
            return (
              <div
                key={`${r}-${c}`}
                className={cn(
                  "relative aspect-square bg-background border border-border/60 flex items-center justify-center font-bold text-foreground",
                  showAnswers ? "bg-amber-50 dark:bg-amber-950/30" : ""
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
  items,
  showAnswers,
}: {
  title: string;
  items: PlacedWord[];
  showAnswers: boolean;
}) {
  return (
    <div className="rounded-2xl bg-muted/20 p-4 border border-border/40">
      <h3 className="font-semibold text-primary mb-3">{title}</h3>
      <ol className="space-y-2 text-sm">
        {items.map((item) => (
          <li key={`${item.number}-${item.dir}`} className="flex gap-2">
            <span className="font-bold text-primary shrink-0 min-w-[1.5rem]">{item.number}.</span>
            <span className="text-foreground/90">
              {item.clue}
              <span className="text-muted-foreground ml-1.5">({item.word.length} harf)</span>
              {showAnswers && (
                <span className="ml-2 font-mono font-bold text-emerald-600 dark:text-emerald-400">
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
