import { motion, AnimatePresence, useInView, PanInfo } from "framer-motion";
import { useRef, useState, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";
import {
  BarChart3, Brain, BookOpen, Globe,
  Award, Notebook, GraduationCap, Layout,
  Clock, Search, Play, Pause,
  ChevronLeft, ChevronRight, Pen, Youtube, StickyNote, FileText
} from "lucide-react";

const scenes = [
  { id: "dashboard", icon: BarChart3, label: "Dashboard", color: "bg-accent", description: "Statistikalar va tayyorlik darajangiz" },
  { id: "courses", icon: GraduationCap, label: "Kurslar", color: "bg-accent", description: "YouTube playlistlardan bepul video darslar" },
  { id: "doska", icon: Layout, label: "Doska", color: "bg-blue-brand", description: "Interaktiv o'quv doskasi — chizing, widget qo'shing" },
  { id: "ai-tutor", icon: Brain, label: "AI Ustoz", color: "bg-pink-brand", description: "Sun'iy intellekt maslahatchi" },
  { id: "mock-test", icon: BookOpen, label: "Testlar", color: "bg-blue-brand", description: "SAT, IELTS mashq testlari" },
  { id: "universities", icon: Globe, label: "Universitetlar", color: "bg-green-brand", description: "500+ universitetlar bazasi" },
  { id: "scholarships", icon: Award, label: "Grantlar", color: "bg-yellow-brand", description: "Sizga mos grantlar" },
  { id: "notebook", icon: Notebook, label: "Insho", color: "bg-accent", description: "Insho yozish va AI tahlil" },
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
          <motion.div key={s.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + i * 0.1 }} className="border-2 border-foreground p-2 sm:p-3 text-center">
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
        <motion.div key={i} initial={{ opacity: 0, x: m.role === "user" ? 20 : -20, scale: 0.9 }} animate={{ opacity: 1, x: 0, scale: 1 }} transition={{ delay: 0.2 + i * 0.4, duration: 0.5 }} className={cn("px-3 py-2.5 text-xs sm:text-sm leading-relaxed", m.role === "user" ? "ml-auto max-w-[85%] bg-foreground text-background" : "max-w-[90%] bg-secondary border-2 border-foreground/10")}>
          {m.text}
        </motion.div>
      ))}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.8 }} className="flex items-center gap-2 px-3">
        <div className="flex gap-1">{[0, 1, 2].map(i => (<motion.div key={i} className="w-1.5 h-1.5 bg-pink-brand rounded-full" animate={{ scale: [1, 1.5, 1], opacity: [0.4, 1, 0.4] }} transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.2 }} />))}</div>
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
        <div className="flex-1 h-1.5 bg-secondary"><motion.div className="h-full bg-blue-brand" initial={{ width: 0 }} animate={{ width: "35%" }} transition={{ duration: 0.8 }} /></div>
        <span className="text-[10px] font-bold text-muted-foreground">7/20</span>
      </div>
      <p className="text-xs sm:text-sm leading-relaxed">The author's primary purpose in the passage is to...</p>
      <div className="space-y-1.5">
        {opts.map((opt, i) => (
          <motion.div key={opt} initial={{ opacity: 0, x: -15 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.08 }} className={cn("flex items-center gap-2.5 p-2 sm:p-2.5 border-2 transition-all text-xs sm:text-sm", selected === i && showCorrect && i === 1 ? "border-green-brand bg-green-brand/10" : selected === i ? "border-foreground bg-foreground/5" : "border-foreground/10")}>
            <div className={cn("w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center text-[10px] font-black shrink-0", selected === i && showCorrect && i === 1 ? "bg-green-brand text-white" : selected === i ? "bg-foreground text-background" : "bg-secondary")}>{selected === i && showCorrect ? "✓" : String.fromCharCode(65 + i)}</div>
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
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2 px-3 py-2.5 border-2 border-foreground/20 bg-secondary/50">
        <Search className="w-3.5 h-3.5 text-muted-foreground" />
        <span className="text-xs sm:text-sm text-muted-foreground">Computer Science, USA...</span>
      </motion.div>
      {unis.map((u, i) => (
        <motion.div key={u.name} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 + i * 0.15 }} className="flex items-center gap-3 p-2.5 border-2 border-foreground/10">
          <div className="w-8 h-8 bg-foreground/5 flex items-center justify-center text-xs font-black shrink-0">#{u.rank}</div>
          <div className="flex-1 min-w-0">
            <p className="text-xs sm:text-sm font-bold truncate">{u.name}</p>
            <p className="text-[10px] text-muted-foreground">{u.location}</p>
          </div>
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1 + i * 0.1, type: "spring" }} className={cn("text-[10px] sm:text-xs font-black px-1.5 py-0.5", u.match >= 90 ? "bg-green-brand/15 text-green-brand" : "bg-foreground/5")}>{u.match}%</motion.div>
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
        <motion.div key={s.name} initial={{ opacity: 0, x: -15 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.15 }} className={cn("p-3 border-2", s.match ? "border-yellow-brand/40 bg-yellow-brand/5" : "border-foreground/10")}>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold truncate">{s.name}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">{s.deadline}</p>
            </div>
            <div className="text-right shrink-0">
              <span className="text-xs sm:text-sm font-black">{s.amount}</span>
              {s.match && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 + i * 0.1 }} className="text-[10px] text-yellow-brand font-bold mt-0.5">✦ Mos</motion.div>}
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

function NotebookScene() {
  const essays = [
    { title: "Why I want to study CS at MIT", preview: "Technology has always been my passion...", date: "Mar 5" },
    { title: "Leadership experience essay", preview: "As the president of our debate club...", date: "Mar 2" },
  ];
  return (
    <div className="space-y-3">
      {essays.map((e, i) => (
        <motion.div key={e.title} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.12 }} className="p-2.5 border-2 border-foreground/10">
          <div className="flex items-center justify-between">
            <span className="text-xs sm:text-sm font-bold truncate">{e.title}</span>
            <span className="text-[10px] text-muted-foreground shrink-0">{e.date}</span>
          </div>
          <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 truncate">{e.preview}</p>
        </motion.div>
      ))}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="flex justify-center">
        <div className="px-3 py-1.5 bg-pink-brand/10 border-2 border-pink-brand text-pink-brand text-xs font-bold uppercase flex items-center gap-1.5">
          ✨ AI Tahlil
        </div>
      </motion.div>
    </div>
  );
}

function CoursesScene() {
  const courses = [
    { title: "SAT Math — Algebra", progress: 100, lessons: 12 },
    { title: "SAT Reading — Evidence", progress: 60, lessons: 8 },
    { title: "IELTS Writing — Task 2", progress: 25, lessons: 10 },
  ];
  return (
    <div className="space-y-3">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="relative bg-foreground aspect-video flex items-center justify-center">
        <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ delay: 0.4, duration: 0.4 }} className="w-10 h-10 sm:w-12 sm:h-12 bg-accent/80 backdrop-blur-sm flex items-center justify-center">
          <div className="w-0 h-0 border-t-[6px] border-t-transparent border-l-[10px] border-l-white border-b-[6px] border-b-transparent ml-0.5" />
        </motion.div>
        <div className="absolute bottom-1.5 left-2 right-2">
          <div className="h-1 bg-background/20"><motion.div className="h-full bg-accent" initial={{ width: 0 }} animate={{ width: "45%" }} transition={{ delay: 0.6, duration: 1 }} /></div>
        </div>
      </motion.div>
      {courses.map((c, i) => (
        <motion.div key={c.title} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 + i * 0.12 }} className="flex items-center gap-2.5">
          <div className={cn("w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center shrink-0 text-[10px] font-black", c.progress === 100 ? "bg-accent text-white" : "bg-secondary")}>{c.progress === 100 ? "✓" : i + 1}</div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <p className="text-[11px] sm:text-sm font-bold truncate">{c.title}</p>
              <span className="text-[9px] text-muted-foreground shrink-0 ml-1">{c.lessons} dars</span>
            </div>
            <div className="h-1 sm:h-1.5 bg-secondary mt-1"><motion.div className="h-full bg-accent" initial={{ width: 0 }} animate={{ width: `${c.progress}%` }} transition={{ delay: 0.7 + i * 0.12, duration: 0.6 }} /></div>
          </div>
          <span className="text-[10px] text-muted-foreground font-bold shrink-0">{c.progress}%</span>
        </motion.div>
      ))}
    </div>
  );
}

function DoskaScene() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timers = [
      setTimeout(() => setStep(1), 300),   // toolbar appears
      setTimeout(() => setStep(2), 700),   // select pen tool
      setTimeout(() => setStep(3), 1000),  // start drawing math
      setTimeout(() => setStep(4), 2200),  // open widget menu
      setTimeout(() => setStep(5), 2600),  // drop YouTube widget
      setTimeout(() => setStep(6), 3100),  // drop sticky note
      setTimeout(() => setStep(7), 3500),  // show page nav
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  // Math formula drawing: "y = x² + 3"
  const mathPath = "M 12 55 L 12 35 L 18 55 L 18 35";          // y
  const equalsPath1 = "M 28 40 L 42 40";                        // =
  const equalsPath2 = "M 28 48 L 42 48";
  const xPath = "M 50 35 L 62 55 M 62 35 L 50 55";             // x
  const squarePath = "M 64 30 Q 67 26 70 30";                   // ²
  const plusPath = "M 78 45 L 90 45 M 84 38 L 84 52";           // +
  const threePath = "M 98 33 Q 108 33 108 40 Q 108 44 98 44 Q 108 44 108 50 Q 108 57 98 57"; // 3

  const allPaths = [
    { d: mathPath, delay: 0 },
    { d: equalsPath1, delay: 0.15 },
    { d: equalsPath2, delay: 0.2 },
    { d: xPath, delay: 0.35 },
    { d: squarePath, delay: 0.5 },
    { d: plusPath, delay: 0.6 },
    { d: threePath, delay: 0.75 },
  ];

  return (
    <div className="space-y-2.5">
      {/* Canvas area — the board itself */}
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="relative border-2 border-foreground/15 rounded-sm overflow-hidden bg-card"
        style={{ height: 180 }}
      >
        {/* Dot grid background */}
        <svg className="absolute inset-0 w-full h-full opacity-[0.12]">
          {Array.from({ length: 10 }).map((_, row) =>
            Array.from({ length: 16 }).map((_, col) => (
              <circle key={`${row}-${col}`} cx={col * 18 + 9} cy={row * 18 + 9} r="0.8" fill="currentColor" />
            ))
          )}
        </svg>

        {/* Handwritten math formula drawing */}
        {step >= 3 && (
          <svg className="absolute inset-0 w-full h-full" viewBox="0 0 200 90">
            {allPaths.map((p, i) => (
              <motion.path
                key={i}
                d={p.d}
                fill="none"
                stroke="hsl(var(--accent))"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ delay: p.delay, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              />
            ))}
          </svg>
        )}

        {/* Animated pen cursor following the writing */}
        {step >= 3 && step < 4 && (
          <motion.div
            className="absolute z-20 pointer-events-none"
            initial={{ left: "5%", top: "55%" }}
            animate={[
              { left: "10%", top: "35%" },
              { left: "30%", top: "45%" },
              { left: "55%", top: "35%" },
            ]}
            transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1], times: [0, 0.4, 1] }}
          >
            <div className="relative">
              <div className="w-2 h-2 rounded-full bg-accent shadow-[0_0_6px_hsl(var(--accent)/0.5)]" />
              <Pen className="w-3.5 h-3.5 text-accent absolute -top-4 -right-4 -rotate-[135deg]" />
            </div>
          </motion.div>
        )}

        {/* Widget add menu appearing */}
        {step >= 4 && step < 5 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ type: "spring", damping: 18 }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-card border-2 border-foreground/20 shadow-lg p-2 z-10 w-32"
          >
            <div className="text-[8px] font-black uppercase text-muted-foreground mb-1.5 px-1">Widget qo'shish</div>
            {[
              { icon: Youtube, label: "YouTube", highlight: true },
              { icon: StickyNote, label: "Stiker", highlight: false },
              { icon: FileText, label: "Eslatma", highlight: false },
            ].map((w, i) => (
              <motion.div
                key={w.label}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.06 }}
                className={cn(
                  "flex items-center gap-1.5 px-1.5 py-1 text-[9px] font-bold rounded-sm",
                  w.highlight && "bg-blue-brand/10 text-blue-brand"
                )}
              >
                <w.icon className="w-2.5 h-2.5" />
                {w.label}
              </motion.div>
            ))}
          </motion.div>
        )}

        {/* YouTube widget placed on canvas */}
        {step >= 5 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.6, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: "spring", damping: 14, stiffness: 160 }}
            className="absolute top-2 right-2 w-[90px] sm:w-[110px] bg-card border-2 border-foreground/20 shadow-md z-10"
          >
            <div className="bg-foreground/90 aspect-video flex items-center justify-center relative">
              <div className="w-5 h-5 bg-red-500 rounded-sm flex items-center justify-center">
                <div className="w-0 h-0 border-t-[3px] border-t-transparent border-l-[5px] border-l-white border-b-[3px] border-b-transparent ml-0.5" />
              </div>
            </div>
            <div className="px-1.5 py-1 flex items-center gap-1">
              <Youtube className="w-2.5 h-2.5 text-red-500 shrink-0" />
              <div className="text-[7px] font-bold truncate">SAT Math — Algebra</div>
            </div>
          </motion.div>
        )}

        {/* Sticky note placed on canvas */}
        {step >= 6 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.6, rotate: -10 }}
            animate={{ opacity: 1, scale: 1, rotate: -1.5 }}
            transition={{ type: "spring", damping: 12 }}
            className="absolute bottom-2 left-2 w-[80px] sm:w-[95px] bg-yellow-brand/15 border-2 border-yellow-brand/30 p-1.5 z-10"
          >
            <div className="text-[8px] font-black text-foreground flex items-center gap-1">
              <StickyNote className="w-2.5 h-2.5 text-yellow-brand" />
              Eslab qoling
            </div>
            <div className="text-[7px] text-muted-foreground mt-1 leading-tight">
              y = mx + b<br/>
              slope = Δy/Δx
            </div>
          </motion.div>
        )}

        {/* Page indicator (bottom-right) */}
        {step >= 7 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", damping: 15 }}
            className="absolute bottom-1.5 right-1.5 flex items-center gap-1 bg-card/90 border border-foreground/15 px-1.5 py-0.5 z-10"
          >
            {[1, 2, 3].map((p) => (
              <div
                key={p}
                className={cn(
                  "w-4 h-4 flex items-center justify-center text-[8px] font-black rounded-sm",
                  p === 1 ? "bg-blue-brand text-white" : "bg-secondary text-muted-foreground"
                )}
              >
                {p}
              </div>
            ))}
            <div className="w-4 h-4 flex items-center justify-center text-[10px] text-muted-foreground font-bold">+</div>
          </motion.div>
        )}
      </motion.div>

      {/* Bottom toolbar — shows real tools */}
      {step >= 1 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="flex items-center justify-between"
        >
          <div className="flex items-center gap-1">
            {[
              { icon: Pen, label: "Pero", active: step >= 2 },
              { icon: Layout, label: "Widget", active: step >= 4 && step < 5 },
            ].map((tool) => (
              <div
                key={tool.label}
                className={cn(
                  "flex items-center gap-1 px-2 py-1 border-2 text-[9px] font-bold uppercase",
                  tool.active ? "border-foreground bg-foreground text-background" : "border-foreground/10"
                )}
              >
                <tool.icon className="w-3 h-3" />
                <span className="hidden xs:inline">{tool.label}</span>
              </div>
            ))}
          </div>

          {/* Step labels */}
          <div className="flex items-center gap-1.5">
            {[
              { label: "Chizing", done: step >= 3 },
              { label: "Widget", done: step >= 5 },
              { label: "Sahifa", done: step >= 7 },
            ].map((s, i) => (
              <motion.div
                key={s.label}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 + i * 0.08 }}
                className="flex items-center gap-0.5"
              >
                <div className={cn(
                  "w-3 h-3 rounded-full border flex items-center justify-center text-[7px]",
                  s.done ? "bg-green-brand border-green-brand text-white" : "border-foreground/20"
                )}>
                  {s.done && "✓"}
                </div>
                <span className={cn("text-[9px] font-bold", s.done ? "text-foreground" : "text-muted-foreground")}>{s.label}</span>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}

const sceneComponents: Record<string, () => JSX.Element> = {
  "dashboard": DashboardScene, "courses": CoursesScene, "doska": DoskaScene, "ai-tutor": AITutorScene, "mock-test": MockTestScene,
  "universities": UniversitiesScene, "scholarships": ScholarshipsScene,
  "notebook": NotebookScene,
};

/* ══════════════════════════════════════════════
   PRODUCT DEMO — Bauhaus style, embeddable
   ══════════════════════════════════════════════ */
export function ProductDemo() {
  const containerRef = useRef(null);
  const isInView = useInView(containerRef, { once: true, margin: "-40px" });
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);

  const goTo = useCallback((index: number) => { setActiveIndex(index); setProgress(0); }, []);
  const goNext = useCallback(() => { setActiveIndex(prev => (prev + 1) % scenes.length); setProgress(0); }, []);
  const goPrev = useCallback(() => { setActiveIndex(prev => (prev - 1 + scenes.length) % scenes.length); setProgress(0); }, []);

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

  const handleDragEnd = useCallback((_: any, info: PanInfo) => {
    if (info.offset.x < -50) goNext();
    else if (info.offset.x > 50) goPrev();
  }, [goNext, goPrev]);

  const activeScene = scenes[activeIndex];
  const SceneComponent = sceneComponents[activeScene.id];

  return (
    <div ref={containerRef} className="w-full">
      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.97 }}
        animate={isInView ? { opacity: 1, y: 0, scale: 1 } : {}}
        transition={{ duration: 0.8, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="border-2 border-foreground bg-card overflow-hidden shadow-brutal">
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

          {/* Scene content */}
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

    </div>
  );
}
