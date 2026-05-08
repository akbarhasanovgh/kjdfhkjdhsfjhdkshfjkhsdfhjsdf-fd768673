import { useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import {
  Bot, GraduationCap, PenTool, BookMarked, Building2, BookOpen,
  Check, Sparkles, ChevronRight, Search, Play, Pause,
} from "lucide-react";

const EASE = [0.22, 1, 0.36, 1] as const;

type SceneId = "tutor" | "sat" | "board" | "vocab" | "uni" | "story";

const SCENES: { id: SceneId; label: string; icon: typeof Bot }[] = [
  { id: "tutor", label: "AI Ustoz",        icon: Bot },
  { id: "sat",   label: "SAT mashqi",      icon: GraduationCap },
  { id: "board", label: "O'quv doskasi",   icon: PenTool },
  { id: "vocab", label: "Lug'at",          icon: BookMarked },
  { id: "uni",   label: "Universitetlar",  icon: Building2 },
  { id: "story", label: "Hikoyalar",       icon: BookOpen },
];

const SCENE_MS = 5200;

export function HeroProductShowcase() {
  const [active, setActive] = useState<SceneId>("tutor");
  const [paused, setPaused] = useState(false);
  const [tick, setTick] = useState(0);

  // auto-advance
  useEffect(() => {
    if (paused) return;
    const t = setTimeout(() => {
      const i = SCENES.findIndex((s) => s.id === active);
      setActive(SCENES[(i + 1) % SCENES.length].id);
    }, SCENE_MS);
    return () => clearTimeout(t);
  }, [active, paused, tick]);

  // progress bar (re-keys per scene)
  const progressKey = `${active}-${tick}-${paused ? "p" : "r"}`;

  return (
    <div className="relative w-full max-w-5xl mx-auto">
      <div className="relative rounded-2xl border border-border bg-card shadow-md overflow-hidden">
        {/* Window chrome */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-border bg-muted/40">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-foreground/15" />
            <span className="w-2.5 h-2.5 rounded-full bg-foreground/15" />
            <span className="w-2.5 h-2.5 rounded-full bg-foreground/15" />
          </div>
          <div className="hidden sm:flex items-center gap-2 text-[11px] text-muted-foreground font-medium">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary" />
            edupath.uz
            <span className="opacity-40">/</span>
            <span className="text-foreground">{SCENES.find((s) => s.id === active)?.label.toLowerCase()}</span>
          </div>
          <button
            onClick={() => { setPaused((p) => !p); setTick((t) => t + 1); }}
            className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-foreground transition-colors rounded-full px-2 py-1"
            aria-label={paused ? "Play" : "Pause"}
          >
            {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
            <span className="hidden sm:inline">{paused ? "Davom" : "Pauza"}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[200px_1fr]">
          {/* Side rail of features */}
          <div className="hidden md:flex flex-col gap-1 p-3 border-r border-border bg-background/40">
            {SCENES.map((s) => {
              const Icon = s.icon;
              const isActive = s.id === active;
              return (
                <button
                  key={s.id}
                  onClick={() => { setActive(s.id); setTick((t) => t + 1); }}
                  className={cn(
                    "relative group flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-all overflow-hidden",
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/60",
                  )}
                >
                  <Icon className={cn("w-4 h-4 shrink-0", isActive ? "text-primary" : "")} />
                  <span className="truncate">{s.label}</span>
                  {isActive && !paused && (
                    <motion.span
                      key={progressKey}
                      className="absolute left-0 bottom-0 h-0.5 bg-primary"
                      initial={{ width: 0 }}
                      animate={{ width: "100%" }}
                      transition={{ duration: SCENE_MS / 1000, ease: "linear" }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Mobile tabs */}
          <div className="md:hidden flex gap-1.5 px-3 py-2.5 border-b border-border overflow-x-auto no-scrollbar">
            {SCENES.map((s) => {
              const Icon = s.icon;
              const isActive = s.id === active;
              return (
                <button
                  key={s.id}
                  onClick={() => { setActive(s.id); setTick((t) => t + 1); }}
                  className={cn(
                    "shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                    isActive ? "bg-primary/10 text-primary" : "text-muted-foreground bg-muted/40",
                  )}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {s.label}
                </button>
              );
            })}
          </div>

          {/* Stage */}
          <div className="relative min-h-[420px] sm:min-h-[460px] p-5 sm:p-7 bg-background">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-50"
              style={{
                background:
                  "radial-gradient(ellipse 60% 50% at 50% 0%, hsl(var(--primary) / 0.08), transparent 70%)",
              }}
            />
            <AnimatePresence mode="wait">
              {active === "tutor" && <TutorScene key="tutor" />}
              {active === "sat"   && <SatScene   key="sat" />}
              {active === "board" && <BoardScene key="board" />}
              {active === "vocab" && <VocabScene key="vocab" />}
              {active === "uni"   && <UniScene   key="uni" />}
              {active === "story" && <StoryScene key="story" />}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ───────────── shared ───────────── */

const sceneAnim = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit:    { opacity: 0, y: -8 },
  transition: { duration: 0.45, ease: EASE },
};

function SceneShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <motion.div {...sceneAnim} className="relative h-full">
      <div className="mb-5">
        <div className="text-[11px] font-medium text-primary uppercase tracking-[0.14em]">{title}</div>
        <div className="mt-1 text-base sm:text-lg text-foreground font-medium">{subtitle}</div>
      </div>
      {children}
    </motion.div>
  );
}

/* ───────────── 1. AI Tutor ───────────── */

function TutorScene() {
  const messages = useMemo(() => [
    { role: "user", text: "SAT Math'da quadratic formulani tushuntirib bering" },
    { role: "ai",   text: "Albatta. ax² + bx + c = 0 tenglamasida ildizlar..." },
    { role: "ai",   text: "x = (−b ± √(b² − 4ac)) / 2a — diskriminantga qarab 0, 1 yoki 2 ta ildiz." },
  ], []);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    setShown(0);
    const ids: number[] = [];
    messages.forEach((_, i) => {
      ids.push(window.setTimeout(() => setShown(i + 1), 400 + i * 1100));
    });
    return () => ids.forEach(clearTimeout);
  }, [messages]);

  return (
    <SceneShell title="AI Ustoz" subtitle="Har savolga jonli, o'zbekcha izoh">
      <div className="flex flex-col gap-2.5 max-w-xl">
        {messages.slice(0, shown).map((m, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: EASE }}
            className={cn(
              "rounded-2xl px-4 py-2.5 text-sm max-w-[85%]",
              m.role === "user"
                ? "self-end bg-foreground text-background rounded-br-md"
                : "self-start bg-muted text-foreground rounded-bl-md border border-border",
            )}
          >
            {m.role === "ai" && (
              <div className="flex items-center gap-1.5 mb-1 text-[10px] uppercase tracking-wide text-primary">
                <Bot className="w-3 h-3" /> Bot
              </div>
            )}
            {m.text}
          </motion.div>
        ))}
        {shown < messages.length && (
          <div className="self-start inline-flex gap-1 px-3 py-2 rounded-2xl bg-muted border border-border">
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className="w-1.5 h-1.5 rounded-full bg-muted-foreground/60"
                animate={{ opacity: [0.3, 1, 0.3] }}
                transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }}
              />
            ))}
          </div>
        )}
      </div>
    </SceneShell>
  );
}

/* ───────────── 2. SAT Test ───────────── */

function SatScene() {
  const [picked, setPicked] = useState<number | null>(null);
  useEffect(() => {
    setPicked(null);
    const t = setTimeout(() => setPicked(2), 1700);
    return () => clearTimeout(t);
  }, []);
  const options = ["x = 3", "x = 5", "x = 7", "x = 9"];
  const correct = 2;

  return (
    <SceneShell title="SAT mashqi" subtitle="Jonli savol, izoh va batafsil ball">
      <div className="grid sm:grid-cols-[1fr_180px] gap-4 max-w-2xl">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="text-[10px] uppercase tracking-wide text-muted-foreground mb-2">Math · Algebra</div>
          <div className="text-sm text-foreground mb-4">
            Agar 2x − 5 = 9 bo'lsa, x ning qiymati nimaga teng?
          </div>
          <div className="grid grid-cols-2 gap-2">
            {options.map((o, i) => {
              const isPicked = picked === i;
              const isCorrect = picked !== null && i === correct;
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.08 }}
                  className={cn(
                    "rounded-lg border px-3 py-2 text-sm flex items-center justify-between transition-colors",
                    isCorrect
                      ? "border-primary bg-primary/10 text-primary"
                      : isPicked
                      ? "border-foreground/40 bg-muted text-foreground"
                      : "border-border bg-background text-foreground",
                  )}
                >
                  <span>{String.fromCharCode(65 + i)}. {o}</span>
                  {isCorrect && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                </motion.div>
              );
            })}
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 flex flex-col justify-between">
          <div>
            <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Joriy ball</div>
            <div className="mt-1 text-3xl font-semibold tracking-tight text-foreground">
              <AnimatedNumber to={picked === correct ? 1480 : 1420} />
            </div>
            <div className="text-xs text-muted-foreground mt-0.5">/ 1600</div>
          </div>
          <div className="space-y-1.5 mt-4">
            <Bar label="Math" value={picked === correct ? 88 : 78} />
            <Bar label="English" value={72} />
          </div>
        </div>
      </div>
    </SceneShell>
  );
}

function Bar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex justify-between text-[10px] text-muted-foreground mb-1">
        <span>{label}</span><span>{value}%</span>
      </div>
      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
        <motion.div
          className="h-full bg-primary"
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 0.9, ease: EASE }}
        />
      </div>
    </div>
  );
}

function AnimatedNumber({ to }: { to: number }) {
  const [n, setN] = useState(to);
  useEffect(() => {
    const start = n;
    const diff = to - start;
    const dur = 700;
    const t0 = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / dur);
      setN(Math.round(start + diff * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to]);
  return <>{n}</>;
}

/* ───────────── 3. Whiteboard ───────────── */

function BoardScene() {
  return (
    <SceneShell title="O'quv doskasi" subtitle="Cheksiz kanva — chizish, formulalar, vidjetlar">
      <div className="relative rounded-xl border border-border bg-card overflow-hidden h-[280px]">
        {/* dotted grid */}
        <div
          className="absolute inset-0 opacity-50"
          style={{
            backgroundImage: "radial-gradient(hsl(var(--muted-foreground) / 0.25) 1px, transparent 1px)",
            backgroundSize: "16px 16px",
          }}
        />
        {/* sticky note */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9, rotate: -4 }}
          animate={{ opacity: 1, scale: 1, rotate: -3 }}
          transition={{ delay: 0.1, ease: EASE }}
          className="absolute top-5 left-5 w-40 rounded-md bg-primary/10 border border-primary/30 p-3 text-xs text-foreground shadow-sm"
        >
          <div className="font-semibold mb-1">Bugungi maqsad</div>
          Quadratic tenglamalar — 10 mashq
        </motion.div>

        {/* drawn arrow (svg path animation) */}
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 600 280" preserveAspectRatio="none">
          <motion.path
            d="M 180 60 C 240 80, 280 140, 360 130"
            fill="none"
            stroke="hsl(var(--primary))"
            strokeWidth="2.5"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.1, delay: 0.5, ease: EASE }}
          />
          <motion.path
            d="M 350 122 L 360 130 L 352 140"
            fill="none"
            stroke="hsl(var(--primary))"
            strokeWidth="2.5"
            strokeLinecap="round"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.5 }}
          />
        </svg>

        {/* formula widget */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.7, ease: EASE }}
          className="absolute top-16 right-6 rounded-xl border border-border bg-background px-4 py-3 shadow-sm"
        >
          <div className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1">Formula</div>
          <div className="font-mono text-sm text-foreground">x = −b ± √(b²−4ac) / 2a</div>
        </motion.div>

        {/* drawn circle */}
        <motion.div
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 2.1, ease: EASE }}
          className="absolute bottom-6 right-10 w-20 h-20 rounded-full border-[3px] border-foreground/70"
        />

        {/* hand-drawn squiggle */}
        <svg className="absolute bottom-4 left-6 w-44 h-10" viewBox="0 0 180 40">
          <motion.path
            d="M 5 25 Q 20 5, 35 25 T 65 25 T 95 25 T 125 25 T 155 25"
            fill="none"
            stroke="hsl(var(--foreground))"
            strokeWidth="2"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.4, delay: 0.8, ease: EASE }}
          />
        </svg>
      </div>
    </SceneShell>
  );
}

/* ───────────── 4. Vocabulary ───────────── */

function VocabScene() {
  const [flipped, setFlipped] = useState(false);
  const [know, setKnow] = useState<null | boolean>(null);
  useEffect(() => {
    setFlipped(false); setKnow(null);
    const t1 = setTimeout(() => setFlipped(true), 1300);
    const t2 = setTimeout(() => setKnow(true), 2700);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  return (
    <SceneShell title="Lug'at" subtitle="Spaced repetition — har kun yangi so'zlar">
      <div className="flex flex-col items-center gap-4">
        <div className="relative w-72 h-44 [perspective:1000px]">
          <motion.div
            className="absolute inset-0 [transform-style:preserve-3d]"
            animate={{ rotateY: flipped ? 180 : 0 }}
            transition={{ duration: 0.7, ease: EASE }}
          >
            <div className="absolute inset-0 rounded-2xl border border-border bg-card p-5 flex flex-col items-center justify-center [backface-visibility:hidden]">
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">Word · noun</div>
              <div className="text-3xl font-semibold tracking-tight text-foreground">ubiquitous</div>
              <div className="mt-2 text-xs text-muted-foreground">Tap to flip</div>
            </div>
            <div className="absolute inset-0 rounded-2xl border border-primary/30 bg-primary/5 p-5 flex flex-col items-center justify-center [transform:rotateY(180deg)] [backface-visibility:hidden]">
              <div className="text-[10px] uppercase tracking-wider text-primary mb-2">Tarjima</div>
              <div className="text-2xl font-semibold tracking-tight text-foreground">hamma joyda mavjud</div>
              <div className="mt-2 text-xs text-muted-foreground italic">"Smartphones are ubiquitous."</div>
            </div>
          </motion.div>
        </div>
        <div className="flex gap-2">
          {[
            { lbl: "Bilmadim", on: know === false, neg: true },
            { lbl: "Bilaman",  on: know === true,  neg: false },
          ].map((b) => (
            <motion.div
              key={b.lbl}
              animate={b.on ? { scale: [1, 1.08, 1] } : {}}
              transition={{ duration: 0.4 }}
              className={cn(
                "rounded-full px-4 py-2 text-sm border",
                b.on
                  ? b.neg
                    ? "bg-foreground/5 text-foreground border-border"
                    : "bg-primary text-primary-foreground border-primary"
                  : "bg-background text-muted-foreground border-border",
              )}
            >
              {b.lbl}
            </motion.div>
          ))}
        </div>
      </div>
    </SceneShell>
  );
}

/* ───────────── 5. Universities ───────────── */

function UniScene() {
  const items = [
    { name: "Massachusetts Institute of Technology", loc: "USA · Cambridge", match: 94 },
    { name: "ETH Zürich",                            loc: "Switzerland",     match: 89 },
    { name: "National University of Singapore",      loc: "Singapore",       match: 86 },
    { name: "Technical University of Munich",        loc: "Germany",         match: 82 },
  ];
  return (
    <SceneShell title="Universitetlar" subtitle="Sizning profilingizga mos tavsiyalar">
      <div className="space-y-2 max-w-2xl">
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2 text-sm text-muted-foreground"
        >
          <Search className="w-3.5 h-3.5" />
          <span>Computer Science · USA, Switzerland, Singapore</span>
        </motion.div>
        {items.map((u, i) => (
          <motion.div
            key={u.name}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 + i * 0.12, ease: EASE }}
            className="group flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 hover:border-primary/40 transition-colors"
          >
            <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-foreground truncate">{u.name}</div>
              <div className="text-xs text-muted-foreground">{u.loc}</div>
            </div>
            <div className="flex items-center gap-1.5 text-xs">
              <Sparkles className="w-3 h-3 text-primary" />
              <span className="font-semibold text-primary">{u.match}%</span>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </motion.div>
        ))}
      </div>
    </SceneShell>
  );
}

/* ───────────── 6. Stories ───────────── */

function StoryScene() {
  const text = "The young scientist gazed at the ";
  const word = "constellation";
  const tail = ", marveling at how light from such distant stars could still reach her telescope.";
  const [showPopover, setShowPopover] = useState(false);
  useEffect(() => {
    setShowPopover(false);
    const t = setTimeout(() => setShowPopover(true), 1300);
    return () => clearTimeout(t);
  }, []);
  return (
    <SceneShell title="Hikoyalar" subtitle="O'qing — istalgan so'zni bosib lug'atga qo'shing">
      <div className="rounded-xl border border-border bg-card p-5 max-w-xl">
        <div className="text-[10px] uppercase tracking-wide text-muted-foreground mb-3">B2 · Science fiction</div>
        <p className="text-base leading-relaxed text-foreground">
          {text}
          <span className="relative inline-block">
            <span className="underline decoration-foreground/40 decoration-2 underline-offset-[3px]">{word}</span>
            <AnimatePresence>
              {showPopover && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.25, ease: EASE }}
                  className="absolute z-10 left-1/2 -translate-x-1/2 top-[calc(100%+8px)] w-56 rounded-xl border border-border bg-popover shadow-lg p-3 text-left"
                >
                  <div className="text-[10px] uppercase tracking-wide text-primary mb-1">constellation</div>
                  <div className="text-sm text-foreground font-medium">yulduz turkumi</div>
                  <div className="text-[11px] text-muted-foreground mt-1">noun · astronomy</div>
                  <button className="mt-2 w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary text-primary-foreground py-1.5 text-xs font-medium">
                    <Check className="w-3 h-3" /> Lug'atga qo'shildi
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </span>
          {tail}
        </p>
      </div>
    </SceneShell>
  );
}

export default HeroProductShowcase;
