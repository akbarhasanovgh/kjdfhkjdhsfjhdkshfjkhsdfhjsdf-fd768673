import { motion, useScroll, useTransform, useSpring, useInView, AnimatePresence } from "framer-motion";
import { useRef, useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { 
  BookOpen, Brain, Target, Trophy, BarChart3, 
  Sparkles, GraduationCap, Globe, Swords,
  Notebook, CheckCircle2, Award, Search,
  TrendingUp, Clock, Star, Users, ArrowRight,
  MessageSquare, Zap, Shield, ChevronRight
} from "lucide-react";

const springConfig = { stiffness: 80, damping: 25, mass: 0.5 };

/* ──────────────────────────────────────────────
   Reusable animated wrapper
   ────────────────────────────────────────────── */
function AnimatedScreen({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 60, scale: 0.95 }}
      animate={isInView ? { opacity: 1, y: 0, scale: 1 } : {}}
      transition={{ duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* ──────────────────────────────────────────────
   Animated counter
   ────────────────────────────────────────────── */
function AnimatedValue({ value, suffix = "", inView }: { value: number; suffix?: string; inView: boolean }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    if (!inView) return;
    let start = 0;
    const end = value;
    const duration = 1200;
    const startTime = performance.now();
    const step = (now: number) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(start + (end - start) * eased));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [inView, value]);
  return <>{display}{suffix}</>;
}

/* ──────────────────────────────────────────────
   1. DASHBOARD — Stats, Progress, Readiness
   ────────────────────────────────────────────── */
function MockDashboard() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-50px" });

  const stats = [
    { label: "SAT Ball", value: 1420 },
    { label: "IELTS", value: 7.5 },
    { label: "Testlar", value: 24 },
  ];

  return (
    <div ref={ref} className="bg-card border-2 border-foreground p-5 sm:p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-foreground flex items-center justify-center">
            <BarChart3 className="w-4 h-4 text-background" />
          </div>
          <span className="font-bold text-sm uppercase tracking-wide">Dashboard</span>
        </div>
        <motion.div 
          animate={isInView ? { rotate: [0, 15, -15, 0] } : {}}
          transition={{ delay: 1.2, duration: 0.6 }}
          className="w-6 h-6 bg-foreground/10 flex items-center justify-center"
        >
          <Sparkles className="w-3 h-3 text-foreground" />
        </motion.div>
      </div>

      {/* Readiness Score Circle */}
      <div className="flex items-center gap-4">
        <div className="relative w-16 h-16 shrink-0">
          <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
            <circle cx="18" cy="18" r="15" fill="none" stroke="hsl(var(--border))" strokeWidth="3" />
            <motion.circle 
              cx="18" cy="18" r="15" fill="none" 
              stroke="hsl(var(--foreground))" strokeWidth="3" strokeLinecap="round"
              strokeDasharray="94.25"
              initial={{ strokeDashoffset: 94.25 }}
              animate={isInView ? { strokeDashoffset: 94.25 * (1 - 0.82) } : {}}
              transition={{ delay: 0.6, duration: 1.5, ease: [0.22, 1, 0.36, 1] }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-sm font-black">
              {isInView ? <AnimatedValue value={82} suffix="%" inView={isInView} /> : "0%"}
            </span>
          </div>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Readiness Score</p>
          <p className="text-[10px] text-muted-foreground mt-0.5">Universitetga tayyorlik</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 15 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ delay: 0.4 + i * 0.12, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="border border-foreground/10 p-2.5 text-center"
          >
            <span className="text-lg font-black block">
              {isInView ? <AnimatedValue value={stat.value} inView={isInView} /> : 0}
            </span>
            <span className="text-[9px] text-muted-foreground font-bold uppercase tracking-wider">{stat.label}</span>
          </motion.div>
        ))}
      </div>

      {/* Progress */}
      {[
        { label: "Yillik maqsad", pct: 78 },
        { label: "Mashqlar", pct: 65 },
      ].map((bar, i) => (
        <div key={bar.label}>
          <div className="flex justify-between text-[10px] font-bold uppercase tracking-wide mb-1">
            <span>{bar.label}</span>
            <span className="text-muted-foreground">{bar.pct}%</span>
          </div>
          <div className="h-1.5 bg-secondary border border-foreground/5">
            <motion.div
              className="h-full bg-foreground"
              initial={{ width: 0 }}
              animate={isInView ? { width: `${bar.pct}%` } : {}}
              transition={{ delay: 0.9 + i * 0.2, duration: 1, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ──────────────────────────────────────────────
   2. AI ADVISOR — Chat with typing
   ────────────────────────────────────────────── */
function MockAIChat() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-50px" });

  const messages = [
    { role: "user", text: "SAT 1400 va IELTS 7.0 bilan qayerga murojaat qilsam bo'ladi?" },
    { role: "ai", text: "50+ universitetga murojaat qilishingiz mumkin. Top tanlovlar: UMass Amherst, ASU, University of Minnesota." },
    { role: "ai", text: "Stipendiya uchun ham ariza berishni tavsiya qilaman — sizning profilingiz mos keladi." },
  ];

  return (
    <div ref={ref} className="bg-card border-2 border-foreground p-5 sm:p-6 space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 bg-foreground flex items-center justify-center">
          <Brain className="w-4 h-4 text-background" />
        </div>
        <div>
          <span className="font-bold text-sm uppercase tracking-wide block">AI Ustoz</span>
          <span className="text-[10px] text-muted-foreground">Shaxsiy maslahatchi</span>
        </div>
      </div>

      <div className="space-y-2.5">
        {messages.map((msg, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: msg.role === "user" ? 20 : -20, scale: 0.95 }}
            animate={isInView ? { opacity: 1, x: 0, scale: 1 } : {}}
            transition={{ delay: 0.3 + i * 0.4, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "p-3 text-xs leading-relaxed",
              msg.role === "user"
                ? "ml-auto max-w-[80%] bg-foreground text-background"
                : "max-w-[85%] bg-secondary border border-foreground/10"
            )}
          >
            {msg.text}
          </motion.div>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={isInView ? { opacity: 1 } : {}}
        transition={{ delay: 1.8 }}
        className="flex items-center gap-2 p-2.5 bg-secondary border border-foreground/10"
      >
        <div className="flex gap-1">
          {[0, 1, 2].map(i => (
            <motion.div
              key={i}
              className="w-1.5 h-1.5 bg-foreground/40 rounded-full"
              animate={{ scale: [1, 1.5, 1], opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.2 }}
            />
          ))}
        </div>
        <span className="text-[10px] text-muted-foreground">yozmoqda...</span>
      </motion.div>
    </div>
  );
}

/* ──────────────────────────────────────────────
   3. MOCK TEST — Question + Timer
   ────────────────────────────────────────────── */
function MockTestPreview() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-50px" });
  const [selected, setSelected] = useState(-1);
  const [showResult, setShowResult] = useState(false);

  useEffect(() => {
    if (!isInView) return;
    const t1 = setTimeout(() => setSelected(1), 1200);
    const t2 = setTimeout(() => setShowResult(true), 2000);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [isInView]);

  return (
    <div ref={ref} className="bg-card border-2 border-foreground p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-foreground flex items-center justify-center">
            <BookOpen className="w-4 h-4 text-background" />
          </div>
          <div>
            <span className="font-bold text-sm uppercase tracking-wide block">SAT Mock Test</span>
            <span className="text-[10px] text-muted-foreground">Reading & Writing</span>
          </div>
        </div>
        <motion.div 
          animate={isInView ? { opacity: [0, 1] } : {}}
          transition={{ delay: 0.3 }}
          className="flex items-center gap-1 text-xs font-bold text-muted-foreground"
        >
          <Clock className="w-3 h-3" />
          <span>32:15</span>
        </motion.div>
      </div>

      {/* Progress bar */}
      <div className="flex items-center gap-2">
        <div className="flex-1 h-1 bg-secondary">
          <motion.div
            className="h-full bg-foreground"
            initial={{ width: 0 }}
            animate={isInView ? { width: "35%" } : {}}
            transition={{ delay: 0.4, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
        <span className="text-[10px] font-bold text-muted-foreground">7/20</span>
      </div>

      {/* Question */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={isInView ? { opacity: 1 } : {}}
        transition={{ delay: 0.5 }}
        className="text-xs leading-relaxed"
      >
        The author's primary purpose in the passage is to...
      </motion.p>

      {/* Options */}
      <div className="space-y-1.5">
        {[
          "describe a historical event",
          "argue for a new interpretation",
          "compare two theories",
          "summarize recent research",
        ].map((opt, i) => (
          <motion.div
            key={opt}
            initial={{ opacity: 0, x: -15 }}
            animate={isInView ? { opacity: 1, x: 0 } : {}}
            transition={{ delay: 0.6 + i * 0.1, duration: 0.4 }}
            className={cn(
              "flex items-center gap-2.5 p-2.5 border-2 transition-all duration-300 text-xs",
              selected === i && showResult
                ? "border-foreground bg-foreground/5"
                : selected === i
                ? "border-foreground bg-foreground/5"
                : "border-foreground/10"
            )}
          >
            <div className={cn(
              "w-5 h-5 flex items-center justify-center text-[10px] font-black shrink-0 transition-all duration-300",
              selected === i && showResult
                ? "bg-foreground text-background"
                : selected === i
                ? "bg-foreground text-background"
                : "bg-secondary"
            )}>
              {selected === i && showResult ? "✓" : String.fromCharCode(65 + i)}
            </div>
            <span className={cn(selected === i && "font-bold")}>{opt}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/* ──────────────────────────────────────────────
   4. UNIVERSITY SEARCH
   ────────────────────────────────────────────── */
function MockUniversitySearch() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-50px" });

  const universities = [
    { name: "MIT", location: "Massachusetts, USA", rank: 1, match: 92, sat: "1520-1580" },
    { name: "Stanford", location: "California, USA", rank: 3, match: 87, sat: "1500-1570" },
    { name: "UCL", location: "London, UK", rank: 8, match: 95, sat: "—" },
  ];

  return (
    <div ref={ref} className="bg-card border-2 border-foreground p-5 sm:p-6 space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 bg-foreground flex items-center justify-center">
          <Globe className="w-4 h-4 text-background" />
        </div>
        <div>
          <span className="font-bold text-sm uppercase tracking-wide block">Universitetlar</span>
          <span className="text-[10px] text-muted-foreground">500+ universitetlar bazasi</span>
        </div>
      </div>

      {/* Search bar */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={isInView ? { opacity: 1, y: 0 } : {}}
        transition={{ delay: 0.3 }}
        className="flex items-center gap-2 p-2.5 border border-foreground/20 bg-secondary/50"
      >
        <Search className="w-3.5 h-3.5 text-muted-foreground" />
        <motion.span
          initial={{ opacity: 0 }}
          animate={isInView ? { opacity: [0, 1, 1, 0.6] } : {}}
          transition={{ delay: 0.6, duration: 2 }}
          className="text-xs text-muted-foreground"
        >
          Computer Science, USA...
        </motion.span>
      </motion.div>

      {/* Results */}
      <div className="space-y-2">
        {universities.map((uni, i) => (
          <motion.div
            key={uni.name}
            initial={{ opacity: 0, y: 15 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ delay: 0.8 + i * 0.15, duration: 0.5 }}
            className="flex items-center gap-3 p-2.5 border border-foreground/10 hover:border-foreground/30 transition-colors"
          >
            <div className="w-8 h-8 bg-foreground/5 flex items-center justify-center text-xs font-black shrink-0">
              #{uni.rank}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold truncate">{uni.name}</p>
              <p className="text-[10px] text-muted-foreground">{uni.location}</p>
            </div>
            <div className="text-right shrink-0">
              <div className={cn(
                "text-[10px] font-black px-1.5 py-0.5",
                uni.match >= 90 ? "bg-foreground/10 text-foreground" : "bg-foreground/5 text-foreground"
              )}>
                {uni.match}% mos
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/* ──────────────────────────────────────────────
   5. BATTLE MODE
   ────────────────────────────────────────────── */
function MockBattle() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-50px" });
  const [score1, setScore1] = useState(0);
  const [score2, setScore2] = useState(0);

  useEffect(() => {
    if (!isInView) return;
    const intervals = [
      setTimeout(() => setScore1(1), 800),
      setTimeout(() => setScore2(1), 1200),
      setTimeout(() => setScore1(2), 1800),
      setTimeout(() => setScore1(3), 2400),
      setTimeout(() => setScore2(2), 2800),
    ];
    return () => intervals.forEach(clearTimeout);
  }, [isInView]);

  return (
    <div ref={ref} className="bg-card border-2 border-foreground p-5 sm:p-6 space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 bg-foreground flex items-center justify-center">
          <Swords className="w-4 h-4 text-background" />
        </div>
        <div>
          <span className="font-bold text-sm uppercase tracking-wide block">Battle Mode</span>
          <span className="text-[10px] text-muted-foreground">Real-time raqobat</span>
        </div>
      </div>

      {/* VS Display */}
      <div className="flex items-center justify-between px-4 py-5">
        <motion.div 
          className="text-center"
          initial={{ opacity: 0, x: -20 }}
          animate={isInView ? { opacity: 1, x: 0 } : {}}
          transition={{ delay: 0.3 }}
        >
          <div className="w-12 h-12 bg-foreground flex items-center justify-center mx-auto mb-2">
            <span className="text-background font-black text-sm">SEN</span>
          </div>
          <motion.span 
            key={score1}
            className="text-2xl font-black block"
            initial={{ scale: 1.5 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring" }}
          >
            {score1}
          </motion.span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          animate={isInView ? { opacity: 1, scale: 1 } : {}}
          transition={{ delay: 0.5, type: "spring" }}
          className="text-xl font-black text-muted-foreground"
        >
          VS
        </motion.div>

        <motion.div 
          className="text-center"
          initial={{ opacity: 0, x: 20 }}
          animate={isInView ? { opacity: 1, x: 0 } : {}}
          transition={{ delay: 0.3 }}
        >
          <div className="w-12 h-12 bg-foreground/10 flex items-center justify-center mx-auto mb-2">
            <span className="font-black text-sm">OPP</span>
          </div>
          <motion.span 
            key={score2}
            className="text-2xl font-black block"
            initial={{ scale: 1.5 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring" }}
          >
            {score2}
          </motion.span>
        </motion.div>
      </div>

      {/* Timer bar */}
      <div className="space-y-1">
        <div className="flex justify-between text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
          <span>Savol 4/10</span>
          <span>⏱ 8s</span>
        </div>
        <div className="h-1.5 bg-secondary">
          <motion.div
            className="h-full bg-foreground"
            animate={isInView ? { width: ["100%", "0%"] } : {}}
            transition={{ delay: 0.6, duration: 8, ease: "linear", repeat: Infinity }}
          />
        </div>
      </div>
    </div>
  );
}

/* ──────────────────────────────────────────────
   6. SCHOLARSHIPS
   ────────────────────────────────────────────── */
function MockScholarships() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-50px" });

  const scholarships = [
    { name: "Fulbright Program", amount: "$40,000", deadline: "Oct 2026", match: true },
    { name: "Chevening", amount: "To'liq grant", deadline: "Nov 2026", match: true },
    { name: "DAAD Scholarship", amount: "€10,332/yil", deadline: "Dec 2026", match: false },
  ];

  return (
    <div ref={ref} className="bg-card border-2 border-foreground p-5 sm:p-6 space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 bg-foreground flex items-center justify-center">
          <Award className="w-4 h-4 text-background" />
        </div>
        <div>
          <span className="font-bold text-sm uppercase tracking-wide block">Grantlar</span>
          <span className="text-[10px] text-muted-foreground">Sizga mos grantlar</span>
        </div>
      </div>

      <div className="space-y-2">
        {scholarships.map((s, i) => (
          <motion.div
            key={s.name}
            initial={{ opacity: 0, x: -15 }}
            animate={isInView ? { opacity: 1, x: 0 } : {}}
            transition={{ delay: 0.3 + i * 0.15, duration: 0.5 }}
            className={cn(
              "p-3 border transition-all",
              s.match ? "border-foreground/30 bg-foreground/5" : "border-foreground/10"
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-bold truncate">{s.name}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">{s.deadline} gacha</p>
              </div>
              <div className="text-right shrink-0">
                <span className="text-xs font-black">{s.amount}</span>
                {s.match && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0 }}
                    animate={isInView ? { opacity: 1, scale: 1 } : {}}
                    transition={{ delay: 0.8 + i * 0.15, type: "spring" }}
                    className="text-[9px] text-foreground font-bold mt-0.5"
                  >
                    ✦ Mos keladi
                  </motion.div>
                )}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/* ──────────────────────────────────────────────
   7. NOTEBOOK + PRODUCTIVITY
   ────────────────────────────────────────────── */
function MockNotebook() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-50px" });

  const notes = [
    { title: "SAT Strategiya", preview: "Reading section uchun eng samarali usullar...", pinned: true },
    { title: "Essay Qoralama", preview: "Why I want to study CS at MIT...", pinned: false },
    { title: "IELTS so'zlar", preview: "Academic vocabulary: ameliorate, benevolent...", pinned: false },
  ];

  const todos = [
    { text: "SAT mashq testi #5", done: true },
    { text: "Tavsiya xati so'rash", done: false },
    { text: "Essay 2-qoralama", done: false },
  ];

  return (
    <div ref={ref} className="bg-card border-2 border-foreground p-5 sm:p-6 space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 bg-foreground flex items-center justify-center">
          <Notebook className="w-4 h-4 text-background" />
        </div>
        <div>
          <span className="font-bold text-sm uppercase tracking-wide block">Daftar & Rejalar</span>
          <span className="text-[10px] text-muted-foreground">Barcha qaydlar bir joyda</span>
        </div>
      </div>

      {/* Notes */}
      <div className="space-y-1.5">
        {notes.map((note, i) => (
          <motion.div
            key={note.title}
            initial={{ opacity: 0, y: 10 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ delay: 0.3 + i * 0.1, duration: 0.4 }}
            className="p-2.5 border border-foreground/10 hover:border-foreground/30 transition-colors"
          >
            <div className="flex items-center gap-1.5">
              {note.pinned && <span className="text-foreground text-[10px]">📌</span>}
              <span className="text-xs font-bold">{note.title}</span>
            </div>
            <p className="text-[10px] text-muted-foreground mt-0.5 truncate">{note.preview}</p>
          </motion.div>
        ))}
      </div>

      {/* Divider */}
      <div className="border-t border-foreground/10" />

      {/* Todos */}
      <div className="space-y-1.5">
        {todos.map((todo, i) => (
          <motion.div
            key={todo.text}
            initial={{ opacity: 0, x: -10 }}
            animate={isInView ? { opacity: 1, x: 0 } : {}}
            transition={{ delay: 0.7 + i * 0.1, duration: 0.3 }}
            className="flex items-center gap-2 text-xs"
          >
            <motion.div
              className={cn(
                "w-4 h-4 border-2 flex items-center justify-center shrink-0 transition-colors",
                todo.done ? "bg-foreground border-foreground" : "border-foreground/30"
              )}
              animate={todo.done && isInView ? { scale: [0.8, 1.2, 1] } : {}}
              transition={{ delay: 0.9 + i * 0.1 }}
            >
              {todo.done && <CheckCircle2 className="w-3 h-3 text-background" />}
            </motion.div>
            <span className={cn(todo.done && "line-through text-muted-foreground")}>{todo.text}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/* ──────────────────────────────────────────────
   8. LEARNING VIDEOS
   ────────────────────────────────────────────── */
function MockLearning() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-50px" });

  return (
    <div ref={ref} className="bg-card border-2 border-foreground p-5 sm:p-6 space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 bg-foreground flex items-center justify-center">
          <GraduationCap className="w-4 h-4 text-background" />
        </div>
        <div>
          <span className="font-bold text-sm uppercase tracking-wide block">O'quv Kurslari</span>
          <span className="text-[10px] text-muted-foreground">Video darslar</span>
        </div>
      </div>

      {/* Video player mockup */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={isInView ? { opacity: 1 } : {}}
        transition={{ delay: 0.3 }}
        className="relative bg-foreground aspect-video flex items-center justify-center"
      >
        <motion.div
          animate={isInView ? { scale: [1, 1.1, 1] } : {}}
          transition={{ delay: 0.6, duration: 0.4 }}
          className="w-10 h-10 bg-background/20 backdrop-blur-sm flex items-center justify-center"
        >
          <div className="w-0 h-0 border-t-[6px] border-t-transparent border-l-[10px] border-l-background border-b-[6px] border-b-transparent ml-1" />
        </motion.div>
        <div className="absolute bottom-2 left-2 right-2">
          <div className="h-1 bg-background/20 rounded-full">
            <motion.div
              className="h-full bg-background rounded-full"
              initial={{ width: 0 }}
              animate={isInView ? { width: "45%" } : {}}
              transition={{ delay: 0.8, duration: 1 }}
            />
          </div>
        </div>
      </motion.div>

      {/* Course list */}
      {[
        { title: "SAT Math — Algebra", progress: 100 },
        { title: "SAT Reading — Evidence", progress: 60 },
        { title: "IELTS Writing — Task 2", progress: 25 },
      ].map((course, i) => (
        <motion.div
          key={course.title}
          initial={{ opacity: 0, y: 8 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ delay: 0.6 + i * 0.12 }}
          className="flex items-center gap-2.5"
        >
          <div className={cn(
            "w-5 h-5 flex items-center justify-center shrink-0 text-[10px] font-black",
            course.progress === 100 ? "bg-foreground text-background" : "bg-secondary"
          )}>
            {course.progress === 100 ? "✓" : i + 1}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-bold truncate">{course.title}</p>
            <div className="h-1 bg-secondary mt-1">
              <motion.div
                className="h-full bg-foreground"
                initial={{ width: 0 }}
                animate={isInView ? { width: `${course.progress}%` } : {}}
                transition={{ delay: 0.8 + i * 0.15, duration: 0.6 }}
              />
            </div>
          </div>
          <span className="text-[10px] text-muted-foreground font-bold shrink-0">{course.progress}%</span>
        </motion.div>
      ))}
    </div>
  );
}

/* ══════════════════════════════════════════════
   MAIN PRODUCT DEMO SECTION
   ══════════════════════════════════════════════ */
export function ProductDemo() {
  const containerRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"]
  });

  const y1 = useSpring(useTransform(scrollYProgress, [0, 1], [80, -80]), springConfig);
  const y2 = useSpring(useTransform(scrollYProgress, [0, 1], [120, -40]), springConfig);
  const y3 = useSpring(useTransform(scrollYProgress, [0, 1], [60, -100]), springConfig);

  /* Feature labels at the bottom */
  const features = [
    { icon: BarChart3, label: "Dashboard" },
    { icon: Brain, label: "AI Ustoz" },
    { icon: BookOpen, label: "Testlar" },
    { icon: Globe, label: "Universitetlar" },
    { icon: Swords, label: "Battle" },
    { icon: Award, label: "Grantlar" },
    { icon: Notebook, label: "Daftar" },
    { icon: GraduationCap, label: "Kurslar" },
  ];

  return (
    <section 
      ref={containerRef}
      className="border-t-2 border-foreground bg-background relative overflow-hidden"
    >
      {/* Subtle grid */}
      <div className="absolute inset-0 opacity-[0.02]" 
        style={{ 
          backgroundImage: `repeating-linear-gradient(0deg, transparent, transparent 79px, currentColor 79px, currentColor 80px),
                            repeating-linear-gradient(90deg, transparent, transparent 79px, currentColor 79px, currentColor 80px)` 
        }} 
      />

      <div className="container px-4 sm:px-6 relative">
        {/* Section Header */}
        <AnimatedScreen className="text-center pt-20 sm:pt-28 md:pt-36 mb-16 sm:mb-24">
          <p className="text-sm font-bold uppercase tracking-widest text-muted-foreground mb-4">
            Platforma imkoniyatlari
          </p>
          <h2 className="text-headline mb-6">
            HAMMA NARSA
            <br />
            <span>BITTA PLATFORMADA</span>
          </h2>
          <p className="text-muted-foreground max-w-lg mx-auto leading-relaxed">
            Universitetga qabul jarayonining har bir bosqichi uchun — testlar, AI maslahatchi, grantlar, va ko'proq.
          </p>
        </AnimatedScreen>

        {/* ═══ ROW 1: Dashboard + AI Chat + Mock Test ═══ */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 mb-5 sm:mb-6">
          <motion.div style={{ y: y1 }} className="lg:mt-8">
            <AnimatedScreen delay={0.05}>
              <MockDashboard />
            </AnimatedScreen>
          </motion.div>
          <motion.div style={{ y: y2 }}>
            <AnimatedScreen delay={0.15}>
              <MockAIChat />
            </AnimatedScreen>
          </motion.div>
          <motion.div style={{ y: y3 }} className="md:col-span-2 lg:col-span-1 lg:mt-12">
            <AnimatedScreen delay={0.25}>
              <MockTestPreview />
            </AnimatedScreen>
          </motion.div>
        </div>

        {/* ═══ ROW 2: Universities + Battle + Scholarships ═══ */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 mb-5 sm:mb-6">
          <AnimatedScreen delay={0.1}>
            <MockUniversitySearch />
          </AnimatedScreen>
          <AnimatedScreen delay={0.2} className="lg:mt-6">
            <MockBattle />
          </AnimatedScreen>
          <AnimatedScreen delay={0.3} className="md:col-span-2 lg:col-span-1">
            <MockScholarships />
          </AnimatedScreen>
        </div>

        {/* ═══ ROW 3: Notebook + Learning ═══ */}
        <div className="grid md:grid-cols-2 gap-5 sm:gap-6 max-w-4xl mx-auto">
          <AnimatedScreen delay={0.15}>
            <MockNotebook />
          </AnimatedScreen>
          <AnimatedScreen delay={0.25} className="md:mt-8">
            <MockLearning />
          </AnimatedScreen>
        </div>

        {/* ═══ Feature Icons Row ═══ */}
        <motion.div 
          className="flex flex-wrap justify-center gap-4 sm:gap-6 pt-16 sm:pt-24 pb-20 sm:pb-28 md:pb-36"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3, duration: 0.7 }}
        >
          {features.map((item, i) => (
            <motion.div
              key={item.label}
              whileHover={{ y: -6, scale: 1.05 }}
              transition={{ type: "spring", stiffness: 400 }}
              className="flex flex-col items-center gap-2"
            >
              <div className="w-11 h-11 bg-foreground flex items-center justify-center transition-colors hover:bg-foreground/80">
                <item.icon className="w-4.5 h-4.5 text-background" />
              </div>
              <span className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
                {item.label}
              </span>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
