import { motion, AnimatePresence, useInView, PanInfo } from "framer-motion";
import { useRef, useState, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";
import {
  BarChart3, Brain, BookOpen, Globe, Swords,
  Award, Notebook, GraduationCap,
  Clock, Search, CheckCircle2, Play, Pause,
  ChevronLeft, ChevronRight
} from "lucide-react";

const scenes = [
  { id: "dashboard", icon: BarChart3, label: "Dashboard", color: "bg-accent", description: "Statistikalar va tayyorlik darajangiz" },
  { id: "ai-tutor", icon: Brain, label: "AI Ustoz", color: "bg-[hsl(350,80%,60%)]", description: "Sun'iy intellekt maslahatchi" },
  { id: "mock-test", icon: BookOpen, label: "Testlar", color: "bg-[hsl(210,85%,55%)]", description: "SAT, IELTS mashq testlari" },
  { id: "universities", icon: Globe, label: "Universitetlar", color: "bg-[hsl(160,70%,45%)]", description: "500+ universitetlar bazasi" },
  { id: "battle", icon: Swords, label: "Battle", color: "bg-[hsl(280,70%,60%)]", description: "Real-time bilim bellashuvi" },
  { id: "scholarships", icon: Award, label: "Grantlar", color: "bg-[hsl(45,95%,50%)]", description: "Sizga mos grantlar" },
  { id: "notebook", icon: Notebook, label: "Daftar", color: "bg-accent", description: "Qaydlar va vazifalar" },
  { id: "courses", icon: GraduationCap, label: "Kurslar", color: "bg-[hsl(210,85%,55%)]", description: "Video darslar" },
];

const SCENE_DURATION = 4000;

/* ── Scene Components ── */

function DashboardScene() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <div className="relative w-16 h-16 sm:w-20 sm:h-20 shrink-0">
          <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
            <circle cx="18" cy="18" r="15" fill="none" stroke="hsl(var(--border))" strokeWidth="2.5" />
            <motion.circle cx="18" cy="18" r="15" fill="none" stroke="hsl(var(--accent))" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="94.25" initial={{ strokeDashoffset: 94.25 }} animate={{ strokeDashoffset: 94.25 * 0.18 }} transition={{ duration: 1.5, ease: [0.22, 1, 0.36, 1] }} />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <motion.span className="text-base sm:text-lg font-black" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>82%</motion.span>
          </div>
        </div>
        <div>
          <p className="text-xs sm:text-sm font-bold uppercase tracking-wide">Readiness Score</p>
          <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">Universitetga tayyorlik</p>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {[{ label: "SAT", value: "1420" }, { label: "IELTS", value: "7.5" }, { label: "Testlar", value: "24" }].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + i * 0.1 }} className="border border-foreground/10 p-2 sm:p-3 text-center">
            <span className="text-lg sm:text-xl font-black block">{s.value}</span>
            <span className="text-[9px] sm:text-[10px] text-muted-foreground font-bold uppercase">{s.label}</span>
          </motion.div>
        ))}
      </div>
      {[{ label: "Yillik maqsad", pct: 78, color: "bg-accent" }, { label: "Mashqlar", pct: 65, color: "bg-foreground" }].map((bar, i) => (
        <div key={bar.label}>
          <div className="flex justify-between text-[10px] sm:text-xs font-bold uppercase mb-1">
            <span>{bar.label}</span><span className="text-muted-foreground">{bar.pct}%</span>
          </div>
          <div className="h-1.5 sm:h-2 bg-secondary">
            <motion.div className={cn("h-full", bar.color)} initial={{ width: 0 }} animate={{ width: `${bar.pct}%` }} transition={{ delay: 0.8 + i * 0.2, duration: 1, ease: [0.22, 1, 0.36, 1] }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function AITutorScene() {
  const msgs = [
    { role: "user", text: "SAT 1400 va IELTS 7.0 bilan qayerga murojaat qilsam bo'ladi?" },
    { role: "ai", text: "50+ universitetga murojaat qilishingiz mumkin. Top: UMass Amherst, ASU, U of Minnesota." },
    { role: "ai", text: "Stipendiya uchun ham ariza bering — profilingiz mos keladi. 💡" },
  ];
  return (
    <div className="space-y-2.5">
      {msgs.map((m, i) => (
        <motion.div key={i} initial={{ opacity: 0, x: m.role === "user" ? 20 : -20, scale: 0.9 }} animate={{ opacity: 1, x: 0, scale: 1 }} transition={{ delay: 0.2 + i * 0.4, duration: 0.5 }} className={cn("px-3 py-2.5 text-xs sm:text-sm leading-relaxed", m.role === "user" ? "ml-auto max-w-[85%] bg-foreground text-background" : "max-w-[90%] bg-secondary border border-foreground/10")}>
          {m.text}
        </motion.div>
      ))}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.8 }} className="flex items-center gap-2 px-3">
        <div className="flex gap-1">{[0, 1, 2].map(i => (<motion.div key={i} className="w-1.5 h-1.5 bg-[hsl(350,80%,60%)] rounded-full" animate={{ scale: [1, 1.5, 1], opacity: [0.4, 1, 0.4] }} transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.2 }} />))}</div>
        <span className="text-[10px] text-muted-foreground">yozmoqda...</span>
      </motion.div>
    </div>
  );
}

function MockTestScene() {
  const [selected, setSelected] = useState(-1);
  const [showCorrect, setShowCorrect] = useState(false);
  useEffect(() => {
    const t1 = setTimeout(() => setSelected(1), 1000);
    const t2 = setTimeout(() => setShowCorrect(true), 1800);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);
  const opts = ["describe a historical event", "argue for a new interpretation", "compare two theories", "summarize recent research"];
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[10px] sm:text-xs font-bold text-muted-foreground uppercase">SAT Reading</span>
        <div className="flex items-center gap-1 text-[10px] sm:text-xs font-bold text-muted-foreground"><Clock className="w-3 h-3" /><span>32:15</span></div>
      </div>
      <div className="flex items-center gap-2">
        <div className="flex-1 h-1.5 bg-secondary"><motion.div className="h-full bg-[hsl(210,85%,55%)]" initial={{ width: 0 }} animate={{ width: "35%" }} transition={{ duration: 0.8 }} /></div>
        <span className="text-[10px] font-bold text-muted-foreground">7/20</span>
      </div>
      <p className="text-xs sm:text-sm leading-relaxed">The author's primary purpose in the passage is to...</p>
      <div className="space-y-1.5">
        {opts.map((opt, i) => (
          <motion.div key={opt} initial={{ opacity: 0, x: -15 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.08 }} className={cn("flex items-center gap-2.5 p-2 sm:p-2.5 border-2 transition-all text-xs sm:text-sm", selected === i && showCorrect && i === 1 ? "border-[hsl(160,70%,45%)] bg-[hsl(160,70%,45%)]/10" : selected === i ? "border-foreground bg-foreground/5" : "border-foreground/10")}>
            <div className={cn("w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center text-[10px] font-black shrink-0", selected === i && showCorrect && i === 1 ? "bg-[hsl(160,70%,45%)] text-white" : selected === i ? "bg-foreground text-background" : "bg-secondary")}>{selected === i && showCorrect ? "✓" : String.fromCharCode(65 + i)}</div>
            <span className={cn(selected === i && "font-bold")}>{opt}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function UniversitiesScene() {
  const unis = [
    { name: "MIT", location: "Massachusetts, USA", rank: 1, match: 92 },
    { name: "Stanford", location: "California, USA", rank: 3, match: 87 },
    { name: "UCL", location: "London, UK", rank: 8, match: 95 },
  ];
  return (
    <div className="space-y-3">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2 px-3 py-2.5 border border-foreground/20 bg-secondary/50">
        <Search className="w-3.5 h-3.5 text-muted-foreground" />
        <span className="text-xs sm:text-sm text-muted-foreground">Computer Science, USA...</span>
      </motion.div>
      {unis.map((u, i) => (
        <motion.div key={u.name} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 + i * 0.15 }} className="flex items-center gap-3 p-2.5 border border-foreground/10">
          <div className="w-8 h-8 bg-foreground/5 flex items-center justify-center text-xs font-black shrink-0">#{u.rank}</div>
          <div className="flex-1 min-w-0">
            <p className="text-xs sm:text-sm font-bold truncate">{u.name}</p>
            <p className="text-[10px] text-muted-foreground">{u.location}</p>
          </div>
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1 + i * 0.1, type: "spring" }} className={cn("text-[10px] sm:text-xs font-black px-1.5 py-0.5", u.match >= 90 ? "bg-[hsl(160,70%,45%)]/15 text-[hsl(160,70%,40%)]" : "bg-foreground/5")}>{u.match}%</motion.div>
        </motion.div>
      ))}
    </div>
  );
}

function BattleScene() {
  const [s1, setS1] = useState(0);
  const [s2, setS2] = useState(0);
  useEffect(() => {
    const t = [setTimeout(() => setS1(1), 600), setTimeout(() => setS2(1), 1000), setTimeout(() => setS1(2), 1600), setTimeout(() => setS1(3), 2200), setTimeout(() => setS2(2), 2600)];
    return () => t.forEach(clearTimeout);
  }, []);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-2 sm:px-6 py-4">
        <motion.div className="text-center" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <div className="w-12 h-12 sm:w-14 sm:h-14 bg-[hsl(280,70%,60%)] flex items-center justify-center mx-auto mb-1.5"><span className="text-white font-black text-xs sm:text-sm">SEN</span></div>
          <motion.span key={s1} className="text-xl sm:text-2xl font-black block" initial={{ scale: 1.5 }} animate={{ scale: 1 }}>{s1}</motion.span>
        </motion.div>
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3, type: "spring" }} className="text-lg sm:text-xl font-black text-muted-foreground">VS</motion.div>
        <motion.div className="text-center" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
          <div className="w-12 h-12 sm:w-14 sm:h-14 bg-foreground/10 flex items-center justify-center mx-auto mb-1.5"><span className="font-black text-xs sm:text-sm">OPP</span></div>
          <motion.span key={s2} className="text-xl sm:text-2xl font-black block" initial={{ scale: 1.5 }} animate={{ scale: 1 }}>{s2}</motion.span>
        </motion.div>
      </div>
      <div>
        <div className="flex justify-between text-[10px] font-bold uppercase text-muted-foreground mb-1"><span>Savol 4/10</span><span>⏱ 8s</span></div>
        <div className="h-1.5 bg-secondary"><motion.div className="h-full bg-[hsl(280,70%,60%)]" animate={{ width: ["100%", "0%"] }} transition={{ duration: 8, ease: "linear", repeat: Infinity }} /></div>
      </div>
    </div>
  );
}

function ScholarshipsScene() {
  const items = [
    { name: "Fulbright Program", amount: "$40,000", deadline: "Oct 2026", match: true },
    { name: "Chevening", amount: "To'liq grant", deadline: "Nov 2026", match: true },
    { name: "DAAD", amount: "€10,332/yil", deadline: "Dec 2026", match: false },
  ];
  return (
    <div className="space-y-2.5">
      {items.map((s, i) => (
        <motion.div key={s.name} initial={{ opacity: 0, x: -15 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.15 }} className={cn("p-3 border", s.match ? "border-[hsl(45,95%,50%)]/40 bg-[hsl(45,95%,50%)]/5" : "border-foreground/10")}>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold truncate">{s.name}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">{s.deadline}</p>
            </div>
            <div className="text-right shrink-0">
              <span className="text-xs sm:text-sm font-black">{s.amount}</span>
              {s.match && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 + i * 0.1 }} className="text-[10px] text-[hsl(45,85%,40%)] font-bold mt-0.5">✦ Mos</motion.div>}
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

function NotebookScene() {
  const notes = [{ title: "SAT Strategiya", preview: "Reading section uchun eng samarali usullar...", pinned: true }, { title: "Essay Qoralama", preview: "Why I want to study CS at MIT...", pinned: false }];
  const todos = [{ text: "SAT mashq testi #5", done: true }, { text: "Tavsiya xati so'rash", done: false }, { text: "Essay 2-qoralama", done: false }];
  return (
    <div className="space-y-3">
      {notes.map((n, i) => (
        <motion.div key={n.title} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.12 }} className="p-2.5 border border-foreground/10">
          <div className="flex items-center gap-1.5">{n.pinned && <span className="text-[10px]">📌</span>}<span className="text-xs sm:text-sm font-bold">{n.title}</span></div>
          <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 truncate">{n.preview}</p>
        </motion.div>
      ))}
      <div className="border-t border-foreground/10 pt-2.5 space-y-1.5">
        {todos.map((t, i) => (
          <motion.div key={t.text} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + i * 0.08 }} className="flex items-center gap-2 text-xs sm:text-sm">
            <div className={cn("w-4 h-4 sm:w-5 sm:h-5 border-2 flex items-center justify-center shrink-0", t.done ? "bg-accent border-accent" : "border-foreground/30")}>{t.done && <CheckCircle2 className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-accent-foreground" />}</div>
            <span className={cn(t.done && "line-through text-muted-foreground")}>{t.text}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function CoursesScene() {
  const courses = [{ title: "SAT Math — Algebra", progress: 100 }, { title: "SAT Reading — Evidence", progress: 60 }, { title: "IELTS Writing — Task 2", progress: 25 }];
  return (
    <div className="space-y-3">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="relative bg-foreground aspect-video flex items-center justify-center">
        <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ delay: 0.4, duration: 0.4 }} className="w-10 h-10 sm:w-12 sm:h-12 bg-background/20 backdrop-blur-sm flex items-center justify-center">
          <div className="w-0 h-0 border-t-[6px] border-t-transparent border-l-[10px] border-l-background border-b-[6px] border-b-transparent ml-0.5" />
        </motion.div>
        <div className="absolute bottom-1.5 left-2 right-2">
          <div className="h-1 bg-background/20 rounded-full"><motion.div className="h-full bg-background rounded-full" initial={{ width: 0 }} animate={{ width: "45%" }} transition={{ delay: 0.6, duration: 1 }} /></div>
        </div>
      </motion.div>
      {courses.map((c, i) => (
        <motion.div key={c.title} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 + i * 0.12 }} className="flex items-center gap-2.5">
          <div className={cn("w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center shrink-0 text-[10px] font-black", c.progress === 100 ? "bg-[hsl(210,85%,55%)] text-white" : "bg-secondary")}>{c.progress === 100 ? "✓" : i + 1}</div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] sm:text-sm font-bold truncate">{c.title}</p>
            <div className="h-1 sm:h-1.5 bg-secondary mt-1"><motion.div className="h-full bg-foreground" initial={{ width: 0 }} animate={{ width: `${c.progress}%` }} transition={{ delay: 0.7 + i * 0.12, duration: 0.6 }} /></div>
          </div>
          <span className="text-[10px] text-muted-foreground font-bold shrink-0">{c.progress}%</span>
        </motion.div>
      ))}
    </div>
  );
}

const sceneComponents: Record<string, () => JSX.Element> = {
  "dashboard": DashboardScene, "ai-tutor": AITutorScene, "mock-test": MockTestScene,
  "universities": UniversitiesScene, "battle": BattleScene, "scholarships": ScholarshipsScene,
  "notebook": NotebookScene, "courses": CoursesScene,
};

/* ══════════════════════════════════════════════
   MAIN PRODUCT DEMO
   ══════════════════════════════════════════════ */
export function ProductDemo() {
  const sectionRef = useRef(null);
  const isInView = useInView(sectionRef, { once: true, margin: "-60px" });
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);

  const goTo = useCallback((index: number) => { setActiveIndex(index); setProgress(0); }, []);
  const goNext = useCallback(() => { setActiveIndex(prev => (prev + 1) % scenes.length); setProgress(0); }, []);
  const goPrev = useCallback(() => { setActiveIndex(prev => (prev - 1 + scenes.length) % scenes.length); setProgress(0); }, []);

  // Auto-advance
  useEffect(() => {
    if (!isPlaying || !isInView) return;
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) { goNext(); return 0; }
        return prev + (100 / (SCENE_DURATION / 50));
      });
    }, 50);
    return () => clearInterval(interval);
  }, [isPlaying, isInView, goNext]);

  // Swipe handler
  const handleDragEnd = useCallback((_: any, info: PanInfo) => {
    if (info.offset.x < -50) goNext();
    else if (info.offset.x > 50) goPrev();
  }, [goNext, goPrev]);

  const activeScene = scenes[activeIndex];
  const SceneComponent = sceneComponents[activeScene.id];

  return (
    <section ref={sectionRef} className="border-t-2 border-foreground bg-background relative overflow-hidden">
      <div className="container px-4 sm:px-6 relative">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7 }}
          className="text-center pt-12 sm:pt-20 md:pt-28 mb-8 sm:mb-12"
        >
          <p className="text-[10px] sm:text-sm font-bold uppercase tracking-widest text-muted-foreground mb-3">
            Platforma imkoniyatlari
          </p>
          <h2 className="text-title sm:text-headline mb-4 sm:mb-6">
            HAMMA NARSA
            <br />
            <span>BITTA PLATFORMADA</span>
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground max-w-lg mx-auto leading-relaxed">
            Testlar, AI maslahatchi, grantlar va ko'proq — barchasi bir joyda.
          </p>
        </motion.div>

        {/* Demo Player */}
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.97 }}
          animate={isInView ? { opacity: 1, y: 0, scale: 1 } : {}}
          transition={{ duration: 0.8, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-3xl mx-auto mb-6 sm:mb-8"
        >
          <div className="border-2 border-foreground bg-card overflow-hidden">
            {/* Top bar */}
            <div className="flex items-center justify-between px-3 sm:px-5 py-2.5 sm:py-3 border-b-2 border-foreground bg-secondary/50">
              <div className="flex items-center gap-2 sm:gap-3">
                <div className={cn("w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center transition-colors duration-300", activeScene.color)}>
                  <activeScene.icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
                </div>
                <span className="font-bold text-xs sm:text-sm uppercase tracking-wide">{activeScene.label}</span>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={goPrev} className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center hover:bg-foreground/5 active:bg-foreground/10 transition-colors touch-target">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button onClick={() => setIsPlaying(!isPlaying)} className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center hover:bg-foreground/5 active:bg-foreground/10 transition-colors touch-target">
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
                <button onClick={goNext} className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center hover:bg-foreground/5 active:bg-foreground/10 transition-colors touch-target">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Multi-segment progress */}
            <div className="flex h-1 bg-secondary">
              {scenes.map((s, i) => (
                <div key={s.id} className="flex-1 relative">
                  <div className={cn(
                    "absolute inset-0 transition-all duration-150",
                    i < activeIndex ? s.color : i === activeIndex ? s.color : "bg-transparent"
                  )} style={i === activeIndex ? { width: `${progress}%` } : i < activeIndex ? { width: '100%' } : { width: '0%' }} />
                  {i < scenes.length - 1 && <div className="absolute right-0 top-0 bottom-0 w-px bg-background/30 z-10" />}
                </div>
              ))}
            </div>

            {/* Scene content with swipe */}
            <motion.div
              className="p-4 sm:p-6 md:p-8 min-h-[280px] sm:min-h-[340px] md:min-h-[380px] flex flex-col overflow-hidden touch-pan-y"
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.15}
              onDragEnd={handleDragEnd}
            >
              <AnimatePresence mode="wait">
                <motion.p
                  key={activeScene.id + "-desc"}
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: 0.25 }}
                  className="text-[10px] sm:text-xs text-muted-foreground mb-3 sm:mb-4 uppercase tracking-wide font-bold"
                >
                  {activeScene.description}
                </motion.p>
              </AnimatePresence>
              <div className="flex-1">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeScene.id}
                    initial={{ opacity: 0, x: 30 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -30 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <SceneComponent />
                  </motion.div>
                </AnimatePresence>
              </div>
            </motion.div>
          </div>
        </motion.div>

        {/* Scene selector - horizontal scroll on mobile */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ delay: 0.3, duration: 0.5 }}
          className="pb-12 sm:pb-20 md:pb-28"
        >
          {/* Mobile: horizontal scrollable dots/pills */}
          <div className="flex sm:hidden justify-center gap-1.5 mb-3">
            {scenes.map((_, i) => (
              <button key={i} onClick={() => goTo(i)} className={cn("w-2 h-2 rounded-full transition-all duration-300", i === activeIndex ? "bg-foreground w-6" : "bg-foreground/20")} />
            ))}
          </div>

          {/* Desktop: full pills */}
          <div className="hidden sm:flex flex-wrap justify-center gap-2 sm:gap-3">
            {scenes.map((scene, i) => (
              <motion.button
                key={scene.id}
                onClick={() => goTo(i)}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.95 }}
                className={cn(
                  "flex items-center gap-2 px-3 py-2 text-xs font-bold uppercase tracking-wide transition-all duration-300 border-2",
                  i === activeIndex
                    ? "border-foreground bg-foreground text-background"
                    : "border-foreground/10 text-muted-foreground hover:border-foreground/30"
                )}
              >
                <scene.icon className="w-3.5 h-3.5" />
                <span>{scene.label}</span>
              </motion.button>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
