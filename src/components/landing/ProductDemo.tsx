import { motion, AnimatePresence, useInView } from "framer-motion";
import { useRef, useState, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";
import {
  BarChart3, Brain, BookOpen, Globe, Swords,
  Award, Notebook, GraduationCap, Sparkles,
  Clock, Search, CheckCircle2, Play, Pause,
  ChevronLeft, ChevronRight
} from "lucide-react";

/* ──────────────────────────────────────────────
   Feature scenes data
   ────────────────────────────────────────────── */
const scenes = [
  {
    id: "dashboard",
    icon: BarChart3,
    label: "Dashboard",
    color: "bg-accent",
    description: "Shaxsiy statistikalar va universitetga tayyorlik darajangizni kuzating",
  },
  {
    id: "ai-tutor",
    icon: Brain,
    label: "AI Ustoz",
    color: "bg-[hsl(350,80%,60%)]",
    description: "Sun'iy intellekt yordamida istalgan vaqtda maslahat oling",
  },
  {
    id: "mock-test",
    icon: BookOpen,
    label: "Mock Testlar",
    color: "bg-[hsl(210,85%,55%)]",
    description: "SAT, IELTS va boshqa testlarga tayyorlaning",
  },
  {
    id: "universities",
    icon: Globe,
    label: "Universitetlar",
    color: "bg-[hsl(160,70%,45%)]",
    description: "500+ universitetlar orasidan sizga mosini toping",
  },
  {
    id: "battle",
    icon: Swords,
    label: "Battle",
    color: "bg-[hsl(280,70%,60%)]",
    description: "Do'stlaringiz bilan real-time bilim bellashuvi",
  },
  {
    id: "scholarships",
    icon: Award,
    label: "Grantlar",
    color: "bg-[hsl(45,95%,50%)]",
    description: "Sizga mos grantlar va stipendiyalarni kashf qiling",
  },
  {
    id: "notebook",
    icon: Notebook,
    label: "Daftar",
    color: "bg-accent",
    description: "Barcha qaydlar, rejalar va vazifalar bir joyda",
  },
  {
    id: "courses",
    icon: GraduationCap,
    label: "Kurslar",
    color: "bg-[hsl(210,85%,55%)]",
    description: "Video darslar orqali bilimingizni oshiring",
  },
];

const SCENE_DURATION = 4000;

/* ──────────────────────────────────────────────
   Scene content renderers
   ────────────────────────────────────────────── */
function DashboardScene() {
  return (
    <div className="space-y-5">
      {/* Readiness score */}
      <div className="flex items-center gap-5">
        <div className="relative w-24 h-24 shrink-0">
          <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
            <circle cx="18" cy="18" r="15" fill="none" stroke="hsl(var(--border))" strokeWidth="2.5" />
            <motion.circle
              cx="18" cy="18" r="15" fill="none"
              stroke="hsl(var(--accent))" strokeWidth="2.5" strokeLinecap="round"
              strokeDasharray="94.25"
              initial={{ strokeDashoffset: 94.25 }}
              animate={{ strokeDashoffset: 94.25 * (1 - 0.82) }}
              transition={{ duration: 1.5, ease: [0.22, 1, 0.36, 1] }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <motion.span 
              className="text-xl font-black"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >82%</motion.span>
          </div>
        </div>
        <div>
          <p className="text-sm font-bold uppercase tracking-wide">Readiness Score</p>
          <p className="text-xs text-muted-foreground mt-1">Universitetga tayyorlik</p>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "SAT Ball", value: "1420" },
          { label: "IELTS", value: "7.5" },
          { label: "Testlar", value: "24" },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 + i * 0.1 }}
            className="border border-foreground/10 p-3 text-center"
          >
            <span className="text-2xl font-black block">{stat.value}</span>
            <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">{stat.label}</span>
          </motion.div>
        ))}
      </div>

      {/* Progress bars */}
      {[
        { label: "Yillik maqsad", pct: 78, color: "bg-accent" },
        { label: "Mashqlar", pct: 65, color: "bg-foreground" },
      ].map((bar, i) => (
        <div key={bar.label}>
          <div className="flex justify-between text-xs font-bold uppercase tracking-wide mb-1.5">
            <span>{bar.label}</span>
            <span className="text-muted-foreground">{bar.pct}%</span>
          </div>
          <div className="h-2 bg-secondary border border-foreground/5 rounded-sm">
            <motion.div
              className={cn("h-full rounded-sm", bar.color)}
              initial={{ width: 0 }}
              animate={{ width: `${bar.pct}%` }}
              transition={{ delay: 0.8 + i * 0.2, duration: 1, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function AITutorScene() {
  const messages = [
    { role: "user", text: "SAT 1400 va IELTS 7.0 bilan qayerga murojaat qilsam bo'ladi?" },
    { role: "ai", text: "50+ universitetga murojaat qilishingiz mumkin. Top tanlovlar: UMass Amherst, ASU, University of Minnesota." },
    { role: "ai", text: "Stipendiya uchun ham ariza berishni tavsiya qilaman — sizning profilingiz mos keladi. 💡" },
  ];

  return (
    <div className="space-y-3">
      {messages.map((msg, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, x: msg.role === "user" ? 30 : -30, scale: 0.9 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          transition={{ delay: 0.2 + i * 0.5, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className={cn(
            "px-4 py-3 text-sm leading-relaxed",
            msg.role === "user"
              ? "ml-auto max-w-[80%] bg-foreground text-background"
              : "max-w-[85%] bg-secondary border border-foreground/10"
          )}
        >
          {msg.text}
        </motion.div>
      ))}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2 }}
        className="flex items-center gap-2 px-4 py-2"
      >
        <div className="flex gap-1">
          {[0, 1, 2].map(i => (
            <motion.div
              key={i}
              className="w-2 h-2 bg-[hsl(350,80%,60%)] rounded-full"
              animate={{ scale: [1, 1.5, 1], opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.2 }}
            />
          ))}
        </div>
        <span className="text-xs text-muted-foreground">yozmoqda...</span>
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

  const options = [
    "describe a historical event",
    "argue for a new interpretation",
    "compare two theories",
    "summarize recent research",
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-muted-foreground uppercase">SAT Reading</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
          <Clock className="w-3.5 h-3.5" />
          <span>32:15</span>
        </div>
      </div>

      {/* Progress */}
      <div className="flex items-center gap-3">
        <div className="flex-1 h-1.5 bg-secondary rounded-sm">
          <motion.div
            className="h-full bg-[hsl(210,85%,55%)] rounded-sm"
            initial={{ width: 0 }}
            animate={{ width: "35%" }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
        <span className="text-xs font-bold text-muted-foreground">7/20</span>
      </div>

      <p className="text-sm leading-relaxed">
        The author's primary purpose in the passage is to...
      </p>

      <div className="space-y-2">
        {options.map((opt, i) => (
          <motion.div
            key={opt}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 + i * 0.1 }}
            className={cn(
              "flex items-center gap-3 p-3 border-2 transition-all duration-300 text-sm cursor-pointer",
              selected === i && showCorrect && i === 1
                ? "border-[hsl(160,70%,45%)] bg-[hsl(160,70%,45%)]/10"
                : selected === i
                  ? "border-foreground bg-foreground/5"
                  : "border-foreground/10 hover:border-foreground/30"
            )}
          >
            <div className={cn(
              "w-7 h-7 flex items-center justify-center text-xs font-black shrink-0 transition-all duration-300",
              selected === i && showCorrect && i === 1
                ? "bg-[hsl(160,70%,45%)] text-white"
                : selected === i
                  ? "bg-foreground text-background"
                  : "bg-secondary"
            )}>
              {selected === i && showCorrect ? "✓" : String.fromCharCode(65 + i)}
            </div>
            <span className={cn(selected === i && "font-bold")}>{opt}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function UniversitiesScene() {
  const universities = [
    { name: "MIT", location: "Massachusetts, USA", rank: 1, match: 92 },
    { name: "Stanford University", location: "California, USA", rank: 3, match: 87 },
    { name: "UCL", location: "London, UK", rank: 8, match: 95 },
  ];

  return (
    <div className="space-y-4">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-2 px-4 py-3 border border-foreground/20 bg-secondary/50"
      >
        <Search className="w-4 h-4 text-muted-foreground" />
        <motion.span
          initial={{ width: 0 }}
          animate={{ width: "auto" }}
          transition={{ delay: 0.3, duration: 1.5 }}
          className="text-sm text-muted-foreground overflow-hidden whitespace-nowrap"
        >
          Computer Science, USA...
        </motion.span>
      </motion.div>

      <div className="space-y-2">
        {universities.map((uni, i) => (
          <motion.div
            key={uni.name}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 + i * 0.2, duration: 0.5 }}
            className="flex items-center gap-4 p-3 border border-foreground/10 hover:border-foreground/30 transition-colors"
          >
            <div className="w-10 h-10 bg-foreground/5 flex items-center justify-center text-sm font-black shrink-0">
              #{uni.rank}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold truncate">{uni.name}</p>
              <p className="text-xs text-muted-foreground">{uni.location}</p>
            </div>
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 1.2 + i * 0.15, type: "spring" }}
              className={cn(
                "text-xs font-black px-2 py-1",
                uni.match >= 90 ? "bg-[hsl(160,70%,45%)]/15 text-[hsl(160,70%,40%)]" : "bg-foreground/5"
              )}
            >
              {uni.match}% mos
            </motion.div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function BattleScene() {
  const [score1, setScore1] = useState(0);
  const [score2, setScore2] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setScore1(1), 600),
      setTimeout(() => setScore2(1), 1000),
      setTimeout(() => setScore1(2), 1600),
      setTimeout(() => setScore1(3), 2200),
      setTimeout(() => setScore2(2), 2600),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between px-6 py-6">
        <motion.div className="text-center" initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }}>
          <div className="w-16 h-16 bg-[hsl(280,70%,60%)] flex items-center justify-center mx-auto mb-2">
            <span className="text-white font-black text-sm">SEN</span>
          </div>
          <motion.span key={score1} className="text-3xl font-black block" initial={{ scale: 1.5 }} animate={{ scale: 1 }} transition={{ type: "spring" }}>
            {score1}
          </motion.span>
        </motion.div>

        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3, type: "spring" }} className="text-2xl font-black text-muted-foreground">
          VS
        </motion.div>

        <motion.div className="text-center" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }}>
          <div className="w-16 h-16 bg-foreground/10 flex items-center justify-center mx-auto mb-2">
            <span className="font-black text-sm">OPP</span>
          </div>
          <motion.span key={score2} className="text-3xl font-black block" initial={{ scale: 1.5 }} animate={{ scale: 1 }} transition={{ type: "spring" }}>
            {score2}
          </motion.span>
        </motion.div>
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between text-xs font-bold uppercase tracking-wide text-muted-foreground">
          <span>Savol 4/10</span>
          <span>⏱ 8s</span>
        </div>
        <div className="h-2 bg-secondary rounded-sm">
          <motion.div
            className="h-full bg-[hsl(280,70%,60%)] rounded-sm"
            animate={{ width: ["100%", "0%"] }}
            transition={{ duration: 8, ease: "linear", repeat: Infinity }}
          />
        </div>
      </div>
    </div>
  );
}

function ScholarshipsScene() {
  const scholarships = [
    { name: "Fulbright Program", amount: "$40,000", deadline: "Oct 2026", match: true },
    { name: "Chevening Scholarship", amount: "To'liq grant", deadline: "Nov 2026", match: true },
    { name: "DAAD Scholarship", amount: "€10,332/yil", deadline: "Dec 2026", match: false },
  ];

  return (
    <div className="space-y-3">
      {scholarships.map((s, i) => (
        <motion.div
          key={s.name}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 + i * 0.2 }}
          className={cn(
            "p-4 border transition-all",
            s.match ? "border-[hsl(45,95%,50%)]/40 bg-[hsl(45,95%,50%)]/5" : "border-foreground/10"
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-bold truncate">{s.name}</p>
              <p className="text-xs text-muted-foreground mt-1">{s.deadline} gacha</p>
            </div>
            <div className="text-right shrink-0">
              <span className="text-sm font-black">{s.amount}</span>
              {s.match && (
                <motion.div
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.8 + i * 0.15, type: "spring" }}
                  className="text-xs text-[hsl(45,85%,40%)] font-bold mt-1"
                >
                  ✦ Mos keladi
                </motion.div>
              )}
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

function NotebookScene() {
  const notes = [
    { title: "SAT Strategiya", preview: "Reading section uchun eng samarali usullar...", pinned: true },
    { title: "Essay Qoralama", preview: "Why I want to study CS at MIT...", pinned: false },
  ];

  const todos = [
    { text: "SAT mashq testi #5", done: true },
    { text: "Tavsiya xati so'rash", done: false },
    { text: "Essay 2-qoralama", done: false },
  ];

  return (
    <div className="space-y-4">
      {notes.map((note, i) => (
        <motion.div
          key={note.title}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 + i * 0.15 }}
          className="p-3 border border-foreground/10 hover:border-foreground/30 transition-colors"
        >
          <div className="flex items-center gap-2">
            {note.pinned && <span className="text-xs">📌</span>}
            <span className="text-sm font-bold">{note.title}</span>
          </div>
          <p className="text-xs text-muted-foreground mt-1 truncate">{note.preview}</p>
        </motion.div>
      ))}
      <div className="border-t border-foreground/10 pt-3 space-y-2">
        {todos.map((todo, i) => (
          <motion.div
            key={todo.text}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5 + i * 0.1 }}
            className="flex items-center gap-2.5 text-sm"
          >
            <div className={cn(
              "w-5 h-5 border-2 flex items-center justify-center shrink-0",
              todo.done ? "bg-accent border-accent" : "border-foreground/30"
            )}>
              {todo.done && <CheckCircle2 className="w-3 h-3 text-accent-foreground" />}
            </div>
            <span className={cn(todo.done && "line-through text-muted-foreground")}>{todo.text}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function CoursesScene() {
  const courses = [
    { title: "SAT Math — Algebra", progress: 100 },
    { title: "SAT Reading — Evidence", progress: 60 },
    { title: "IELTS Writing — Task 2", progress: 25 },
  ];

  return (
    <div className="space-y-4">
      {/* Video player mockup */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="relative bg-foreground aspect-video flex items-center justify-center"
      >
        <motion.div
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ delay: 0.4, duration: 0.4 }}
          className="w-12 h-12 bg-background/20 backdrop-blur-sm flex items-center justify-center"
        >
          <div className="w-0 h-0 border-t-[7px] border-t-transparent border-l-[12px] border-l-background border-b-[7px] border-b-transparent ml-1" />
        </motion.div>
        <div className="absolute bottom-2 left-2 right-2">
          <div className="h-1 bg-background/20 rounded-full">
            <motion.div
              className="h-full bg-background rounded-full"
              initial={{ width: 0 }}
              animate={{ width: "45%" }}
              transition={{ delay: 0.6, duration: 1 }}
            />
          </div>
        </div>
      </motion.div>

      {courses.map((course, i) => (
        <motion.div
          key={course.title}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 + i * 0.15 }}
          className="flex items-center gap-3"
        >
          <div className={cn(
            "w-6 h-6 flex items-center justify-center shrink-0 text-xs font-black",
            course.progress === 100 ? "bg-[hsl(210,85%,55%)] text-white" : "bg-secondary"
          )}>
            {course.progress === 100 ? "✓" : i + 1}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold truncate">{course.title}</p>
            <div className="h-1.5 bg-secondary mt-1.5 rounded-sm">
              <motion.div
                className="h-full bg-foreground rounded-sm"
                initial={{ width: 0 }}
                animate={{ width: `${course.progress}%` }}
                transition={{ delay: 0.7 + i * 0.15, duration: 0.6 }}
              />
            </div>
          </div>
          <span className="text-xs text-muted-foreground font-bold shrink-0">{course.progress}%</span>
        </motion.div>
      ))}
    </div>
  );
}

const sceneComponents: Record<string, () => JSX.Element> = {
  "dashboard": DashboardScene,
  "ai-tutor": AITutorScene,
  "mock-test": MockTestScene,
  "universities": UniversitiesScene,
  "battle": BattleScene,
  "scholarships": ScholarshipsScene,
  "notebook": NotebookScene,
  "courses": CoursesScene,
};

/* ══════════════════════════════════════════════
   MAIN PRODUCT DEMO
   ══════════════════════════════════════════════ */
export function ProductDemo() {
  const sectionRef = useRef(null);
  const isInView = useInView(sectionRef, { once: true, margin: "-100px" });
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);

  const goTo = useCallback((index: number) => {
    setActiveIndex(index);
    setProgress(0);
  }, []);

  const goNext = useCallback(() => {
    setActiveIndex(prev => (prev + 1) % scenes.length);
    setProgress(0);
  }, []);

  const goPrev = useCallback(() => {
    setActiveIndex(prev => (prev - 1 + scenes.length) % scenes.length);
    setProgress(0);
  }, []);

  // Auto-advance timer
  useEffect(() => {
    if (!isPlaying || !isInView) return;
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          goNext();
          return 0;
        }
        return prev + (100 / (SCENE_DURATION / 50));
      });
    }, 50);
    return () => clearInterval(interval);
  }, [isPlaying, isInView, goNext]);

  const activeScene = scenes[activeIndex];
  const SceneComponent = sceneComponents[activeScene.id];

  return (
    <section
      ref={sectionRef}
      className="border-t-2 border-foreground bg-background relative overflow-hidden"
    >
      <div className="container px-4 sm:px-6 relative">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7 }}
          className="text-center pt-20 sm:pt-28 md:pt-36 mb-12 sm:mb-16"
        >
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
        </motion.div>

        {/* Demo Player */}
        <motion.div
          initial={{ opacity: 0, y: 60, scale: 0.95 }}
          animate={isInView ? { opacity: 1, y: 0, scale: 1 } : {}}
          transition={{ duration: 0.8, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-3xl mx-auto mb-8"
        >
          {/* Player frame */}
          <div className="border-2 border-foreground bg-card overflow-hidden">
            {/* Top bar */}
            <div className="flex items-center justify-between px-5 py-3 border-b-2 border-foreground bg-secondary/50">
              <div className="flex items-center gap-3">
                <div className={cn("w-8 h-8 flex items-center justify-center transition-colors duration-300", activeScene.color)}>
                  <activeScene.icon className="w-4 h-4 text-white" />
                </div>
                <div>
                  <span className="font-bold text-sm uppercase tracking-wide">{activeScene.label}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={goPrev}
                  className="w-8 h-8 flex items-center justify-center hover:bg-foreground/5 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="w-8 h-8 flex items-center justify-center hover:bg-foreground/5 transition-colors"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
                <button
                  onClick={goNext}
                  className="w-8 h-8 flex items-center justify-center hover:bg-foreground/5 transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Progress bar */}
            <div className="h-1 bg-secondary">
              <motion.div
                className={cn("h-full transition-colors duration-300", activeScene.color)}
                style={{ width: `${progress}%` }}
              />
            </div>

            {/* Scene content */}
            <div className="p-6 sm:p-8 min-h-[380px] sm:min-h-[420px] flex flex-col">
              {/* Description */}
              <AnimatePresence mode="wait">
                <motion.p
                  key={activeScene.id + "-desc"}
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  transition={{ duration: 0.3 }}
                  className="text-xs text-muted-foreground mb-5 uppercase tracking-wide font-bold"
                >
                  {activeScene.description}
                </motion.p>
              </AnimatePresence>

              {/* Animated scene */}
              <div className="flex-1">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeScene.id}
                    initial={{ opacity: 0, x: 40 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -40 }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <SceneComponent />
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Scene selector pills */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ delay: 0.4, duration: 0.6 }}
          className="flex flex-wrap justify-center gap-2 sm:gap-3 pb-20 sm:pb-28 md:pb-36"
        >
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
                  : "border-foreground/10 text-muted-foreground hover:border-foreground/30 hover:text-foreground"
              )}
            >
              <scene.icon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{scene.label}</span>
            </motion.button>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
