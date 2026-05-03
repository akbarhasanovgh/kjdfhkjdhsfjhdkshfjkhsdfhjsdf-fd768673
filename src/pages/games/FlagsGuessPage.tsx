import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Target, Flame, Clock, RotateCcw, Trophy, Check, X } from "lucide-react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useSEO } from "@/hooks/useSEO";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { COUNTRIES_UZ, type Country } from "@/data/countriesUz";

const ROUND_SECONDS = 15;
const TOTAL_QUESTIONS = 20;

interface Question {
  answer: Country;
  options: Country[];
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildQuestions(count: number): Question[] {
  const pool = shuffle(COUNTRIES_UZ);
  const picks = pool.slice(0, count);
  return picks.map((answer) => {
    const distractorPool = COUNTRIES_UZ.filter((c) => c.code !== answer.code);
    const distractors = shuffle(distractorPool).slice(0, 3);
    const options = shuffle([answer, ...distractors]);
    return { answer, options };
  });
}

const flagUrl = (code: string, w = 640) => `https://flagcdn.com/w${w}/${code}.png`;

export default function FlagsGuessPage() {
  useSEO({
    title: "Bayroqlarni Top — EduPath",
    description: "Davlatlar bayroqlarini taning. O'zbek tilidagi qiziqarli geografiya o'yini.",
  });

  const [questions, setQuestions] = useState<Question[]>(() => buildQuestions(TOTAL_QUESTIONS));
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [finished, setFinished] = useState(false);
  const timerRef = useRef<number | null>(null);

  const current = questions[idx];

  // Preload next flag image
  useEffect(() => {
    const next = questions[idx + 1];
    if (next) {
      const img = new Image();
      img.src = flagUrl(next.answer.code);
    }
  }, [idx, questions]);

  // Timer
  useEffect(() => {
    if (finished || picked) return;
    setTimeLeft(ROUND_SECONDS);
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          window.clearInterval(timerRef.current!);
          handleAnswer(null); // timeout
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, finished]);

  const handleAnswer = useCallback(
    (code: string | null) => {
      if (picked !== null || finished) return;
      if (timerRef.current) window.clearInterval(timerRef.current);
      setPicked(code ?? "__timeout__");
      const correct = code === current.answer.code;
      if (correct) {
        const timeBonus = Math.max(0, timeLeft);
        setScore((s) => s + 100 + timeBonus * 5);
        setStreak((st) => {
          const next = st + 1;
          setBestStreak((b) => Math.max(b, next));
          return next;
        });
      } else {
        setStreak(0);
      }

      window.setTimeout(() => {
        if (idx + 1 >= questions.length) {
          setFinished(true);
        } else {
          setIdx((i) => i + 1);
          setPicked(null);
        }
      }, 1100);
    },
    [picked, finished, current, timeLeft, idx, questions.length]
  );

  const restart = () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    setQuestions(buildQuestions(TOTAL_QUESTIONS));
    setIdx(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setPicked(null);
    setFinished(false);
    setTimeLeft(ROUND_SECONDS);
  };

  const progress = ((idx + (picked ? 1 : 0)) / questions.length) * 100;
  const timerPct = (timeLeft / ROUND_SECONDS) * 100;

  return (
    <SidebarLayout>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.04em] text-foreground">
            Bayroqlarni{" "}
            <span className="bg-gradient-to-r from-primary to-violet-500 bg-clip-text text-transparent">
              top!
            </span>
          </h1>
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-card/60 backdrop-blur-xl border border-border/60 text-[13px] font-semibold">
              <Target className="h-3.5 w-3.5 text-primary" />
              <span className="tabular-nums">
                {Math.min(idx + (picked ? 1 : 0), questions.length)}
                <span className="text-muted-foreground font-normal"> / {questions.length}</span>
              </span>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-card/60 backdrop-blur-xl border border-border/60 text-[13px] font-semibold">
              <Flame className={cn("h-3.5 w-3.5", streak > 0 ? "text-orange-500" : "text-muted-foreground")} />
              <span className="tabular-nums">{streak}</span>
            </div>
          </div>
        </div>

        {/* Progress bars */}
        <div className="mb-6 space-y-1.5">
          <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-primary rounded-full"
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
          <div className="h-1 w-full bg-muted rounded-full overflow-hidden">
            <motion.div
              className={cn(
                "h-full rounded-full",
                timeLeft <= 5 ? "bg-red-500" : "bg-emerald-500"
              )}
              animate={{ width: `${timerPct}%` }}
              transition={{ duration: 0.3, ease: "linear" }}
            />
          </div>
        </div>

        {!finished && current && (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-3xl bg-card/60 backdrop-blur-xl border border-border/60 overflow-hidden"
          >
            {/* Flag area */}
            <div className="relative bg-gradient-to-br from-muted/50 to-muted/20 p-6 sm:p-10 flex items-center justify-center min-h-[260px]">
              <div className="absolute top-3 left-3 inline-flex items-center px-2.5 py-1 rounded-full bg-background/80 backdrop-blur-sm border border-border/40 text-[11.5px] font-semibold text-muted-foreground tabular-nums">
                {idx + 1} / {questions.length}
              </div>
              <div
                className={cn(
                  "absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-background/80 backdrop-blur-sm border border-border/40 text-[11.5px] font-semibold tabular-nums",
                  timeLeft <= 5 ? "text-red-500" : "text-foreground"
                )}
              >
                <Clock className="h-3 w-3" />
                {timeLeft} s
              </div>

              <motion.img
                key={current.answer.code}
                src={flagUrl(current.answer.code)}
                alt="Bayroq"
                draggable={false}
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="max-h-[200px] sm:max-h-[240px] w-auto rounded-lg shadow-[0_10px_40px_-12px_rgba(0,0,0,0.35)] border border-border/30 object-contain"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.opacity = "0.4";
                }}
              />
            </div>

            {/* Options */}
            <div className="p-5 sm:p-6">
              <p className="text-xs font-semibold tracking-wider uppercase text-muted-foreground mb-4">
                Qaysi davlat bayrog'i?
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                {current.options.map((opt) => {
                  const isCorrect = opt.code === current.answer.code;
                  const isPicked = picked === opt.code;
                  const showState = picked !== null;
                  return (
                    <button
                      key={opt.code}
                      onClick={() => handleAnswer(opt.code)}
                      disabled={picked !== null}
                      className={cn(
                        "relative group px-4 py-3.5 rounded-2xl border text-[14px] font-semibold text-foreground",
                        "transition-all duration-200 text-center",
                        !showState &&
                          "bg-background hover:border-primary/60 hover:bg-primary/5 active:scale-[0.98] border-border/60",
                        showState && isCorrect && "bg-emerald-500/15 border-emerald-500/60 text-emerald-700 dark:text-emerald-400",
                        showState && !isCorrect && isPicked && "bg-red-500/15 border-red-500/60 text-red-700 dark:text-red-400",
                        showState && !isCorrect && !isPicked && "opacity-40 border-border/40 bg-background"
                      )}
                    >
                      <span className="inline-flex items-center justify-center gap-1.5">
                        {showState && isCorrect && <Check className="h-4 w-4" />}
                        {showState && !isCorrect && isPicked && <X className="h-4 w-4" />}
                        {opt.name}
                      </span>
                    </button>
                  );
                })}
              </div>
              {picked === "__timeout__" && (
                <p className="mt-3 text-center text-[13px] text-muted-foreground">
                  Vaqt tugadi! To'g'ri javob: <span className="font-semibold text-foreground">{current.answer.name}</span>
                </p>
              )}
            </div>
          </motion.div>
        )}

        {/* Score */}
        <div className="mt-5 flex items-center justify-between text-[13px] text-muted-foreground">
          <span>Ball: <span className="font-semibold text-foreground tabular-nums">{score}</span></span>
          <span>Eng yaxshi seriya: <span className="font-semibold text-foreground tabular-nums">{bestStreak}</span></span>
        </div>
      </div>

      {/* Finish modal */}
      <AnimatePresence>
        {finished && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.85, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", stiffness: 320, damping: 24 }}
              className="bg-card border border-border rounded-3xl p-8 sm:p-10 max-w-md w-full text-center shadow-2xl"
            >
              <div className="text-5xl mb-3">
                {score >= 1500 ? "🏆" : score >= 800 ? "🎉" : "👏"}
              </div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-2">
                O'yin tugadi
              </p>
              <h3 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-foreground mb-1">
                {score} ball
              </h3>
              <p className="text-[14px] text-muted-foreground mb-6">
                Eng yaxshi seriya: <span className="font-semibold text-foreground">{bestStreak}</span>
              </p>
              <div className="flex flex-col sm:flex-row gap-2 justify-center">
                <Button onClick={restart} className="rounded-full">
                  <RotateCcw className="h-4 w-4 mr-1.5" />
                  Yana o'ynash
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </SidebarLayout>
  );
}
