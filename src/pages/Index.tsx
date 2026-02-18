import { Link } from "react-router-dom";
import { motion, useScroll, useTransform, useInView } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Layout } from "@/components/Layout";
import { useAuth } from "@/lib/auth";
import {
  ArrowRight,
  Sparkles,
  Target,
  Route,
  BarChart3,
  Trophy,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useRef, useState } from "react";
import { NeuralNetworkBg } from "@/components/landing/NeuralNetwork";
import { PathwayCanvas } from "@/components/landing/PathwayCanvas";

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
  const inView = useInView(ref, { once: true, margin: "-80px" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 50 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* ─── Parallax text reveal ─── */
function ParallaxText({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.9", "start 0.3"],
  });
  const opacity = useTransform(scrollYProgress, [0, 1], [0, 1]);
  const y = useTransform(scrollYProgress, [0, 1], [60, 0]);
  const blur = useTransform(scrollYProgress, [0, 0.5, 1], [8, 2, 0]);

  return (
    <motion.div
      ref={ref}
      style={{ opacity, y, filter: blur.get() > 0 ? `blur(${blur.get()}px)` : "none" }}
      className={className}
    >
      {children}
    </motion.div>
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
    <Reveal delay={index * 0.08}>
      <motion.button
        onClick={onClick}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className={cn(
          "w-full text-left p-5 sm:p-6 rounded-2xl border transition-all duration-250",
          active
            ? "bg-foreground text-background border-foreground shadow-2xl"
            : "bg-card border-border hover:border-foreground/20 hover:shadow-lg"
        )}
      >
        <div className="flex items-center justify-between mb-1.5">
          <span
            className={cn(
              "text-xs font-medium tracking-widest uppercase",
              active ? "text-accent" : "text-muted-foreground"
            )}
          >
            Modul {index + 1}
          </span>
          <ChevronRight
            className={cn(
              "w-4 h-4 transition-transform duration-200",
              active && "rotate-90"
            )}
          />
        </div>
        <h4 className="font-semibold text-base tracking-tight">{label}</h4>
        <motion.div
          initial={false}
          animate={active ? { height: "auto", opacity: 1 } : { height: 0, opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-hidden"
        >
          <p
            className={cn(
              "text-sm mt-2 leading-relaxed",
              active ? "text-background/60" : "text-muted-foreground"
            )}
          >
            {sublabel}
          </p>
          <div className="mt-3 h-1 rounded-full overflow-hidden bg-background/20">
            <motion.div
              initial={{ width: "0%" }}
              animate={active ? { width: "65%" } : { width: "0%" }}
              transition={{ duration: 1, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="h-full bg-accent rounded-full"
            />
          </div>
        </motion.div>
      </motion.button>
    </Reveal>
  );
}

/* ═══════════════════════════════════════ */
export default function Index() {
  const { user } = useAuth();
  const [activeNode, setActiveNode] = useState(0);

  // Hero parallax
  const heroRef = useRef(null);
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroScale = useTransform(heroScroll, [0, 1], [1, 0.9]);
  const heroOpacity = useTransform(heroScroll, [0, 0.5], [1, 0]);
  const heroY = useTransform(heroScroll, [0, 1], [0, 150]);

  // Immersive scroll
  const immersiveRef = useRef(null);
  const { scrollYProgress: immersiveScroll } = useScroll({
    target: immersiveRef,
    offset: ["start end", "end start"],
  });
  const imOpacity = useTransform(immersiveScroll, [0.15, 0.45], [0, 1]);
  const imY = useTransform(immersiveScroll, [0.15, 0.45], [80, 0]);

  const pathNodes = [
    { label: "Asosiy matematika", sublabel: "Algebradan geometriyagacha — mustahkam poydevor quramiz." },
    { label: "SAT tayyorgarlik", sublabel: "Amaliy test va strategiyalar bilan yuqori ball oling." },
    { label: "Essay yozish", sublabel: "Qabul essay'laringizni professional darajaga olib chiqing." },
    { label: "Intervyuga tayyorgarlik", sublabel: "Universitetdagi suhbatlarga ishonch bilan kiring." },
  ];

  return (
    <Layout showFooter>
      {/* ═══════ HERO ═══════ */}
      <section
        ref={heroRef}
        className="relative min-h-[100svh] flex items-center overflow-hidden"
      >
        {/* Neural network canvas */}
        <NeuralNetworkBg className="absolute inset-0 opacity-70" />

        {/* Bottom fade */}
        <div className="absolute bottom-0 inset-x-0 h-48 bg-gradient-to-t from-background to-transparent pointer-events-none z-10" />

        <motion.div
          style={{ scale: heroScale, opacity: heroOpacity, y: heroY }}
          className="container relative z-20 px-5 sm:px-6 pt-32 pb-24 sm:pt-40 sm:pb-32 md:pt-48 md:pb-40"
        >
          <div className="max-w-4xl mx-auto text-center">
            {/* Badge */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="mb-8 sm:mb-10"
            >
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-foreground/[0.04] border border-border text-sm text-muted-foreground">
                <Sparkles className="w-3.5 h-3.5 text-accent" />
                AI-powered o'quv platformasi
              </span>
            </motion.div>

            {/* Headline */}
            <motion.h1
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="text-[clamp(2.75rem,8vw,7rem)] font-black tracking-[-0.045em] leading-[0.88] mb-8 sm:mb-10"
            >
              Beixtiyor emas.
              <br />
              <span className="text-accent">Maqsadli</span> o'rgan.
            </motion.h1>

            {/* Subtitle */}
            <motion.p
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="text-lg sm:text-xl text-muted-foreground max-w-lg mx-auto mb-12 leading-relaxed font-light"
            >
              AI yordamida shaxsiy yo'l xaritangizni yarating.
              <br className="hidden sm:block" />
              Har bir qadam — aniq, har bir dars — maqsadli.
            </motion.p>

            {/* CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col sm:flex-row gap-3 justify-center"
            >
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <Button size="lg" className="group w-full sm:w-auto text-base px-8 h-13">
                  Yo'lingizni boshlang
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Button>
              </Link>
              <a href="#how-it-works">
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full sm:w-auto text-base px-8 h-13"
                >
                  Qanday ishlaydi?
                </Button>
              </a>
            </motion.div>
          </div>
        </motion.div>
      </section>

      {/* ═══════ PROBLEM — Scroll storytelling ═══════ */}
      <section className="py-32 sm:py-44 md:py-56 overflow-hidden">
        <div className="container px-5 sm:px-6">
          <div className="max-w-3xl mx-auto text-center">
            <Reveal>
              <p className="text-sm font-medium text-accent tracking-widest uppercase mb-8">
                Muammo
              </p>
            </Reveal>

            <Reveal delay={0.1}>
              <h2 className="text-headline mb-16">
                Bugungi o'qish — <span className="text-muted-foreground">tartibsiz.</span>
              </h2>
            </Reveal>

            {/* Cinematic problem statements */}
            <div className="space-y-6 sm:space-y-8 mb-20">
              {[
                "Random kurslar.",
                "Aniq yo'l yo'q.",
                "Maqsad noaniq.",
              ].map((text, i) => (
                <Reveal key={i} delay={0.25 + i * 0.15}>
                  <p className="text-3xl sm:text-4xl md:text-5xl font-extralight text-muted-foreground/40 tracking-tight leading-tight">
                    {text}
                  </p>
                </Reveal>
              ))}
            </div>

            {/* Divider line */}
            <Reveal delay={0.7}>
              <div className="w-12 h-px bg-border mx-auto mb-10" />
            </Reveal>

            <Reveal delay={0.8}>
              <p className="text-xl sm:text-2xl font-medium tracking-tight">
                Shuning uchun talabalar <span className="text-accent">charchab</span> qoladi.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ═══════ SOLUTION ═══════ */}
      <section className="py-32 sm:py-40 bg-secondary/40">
        <div className="container px-5 sm:px-6">
          {/* Header */}
          <div className="max-w-3xl mx-auto text-center mb-20 sm:mb-28">
            <Reveal>
              <p className="text-sm font-medium text-accent tracking-widest uppercase mb-6">
                Yechim
              </p>
            </Reveal>
            <Reveal delay={0.1}>
              <h2 className="text-headline mb-6">
                EduPath sizning{" "}
                <span className="text-accent">yo'l xaritangizni</span> yaratadi.
              </h2>
            </Reveal>
            <Reveal delay={0.15}>
              <p className="text-lg text-muted-foreground font-light leading-relaxed max-w-md mx-auto">
                AI sizning maqsadingiz, darajangiz va qiziqishlaringizga mos
                shaxsiy o'quv rejasini tuzadi.
              </p>
            </Reveal>
          </div>

          {/* Cards */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 max-w-5xl mx-auto">
            {[
              { icon: Route, title: "Shaxsiy yo'l xarita", desc: "AI sizga mos o'quv rejasini tuzadi" },
              { icon: BarChart3, title: "Progress kuzatuv", desc: "Har bir qadamni real vaqtda kuzating" },
              { icon: Target, title: "Karyeraga yo'naltirilgan", desc: "Maqsadingizga mos dastur" },
              { icon: Trophy, title: "Gamifikatsiya", desc: "Yutuqlar va motivatsiya tizimi" },
            ].map((item, i) => (
              <Reveal key={item.title} delay={i * 0.08}>
                <motion.div
                  whileHover={{ y: -4 }}
                  transition={{ duration: 0.2 }}
                  className="p-7 sm:p-8 bg-card border border-border rounded-2xl hover:shadow-xl hover:border-foreground/10 transition-all duration-250 h-full"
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

      {/* ═══════ INTERACTIVE DEMO ═══════ */}
      <section className="relative py-32 sm:py-40 overflow-hidden">
        {/* Pathway canvas behind */}
        <PathwayCanvas
          className="absolute inset-0 opacity-40 pointer-events-none"
          progress={activeNode / pathNodes.length}
        />

        <div className="container relative z-10 px-5 sm:px-6">
          <div className="max-w-3xl mx-auto text-center mb-16 sm:mb-20">
            <Reveal>
              <p className="text-sm font-medium text-accent tracking-widest uppercase mb-6">
                Interaktiv demo
              </p>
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
          <Reveal delay={0.4}>
            <div className="max-w-lg mx-auto mt-8">
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-muted-foreground font-medium">Umumiy progress</span>
                <span className="font-semibold tabular-nums">
                  {Math.round(((activeNode + 1) / pathNodes.length) * 100)}%
                </span>
              </div>
              <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-accent rounded-full"
                  animate={{
                    width: `${((activeNode + 1) / pathNodes.length) * 100}%`,
                  }}
                  transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ═══════ HOW IT WORKS ═══════ */}
      <section id="how-it-works" className="py-32 sm:py-40 bg-secondary/40">
        <div className="container px-5 sm:px-6">
          <div className="max-w-3xl mx-auto text-center mb-20 sm:mb-24">
            <Reveal>
              <p className="text-sm font-medium text-accent tracking-widest uppercase mb-6">
                Qanday ishlaydi
              </p>
            </Reveal>
            <Reveal delay={0.1}>
              <h2 className="text-headline">
                3 oddiy <span className="text-accent">qadam</span>
              </h2>
            </Reveal>
          </div>

          <div className="grid md:grid-cols-3 gap-5 max-w-5xl mx-auto">
            {[
              {
                n: "01",
                title: "Maqsadingizni ayting",
                desc: "Qaysi universitetga, qaysi yo'nalishga qiziqasiz — AI tushunadi.",
              },
              {
                n: "02",
                title: "AI yo'l xarita yaratadi",
                desc: "Sizga mos bosqichma-bosqich o'quv rejasi avtomatik tuziladi.",
              },
              {
                n: "03",
                title: "O'rganing va rivojlaning",
                desc: "Har bir darsni yakunlang, progressingizni kuzating va maqsadga yaqinlashing.",
              },
            ].map((step, i) => (
              <Reveal key={step.n} delay={i * 0.1}>
                <motion.div
                  whileHover={{ y: -4 }}
                  transition={{ duration: 0.2 }}
                  className="group"
                >
                  <div className="p-8 sm:p-10 bg-card border border-border rounded-2xl hover:shadow-xl hover:border-foreground/10 transition-all duration-250 h-full">
                    <span className="text-7xl sm:text-8xl font-black tracking-tighter text-foreground/[0.04] block mb-5 transition-colors duration-300 group-hover:text-accent/15">
                      {step.n}
                    </span>
                    <h3 className="text-xl font-semibold tracking-tight mb-3">
                      {step.title}
                    </h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════ IMMERSIVE — Lusion style ═══════ */}
      <section
        ref={immersiveRef}
        className="relative py-44 sm:py-56 md:py-72 bg-foreground overflow-hidden"
      >
        {/* Pathway background */}
        <PathwayCanvas
          className="absolute inset-0 opacity-20 pointer-events-none"
          progress={1}
        />

        {/* Central glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-accent/8 blur-[180px]" />
        </div>

        <div className="container relative z-10 px-5 sm:px-6">
          <motion.div
            style={{ opacity: imOpacity, y: imY }}
            className="max-w-4xl mx-auto text-center"
          >
            <h2 className="text-[clamp(2.25rem,7vw,5.5rem)] font-black tracking-[-0.045em] leading-[0.9] text-background mb-8">
              Kelajagingiz —
              <br />
              <span className="text-accent">tasodif emas.</span>
            </h2>
            <p className="text-lg sm:text-xl text-background/40 max-w-md mx-auto font-light leading-relaxed">
              Har bir muvaffaqiyat rejadan boshlanadi.
              <br />
              EduPath — sizning raqamli ustoz va yo'l xaritangiz.
            </p>
          </motion.div>
        </div>
      </section>

      {/* ═══════ FINAL CTA ═══════ */}
      <section className="py-36 sm:py-44 md:py-56">
        <div className="container px-5 sm:px-6">
          <Reveal>
            <div className="max-w-2xl mx-auto text-center">
              <h2 className="text-headline mb-6">
                Bugun <span className="text-accent">boshlang.</span>
              </h2>
              <p className="text-lg text-muted-foreground mb-12 font-light max-w-sm mx-auto leading-relaxed">
                Strukturali o'quv yo'lingiz sizni kutmoqda. Bepul
                ro'yxatdan o'ting.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                  <Button
                    size="lg"
                    className="group w-full sm:w-auto text-base px-8 h-13"
                  >
                    Bepul boshlash
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </Button>
                </Link>
                <Link to="/explore/universities">
                  <Button
                    size="lg"
                    variant="outline"
                    className="w-full sm:w-auto text-base px-8 h-13"
                  >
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
