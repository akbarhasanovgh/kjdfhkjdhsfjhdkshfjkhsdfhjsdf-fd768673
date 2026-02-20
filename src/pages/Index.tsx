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

/* ─────────────────────────────────────────────
   Gemini + Apple Design Principles:
   1. Directional gradients — sharp leading edge, diffused tail
   2. Morphing shapes — circles as foundational form
   3. Intentional motion — every animation has purpose
   4. Soft containers — rounded, ethereal, warm
   5. "Thinking state" — inner activity conveys intelligence
   6. Spring physics — natural, weighted motion
   ───────────────────────────────────────────── */

const spring = { type: "spring" as const, stiffness: 120, damping: 20, mass: 0.8 };
const springGentle = { type: "spring" as const, stiffness: 80, damping: 24, mass: 1 };

// Gemini-style reveal: soft blur-up with scale
function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-60px" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 32, scale: 0.98, filter: "blur(8px)" }}
      animate={isInView ? { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" } : {}}
      transition={{ ...springGentle, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// Animated counter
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
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 4);
      setDisplay(Math.round(eased * target));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [isInView, target]);

  if (!numMatch) return <span>{value}</span>;
  return <span>{display}{suffix}</span>;
}

// Gemini-style gradient orb — directional energy with sharp leading edge + diffused tail
function GradientOrb({ 
  className, 
  colors, 
  duration = 18,
  morphing = false,
}: { 
  className: string; 
  colors: string;
  duration?: number;
  morphing?: boolean;
}) {
  return (
    <motion.div
      className={cn("absolute rounded-full", colors, className)}
      animate={morphing ? {
        // Gemini "thinking state" — morphing circle shape
        borderRadius: [
          "50% 50% 50% 50%",
          "40% 60% 60% 40%",
          "60% 40% 40% 60%",
          "45% 55% 55% 45%",
          "50% 50% 50% 50%",
        ],
        scale: [1, 1.05, 0.97, 1.03, 1],
        rotate: [0, 45, -20, 30, 0],
      } : {
        x: [0, 20, -15, 0],
        y: [0, -20, 10, 0],
        scale: [1, 1.06, 0.96, 1],
      }}
      transition={{
        duration,
        repeat: Infinity,
        ease: "easeInOut",
      }}
    />
  );
}

// Gemini sparkle icon — pulsing "alive" indicator
function SparkleIcon() {
  return (
    <motion.div
      className="relative"
      animate={{ 
        scale: [1, 1.2, 1],
      }}
      transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
    >
      <Sparkles className="w-4 h-4 text-accent" />
      <motion.div
        className="absolute inset-0 rounded-full"
        animate={{ 
          boxShadow: [
            "0 0 0 0 hsla(174, 72%, 46%, 0)",
            "0 0 12px 4px hsla(174, 72%, 46%, 0.3)",
            "0 0 0 0 hsla(174, 72%, 46%, 0)",
          ],
        }}
        transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
      />
    </motion.div>
  );
}

export default function Index() {
  const { user } = useAuth();
  const { texts: tx } = useTextMap("landing");

  // Hero scroll transforms
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const heroOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const heroScale = useTransform(scrollYProgress, [0, 1], [1, 0.92]);
  const heroBlur = useTransform(scrollYProgress, [0, 0.7], [0, 8]);

  const statsRef = useRef<HTMLDivElement>(null);
  const statsInView = useInView(statsRef, { once: true, margin: "-60px" });

  const features = [
    { icon: Target, title: tx.feature1_title || "Universitetni topish", description: tx.feature1_desc || "AI sizning profilingiz, ballaringiz va qiziqishlaringizga mos universitetlarni tanlaydi", gradient: "from-accent/10 to-accent/[0.02]" },
    { icon: GraduationCap, title: tx.feature2_title || "Testga tayyorgarlik", description: tx.feature2_desc || "SAT, IELTS va TOEFL bo'yicha mashq testlari va materiallar", gradient: "from-blue-brand/10 to-blue-brand/[0.02]" },
    { icon: Users, title: tx.feature3_title || "Faoliyat", description: tx.feature3_desc || "Darsdan tashqari faoliyat va g'oyalar to'plami", gradient: "from-coral/10 to-coral/[0.02]" },
    { icon: Brain, title: tx.feature4_title || "AI Ustoz", description: tx.feature4_desc || "Istalgan vaqtda shaxsiy maslahat beradigan sun'iy intellekt ustozingiz", gradient: "from-pink-brand/10 to-pink-brand/[0.02]" },
  ];

  const stats = [
    { value: "50+", label: "Universitetlar" },
    { value: "10K+", label: "Savollar" },
    { value: "AI", label: "Ustoz" },
    { value: "24/7", label: "Qo'llab-quvvatlash" },
  ];

  return (
    <Layout>
      {/* ═══════════════ HERO ═══════════════ */}
      <section ref={heroRef} className="relative min-h-[100dvh] flex items-center justify-center overflow-hidden">
        {/* Gemini-style gradient field — directional orbs with morphing "thinking" shapes */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          {/* Primary orb — sharp leading edge from top-left, diffuses outward */}
          <GradientOrb
            className="-top-[25%] -left-[15%] w-[55vw] h-[55vw]"
            colors="bg-gradient-radial from-accent/[0.12] via-accent/[0.04] to-transparent blur-[100px]"
            morphing
            duration={22}
          />
          {/* Secondary — cool blue energy from right */}
          <GradientOrb
            className="-top-[5%] -right-[12%] w-[45vw] h-[45vw]"
            colors="bg-gradient-radial from-blue-brand/[0.10] via-blue-brand/[0.03] to-transparent blur-[90px]"
            duration={26}
          />
          {/* Tertiary — warm accent at bottom */}
          <GradientOrb
            className="-bottom-[15%] left-[15%] w-[40vw] h-[40vw]"
            colors="bg-gradient-radial from-pink-brand/[0.08] via-pink-brand/[0.02] to-transparent blur-[80px]"
            morphing
            duration={20}
          />
          {/* Subtle center glow — Gemini "active state" */}
          <motion.div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[30vw] h-[30vw] rounded-full"
            style={{
              background: "radial-gradient(circle, hsla(174, 72%, 46%, 0.05) 0%, transparent 70%)",
            }}
            animate={{
              scale: [1, 1.15, 1],
              opacity: [0.5, 0.8, 0.5],
            }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>

        {/* Content */}
        <motion.div
          style={{
            opacity: heroOpacity,
            scale: heroScale,
            filter: heroBlur as unknown as MotionValue<string>,
          }}
          className="relative z-10 container px-4 sm:px-6 py-32 sm:py-40"
        >
          <div className="max-w-3xl mx-auto text-center">
            {/* Badge — Gemini-style pill with sparkle */}
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ ...spring, delay: 0.2 }}
              className="mb-8"
            >
              <div className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-foreground/[0.03] backdrop-blur-xl border border-foreground/[0.06] text-muted-foreground text-sm font-display font-medium">
                <SparkleIcon />
                <span>{tx.hero_badge || "AI bilan ishlaydigan platforma"}</span>
              </div>
            </motion.div>

            {/* Heading — staggered line reveal */}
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
                    hidden: { opacity: 0, y: 24, filter: "blur(10px)" },
                    visible: { opacity: 1, y: 0, filter: "blur(0px)", transition: springGentle },
                  }}
                >
                  {line.text}
                </motion.span>
              ))}
            </motion.h1>

            {/* Subtitle */}
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...springGentle, delay: 0.9 }}
              className="text-lg sm:text-xl text-muted-foreground mb-12 max-w-lg mx-auto leading-relaxed"
            >
              {tx.hero_subtitle || "Sun'iy intellekt yordamida o'qishga qabul jarayonini osonlashtiring"}
            </motion.p>

            {/* CTA buttons */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...springGentle, delay: 1.1 }}
              className="flex flex-col sm:flex-row gap-3 justify-center items-center"
            >
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <motion.div
                  whileHover={{ scale: 1.04, y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  transition={spring}
                >
                  <Button
                    size="lg"
                    className="h-13 px-9 rounded-full text-base font-display font-semibold shadow-lg shadow-primary/20"
                  >
                    {tx.hero_cta_primary || "Boshlash"}
                    <motion.span
                      className="inline-block ml-1.5"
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
                  transition={spring}
                >
                  <Button
                    variant="outline"
                    size="lg"
                    className="h-13 px-9 rounded-full text-base font-display font-medium bg-background/50 backdrop-blur-xl border-foreground/[0.08] hover:bg-background/70"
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
      <section className="relative z-20 -mt-16 pb-20 sm:pb-28" ref={statsRef}>
        <div className="container px-4 sm:px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            {stats.map((stat, i) => (
              <Reveal key={stat.label} delay={i * 0.08}>
                <motion.div
                  whileHover={{ y: -4, boxShadow: "0 16px 40px -10px hsla(174,72%,46%,0.12)" }}
                  transition={spring}
                  className="relative text-center p-6 sm:p-8 rounded-[1.25rem] bg-background/60 backdrop-blur-2xl border border-foreground/[0.05] shadow-sm overflow-hidden group"
                >
                  {/* Gemini-style inner glow on hover */}
                  <motion.div
                    className="absolute inset-0 rounded-[1.25rem] opacity-0 group-hover:opacity-100 transition-opacity duration-700"
                    style={{
                      background: "radial-gradient(circle at 50% 0%, hsla(174,72%,46%,0.06) 0%, transparent 60%)",
                    }}
                  />
                  <p className="relative text-3xl sm:text-4xl font-display font-bold text-gradient mb-1">
                    <AnimatedValue value={stat.value} isInView={statsInView} />
                  </p>
                  <p className="relative text-sm text-muted-foreground font-medium">{stat.label}</p>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════ FEATURES ═══════════════ */}
      <section className="section-padding">
        <div className="container px-4 sm:px-6">
          <Reveal className="text-center mb-16 sm:mb-20">
            <p className="text-overline text-accent mb-4">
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

          {/* Feature Grid — Gemini-style cards with directional gradient glow */}
          <div className="grid md:grid-cols-2 gap-4">
            {features.map((feature, i) => (
              <Reveal key={feature.title} delay={i * 0.1}>
                <motion.div
                  whileHover={{ y: -6, transition: spring }}
                  className="group h-full"
                >
                  <div className={cn(
                    "relative p-8 sm:p-10 h-full rounded-[1.5rem] overflow-hidden",
                    "bg-background/50 backdrop-blur-2xl",
                    "border border-foreground/[0.05]",
                    "hover:border-foreground/[0.1] transition-[border-color] duration-500"
                  )}>
                    {/* Directional gradient glow — Gemini style: sharp at icon, diffuses outward */}
                    <div className={cn(
                      "absolute -top-8 -left-8 w-32 h-32 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-700 blur-[40px]",
                      `bg-gradient-to-br ${feature.gradient}`
                    )} />

                    <motion.div
                      className="relative w-12 h-12 rounded-2xl flex items-center justify-center mb-6 bg-foreground/[0.04]"
                      whileHover={{ scale: 1.12, rotate: 5 }}
                      transition={spring}
                    >
                      <feature.icon className="w-5 h-5 text-foreground/70" />
                    </motion.div>
                    <h3 className="relative text-xl font-display font-semibold tracking-tight mb-3">{feature.title}</h3>
                    <p className="relative text-muted-foreground leading-relaxed">{feature.description}</p>
                  </div>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════ BENEFITS ═══════════════ */}
      <section className="section-padding relative overflow-hidden">
        {/* Gemini-style ambient field */}
        <GradientOrb
          className="top-1/3 left-1/2 -translate-x-1/2 w-[50vw] h-[50vw]"
          colors="bg-gradient-radial from-accent/[0.04] to-transparent blur-[100px]"
          duration={24}
        />

        <div className="container px-4 sm:px-6 relative">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
            <Reveal>
              <p className="text-overline text-accent mb-4">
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
                  whileTap={{ scale: 0.97 }}
                  transition={spring}
                  className="inline-block"
                >
                  <Button size="lg" className="h-13 px-9 rounded-full font-display font-semibold shadow-lg shadow-primary/20">
                    {tx.benefits_cta || "Boshlash"}
                    <ArrowRight className="w-4 h-4 ml-1.5" />
                  </Button>
                </motion.div>
              </Link>
            </Reveal>

            {/* Benefit Cards — soft rounded Gemini containers */}
            <div className="space-y-3">
              {[
                { icon: Zap, title: tx.benefit1_title || "Tezkor tavsiyalar", description: tx.benefit1_desc || "AI yordamida bir zumda shaxsiy tavsiyalar oling", gradient: "from-yellow-brand/10" },
                { icon: Shield, title: tx.benefit2_title || "Ma'lumot xavfsizligi", description: tx.benefit2_desc || "Sizning ma'lumotlaringiz har doim himoyalangan va shifrlangan", gradient: "from-blue-brand/10" },
                { icon: TrendingUp, title: tx.benefit3_title || "Natijalarni kuzatish", description: tx.benefit3_desc || "Batafsil statistika va bosqichlar orqali o'z yo'lingizni kuzating", gradient: "from-accent/10" },
              ].map((benefit, i) => (
                <Reveal key={benefit.title} delay={i * 0.12}>
                  <motion.div
                    whileHover={{ x: 6, boxShadow: "0 12px 32px -8px hsla(174,72%,46%,0.08)" }}
                    transition={spring}
                    className="group relative flex items-start gap-4 p-5 rounded-[1.25rem] bg-background/50 backdrop-blur-2xl border border-foreground/[0.05] hover:border-foreground/[0.08] transition-[border-color] duration-500 overflow-hidden"
                  >
                    {/* Directional glow from icon */}
                    <div className={cn(
                      "absolute -top-4 -left-4 w-20 h-20 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-700 blur-[30px]",
                      `bg-gradient-to-br ${benefit.gradient} to-transparent`
                    )} />
                    <motion.div
                      className="relative w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-foreground/[0.04]"
                      whileHover={{ scale: 1.12, rotate: -5 }}
                      transition={spring}
                    >
                      <benefit.icon className="w-5 h-5 text-foreground/70" />
                    </motion.div>
                    <div className="relative">
                      <h3 className="font-display font-semibold tracking-tight mb-1">{benefit.title}</h3>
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
        {/* Centered radial glow — Gemini "ready state" */}
        <motion.div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[35vw] h-[35vw] rounded-full"
          style={{
            background: "radial-gradient(circle, hsla(174,72%,46%,0.06) 0%, hsla(215,100%,55%,0.02) 50%, transparent 70%)",
          }}
          animate={{
            scale: [1, 1.1, 1],
            opacity: [0.6, 1, 0.6],
          }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
        />

        <div className="container px-4 sm:px-6 relative">
          <Reveal className="max-w-3xl mx-auto text-center">
            <motion.div
              whileHover={{ scale: 1.1 }}
              transition={spring}
              className="w-14 h-14 rounded-2xl bg-foreground/[0.04] backdrop-blur-sm flex items-center justify-center mx-auto mb-8"
            >
              <GraduationCap className="w-7 h-7 text-accent" />
            </motion.div>
            <h2 className="text-headline mb-6">
              {tx.cta_heading_line1 || "O'z universitetingizni"}
              <br />
              <span className="text-gradient">{tx.cta_heading_line2 || "topishga tayyormisiz?"}</span>
            </h2>
            <p className="text-lg text-muted-foreground mb-10 max-w-xl mx-auto leading-relaxed">
              {tx.cta_description || "Bugun EduPath bilan akademik muvaffaqiyat sari yo'l boshlang. Bepul ro'yxatdan o'ting."}
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <motion.div whileHover={{ scale: 1.04, y: -2 }} whileTap={{ scale: 0.97 }} transition={spring}>
                  <Button size="lg" className="h-13 px-9 rounded-full font-display font-semibold shadow-lg shadow-primary/20">
                    {tx.cta_primary || "Boshlash"}
                    <ArrowRight className="w-4 h-4 ml-1.5" />
                  </Button>
                </motion.div>
              </Link>
              <Link to="/pricing">
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} transition={spring}>
                  <Button size="lg" variant="outline" className="h-13 px-9 rounded-full font-display font-medium bg-background/50 backdrop-blur-xl border-foreground/[0.08]">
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
