import { Link } from "react-router-dom";
import { motion, useScroll, useTransform, useInView, useMotionValue, useSpring, MotionValue } from "framer-motion";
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

/* ─────────────────────────────────────────────
   Apple Animation Principles:
   1. Spring physics — natural, weighty motion
   2. Scroll-linked transforms — parallax, scale, opacity
   3. Stagger with deceleration — items arrive, then settle
   4. Purposeful delay — content appears when user is ready
   5. Micro-interactions — subtle feedback on hover/tap
   6. Reduced motion respect
   ───────────────────────────────────────────── */

// Apple-style spring config: slightly underdamped for a "settle" feel
const appleSpring = { type: "spring" as const, stiffness: 120, damping: 20, mass: 0.8 };
const appleSlow   = { type: "spring" as const, stiffness: 80,  damping: 24, mass: 1 };

// Scroll-reveal wrapper (Apple "rise into place" pattern)
function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 40, filter: "blur(6px)" }}
      animate={isInView ? { opacity: 1, y: 0, filter: "blur(0px)" } : {}}
      transition={{ ...appleSlow, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// Animated counter for stats (Apple "count up" effect)
function AnimatedValue({ value, isInView }: { value: string; isInView: boolean }) {
  const numMatch = value.match(/^(\d+)/);
  const suffix = value.replace(/^\d+/, "");
  const [display, setDisplay] = useState(0);
  const target = numMatch ? parseInt(numMatch[1]) : 0;

  useEffect(() => {
    if (!isInView || !numMatch) return;
    let frame: number;
    const duration = 1200;
    const start = performance.now();
    const animate = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      // Apple ease-out deceleration curve
      const eased = 1 - Math.pow(1 - progress, 4);
      setDisplay(Math.round(eased * target));
      if (progress < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [isInView, target]);

  if (!numMatch) return <span>{value}</span>;
  return <span>{display}{suffix}</span>;
}

// Floating ambient orb with slow drift
function AmbientOrb({ className }: { className: string }) {
  return (
    <motion.div
      className={className}
      animate={{
        x: [0, 30, -20, 0],
        y: [0, -25, 15, 0],
        scale: [1, 1.08, 0.95, 1],
      }}
      transition={{
        duration: 20,
        repeat: Infinity,
        ease: "easeInOut",
      }}
    />
  );
}

export default function Index() {
  const { user } = useAuth();
  const { texts: tx } = useTextMap("landing");

  // ── Hero scroll transforms (parallax + fade + scale) ──
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const heroOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const heroScale  = useTransform(scrollYProgress, [0, 1], [1, 0.92]);
  const heroBlur   = useTransform(scrollYProgress, [0, 0.7], [0, 8]);

  // Stats in-view
  const statsRef = useRef<HTMLDivElement>(null);
  const statsInView = useInView(statsRef, { once: true, margin: "-60px" });

  const features = [
    { icon: Target, title: tx.feature1_title || "Universitetni topish", description: tx.feature1_desc || "AI sizning profilingiz, ballaringiz va qiziqishlaringizga mos universitetlarni tanlaydi", iconColor: "text-accent" },
    { icon: GraduationCap, title: tx.feature2_title || "Testga tayyorgarlik", description: tx.feature2_desc || "SAT, IELTS va TOEFL bo'yicha mashq testlari va materiallar", iconColor: "text-blue-brand" },
    { icon: Users, title: tx.feature3_title || "Faoliyat", description: tx.feature3_desc || "Darsdan tashqari faoliyat va g'oyalar to'plami", iconColor: "text-coral" },
    { icon: Brain, title: tx.feature4_title || "AI Ustoz", description: tx.feature4_desc || "Istalgan vaqtda shaxsiy maslahat beradigan sun'iy intellekt ustozingiz", iconColor: "text-pink-brand" },
  ];

  const stats = [
    { value: "50+",  label: "Universitetlar" },
    { value: "10K+", label: "Savollar" },
    { value: "AI",   label: "Ustoz" },
    { value: "24/7",  label: "Qo'llab-quvvatlash" },
  ];

  return (
    <Layout>
      {/* ═══════════════ HERO ═══════════════ */}
      <section ref={heroRef} className="relative min-h-[100dvh] flex items-center justify-center overflow-hidden">
        {/* Animated ambient gradient orbs */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          <AmbientOrb className="absolute -top-[30%] -left-[10%] w-[60vw] h-[60vw] rounded-full bg-accent/[0.07] blur-[120px]" />
          <AmbientOrb className="absolute -top-[10%] -right-[15%] w-[50vw] h-[50vw] rounded-full bg-blue-brand/[0.06] blur-[120px]" />
          <AmbientOrb className="absolute -bottom-[20%] left-[20%] w-[50vw] h-[50vw] rounded-full bg-pink-brand/[0.05] blur-[120px]" />
        </div>

        {/* Content with scroll-linked parallax */}
        <motion.div
          style={{
            opacity: heroOpacity,
            scale: heroScale,
            filter: heroBlur as unknown as MotionValue<string>,
          }}
          className="relative z-10 container px-4 sm:px-6 py-32 sm:py-40"
        >
          <div className="max-w-3xl mx-auto text-center">
            {/* Badge — enters with spring bounce */}
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ ...appleSpring, delay: 0.2 }}
              className="mb-8"
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-foreground/[0.04] backdrop-blur-md border border-foreground/[0.06] text-muted-foreground text-sm font-medium">
                <motion.div
                  animate={{ rotate: [0, 10, -10, 0] }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeInOut", repeatDelay: 3 }}
                >
                  <Sparkles className="w-3.5 h-3.5 text-accent" />
                </motion.div>
                <span>{tx.hero_badge || "AI bilan ishlaydigan platforma"}</span>
              </div>
            </motion.div>

            {/* Heading — staggered word reveal with blur-up */}
            <motion.h1
              className="text-display mb-6"
              initial="hidden"
              animate="visible"
              variants={{
                hidden: {},
                visible: { transition: { staggerChildren: 0.12, delayChildren: 0.4 } },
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
                    hidden: { opacity: 0, y: 30, filter: "blur(8px)" },
                    visible: { opacity: 1, y: 0, filter: "blur(0px)", transition: appleSlow },
                  }}
                >
                  {line.text}
                </motion.span>
              ))}
            </motion.h1>

            {/* Subtitle */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...appleSlow, delay: 0.9 }}
              className="text-lg sm:text-xl text-muted-foreground mb-10 max-w-lg mx-auto leading-relaxed"
            >
              {tx.hero_subtitle || "Sun'iy intellekt yordamida o'qishga qabul jarayonini osonlashtiring"}
            </motion.p>

            {/* CTA buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...appleSlow, delay: 1.1 }}
              className="flex flex-col sm:flex-row gap-3 justify-center items-center"
            >
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <motion.div
                  whileHover={{ scale: 1.04, y: -2 }}
                  whileTap={{ scale: 0.96 }}
                  transition={appleSpring}
                >
                  <Button
                    size="lg"
                    className="h-12 px-8 rounded-full text-base font-semibold shadow-lg shadow-primary/20"
                  >
                    {tx.hero_cta_primary || "Boshlash"}
                    <motion.span
                      className="inline-block ml-1"
                      animate={{ x: [0, 4, 0] }}
                      transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut", repeatDelay: 2 }}
                    >
                      <ArrowRight className="w-4 h-4" />
                    </motion.span>
                  </Button>
                </motion.div>
              </Link>
              <Link to="/explore">
                <motion.div
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  transition={appleSpring}
                >
                  <Button
                    variant="outline"
                    size="lg"
                    className="h-12 px-8 rounded-full text-base font-medium bg-background/60 backdrop-blur-sm border-foreground/[0.08] hover:bg-background/80"
                  >
                    {tx.hero_cta_secondary || "Tadqiq qilish"}
                  </Button>
                </motion.div>
              </Link>
            </motion.div>
          </div>
        </motion.div>
      </section>

      {/* ═══════════════ STATS ═══════════════ */}
      <section className="relative z-20 -mt-20 pb-20 sm:pb-28" ref={statsRef}>
        <div className="container px-4 sm:px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            {stats.map((stat, i) => (
              <Reveal key={stat.label} delay={i * 0.08}>
                <motion.div
                  whileHover={{ y: -4, boxShadow: "0 12px 32px -8px hsla(0,0%,0%,0.1)" }}
                  transition={appleSpring}
                  className="text-center p-6 sm:p-8 rounded-2xl bg-background/60 backdrop-blur-xl border border-foreground/[0.06] shadow-sm"
                >
                  <p className="text-3xl sm:text-4xl font-bold text-gradient mb-1">
                    <AnimatedValue value={stat.value} isInView={statsInView} />
                  </p>
                  <p className="text-sm text-muted-foreground font-medium">{stat.label}</p>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════ FEATURES ═══════════════ */}
      <section className="section-padding">
        <div className="container px-4 sm:px-6">
          {/* Section Header */}
          <Reveal className="text-center mb-16 sm:mb-20">
            <p className="text-sm font-semibold uppercase tracking-widest text-accent mb-4">
              {tx.features_label || "Imkoniyatlar"}
            </p>
            <h2 className="text-headline mb-6">
              {tx.features_heading_line1 || "Muvaffaqiyat uchun"}
              <br />
              <span className="text-gradient">{tx.features_heading_line3 || "kerak bo'lgan hamma narsa"}</span>
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto text-lg leading-relaxed">
              {tx.features_description || "Universitetga qabul jarayonining har bir bosqichida sizga yo'ldosh bo'ladigan vositalar."}
            </p>
          </Reveal>

          {/* Feature Grid with staggered reveal */}
          <div className="grid md:grid-cols-2 gap-4">
            {features.map((feature, i) => (
              <Reveal key={feature.title} delay={i * 0.1}>
                <motion.div
                  whileHover={{ y: -6, transition: appleSpring }}
                  className="group h-full"
                >
                  <div className={cn(
                    "p-8 sm:p-10 h-full rounded-3xl",
                    "bg-background/50 backdrop-blur-xl",
                    "border border-foreground/[0.06]",
                    "hover:shadow-lg hover:border-foreground/[0.1] transition-[box-shadow,border-color] duration-500"
                  )}>
                    <motion.div
                      className={cn(
                        "w-11 h-11 rounded-2xl flex items-center justify-center mb-6",
                        "bg-foreground/[0.04]",
                        feature.iconColor,
                      )}
                      whileHover={{ scale: 1.15, rotate: 5 }}
                      transition={appleSpring}
                    >
                      <feature.icon className="w-5 h-5" />
                    </motion.div>
                    <h3 className="text-xl font-semibold tracking-tight mb-3">{feature.title}</h3>
                    <p className="text-muted-foreground leading-relaxed">{feature.description}</p>
                  </div>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════ BENEFITS ═══════════════ */}
      <section className="section-padding relative overflow-hidden">
        <AmbientOrb className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[50vw] h-[50vw] rounded-full bg-accent/[0.03] blur-[100px]" />

        <div className="container px-4 sm:px-6 relative">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
            {/* Left Content */}
            <Reveal>
              <p className="text-sm font-semibold uppercase tracking-widest text-accent mb-4">
                {tx.benefits_label || "Nega EduPath"}
              </p>
              <h2 className="text-headline mb-6">
                {tx.benefits_heading_line1 || "Maqsadga intiluvchi"}
                <br />
                <span className="text-gradient">{tx.benefits_heading_line2 || "o'quvchilar uchun"}</span>
              </h2>
              <p className="text-lg text-muted-foreground mb-10 leading-relaxed max-w-md">
                {tx.benefits_description || "Murakkab qabul jarayonini oddiy va tushunarli qiladigan, sizga moslashgan platforma."}
              </p>
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <motion.div
                  whileHover={{ scale: 1.04, y: -2 }}
                  whileTap={{ scale: 0.96 }}
                  transition={appleSpring}
                  className="inline-block"
                >
                  <Button size="lg" className="h-12 px-8 rounded-full font-semibold shadow-lg shadow-primary/20">
                    {tx.benefits_cta || "Boshlash"}
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                </motion.div>
              </Link>
            </Reveal>

            {/* Right - Benefit Cards */}
            <div className="space-y-3">
              {[
                { icon: Zap, title: tx.benefit1_title || "Tezkor tavsiyalar", description: tx.benefit1_desc || "AI yordamida bir zumda shaxsiy tavsiyalar oling", iconColor: "text-yellow-brand" },
                { icon: Shield, title: tx.benefit2_title || "Ma'lumot xavfsizligi", description: tx.benefit2_desc || "Sizning ma'lumotlaringiz har doim himoyalangan va shifrlangan", iconColor: "text-blue-brand" },
                { icon: TrendingUp, title: tx.benefit3_title || "Natijalarni kuzatish", description: tx.benefit3_desc || "Batafsil statistika va bosqichlar orqali o'z yo'lingizni kuzating", iconColor: "text-accent" },
              ].map((benefit, i) => (
                <Reveal key={benefit.title} delay={i * 0.12}>
                  <motion.div
                    whileHover={{ x: 6, boxShadow: "0 8px 24px -6px hsla(0,0%,0%,0.08)" }}
                    transition={appleSpring}
                    className="flex items-start gap-4 p-5 rounded-2xl bg-background/50 backdrop-blur-xl border border-foreground/[0.06] hover:border-foreground/[0.1] transition-[border-color] duration-500"
                  >
                    <motion.div
                      className={cn("w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-foreground/[0.04]", benefit.iconColor)}
                      whileHover={{ scale: 1.15, rotate: -5 }}
                      transition={appleSpring}
                    >
                      <benefit.icon className="w-5 h-5" />
                    </motion.div>
                    <div>
                      <h3 className="font-semibold tracking-tight mb-1">{benefit.title}</h3>
                      <p className="text-muted-foreground text-sm leading-relaxed">{benefit.description}</p>
                    </div>
                  </motion.div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════ FINAL CTA ═══════════════ */}
      <section className="section-padding relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden">
          <AmbientOrb className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[40vw] h-[40vw] rounded-full bg-accent/[0.04] blur-[100px]" />
          <AmbientOrb className="absolute top-1/3 right-1/4 w-[30vw] h-[30vw] rounded-full bg-blue-brand/[0.03] blur-[80px]" />
        </div>

        <div className="container px-4 sm:px-6 relative">
          <Reveal className="max-w-3xl mx-auto text-center">
            <motion.div
              whileHover={{ scale: 1.08, rotate: 3 }}
              transition={appleSpring}
              className="w-14 h-14 rounded-2xl bg-foreground/[0.04] backdrop-blur-sm flex items-center justify-center mx-auto mb-8"
            >
              <GraduationCap className="w-7 h-7 text-accent" />
            </motion.div>
            <h2 className="text-headline mb-6">
              {tx.cta_heading_line1 || "O'z universitetingizni"}
              <br />
              <span className="text-gradient">{tx.cta_heading_line2 || "topishga tayyormisiz?"}</span>
            </h2>
            <p className="text-lg text-muted-foreground mb-10 max-w-xl mx-auto">
              {tx.cta_description || "Bugun EduPath bilan akademik muvaffaqiyat sari yo'l boshlang. Bepul ro'yxatdan o'ting."}
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <motion.div whileHover={{ scale: 1.04, y: -2 }} whileTap={{ scale: 0.96 }} transition={appleSpring}>
                  <Button size="lg" className="h-12 px-8 rounded-full font-semibold shadow-lg shadow-primary/20">
                    {tx.cta_primary || "Boshlash"}
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                </motion.div>
              </Link>
              <Link to="/pricing">
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} transition={appleSpring}>
                  <Button size="lg" variant="outline" className="h-12 px-8 rounded-full font-medium bg-background/60 backdrop-blur-sm border-foreground/[0.08]">
                    {tx.cta_secondary || "Obuna rejalarini ko'rish"}
                  </Button>
                </motion.div>
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </Layout>
  );
}
