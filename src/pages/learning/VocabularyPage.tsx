import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BookOpen,
  Plus,
  Search,
  Volume2,
  Trash2,
  CheckCircle2,
  RotateCcw,
  Loader2,
  BookMarked,
  GraduationCap,
  Sparkles,
  ArrowRight,
  X,
  Star,
} from "lucide-react";
import {
  useUserVocabWords,
  useSaveVocabWord,
  useDeleteVocabWord,
  useToggleLearnedWord,
  useVocabSets,
  useVocabWords,
  lookupWord,
  translateToUzbek,
  calculateSRS,
  type UserVocabWord,
  type VocabWord,
} from "@/hooks/useVocabulary";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// === Add Word Modal ===
function AddWordModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [word, setWord] = useState("");
  const [loading, setLoading] = useState(false);
  const [looked, setLooked] = useState<{
    definition: string;
    part_of_speech: string;
    example: string;
    pronunciation: string;
    audio_url: string;
    uzbek: string;
  } | null>(null);

  const saveWord = useSaveVocabWord();

  const handleLookup = async () => {
    if (!word.trim()) return;
    setLoading(true);
    try {
      const [dictResult, uzbekTranslation] = await Promise.all([
        lookupWord(word),
        translateToUzbek(word),
      ]);
      setLooked({
        definition: dictResult?.definition || "",
        part_of_speech: dictResult?.part_of_speech || "",
        example: dictResult?.example || "",
        pronunciation: dictResult?.pronunciation || "",
        audio_url: dictResult?.audio_url || "",
        uzbek: uzbekTranslation,
      });
    } catch {
      toast.error("So'zni topib bo'lmadi");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = () => {
    if (!word.trim()) return;
    saveWord.mutate(
      {
        word: word.trim(),
        definition: looked?.definition,
        uzbek_translation: looked?.uzbek,
        example_sentence: looked?.example,
        part_of_speech: looked?.part_of_speech,
        pronunciation: looked?.pronunciation,
        audio_url: looked?.audio_url,
        source: "manual",
      },
      {
        onSuccess: () => {
          setWord("");
          setLooked(null);
          onClose();
        },
      }
    );
  };

  const playAudio = (url: string) => {
    const a = new Audio(url);
    a.play().catch(() => {});
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md border-2 border-foreground">
        <DialogHeader>
          <DialogTitle className="text-xl font-black uppercase tracking-wide">
            Yangi so'z qo'shish
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex gap-2">
            <Input
              value={word}
              onChange={(e) => setWord(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleLookup()}
              placeholder="Inglizcha so'z kiriting..."
              className="border-2 border-foreground font-bold"
            />
            <Button
              onClick={handleLookup}
              disabled={loading || !word.trim()}
              className="bg-foreground text-background font-black border-2 border-foreground hover:bg-accent hover:border-accent shrink-0"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            </Button>
          </div>

          {looked && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-3 p-4 bg-secondary/50 border-2 border-foreground/10"
            >
              <div className="flex items-center gap-2">
                <span className="text-2xl font-black">{word}</span>
                {looked.pronunciation && (
                  <span className="text-muted-foreground">{looked.pronunciation}</span>
                )}
                {looked.audio_url && (
                  <button onClick={() => playAudio(looked.audio_url)} className="p-1 hover:bg-accent/20 rounded">
                    <Volume2 className="h-4 w-4 text-accent" />
                  </button>
                )}
              </div>

              {looked.part_of_speech && (
                <Badge variant="outline" className="border-foreground/30 text-xs font-bold">
                  {looked.part_of_speech}
                </Badge>
              )}

              {looked.uzbek && (
                <div className="text-lg font-bold text-accent">{looked.uzbek}</div>
              )}

              {looked.definition && (
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
                    Ta'rif
                  </span>
                  <p className="text-sm">{looked.definition}</p>
                </div>
              )}

              {looked.example && (
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
                    Misol
                  </span>
                  <p className="text-sm italic text-muted-foreground">"{looked.example}"</p>
                </div>
              )}
            </motion.div>
          )}

          <Button
            onClick={handleSave}
            disabled={!word.trim() || saveWord.isPending}
            className="w-full bg-accent text-accent-foreground font-black uppercase border-2 border-accent hover:bg-accent/90"
          >
            {saveWord.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
            Saqlash
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// === Flashcard Review Mode ===
function FlashcardReview({
  words,
  onClose,
}: {
  words: (UserVocabWord | VocabWord)[];
  onClose: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [results, setResults] = useState<{ correct: number; wrong: number }>({ correct: 0, wrong: 0 });
  const [done, setDone] = useState(false);

  if (words.length === 0) {
    return (
      <div className="text-center py-12">
        <BookOpen className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-40" />
        <p className="font-bold">Ko'rib chiqish uchun so'zlar yo'q</p>
        <Button onClick={onClose} className="mt-4" variant="outline">
          Orqaga
        </Button>
      </div>
    );
  }

  if (done) {
    const total = results.correct + results.wrong;
    const pct = Math.round((results.correct / total) * 100);
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center py-12 space-y-6"
      >
        <div className="w-24 h-24 mx-auto bg-accent flex items-center justify-center">
          <span className="text-3xl font-black text-accent-foreground">{pct}%</span>
        </div>
        <h2 className="text-2xl font-black uppercase">Natija</h2>
        <div className="flex justify-center gap-8">
          <div>
            <span className="text-3xl font-black text-green-600">{results.correct}</span>
            <p className="text-xs text-muted-foreground font-bold uppercase">To'g'ri</p>
          </div>
          <div>
            <span className="text-3xl font-black text-destructive">{results.wrong}</span>
            <p className="text-xs text-muted-foreground font-bold uppercase">Noto'g'ri</p>
          </div>
        </div>
        <Button onClick={onClose} className="bg-foreground text-background font-black uppercase">
          Tugatish
        </Button>
      </motion.div>
    );
  }

  const currentWord = words[index];
  const wordText = currentWord.word;
  const definition = currentWord.definition || "";
  const example = "example_sentence" in currentWord ? currentWord.example_sentence : null;

  const handleAnswer = (correct: boolean) => {
    setResults((prev) => ({
      correct: prev.correct + (correct ? 1 : 0),
      wrong: prev.wrong + (correct ? 0 : 1),
    }));
    setFlipped(false);
    if (index + 1 >= words.length) {
      setDone(true);
    } else {
      setIndex(index + 1);
    }
  };

  return (
    <div className="space-y-6">
      {/* Progress */}
      <div className="flex items-center justify-between">
        <Button onClick={onClose} variant="outline" size="sm" className="border-2 border-foreground font-bold">
          <X className="h-4 w-4 mr-1" /> Chiqish
        </Button>
        <span className="text-sm font-black">
          {index + 1} / {words.length}
        </span>
      </div>

      {/* Card */}
      <div
        onClick={() => setFlipped(!flipped)}
        className="cursor-pointer"
      >
        <motion.div
          className={cn(
            "min-h-[280px] border-2 border-foreground p-8 flex flex-col items-center justify-center text-center",
            "transition-colors duration-200",
            flipped ? "bg-accent/5" : "bg-background"
          )}
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={{ duration: 0.3 }}
          style={{ transformStyle: "preserve-3d" }}
        >
          <div style={{ backfaceVisibility: "hidden", transform: flipped ? "rotateY(180deg)" : "none" }}>
            {!flipped ? (
              <div>
                <span className="text-4xl font-black">{wordText}</span>
                <p className="text-sm text-muted-foreground mt-4">Kartani bosing ↓</p>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-lg font-bold">{definition}</p>
                {example && (
                  <p className="text-sm italic text-muted-foreground">"{example}"</p>
                )}
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {flipped && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex gap-3"
        >
          <Button
            onClick={() => handleAnswer(false)}
            className="flex-1 bg-destructive text-destructive-foreground font-black uppercase border-2 border-destructive"
          >
            <RotateCcw className="h-4 w-4 mr-2" /> Bilmadim
          </Button>
          <Button
            onClick={() => handleAnswer(true)}
            className="flex-1 bg-green-600 text-white font-black uppercase border-2 border-green-600"
          >
            <CheckCircle2 className="h-4 w-4 mr-2" /> Bildim
          </Button>
        </motion.div>
      )}
    </div>
  );
}

// === Word Card ===
function WordCard({
  word,
  isUserWord,
  onDelete,
  onToggleLearned,
}: {
  word: UserVocabWord | VocabWord;
  isUserWord?: boolean;
  onDelete?: () => void;
  onToggleLearned?: () => void;
}) {
  const playAudio = (url: string) => {
    const a = new Audio(url);
    a.play().catch(() => {});
  };

  const audioUrl = "audio_url" in word ? word.audio_url : null;
  const isLearned = "is_learned" in word ? word.is_learned : false;
  const uzbek = "uzbek_translation" in word ? word.uzbek_translation : null;
  const example = "example_sentence" in word ? word.example_sentence : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "border-2 border-foreground/10 p-4 space-y-2",
        "hover:border-foreground/30 transition-colors",
        isLearned && "opacity-60 bg-green-50 dark:bg-green-950/20"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-lg font-black">{word.word}</span>
          {word.pronunciation && (
            <span className="text-sm text-muted-foreground">{word.pronunciation}</span>
          )}
          {audioUrl && (
            <button onClick={() => playAudio(audioUrl)} className="p-1 hover:bg-accent/20 rounded">
              <Volume2 className="h-3.5 w-3.5 text-accent" />
            </button>
          )}
          {word.part_of_speech && (
            <Badge variant="outline" className="text-[10px] font-bold border-foreground/20">
              {word.part_of_speech}
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {isUserWord && onToggleLearned && (
            <button
              onClick={onToggleLearned}
              className={cn(
                "p-1.5 rounded transition-colors",
                isLearned ? "text-green-600 hover:bg-green-100" : "text-muted-foreground hover:bg-secondary"
              )}
            >
              <CheckCircle2 className="h-4 w-4" />
            </button>
          )}
          {isUserWord && onDelete && (
            <button onClick={onDelete} className="p-1.5 text-muted-foreground hover:text-destructive rounded hover:bg-destructive/10 transition-colors">
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {uzbek && <p className="text-base font-bold text-accent">{uzbek}</p>}
      {word.definition && <p className="text-sm">{word.definition}</p>}
      {example && (
        <p className="text-sm italic text-muted-foreground pl-3 border-l-2 border-accent/30">
          "{example}"
        </p>
      )}
    </motion.div>
  );
}

// === Main Page ===
export default function VocabularyPage() {
  const [tab, setTab] = useState("my-words");
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [reviewMode, setReviewMode] = useState(false);
  const [selectedSetId, setSelectedSetId] = useState<string | null>(null);
  const [reviewWords, setReviewWords] = useState<any[]>([]);

  const { data: userWords = [], isLoading: userWordsLoading } = useUserVocabWords();
  const { data: vocabSets = [] } = useVocabSets();
  const { data: setWords = [] } = useVocabWords(selectedSetId || undefined);
  const deleteWord = useDeleteVocabWord();
  const toggleLearned = useToggleLearnedWord();

  const filteredUserWords = userWords.filter(
    (w) =>
      w.word.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (w.definition || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (w.uzbek_translation || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  const learnedCount = userWords.filter((w) => w.is_learned).length;
  const notLearnedWords = userWords.filter((w) => !w.is_learned);

  const startReview = (words: any[]) => {
    // Shuffle words
    const shuffled = [...words].sort(() => Math.random() - 0.5).slice(0, 20);
    setReviewWords(shuffled);
    setReviewMode(true);
  };

  if (reviewMode) {
    return (
      <Layout>
        <div className="max-w-2xl mx-auto p-4 md:p-8">
          <FlashcardReview words={reviewWords} onClose={() => setReviewMode(false)} />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-5xl mx-auto p-4 md:p-8 pb-24 md:pb-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-accent flex items-center justify-center">
              <BookMarked className="h-6 w-6 text-accent-foreground" />
            </div>
            <div>
              <h1 className="text-3xl font-black uppercase tracking-tight">Lug'at</h1>
              <p className="text-sm text-muted-foreground">So'z boyligingizni oshiring</p>
            </div>
          </div>

          {/* Stats */}
          <div className="flex gap-4 mt-4">
            <div className="border-2 border-foreground/10 px-4 py-2">
              <span className="text-2xl font-black">{userWords.length}</span>
              <p className="text-[10px] uppercase text-muted-foreground font-bold">Jami so'zlar</p>
            </div>
            <div className="border-2 border-foreground/10 px-4 py-2">
              <span className="text-2xl font-black text-green-600">{learnedCount}</span>
              <p className="text-[10px] uppercase text-muted-foreground font-bold">O'rganilgan</p>
            </div>
            <div className="border-2 border-foreground/10 px-4 py-2">
              <span className="text-2xl font-black text-accent">{notLearnedWords.length}</span>
              <p className="text-[10px] uppercase text-muted-foreground font-bold">O'rganish kerak</p>
            </div>
          </div>
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
            <TabsList className="bg-secondary border-2 border-foreground/10">
              <TabsTrigger value="my-words" className="font-bold text-xs uppercase data-[state=active]:bg-foreground data-[state=active]:text-background">
                Mening so'zlarim
              </TabsTrigger>
              <TabsTrigger value="word-sets" className="font-bold text-xs uppercase data-[state=active]:bg-foreground data-[state=active]:text-background">
                So'z to'plamlari
              </TabsTrigger>
              <TabsTrigger value="flashcards" className="font-bold text-xs uppercase data-[state=active]:bg-foreground data-[state=active]:text-background">
                Kartochkalar
              </TabsTrigger>
            </TabsList>

            <Button
              onClick={() => setAddModalOpen(true)}
              className="bg-accent text-accent-foreground font-black uppercase text-xs border-2 border-accent hover:bg-accent/90"
            >
              <Plus className="h-4 w-4 mr-1" /> So'z qo'shish
            </Button>
          </div>

          {/* MY WORDS TAB */}
          <TabsContent value="my-words" className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="So'z qidirish..."
                className="pl-10 border-2 border-foreground/10 font-bold"
              />
            </div>

            {userWordsLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-accent" />
              </div>
            ) : filteredUserWords.length === 0 ? (
              <div className="text-center py-12 border-2 border-dashed border-foreground/10">
                <BookOpen className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-30" />
                <p className="font-bold text-lg">Hali so'z qo'shilmagan</p>
                <p className="text-sm text-muted-foreground mt-1">
                  "So'z qo'shish" tugmasini bosing yoki testlardagi so'zlarni saqlang
                </p>
                <Button
                  onClick={() => setAddModalOpen(true)}
                  className="mt-4 bg-accent text-accent-foreground font-black uppercase"
                >
                  <Plus className="h-4 w-4 mr-1" /> Birinchi so'zni qo'shish
                </Button>
              </div>
            ) : (
              <div className="grid gap-2">
                {filteredUserWords.map((w) => (
                  <WordCard
                    key={w.id}
                    word={w}
                    isUserWord
                    onDelete={() => deleteWord.mutate(w.id)}
                    onToggleLearned={() => toggleLearned.mutate({ wordId: w.id, isLearned: !w.is_learned })}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          {/* WORD SETS TAB */}
          <TabsContent value="word-sets" className="space-y-4">
            {!selectedSetId ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {vocabSets.map((s) => (
                  <motion.button
                    key={s.id}
                    onClick={() => setSelectedSetId(s.id)}
                    className={cn(
                      "border-2 border-foreground/10 p-5 text-left",
                      "hover:border-foreground/30 transition-all",
                      "group"
                    )}
                    whileHover={{ y: -2 }}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <Badge
                          variant="outline"
                          className="text-[10px] font-bold uppercase mb-2 border-accent text-accent"
                        >
                          {s.exam_type}
                        </Badge>
                        <h3 className="text-lg font-black">{s.name}</h3>
                        {s.description && (
                          <p className="text-sm text-muted-foreground mt-1">{s.description}</p>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-2xl font-black">{s.word_count}</span>
                        <p className="text-[10px] text-muted-foreground font-bold uppercase">so'z</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 mt-3 text-xs font-bold text-accent opacity-0 group-hover:opacity-100 transition-opacity">
                      Ko'rish <ArrowRight className="h-3 w-3" />
                    </div>
                  </motion.button>
                ))}

                {vocabSets.length === 0 && (
                  <div className="col-span-2 text-center py-12 text-muted-foreground">
                    <GraduationCap className="h-12 w-12 mx-auto mb-4 opacity-30" />
                    <p className="font-bold">So'z to'plamlari tez orada qo'shiladi</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Button
                    variant="outline"
                    onClick={() => setSelectedSetId(null)}
                    className="border-2 border-foreground font-bold"
                  >
                    ← Orqaga
                  </Button>
                  <Button
                    onClick={() => startReview(setWords)}
                    disabled={setWords.length === 0}
                    className="bg-accent text-accent-foreground font-black uppercase border-2 border-accent"
                  >
                    <Sparkles className="h-4 w-4 mr-1" /> Kartochkalar
                  </Button>
                </div>

                <div className="grid gap-2">
                  {setWords.map((w) => (
                    <WordCard key={w.id} word={w} />
                  ))}
                </div>
              </div>
            )}
          </TabsContent>

          {/* FLASHCARDS TAB */}
          <TabsContent value="flashcards" className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              {/* Review user words */}
              <motion.button
                onClick={() => startReview(notLearnedWords)}
                disabled={notLearnedWords.length === 0}
                className={cn(
                  "border-2 border-accent p-6 text-left",
                  "bg-accent/5 hover:bg-accent/10 transition-all",
                  "disabled:opacity-40 disabled:cursor-not-allowed"
                )}
                whileHover={{ y: -2 }}
              >
                <div className="w-12 h-12 bg-accent flex items-center justify-center mb-3">
                  <RotateCcw className="h-6 w-6 text-accent-foreground" />
                </div>
                <h3 className="text-lg font-black">O'rganilmaganlarni takrorlash</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {notLearnedWords.length} ta so'z
                </p>
              </motion.button>

              {/* Review all user words */}
              <motion.button
                onClick={() => startReview(userWords)}
                disabled={userWords.length === 0}
                className={cn(
                  "border-2 border-foreground/10 p-6 text-left",
                  "hover:border-foreground/30 transition-all",
                  "disabled:opacity-40 disabled:cursor-not-allowed"
                )}
                whileHover={{ y: -2 }}
              >
                <div className="w-12 h-12 bg-foreground flex items-center justify-center mb-3">
                  <Star className="h-6 w-6 text-background" />
                </div>
                <h3 className="text-lg font-black">Barcha so'zlarni takrorlash</h3>
                <p className="text-sm text-muted-foreground mt-1">{userWords.length} ta so'z</p>
              </motion.button>

              {/* Review sets */}
              {vocabSets.map((s) => (
                <motion.button
                  key={s.id}
                  onClick={() => {
                    setSelectedSetId(s.id);
                    // We'll need to load the words first, then start review
                    setTab("word-sets");
                  }}
                  className={cn(
                    "border-2 border-foreground/10 p-6 text-left",
                    "hover:border-foreground/30 transition-all"
                  )}
                  whileHover={{ y: -2 }}
                >
                  <div className="w-12 h-12 bg-secondary flex items-center justify-center mb-3">
                    <BookMarked className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-black">{s.name}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{s.word_count} ta so'z</p>
                </motion.button>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      <AddWordModal open={addModalOpen} onClose={() => setAddModalOpen(false)} />
    </Layout>
  );
}
