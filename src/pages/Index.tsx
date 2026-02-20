import { Link } from "react-router-dom";
import { motion, useScroll, useTransform, useInView, MotionValue } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Layout } from "@/components/Layout";
import { useAuth } from "@/lib/auth";
import { useTextMap } from "@/hooks/usePlatformTexts";
import {
  ArrowRight,
  GraduationCap,
  Target,
  Users,
  Brain,
  Zap,
  Shield,
  TrendingUp,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useRef, useEffect, useState, ReactNode } from "react";

/* ─── Motion config ─── */
const spring = { type: "spring" as const, stiffness: 120, damping: 22, mass: 0.8 };
const slow = { type: "spring" as const, stiffness: 70, damping: 26, mass: 1 };

function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-50px" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 28, filter: "blur(6px)" }}
      animate={inView ? { opacity: 1, y: 0, filter: "blur(0px)" } : {}}
      transition={{ ...slow, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function AnimatedValue({ value, inView }: { value: string; inView: boolean }) {
  const numMatch = value.match(/^(\d+)/);
  const suffix = value.replace(/^\d+/, "");
  const [display, setDisplay] = useState(0);
  const target = numMatch ? parseInt(numMatch[1]) : 0;
  useEffect(() => {
    if (!inView || !numMatch) return;
    let frame: number;
    const dur = 1200, start = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - start) / dur, 1);
      setDisplay(Math.round((1 - Math.pow(1 - p, 4)) * target));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView, target]);
  if (!numMatch) return <span>{value}</span>;
  return <span>{display}{suffix}</span>;
}

function GradientOrb({ className, morphing = false, duration = 20 }: { className: string; morphing?: boolean; duration?: number }) {
  return (
    <motion.div
      className={cn("absolute rounded-full pointer-events-none", className)}
      animate={morphing ? {
        borderRadius: ["50%", "40% 60% 60% 40%", "60% 40% 40% 60%", "50%"],
        scale: [1, 1.06, 0.96, 1],
        rotate: [0, 40, -25, 0],
      } : {
        x: [0, 18, -12, 0],
        y: [0, -16, 10, 0],
        scale: [1, 1.04, 0.97, 1],
      }}
      transition={{ duration, repeat: Infinity, ease: "easeInOut" }}
    />
  );
}

export default function Index() {
  const { user } = useAuth();
  const { texts: tx } = useTextMap("landing");

  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const heroOpacity = useTransform(scrollYProgress, [0, 0.6], [1, 0]);
  const heroScale = useTransform(scrollYProgress, [0, 0.8], [1, 0.94]);

  const statsRef = useRef<HTMLDivElement>(null);
  const statsInView = useInView(statsRef, { once: true, margin: "-40px" });

  const features = [
    { icon: Target, title: tx.feature1_title || "Universitetni topish", desc: tx.feature1_desc || "AI sizning profilingiz, ballaringiz va qiziqishlaringizga mos universitetlarni tanlaydi", span: "md:col-span-2 md:row-span-2" },
    { icon: GraduationCap, title: tx.feature2_title || "Testga tayyorgarlik", desc: tx.feature2_desc || "SAT, IELTS va TOEFL bo'yicha mashq testlari va materiallar", span: "" },
    { icon: Users, title: tx.feature3_title || "Faoliyat", desc: tx.feature3_desc || "Darsdan tashqari faoliyat va g'oyalar to'plami", span: "" },
    { icon: Brain, title: tx.feature4_title || "AI Ustoz", desc: tx.feature4_desc || "Istalgan vaqtda shaxsiy maslahat beradigan sun'iy intellekt ustozingiz", span: "md:col-span-2" },
  ];

  const stats = [
    { value: "50+", label: "Universitetlar" },
    { value: "10K+", label: "Savollar" },
    { value: "AI", label: "Ustoz" },
    { value: "24/7", label: "Qo'llab-quvvatlash" },
  ];

  const benefits = [
    { icon: Zap, title: tx.benefit1_title || "Tezkor tavsiyalar", desc: tx.benefit1_desc || "AI yordamida bir zumda shaxsiy tavsiyalar oling" },
    { icon: Shield, title: tx.benefit2_title || "Ma'lumot xavfsizligi", desc: tx.benefit2_desc || "Sizning ma'lumotlaringiz har doim himoyalangan va shifrlangan" },
    { icon: TrendingUp, title: tx.benefit3_title || "Natijalarni kuzatish", desc: tx.benefit3_desc || "Batafsil statistika va bosqichlar orqali o'z yo'lingizni kuzating" },
  ];

  return (
    <Layout>
      {/* ══════ HERO — Asymmetric two-column ══════ */}
      <section ref={heroRef} className="relative min-h-[100dvh] flex items-center overflow-hidden">
        {/* Ambient gradient field */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          <GradientOrb className="-top-[20%] -left-[10%] w-[50vw] h-[50vw] bg-accent/[0.08] blur-[100px]" morphing duration={22} />
          <GradientOrb className="top-[10%] -right-[8%] w-[40vw] h-[40vw] bg-blue-brand/[0.07] blur-[90px]" duration={26} />
          <GradientOrb className="-bottom-[10%] left-[30%] w-[35vw] h-[35vw] bg-pink-brand/[0.06] blur-[80px]" morphing duration={18} />
        </div>

        <motion.div
          style={{ opacity: heroOpacity, scale: heroScale }}
          className="relative z-10 container px-4 sm:px-6 py-24 sm:py-32"
        >
          {/* Two-column asymmetric: content left, visual accent right */}
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center min-h-[60vh]">
            {/* Left — 7 cols: main content */}
            <div className="lg:col-span-7 space-y-8">
              {/* Badge */}
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ ...spring, delay: 0.15 }}
              >
                <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-foreground/[0.03] backdrop-blur-xl border border-foreground/[0.06] text-muted-foreground text-sm font-display font-medium">
                  <motion.div
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-accent" />
                  </motion.div>
                  <span>{tx.hero_badge || "AI bilan ishlaydigan platforma"}</span>
                </div>
              </motion.div>

              {/* Heading — left-aligned, editorial */}
              <motion.h1
                className="text-display"
                initial="hidden"
                animate="visible"
                variants={{
                  hidden: {},
                  visible: { transition: { staggerChildren: 0.1, delayChildren: 0.3 } },
                }}
              >
                {[
                  { text: tx.hero_line1 || "Orzuingizdagi", gradient: false },
                  { text: tx.hero_line2 || "universitetga", gradient: true },
                  { text: tx.hero_line3 || "yo'l oching", gradient: false },
                ].map((line, i) => (
                  <motion.span
                    key={i}
                    className={cn("block", line.gradient && "text-gradient")}
                    variants={{
                      hidden: { opacity: 0, x: -30, filter: "blur(8px)" },
                      visible: { opacity: 1, x: 0, filter: "blur(0px)", transition: slow },
                    }}
                  >
                    {line.text}
                  </motion.span>
                ))}
              </motion.h1>

              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ ...slow, delay: 0.7 }}
                className="text-lg sm:text-xl text-muted-foreground max-w-md leading-relaxed"
              >
                {tx.hero_subtitle || "Sun'iy intellekt yordamida o'qishga qabul jarayonini osonlashtiring"}
              </motion.p>

              {/* CTA row */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...slow, delay: 0.9 }}
                className="flex flex-wrap gap-3"
              >
                <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                  <motion.div whileHover={{ scale: 1.04, y: -2 }} whileTap={{ scale: 0.97 }} transition={spring}>
                    <Button size="lg" className="h-12 px-8 rounded-full text-base font-display font-semibold shadow-lg shadow-primary/20">
                      {tx.hero_cta_primary || "Boshlash"}
                      <motion.span className="inline-block ml-1.5" animate={{ x: [0, 4, 0] }} transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut", repeatDelay: 2 }}>
                        <ArrowRight className="w-4 h-4" />
                      </motion.span>
                    </Button>
                  </motion.div>
                </Link>
                <Link to="/explore">
                  <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} transition={spring}>
                    <Button variant="outline" size="lg" className="h-12 px-8 rounded-full text-base font-display font-medium bg-background/50 backdrop-blur-xl border-foreground/[0.08]">
                      {tx.hero_cta_secondary || "Tadqiq qilish"}
                    </Button>
                  </motion.div>
                </Link>
              </motion.div>
            </div>

            {/* Right — 5 cols: Stats stacked vertically as accent column */}
            <div className="lg:col-span-5" ref={statsRef}>
              <motion.div
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ ...slow, delay: 0.5 }}
                className="grid grid-cols-2 gap-3"
              >
                {stats.map((stat, i) => (
                  <motion.div
                    key={stat.label}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ ...slow, delay: 0.6 + i * 0.1 }}
                    whileHover={{ y: -4, boxShadow: "0 16px 40px -10px hsla(174,72%,46%,0.1)" }}
                    className={cn(
                      "relative p-6 rounded-[1.25rem] bg-background/50 backdrop-blur-2xl border border-foreground/[0.05] overflow-hidden group",
                      i === 0 && "col-span-2",
                    )}
                  >
                    <motion.div
                      className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700"
                      style={{ background: "radial-gradient(circle at 30% 30%, hsla(174,72%,46%,0.06) 0%, transparent 60%)" }}
                    />
                    <p className={cn(
                      "relative font-display font-bold text-gradient",
                      i === 0 ? "text-5xl sm:text-6xl mb-2" : "text-3xl mb-1"
                    )}>
                      <AnimatedValue value={stat.value} inView={statsInView} />
                    </p>
                    <p className="relative text-sm text-muted-foreground font-medium">{stat.label}</p>
                  </motion.div>
                ))}
              </motion.div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ══════ FEATURES — Bento grid ══════ */}
      <section className="section-padding">
        <div className="container px-4 sm:px-6">
          {/* Header — left-aligned, not centered */}
          <Reveal className="mb-12 sm:mb-16 max-w-2xl">
            <p className="text-overline text-accent mb-3">
              {tx.features_label || "Imkoniyatlar"}
            </p>
            <h2 className="text-headline">
              {tx.features_heading_line1 || "Muvaffaqiyat uchun"}{" "}
              <span className="text-gradient">{tx.features_heading_line3 || "kerak bo'lgan hamma narsa"}</span>
            </h2>
          </Reveal>

          {/* Bento grid — asymmetric card sizes */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 sm:gap-4">
            {features.map((f, i) => (
              <Reveal key={f.title} delay={i * 0.08} className={f.span}>
                <motion.div
                  whileHover={{ y: -4, transition: spring }}
                  className="group h-full"
                >
                  <div className={cn(
                    "relative h-full rounded-[1.5rem] overflow-hidden",
                    "bg-background/50 backdrop-blur-2xl",
                    "border border-foreground/[0.05]",
                    "hover:border-foreground/[0.08] transition-[border-color] duration-500",
                    f.span.includes("row-span-2") ? "p-8 sm:p-10 flex flex-col justify-between" : "p-6 sm:p-8",
                  )}>
                    {/* Directional glow */}
                    <div className="absolute -top-6 -left-6 w-28 h-28 rounded-full bg-accent/[0.06] blur-[40px] opacity-0 group-hover:opacity-100 transition-opacity duration-700" />

                    <div>
                      <motion.div
                        className="w-11 h-11 rounded-2xl flex items-center justify-center mb-5 bg-foreground/[0.04]"
                        whileHover={{ scale: 1.12, rotate: 5 }}
                        transition={spring}
                      >
                        <f.icon className="w-5 h-5 text-foreground/60" />
                      </motion.div>
                      <h3 className="text-lg sm:text-xl font-display font-semibold tracking-tight mb-2">{f.title}</h3>
                      <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">{f.desc}</p>
                    </div>

                    {/* Large card gets a subtle accent line */}
                    {f.span.includes("row-span-2") && (
                      <div className="mt-8 pt-6 border-t border-foreground/[0.05]">
                        <p className="text-xs text-muted-foreground/60 font-display font-medium uppercase tracking-widest">AI-powered</p>
                      </div>
                    )}
                  </div>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ══════ BENEFITS — 3-column grid ══════ */}
      <section className="section-padding relative overflow-hidden">
        <GradientOrb className="top-0 right-0 w-[40vw] h-[40vw] bg-accent/[0.04] blur-[100px]" duration={24} />

        <div className="container px-4 sm:px-6 relative">
          {/* Section header — right-aligned for asymmetry */}
          <Reveal className="mb-12 sm:mb-16 ml-auto max-w-2xl text-right">
            <p className="text-overline text-accent mb-3">
              {tx.benefits_label || "Nega EduPath"}
            </p>
            <h2 className="text-headline">
              {tx.benefits_heading_line1 || "Maqsadga intiluvchi"}{" "}
              <span className="text-gradient">{tx.benefits_heading_line2 || "o'quvchilar uchun"}</span>
            </h2>
            <p className="text-muted-foreground mt-4 text-lg leading-relaxed">
              {tx.benefits_description || "Murakkab qabul jarayonini oddiy va tushunarli qiladigan, sizga moslashgan platforma."}
            </p>
          </Reveal>

          {/* 3-column benefit cards */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {benefits.map((b, i) => (
              <Reveal key={b.title} delay={i * 0.1}>
                <motion.div
                  whileHover={{ y: -6, boxShadow: "0 16px 48px -12px hsla(174,72%,46%,0.1)" }}
                  transition={spring}
                  className="group relative p-7 sm:p-8 rounded-[1.5rem] bg-background/50 backdrop-blur-2xl border border-foreground/[0.05] hover:border-foreground/[0.08] transition-[border-color] duration-500 overflow-hidden h-full"
                >
                  {/* Glow */}
                  <div className="absolute -top-4 -right-4 w-24 h-24 rounded-full bg-accent/[0.05] blur-[35px] opacity-0 group-hover:opacity-100 transition-opacity duration-700" />

                  <motion.div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center mb-6 bg-foreground/[0.04]"
                    whileHover={{ scale: 1.1, rotate: -5 }}
                    transition={spring}
                  >
                    <b.icon className="w-5 h-5 text-foreground/60" />
                  </motion.div>
                  <h3 className="font-display font-semibold text-lg tracking-tight mb-2">{b.title}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">{b.desc}</p>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ══════ FINAL CTA — Full-width asymmetric ══════ */}
      <section className="section-padding relative overflow-hidden">
        <motion.div
          className="absolute top-1/2 left-1/3 -translate-x-1/2 -translate-y-1/2 w-[30vw] h-[30vw] rounded-full"
          style={{ background: "radial-gradient(circle, hsla(174,72%,46%,0.06) 0%, transparent 65%)" }}
          animate={{ scale: [1, 1.12, 1], opacity: [0.5, 0.9, 0.5] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
        />

        <div className="container px-4 sm:px-6 relative">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left — icon + heading */}
            <Reveal className="lg:col-span-7">
              <div className="flex items-start gap-5 mb-6">
                <motion.div
                  whileHover={{ scale: 1.1 }}
                  transition={spring}
                  className="w-14 h-14 rounded-2xl bg-foreground/[0.04] flex items-center justify-center shrink-0"
                >
                  <GraduationCap className="w-7 h-7 text-accent" />
                </motion.div>
                <h2 className="text-headline">
                  {tx.cta_heading_line1 || "O'z universitetingizni"}{" "}
                  <span className="text-gradient">{tx.cta_heading_line2 || "topishga tayyormisiz?"}</span>
                </h2>
              </div>
              <p className="text-lg text-muted-foreground max-w-lg leading-relaxed">
                {tx.cta_description || "Bugun EduPath bilan akademik muvaffaqiyat sari yo'l boshlang. Bepul ro'yxatdan o'ting."}
              </p>
            </Reveal>

            {/* Right — CTA buttons stacked */}
            <Reveal className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col gap-3" delay={0.15}>
              <Link to={user ? "/dashboard" : "/auth?mode=signup"} className="w-full sm:w-auto">
                <motion.div whileHover={{ scale: 1.03, y: -2 }} whileTap={{ scale: 0.97 }} transition={spring}>
                  <Button size="lg" className="w-full sm:w-auto h-13 px-9 rounded-full font-display font-semibold shadow-lg shadow-primary/20">
                    {tx.cta_primary || "Boshlash"}
                    <ArrowRight className="w-4 h-4 ml-1.5" />
                  </Button>
                </motion.div>
              </Link>
              <Link to="/pricing" className="w-full sm:w-auto">
                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} transition={spring}>
                  <Button size="lg" variant="outline" className="w-full sm:w-auto h-13 px-9 rounded-full font-display font-medium bg-background/50 backdrop-blur-xl border-foreground/[0.08]">
                    {tx.cta_secondary || "Obuna rejalarini ko'rish"}
                  </Button>
                </motion.div>
              </Link>
            </Reveal>
          </div>
        </div>
      </section>
    </Layout>
  );
}
