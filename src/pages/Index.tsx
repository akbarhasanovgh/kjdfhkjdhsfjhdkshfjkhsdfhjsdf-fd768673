import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion, useScroll, useTransform, useInView, useMotionValueEvent } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Layout } from "@/components/Layout";
import { useAuth } from "@/lib/auth";
import { useTextMap } from "@/hooks/usePlatformTexts";
import { ArrowRight, Sparkles, Target, Route, BarChart3, Trophy, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useRef, useState, useCallback, Suspense, lazy } from "react";

const NeuralNetworkBg = lazy(() =>
  import("@/components/landing/NeuralNetwork").then((m) => ({ default: m.NeuralNetworkBg }))
);
const PathwayCanvas = lazy(() =>
  import("@/components/landing/PathwayCanvas").then((m) => ({ default: m.PathwayCanvas }))
);

/* ─── Reveal ─── */
function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 40 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* ─── Staggered text word reveal ─── */
function WordReveal({ text, className, delay = 0 }: { text: string; className?: string; delay?: number }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const words = text.split(" ");
  return (
    <span ref={ref} className={cn("inline", className)}>
      {words.map((word, i) => (
        <motion.span
          key={i}
          initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
          animate={inView ? { opacity: 1, y: 0, filter: "blur(0px)" } : {}}
          transition={{ duration: 0.5, delay: delay + i * 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="inline-block mr-[0.3em]"
        >
          {word}
        </motion.span>
      ))}
    </span>
  );
}

/* ─── Interactive path node ─── */
function PathNode({
  label,
  sublabel,
  active,
  onClick,
  index,
}: {
  label: string;
  sublabel: string;
  active: boolean;
  onClick: () => void;
  index: number;
}) {
  return (
    <Reveal delay={index * 0.1}>
      <motion.button
        onClick={onClick}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.98 }}
        className={cn(
          "w-full text-left p-5 sm:p-6 rounded-2xl border transition-all duration-250",
          active
            ? "bg-foreground text-background border-foreground shadow-xl"
            : "bg-card border-border hover:border-foreground/20 hover:shadow-md"
        )}
      >
        <div className="flex items-center justify-between mb-2">
          <span className={cn(
            "text-xs font-medium tracking-wider uppercase",
            active ? "text-accent" : "text-muted-foreground"
          )}>
            Module {index + 1}
          </span>
          <ChevronRight className={cn("w-4 h-4 transition-transform", active && "rotate-90")} />
        </div>
        <h4 className="font-semibold text-base tracking-tight">{label}</h4>
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={active ? { height: "auto", opacity: 1 } : { height: 0, opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="overflow-hidden"
        >
          <p className={cn(
            "text-sm mt-2 leading-relaxed",
            active ? "text-background/70" : "text-muted-foreground"
          )}>
            {sublabel}
          </p>
          {/* Progress bar */}
          <div className="mt-3 h-1 bg-background/20 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: "0%" }}
              animate={active ? { width: "65%" } : { width: "0%" }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="h-full bg-accent rounded-full"
            />
          </div>
        </motion.div>
      </motion.button>
    </Reveal>
  );
}

/* ─── Step card ─── */
function StepCard({
  number,
  title,
  description,
  index,
}: {
  number: string;
  title: string;
  description: string;
  index: number;
}) {
  return (
    <Reveal delay={index * 0.12}>
      <motion.div
        whileHover={{ y: -4 }}
        transition={{ duration: 0.2 }}
        className="group relative"
      >
        <div className="p-8 sm:p-10 bg-card border border-border rounded-2xl hover:shadow-lg hover:border-foreground/10 transition-all duration-250">
          <span className="text-6xl sm:text-7xl font-black tracking-tighter text-foreground/[0.06] block mb-4 transition-colors duration-250 group-hover:text-accent/20">
            {number}
          </span>
          <h3 className="text-xl font-semibold tracking-tight mb-2">{title}</h3>
          <p className="text-muted-foreground text-sm leading-relaxed">{description}</p>
        </div>
      </motion.div>
    </Reveal>
  );
}

/* ═══════════════════════════════════════════════ */
export default function Index() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { texts: tx } = useTextMap("landing");
  const [activeNode, setActiveNode] = useState(0);

  /* Parallax refs */
  const heroRef = useRef(null);
  const { scrollYProgress: heroProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroScale = useTransform(heroProgress, [0, 1], [1, 0.92]);
  const heroOpacity = useTransform(heroProgress, [0, 0.6], [1, 0]);
  const heroY = useTransform(heroProgress, [0, 1], [0, 100]);

  /* Immersive section scroll */
  const immersiveRef = useRef(null);
  const { scrollYProgress: immersiveProgress } = useScroll({
    target: immersiveRef,
    offset: ["start end", "end start"],
  });
  const immersiveOpacity = useTransform(immersiveProgress, [0.2, 0.5], [0, 1]);
  const immersiveY = useTransform(immersiveProgress, [0.2, 0.5], [60, 0]);

  const pathNodes = [
    {
      label: "Asosiy matematika",
      sublabel: "Algebradan geometriyagacha – mustahkam poydevor quramiz.",
    },
    {
      label: "SAT tayyorgarlik",
      sublabel: "Amaliy test va strategiyalar bilan yuqori ball oling.",
    },
    {
      label: "Essay yozish",
      sublabel: "Qabul essay'laringizni professional darajaga olib chiqing.",
    },
    {
      label: "Intervyuga tayyorgarlik",
      sublabel: "Universitetdagi suhbatlarga ishonch bilan kiring.",
    },
  ];

  return (
    <Layout showFooter={true}>
      {/* ═══ HERO ═══ */}
      <section ref={heroRef} className="relative min-h-[100svh] flex items-center overflow-hidden">
        {/* WebGL Neural Background */}
        <div className="absolute inset-0 pointer-events-none">
          <Suspense fallback={null}>
            <NeuralNetworkBg className="absolute inset-0 opacity-60" />
          </Suspense>
        </div>

        {/* Gradient overlays */}
        <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-background to-transparent pointer-events-none z-10" />

        <motion.div
          style={{ scale: heroScale, opacity: heroOpacity, y: heroY }}
          className="container relative z-20 px-5 sm:px-6 py-32 sm:py-40 md:py-48"
        >
          <div className="max-w-4xl mx-auto text-center">
            {/* Pill badge */}
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="mb-8"
            >
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-foreground/[0.05] border border-border text-sm font-medium text-muted-foreground">
                <Sparkles className="w-3.5 h-3.5 text-accent" />
                AI-powered o'quv platformasi
              </div>
            </motion.div>

            {/* Massive headline */}
            <motion.h1
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
              className="text-[clamp(2.5rem,8vw,6.5rem)] font-black tracking-[-0.04em] leading-[0.9] mb-8"
            >
              Beixtiyor emas.
              <br />
              <span className="text-accent">Maqsadli</span> o'rgan.
            </motion.h1>

            {/* Thin subtext */}
            <motion.p
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="text-lg sm:text-xl text-muted-foreground max-w-xl mx-auto mb-12 leading-relaxed font-light"
            >
              AI yordamida shaxsiy yo'l xaritangizni yarating.
              Har bir qadam — aniq, har bir dars — maqsadli.
            </motion.p>

            {/* CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col sm:flex-row gap-3 justify-center"
            >
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <Button size="lg" className="group w-full sm:w-auto text-base px-8">
                  Yo'lingizni boshlang
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Button>
              </Link>
              <a href="#how-it-works">
                <Button size="lg" variant="outline" className="w-full sm:w-auto text-base px-8">
                  Qanday ishlaydi?
                </Button>
              </a>
            </motion.div>
          </div>
        </motion.div>
      </section>

      {/* ═══ PROBLEM SECTION ═══ */}
      <section className="relative py-32 sm:py-40 md:py-52 overflow-hidden">
        <div className="container px-5 sm:px-6">
          <div className="max-w-3xl mx-auto text-center">
            <Reveal>
              <p className="text-sm font-medium text-accent tracking-wide uppercase mb-6">Muammo</p>
            </Reveal>
            <div className="text-headline mb-12">
              <WordReveal text="Bugungi o'qish — tartibsiz." />
            </div>
            <div className="space-y-8 mb-16">
              {["Random kurslar.", "Aniq yo'l yo'q.", "Maqsad noaniq."].map((text, i) => (
                <Reveal key={i} delay={0.3 + i * 0.15}>
                  <p className="text-2xl sm:text-3xl md:text-4xl font-light text-muted-foreground/60 tracking-tight">
                    {text}
                  </p>
                </Reveal>
              ))}
            </div>
            <Reveal delay={0.8}>
              <p className="text-xl sm:text-2xl font-medium tracking-tight text-foreground/80">
                Shuning uchun talabalar charchab qoladi.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ═══ SOLUTION ═══ */}
      <section className="relative py-32 sm:py-40 bg-secondary/30 overflow-hidden">
        <div className="container px-5 sm:px-6">
          <div className="max-w-3xl mx-auto text-center mb-20 sm:mb-28">
            <Reveal>
              <p className="text-sm font-medium text-accent tracking-wide uppercase mb-6">Yechim</p>
            </Reveal>
            <Reveal delay={0.1}>
              <h2 className="text-headline mb-6">
                EduPath sizning <span className="text-accent">yo'l xaritangizni</span> yaratadi.
              </h2>
            </Reveal>
            <Reveal delay={0.2}>
              <p className="text-lg text-muted-foreground max-w-lg mx-auto font-light leading-relaxed">
                AI sizning maqsadingiz, darajangiz va qiziqishlaringizga mos shaxsiy o'quv rejasini tuzadi.
              </p>
            </Reveal>
          </div>

          {/* Solution grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 max-w-5xl mx-auto">
            {[
              { icon: Route, title: "Shaxsiy yo'l xarita", desc: "AI sizga mos o'quv rejasini tuzadi" },
              { icon: BarChart3, title: "Progress kuzatuv", desc: "Har bir qadamni real vaqtda kuzating" },
              { icon: Target, title: "Karyeraga yo'naltirilgan", desc: "Maqsadingizga mos dastur" },
              { icon: Trophy, title: "Gamifikatsiya", desc: "Yutuqlar va motivatsiya tizimi" },
            ].map((item, i) => (
              <Reveal key={item.title} delay={i * 0.1}>
                <motion.div
                  whileHover={{ y: -4 }}
                  className="p-6 sm:p-7 bg-card border border-border rounded-2xl hover:shadow-lg hover:border-foreground/10 transition-all duration-250 h-full"
                >
                  <div className="w-11 h-11 rounded-xl bg-accent/10 flex items-center justify-center mb-5">
                    <item.icon className="w-5 h-5 text-accent" />
                  </div>
                  <h3 className="font-semibold tracking-tight mb-1.5">{item.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══ INTERACTIVE DEMO ═══ */}
      <section className="relative py-32 sm:py-40 overflow-hidden">
        {/* Subtle WebGL behind */}
        <div className="absolute inset-0 pointer-events-none opacity-30">
          <Suspense fallback={null}>
            <PathwayCanvas className="absolute inset-0" progress={activeNode / pathNodes.length} />
          </Suspense>
        </div>

        <div className="container relative z-10 px-5 sm:px-6">
          <div className="max-w-3xl mx-auto text-center mb-16 sm:mb-20">
            <Reveal>
              <p className="text-sm font-medium text-accent tracking-wide uppercase mb-6">Interaktiv demo</p>
            </Reveal>
            <Reveal delay={0.1}>
              <h2 className="text-headline mb-4">
                O'quv yo'lingizni <span className="text-accent">kashf qiling</span>
              </h2>
            </Reveal>
            <Reveal delay={0.15}>
              <p className="text-muted-foreground text-lg font-light">
                Quyidagi modullarni bosib, o'z yo'lingizni sinab ko'ring.
              </p>
            </Reveal>
          </div>

          <div className="max-w-lg mx-auto space-y-3">
            {pathNodes.map((node, i) => (
              <PathNode
                key={i}
                index={i}
                label={node.label}
                sublabel={node.sublabel}
                active={activeNode === i}
                onClick={() => setActiveNode(i)}
              />
            ))}
          </div>

          {/* Overall progress */}
          <Reveal delay={0.5}>
            <div className="max-w-lg mx-auto mt-8">
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-muted-foreground font-medium">Umumiy progress</span>
                <span className="font-semibold">{Math.round(((activeNode + 1) / pathNodes.length) * 100)}%</span>
              </div>
              <div className="h-2 bg-secondary rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-accent rounded-full"
                  initial={{ width: "0%" }}
                  animate={{ width: `${((activeNode + 1) / pathNodes.length) * 100}%` }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ═══ HOW IT WORKS ═══ */}
      <section id="how-it-works" className="py-32 sm:py-40 bg-secondary/30">
        <div className="container px-5 sm:px-6">
          <div className="max-w-3xl mx-auto text-center mb-20">
            <Reveal>
              <p className="text-sm font-medium text-accent tracking-wide uppercase mb-6">Qanday ishlaydi</p>
            </Reveal>
            <Reveal delay={0.1}>
              <h2 className="text-headline">
                3 oddiy <span className="text-accent">qadam</span>
              </h2>
            </Reveal>
          </div>

          <div className="grid md:grid-cols-3 gap-5 max-w-5xl mx-auto">
            <StepCard
              number="01"
              title="Maqsadingizni ayting"
              description="Qaysi universitetga, qaysi yo'nalishga qiziqasiz — AI tushunadi."
              index={0}
            />
            <StepCard
              number="02"
              title="AI yo'l xarita yaratadi"
              description="Sizga mos bosqichma-bosqich o'quv rejasi avtomatik tuziladi."
              index={1}
            />
            <StepCard
              number="03"
              title="O'rganing va rivojlaning"
              description="Har bir darsni yakunlang, progressingizni kuzating va maqsadga yaqinlashing."
              index={2}
            />
          </div>
        </div>
      </section>

      {/* ═══ IMMERSIVE SECTION ═══ */}
      <section
        ref={immersiveRef}
        className="relative py-40 sm:py-52 md:py-64 bg-foreground overflow-hidden"
      >
        {/* Subtle pathway lines */}
        <div className="absolute inset-0 pointer-events-none opacity-20">
          <Suspense fallback={null}>
            <PathwayCanvas className="absolute inset-0" progress={1} />
          </Suspense>
        </div>

        {/* Converging glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-accent/10 blur-[150px]" />
        </div>

        <div className="container relative z-10 px-5 sm:px-6">
          <motion.div
            style={{ opacity: immersiveOpacity, y: immersiveY }}
            className="max-w-4xl mx-auto text-center"
          >
            <h2 className="text-[clamp(2rem,6vw,5rem)] font-black tracking-[-0.04em] leading-[0.95] text-background mb-8">
              Kelajagingiz —
              <br />
              <span className="text-accent">tasodif emas.</span>
            </h2>
            <p className="text-lg sm:text-xl text-background/50 max-w-lg mx-auto font-light leading-relaxed">
              Har bir muvaffaqiyat rejadan boshlanadi.
              EduPath — sizning raqamli ustoz va yo'l xaritangiz.
            </p>
          </motion.div>
        </div>
      </section>

      {/* ═══ FINAL CTA ═══ */}
      <section className="py-32 sm:py-40 md:py-48">
        <div className="container px-5 sm:px-6">
          <Reveal>
            <div className="max-w-2xl mx-auto text-center">
              <h2 className="text-headline mb-6">
                Bugun <span className="text-accent">boshlang.</span>
              </h2>
              <p className="text-lg text-muted-foreground mb-10 font-light max-w-md mx-auto leading-relaxed">
                Strukturali o'quv yo'lingiz sizni kutmoqda.
                Bepul ro'yxatdan o'ting.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                  <Button size="lg" className="group w-full sm:w-auto text-base px-8">
                    Bepul boshlash
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </Button>
                </Link>
                <Link to="/explore/universities">
                  <Button size="lg" variant="outline" className="w-full sm:w-auto text-base px-8">
                    Universitetlarni ko'rish
                  </Button>
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </Layout>
  );
}
