import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mic, Square, Loader2, Volume2, RotateCcw, Trophy, Sparkles, ChevronRight, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

type Msg = { role: "examiner" | "candidate"; text: string };

type Part = 1 | 2 | 3;
type Phase = "idle" | "starting" | "examiner-speaking" | "ready" | "recording" | "transcribing" | "scoring" | "done";

interface Score {
  bandOverall: number;
  fluency: number;
  lexical: number;
  grammar: number;
  pronunciation: number;
  feedback: string;
  strengths: string[];
  improvements: string[];
}

const PART_LABELS: Record<Part, string> = {
  1: "Part 1 — Introduction & Interview",
  2: "Part 2 — Long Turn (Cue Card)",
  3: "Part 3 — Discussion",
};

export default function SpeakingSimulator() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [part, setPart] = useState<Part>(1);
  const [history, setHistory] = useState<Msg[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<string>("");
  const [cueCard, setCueCard] = useState<{ topic: string; bullets: string[] } | null>(null);
  const [cueTopic, setCueTopic] = useState<string>("");
  const [score, setScore] = useState<Score | null>(null);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  // Cleanup
  useEffect(() => {
    return () => {
      stopMeter();
      if (timerRef.current) window.clearInterval(timerRef.current);
      mediaRecorderRef.current?.stream.getTracks().forEach(t => t.stop());
    };
  }, []);

  function stopMeter() {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    audioContextRef.current?.close().catch(() => {});
    audioContextRef.current = null;
    analyserRef.current = null;
    setAudioLevel(0);
  }

  async function speakExaminer(text: string) {
    setPhase("examiner-speaking");
    try {
      const { data, error } = await supabase.functions.invoke("ielts-speaking-tts", {
        body: { text },
      });
      if (error) throw error;
      // data is an ArrayBuffer-like; supabase-js returns Blob for binary
      const blob = data instanceof Blob ? data : new Blob([data as any], { type: "audio/mpeg" });
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioElRef.current = audio;
      await new Promise<void>((resolve) => {
        audio.onended = () => { URL.revokeObjectURL(url); resolve(); };
        audio.onerror = () => { URL.revokeObjectURL(url); resolve(); };
        audio.play().catch(() => resolve());
      });
    } catch (e: any) {
      console.error("TTS failed", e);
      // Fallback: browser speech synthesis
      try {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = "en-GB";
        u.rate = 0.95;
        await new Promise<void>((resolve) => {
          u.onend = () => resolve();
          u.onerror = () => resolve();
          window.speechSynthesis.speak(u);
        });
      } catch {}
    } finally {
      setPhase("ready");
    }
  }

  async function nextQuestion(forPart: Part, currentHistory: Msg[], topic?: string) {
    const { data, error } = await supabase.functions.invoke("ielts-speaking-examiner", {
      body: { mode: "next", part: forPart, topic, history: currentHistory },
    });
    if (error) throw error;
    return data as { question: string; partLabel: string; cueCard?: { topic: string; bullets: string[] }; done?: boolean };
  }

  async function start() {
    setPhase("starting");
    setHistory([]);
    setScore(null);
    setCueCard(null);
    setCueTopic("");
    setPart(1);
    try {
      // Greeting + first question
      const greeting = "Good morning. My name is Sarah and I'll be your examiner today. Could you tell me your full name, please?";
      setCurrentQuestion(greeting);
      const newHist: Msg[] = [{ role: "examiner", text: greeting }];
      setHistory(newHist);
      await speakExaminer(greeting);
    } catch (e: any) {
      toast({ title: "Boshlash xatolik", description: e?.message ?? String(e), variant: "destructive" });
      setPhase("idle");
    }
  }

  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "" });
      mediaRecorderRef.current = mr;
      chunksRef.current = [];
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.start();

      // Volume meter
      const ac = new (window.AudioContext || (window as any).webkitAudioContext)();
      audioContextRef.current = ac;
      const src = ac.createMediaStreamSource(stream);
      const analyser = ac.createAnalyser();
      analyser.fftSize = 512;
      src.connect(analyser);
      analyserRef.current = analyser;
      const buf = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) {
          const v = (buf[i] - 128) / 128;
          sum += v * v;
        }
        setAudioLevel(Math.min(1, Math.sqrt(sum / buf.length) * 2.5));
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();

      setRecordSeconds(0);
      timerRef.current = window.setInterval(() => setRecordSeconds(s => s + 1), 1000);

      setPhase("recording");
    } catch (e: any) {
      toast({ title: "Mikrofon ochilmadi", description: e?.message ?? "Brauzerda ruxsat bering", variant: "destructive" });
    }
  }

  async function stopRecording() {
    const mr = mediaRecorderRef.current;
    if (!mr) return;
    setPhase("transcribing");
    if (timerRef.current) { window.clearInterval(timerRef.current); timerRef.current = null; }
    stopMeter();

    await new Promise<void>((resolve) => {
      mr.onstop = () => resolve();
      mr.stop();
    });
    mr.stream.getTracks().forEach(t => t.stop());

    const blob = new Blob(chunksRef.current, { type: "audio/webm" });
    chunksRef.current = [];

    try {
      const fd = new FormData();
      fd.append("audio", blob, "answer.webm");
      const { data, error } = await supabase.functions.invoke("ielts-speaking-stt", { body: fd });
      if (error) throw error;
      const transcribed = (data as any)?.text?.trim() || "";
      if (!transcribed) {
        toast({ title: "Hech narsa eshitilmadi", description: "Iltimos, qaytadan urinib ko'ring", variant: "destructive" });
        setPhase("ready");
        return;
      }
      const newHist: Msg[] = [...history, { role: "candidate", text: transcribed }];
      setHistory(newHist);
      await advance(newHist);
    } catch (e: any) {
      toast({ title: "Transkripsiya xatolik", description: e?.message ?? String(e), variant: "destructive" });
      setPhase("ready");
    }
  }

  async function advance(currentHistory: Msg[]) {
    try {
      const next = await nextQuestion(part, currentHistory, cueTopic || cueCard?.topic);

      if (next.done) {
        // Move to next part or finish
        if (part === 1) {
          // Start Part 2 cue card
          setPart(2);
          const cue = await nextQuestion(2, currentHistory);
          setCurrentQuestion(cue.question);
          if (cue.cueCard) { setCueCard(cue.cueCard); setCueTopic(cue.cueCard.topic); }
          const hist2: Msg[] = [...currentHistory, { role: "examiner", text: cue.question }];
          setHistory(hist2);
          await speakExaminer(cue.question);
          return;
        }
        if (part === 2) {
          setPart(3);
          setCueCard(null);
          const q3 = await nextQuestion(3, currentHistory, cueTopic);
          setCurrentQuestion(q3.question);
          const hist3: Msg[] = [...currentHistory, { role: "examiner", text: q3.question }];
          setHistory(hist3);
          await speakExaminer(q3.question);
          return;
        }
        // Part 3 done -> score
        await finalize(currentHistory);
        return;
      }

      // Same part, next question
      setCurrentQuestion(next.question);
      const hist: Msg[] = [...currentHistory, { role: "examiner", text: next.question }];
      setHistory(hist);
      await speakExaminer(next.question);
    } catch (e: any) {
      toast({ title: "AI xatolik", description: e?.message ?? String(e), variant: "destructive" });
      setPhase("ready");
    }
  }

  async function finalize(currentHistory: Msg[]) {
    setPhase("scoring");
    try {
      const { data, error } = await supabase.functions.invoke("ielts-speaking-examiner", {
        body: { mode: "score", history: currentHistory },
      });
      if (error) throw error;
      setScore(data as Score);
      setPhase("done");
    } catch (e: any) {
      toast({ title: "Baholash xatolik", description: e?.message ?? String(e), variant: "destructive" });
      setPhase("ready");
    }
  }

  function reset() {
    setPhase("idle");
    setHistory([]);
    setScore(null);
    setCueCard(null);
    setCueTopic("");
    setPart(1);
    setCurrentQuestion("");
  }

  // ============== UI ==============

  if (phase === "idle") {
    return (
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <div className="rounded-3xl bg-gradient-to-br from-rose-500/10 via-orange-500/5 to-transparent border border-border/60 p-6 md:p-8 backdrop-blur-xl">
          <div className="flex items-start gap-4 mb-5">
            <div className="h-14 w-14 rounded-2xl bg-rose-500/10 ring-1 ring-rose-500/20 flex items-center justify-center shrink-0">
              <Mic className="h-7 w-7 text-rose-500" strokeWidth={2.2} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-500 text-[10px] font-bold uppercase tracking-wider mb-2">
                <Sparkles className="h-3 w-3" /> AI Examiner
              </div>
              <h2 className="text-2xl font-bold tracking-tight mb-1.5">Speaking Simulator</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                AI examiner bilan to'liq IELTS Speaking mashq qiling. 11-14 daqiqa, Part 1-2-3, ovozli savollar, va oxirida band ball + tahlil.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-5">
            {[
              { p: "Part 1", t: "4-5 min", d: "Tanishuv & shaxsiy savollar" },
              { p: "Part 2", t: "3-4 min", d: "Cue card — uzun javob" },
              { p: "Part 3", t: "4-5 min", d: "Mavhum munozara" },
            ].map((x, i) => (
              <div key={i} className="rounded-2xl bg-card/60 border border-border/60 p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-rose-500 mb-1">{x.p} · {x.t}</div>
                <div className="text-sm font-semibold">{x.d}</div>
              </div>
            ))}
          </div>

          <Button onClick={start} variant="coral" size="lg" className="w-full sm:w-auto rounded-full">
            <Play className="h-4 w-4" /> Imtihonni boshlash
          </Button>
          <p className="text-[11px] text-muted-foreground mt-3">
            Mikrofon ruxsati so'raladi · Test davomida tinch joyda bo'ling
          </p>
        </div>
      </motion.div>
    );
  }

  if (phase === "scoring") {
    return (
      <div className="rounded-3xl bg-card/60 backdrop-blur-xl border border-border/60 p-12 text-center">
        <Loader2 className="h-10 w-10 animate-spin text-rose-500 mx-auto mb-4" />
        <h3 className="text-base font-semibold tracking-tight mb-1">Examiner javoblaringizni baholamoqda...</h3>
        <p className="text-sm text-muted-foreground">Bu 10-20 soniya olishi mumkin</p>
      </div>
    );
  }

  if (phase === "done" && score) {
    return (
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
        <div className="rounded-3xl bg-gradient-to-br from-rose-500/10 via-orange-500/5 to-transparent border border-border/60 p-6 backdrop-blur-xl text-center">
          <Trophy className="h-10 w-10 text-rose-500 mx-auto mb-2" />
          <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Overall Band</div>
          <div className="text-6xl font-bold tracking-tight bg-gradient-to-br from-rose-500 to-orange-500 bg-clip-text text-transparent">
            {score.bandOverall.toFixed(1)}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            { k: "Fluency", v: score.fluency },
            { k: "Lexical", v: score.lexical },
            { k: "Grammar", v: score.grammar },
            { k: "Pronunciation", v: score.pronunciation },
          ].map((x) => (
            <div key={x.k} className="rounded-2xl bg-card/60 border border-border/60 p-3 text-center">
              <div className="text-2xl font-bold tracking-tight">{x.v.toFixed(1)}</div>
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground mt-0.5">{x.k}</div>
            </div>
          ))}
        </div>

        <div className="rounded-2xl bg-card/60 border border-border/60 p-4">
          <h4 className="text-sm font-bold mb-2">Tahlil</h4>
          <p className="text-sm text-foreground/80 leading-relaxed whitespace-pre-wrap">{score.feedback}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-emerald-500/5 border border-emerald-500/20 p-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-2">Kuchli tomonlar</h4>
            <ul className="space-y-1.5">
              {score.strengths.map((s, i) => (
                <li key={i} className="text-sm flex gap-2"><span className="text-emerald-500 shrink-0">✓</span>{s}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl bg-amber-500/5 border border-amber-500/20 p-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-2">Yaxshilash uchun</h4>
            <ul className="space-y-1.5">
              {score.improvements.map((s, i) => (
                <li key={i} className="text-sm flex gap-2"><span className="text-amber-500 shrink-0">→</span>{s}</li>
              ))}
            </ul>
          </div>
        </div>

        <Button onClick={reset} variant="outline" className="w-full rounded-full">
          <RotateCcw className="h-4 w-4" /> Yangi imtihon
        </Button>
      </motion.div>
    );
  }

  // Active session
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      {/* Part header */}
      <div className="flex items-center justify-between">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-rose-500/10 text-rose-500 text-xs font-bold">
          <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" />
          {PART_LABELS[part]}
        </div>
        <Button variant="ghost" size="sm" onClick={reset} className="rounded-full text-xs">
          <RotateCcw className="h-3.5 w-3.5" /> Bekor qilish
        </Button>
      </div>

      {/* Question card */}
      <div className="rounded-3xl bg-gradient-to-br from-rose-500/10 via-orange-500/5 to-transparent border border-border/60 p-6 backdrop-blur-xl">
        <div className="flex items-start gap-3 mb-3">
          <div className="h-9 w-9 rounded-xl bg-rose-500/15 ring-1 ring-rose-500/20 flex items-center justify-center shrink-0">
            <Volume2 className={cn("h-4 w-4 text-rose-500", phase === "examiner-speaking" && "animate-pulse")} />
          </div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mt-2">Examiner</div>
        </div>
        <p className="text-lg sm:text-xl font-medium leading-relaxed text-foreground">
          {currentQuestion}
        </p>

        {cueCard && (
          <div className="mt-4 rounded-2xl bg-background/60 border border-border/60 p-4">
            <div className="text-[10px] font-bold uppercase tracking-wider text-rose-500 mb-2">Cue Card</div>
            <div className="text-base font-bold mb-2">{cueCard.topic}</div>
            <div className="text-xs text-muted-foreground mb-2">You should say:</div>
            <ul className="space-y-1">
              {cueCard.bullets.map((b, i) => (
                <li key={i} className="text-sm flex gap-2">
                  <ChevronRight className="h-3.5 w-3.5 text-rose-500 mt-0.5 shrink-0" />{b}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Recorder */}
      <div className="rounded-3xl bg-card/60 backdrop-blur-xl border border-border/60 p-6">
        <AnimatePresence mode="wait">
          {phase === "examiner-speaking" && (
            <motion.div key="speaking" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center py-4">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-rose-500">
                <Volume2 className="h-4 w-4 animate-pulse" />
                Examiner gapirmoqda...
              </div>
            </motion.div>
          )}

          {phase === "ready" && (
            <motion.div key="ready" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="text-center">
              <button
                onClick={startRecording}
                className="group relative h-20 w-20 mx-auto rounded-full bg-rose-500 hover:bg-rose-600 transition-colors flex items-center justify-center shadow-[0_0_0_4px_hsl(var(--background)),0_0_0_5px_hsl(0_72%_51%_/_0.3)]"
              >
                <Mic className="h-8 w-8 text-white" strokeWidth={2.4} />
                <span className="absolute inset-0 rounded-full bg-rose-500/30 animate-ping" />
              </button>
              <p className="text-sm text-muted-foreground mt-4">Yozishni boshlash uchun bosing</p>
            </motion.div>
          )}

          {phase === "recording" && (
            <motion.div key="rec" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="text-center">
              <button
                onClick={stopRecording}
                className="group relative h-20 w-20 mx-auto rounded-full bg-foreground hover:bg-foreground/90 transition-colors flex items-center justify-center shadow-lg"
                style={{ boxShadow: `0 0 0 ${4 + audioLevel * 20}px hsl(0 72% 51% / ${0.15 + audioLevel * 0.4})` }}
              >
                <Square className="h-7 w-7 text-background fill-background" />
              </button>
              <div className="mt-4 flex items-center justify-center gap-3">
                <div className="text-2xl font-mono font-bold tabular-nums text-rose-500">
                  {Math.floor(recordSeconds / 60).toString().padStart(2, "0")}:{(recordSeconds % 60).toString().padStart(2, "0")}
                </div>
              </div>
              <div className="mt-3 max-w-xs mx-auto">
                <Progress value={Math.min(100, (recordSeconds / (part === 2 ? 120 : 60)) * 100)} className="h-1" />
              </div>
              <p className="text-xs text-muted-foreground mt-2">Tugatish uchun bosing</p>
            </motion.div>
          )}

          {phase === "transcribing" && (
            <motion.div key="tx" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center py-4">
              <Loader2 className="h-8 w-8 animate-spin text-rose-500 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Javobingiz qayta ishlanmoqda...</p>
            </motion.div>
          )}

          {phase === "starting" && (
            <motion.div key="start" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-4">
              <Loader2 className="h-8 w-8 animate-spin text-rose-500 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Tayyorlanmoqda...</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Transcript so far */}
      {history.length > 1 && (
        <details className="rounded-2xl bg-card/40 border border-border/60 p-4">
          <summary className="text-xs font-bold uppercase tracking-wider text-muted-foreground cursor-pointer">
            Transkript ({history.length} ta xabar)
          </summary>
          <div className="mt-3 space-y-2 max-h-64 overflow-y-auto">
            {history.map((m, i) => (
              <div key={i} className={cn("text-sm rounded-xl p-2.5", m.role === "examiner" ? "bg-rose-500/5 border border-rose-500/10" : "bg-background/60 border border-border/40")}>
                <div className="text-[10px] font-bold uppercase tracking-wider mb-0.5 text-muted-foreground">
                  {m.role === "examiner" ? "Examiner" : "Siz"}
                </div>
                <div>{m.text}</div>
              </div>
            ))}
          </div>
        </details>
      )}
    </motion.div>
  );
}
