import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion, useMotionValue, useTransform, useSpring } from "framer-motion";
import { Button } from "@/components/ui/button";
import edupathLogo from "@/assets/edupath-logo.png";
import { Layout } from "@/components/Layout";
import { ProductDemo } from "@/components/landing/ProductDemo";
import { InteractiveHeroBackground } from "@/components/landing/InteractiveHeroBackground";
import { useAuth } from "@/lib/auth";
import { useTextMap } from "@/hooks/usePlatformTexts";
import { 
  ArrowRight, 
  GraduationCap, 
  Target, 
  Users, 
  Sparkles,
  Brain,
  BookOpen,
  Globe,
  Zap,
  Shield,
  TrendingUp,
  ArrowUpRight
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useRef, useState } from "react";

// Geometric decoration components
const CircleShape = ({ className, color = "bg-coral" }: { className?: string; color?: string }) => (
  <div className={cn("rounded-full", color, className)} />
);

const RectShape = ({ className, color = "bg-blue-brand" }: { className?: string; color?: string }) => (
  <div className={cn(color, className)} />
);

const fadeInUp = {
  initial: { opacity: 0, y: 50 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] }
};

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.1
    }
  }
};

export default function Index() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { texts: tx } = useTextMap("landing");

  // 3D tilt for hero content
  const heroRef = useRef<HTMLDivElement>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const rotateX = useSpring(useTransform(mouseY, [-300, 300], [3, -3]), { stiffness: 150, damping: 20 });
  const rotateY = useSpring(useTransform(mouseX, [-300, 300], [-3, 3]), { stiffness: 150, damping: 20 });

  const handleHeroMouse = (e: React.MouseEvent) => {
    const rect = heroRef.current?.getBoundingClientRect();
    if (!rect) return;
    mouseX.set(e.clientX - rect.left - rect.width / 2);
    mouseY.set(e.clientY - rect.top - rect.height / 2);
  };

  const handleHeroLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  // Magnetic button
  const [btnOffset, setBtnOffset] = useState({ x: 0, y: 0 });
  const btnRef = useRef<HTMLDivElement>(null);
  const handleBtnMouse = (e: React.MouseEvent) => {
    const rect = btnRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = (e.clientX - rect.left - rect.width / 2) * 0.3;
    const y = (e.clientY - rect.top - rect.height / 2) * 0.3;
    setBtnOffset({ x, y });
  };

  const features = [
    { 
      icon: Target, 
      title: tx.feature1_title || "Universitetni topish", 
      description: tx.feature1_desc || "AI sizning profilingiz, ballaringiz va qiziqishlaringizga mos universitetlarni tanlaydi",
      color: "bg-accent"
    },
    { 
      icon: GraduationCap, 
      title: tx.feature2_title || "Testga tayyorgarlik", 
      description: tx.feature2_desc || "SAT, IELTS va TOEFL bo'yicha mashq testlari va materiallar",
      color: "bg-[hsl(210,85%,55%)]"
    },
    { 
      icon: Users, 
      title: tx.feature3_title || "Faoliyat", 
      description: tx.feature3_desc || "Darsdan tashqari faoliyat va g'oyalar to'plami",
      color: "bg-[hsl(160,70%,45%)]"
    },
    { 
      icon: Brain, 
      title: tx.feature4_title || "AI Ustoz", 
      description: tx.feature4_desc || "Istalgan vaqtda shaxsiy maslahat beradigan sun'iy intellekt ustozingiz",
      color: "bg-[hsl(350,80%,60%)]"
    },
  ];


  return (
    <Layout>
      {/* Hero Section */}
      <section 
        className="relative min-h-[90vh] sm:min-h-[100vh] flex items-center overflow-hidden bg-background"
        onMouseMove={handleHeroMouse}
        onMouseLeave={handleHeroLeave}
      >
        {/* Interactive particle background */}
        <InteractiveHeroBackground />

        {/* Minimalist hand-drawn scribbles */}
        <div className="absolute inset-0 pointer-events-none z-[2] overflow-hidden hidden sm:block">
          {/* Top-right swoosh */}
          <motion.svg className="absolute top-[8%] right-[6%] w-32 h-24" viewBox="0 0 120 80" fill="none">
            <motion.path
              d="M 10 40 Q 30 10, 60 20 Q 90 30, 110 10"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              className="text-foreground/20"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: 2, duration: 1.2, ease: "easeOut" }}
            />
          </motion.svg>

          {/* Dashed circle - top left */}
          <motion.svg className="absolute top-[12%] left-[8%] w-16 h-16" viewBox="0 0 50 50" fill="none">
            <motion.circle
              cx="25" cy="25" r="20"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeDasharray="3 5"
              className="text-foreground/15"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: 2.3, duration: 1.2 }}
            />
          </motion.svg>

          {/* Wavy line - left side */}
          <motion.svg className="absolute top-[45%] left-[4%] w-28 h-12" viewBox="0 0 100 40" fill="none">
            <motion.path
              d="M 5 20 Q 15 5, 25 20 Q 35 35, 45 20 Q 55 5, 65 20 Q 75 35, 85 20"
              stroke="currentColor"
              strokeWidth="1.3"
              strokeLinecap="round"
              className="text-foreground/15"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: 2.6, duration: 1 }}
            />
          </motion.svg>

          {/* X mark - right side */}
          <motion.svg className="absolute top-[65%] right-[8%] w-10 h-10" viewBox="0 0 30 30" fill="none">
            <motion.path
              d="M 8 8 L 22 22 M 22 8 L 8 22"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              className="text-foreground/20"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: 2.8, duration: 0.6 }}
            />
          </motion.svg>

          {/* Star scribble - top center-right */}
          <motion.svg className="absolute top-[20%] right-[22%] w-10 h-10" viewBox="0 0 30 30" fill="none">
            <motion.path
              d="M 15 3 L 15 27 M 3 15 L 27 15 M 6 6 L 24 24 M 24 6 L 6 24"
              stroke="currentColor"
              strokeWidth="1"
              strokeLinecap="round"
              className="text-foreground/12"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: 3, duration: 0.8 }}
            />
          </motion.svg>

          {/* Dots cluster - bottom left */}
          <div className="absolute bottom-[18%] left-[10%] flex gap-2">
            {[0, 1, 2].map(i => (
              <motion.div
                key={i}
                className="w-1.5 h-1.5 rounded-full bg-foreground/15"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 2.8 + i * 0.15, type: "spring" }}
              />
            ))}
          </div>

          {/* Arrow pointing to CTA button */}
          <motion.svg className="absolute top-[58%] right-[18%] sm:right-[28%] w-24 h-20" viewBox="0 0 90 70" fill="none">
            <motion.path
              d="M 80 10 Q 60 5, 50 25 Q 40 45, 30 50 L 15 58"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              className="text-foreground/25"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: 2.2, duration: 1 }}
            />
            {/* arrowhead */}
            <motion.path
              d="M 15 58 L 22 52 M 15 58 L 12 50"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              className="text-foreground/25"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: 3.2, duration: 0.4 }}
            />
          </motion.svg>

          {/* Small curved arrow pointing to CTA from left */}
          <motion.svg className="absolute top-[58%] left-[18%] sm:left-[28%] w-20 h-20" viewBox="0 0 70 70" fill="none">
            <motion.path
              d="M 5 15 Q 20 8, 35 25 Q 45 40, 55 52"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              className="text-foreground/25"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: 2.4, duration: 1 }}
            />
            <motion.path
              d="M 55 52 L 48 48 M 55 52 L 57 44"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              className="text-foreground/25"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: 3.4, duration: 0.4 }}
            />
          </motion.svg>

          {/* Underline scribble under heading area */}
          <motion.svg className="absolute top-[48%] left-1/2 -translate-x-1/2 w-64 h-4" viewBox="0 0 200 12" fill="none">
            <motion.path
              d="M 5 8 Q 50 2, 100 8 Q 150 14, 195 6"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              className="text-foreground/15"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: 1.8, duration: 1 }}
            />
          </motion.svg>

          {/* Triangle scribble - bottom right */}
          <motion.svg className="absolute bottom-[15%] right-[6%] w-12 h-12" viewBox="0 0 40 40" fill="none">
            <motion.path
              d="M 20 5 L 35 35 L 5 35 Z"
              stroke="currentColor"
              strokeWidth="1"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-foreground/12"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: 3.2, duration: 1 }}
            />
          </motion.svg>
        </div>

        {/* ═══ Foreground content with 3D tilt ═══ */}
        <div className="container relative z-10 px-4 sm:px-6 py-16 sm:py-24 md:py-32 lg:py-40 flex items-center justify-center">
          <motion.div
            ref={heroRef}
            initial="initial"
            animate="animate"
            variants={staggerContainer}
            style={{ rotateX, rotateY, perspective: 800 }}
            className="max-w-4xl text-center flex flex-col items-center"
          >
            {/* Badge */}
            <motion.div variants={fadeInUp} className="mb-6 sm:mb-8">
              <motion.div 
                className={cn(
                  "inline-flex items-center gap-2 px-4 py-2",
                  "border-2 border-accent bg-accent/10",
                  "text-sm font-bold uppercase tracking-wide cursor-default text-accent"
                )}
                whileHover={{ scale: 1.05, boxShadow: "4px 4px 0px hsl(var(--foreground))" }}
                transition={{ type: "spring", stiffness: 400, damping: 15 }}
              >
                <motion.div
                  animate={{ rotate: [0, 15, -15, 0] }}
                  transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                >
                  <Sparkles className="w-4 h-4" />
                </motion.div>
                <span>{tx.hero_badge || "AI bilan ishlaydigan platforma"}</span>
              </motion.div>
            </motion.div>

            {/* Heading with character stagger + hover glow */}
            <motion.h1 
              variants={fadeInUp}
              className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl xl:text-8xl font-black tracking-tighter leading-[0.9] mb-6 sm:mb-8 md:mb-10 relative"
            >
              {(tx.hero_line1 || "ORZUINGIZDAGI").split("").map((char, i) => (
                <motion.span
                  key={`l1-${i}`}
                  initial={{ opacity: 0, y: 40, filter: "blur(8px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={{ delay: 0.4 + i * 0.04, duration: 0.5 }}
                  whileHover={{ scale: 1.15, transition: { duration: 0.15 } }}
                  className="inline-block cursor-default"
                  style={{ display: char === " " ? "inline" : "inline-block" }}
                >
                  {char === " " ? "\u00A0" : char}
                </motion.span>
              ))}
              <br />
              <span>
                {(tx.hero_line2 || "UNIVERSITETGA").split("").map((char, i) => (
                  <motion.span
                    key={`l2-${i}`}
                    initial={{ opacity: 0, y: 40, filter: "blur(8px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    transition={{ delay: 0.8 + i * 0.04, duration: 0.5 }}
                    whileHover={{ scale: 1.15, transition: { duration: 0.15 } }}
                    className="inline-block cursor-default"
                    style={{ display: char === " " ? "inline" : "inline-block" }}
                  >
                    {char === " " ? "\u00A0" : char}
                  </motion.span>
                ))}
              </span>
              <br />
              {(tx.hero_line3 || "YO'L OCHING").split("").map((char, i) => (
                <motion.span
                  key={`l3-${i}`}
                  initial={{ opacity: 0, y: 40, filter: "blur(8px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={{ delay: 1.2 + i * 0.04, duration: 0.5 }}
                  whileHover={{ scale: 1.15, transition: { duration: 0.15 } }}
                  className="inline-block cursor-default"
                  style={{ display: char === " " ? "inline" : "inline-block" }}
                >
                  {char === " " ? "\u00A0" : char}
                </motion.span>
              ))}
            </motion.h1>

            {/* Magnetic CTA with glow */}
            <motion.div 
              variants={fadeInUp}
              className="w-full max-w-xs sm:max-w-md relative"
            >
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <motion.div 
                  ref={btnRef}
                  onMouseMove={handleBtnMouse}
                  onMouseLeave={() => setBtnOffset({ x: 0, y: 0 })}
                  animate={{ x: btnOffset.x, y: btnOffset.y }}
                  transition={{ type: "spring", stiffness: 300, damping: 15 }}
                  whileTap={{ scale: 0.96 }}
                  className="relative"
                >
                  {/* Pulsing glow behind button */}
                  <motion.div
                    className="absolute inset-0 bg-foreground/10 blur-2xl rounded-full"
                    animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] }}
                    transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
                  />
                  <Button size="xl" className="w-full group relative">
                    {tx.hero_cta_primary || "Boshlash"}
                    <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
                  </Button>
                </motion.div>
              </Link>
            </motion.div>

            {/* Scroll indicator - hidden on small mobile */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 2 }}
              className="mt-8 sm:mt-16 hidden sm:block"
            >
              <motion.div
                animate={{ y: [0, 8, 0] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                className="w-6 h-10 border-2 border-foreground/30 rounded-full flex items-start justify-center p-1.5"
              >
                <motion.div className="w-1.5 h-1.5 bg-foreground/50 rounded-full" />
              </motion.div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Product Demo - Apple-style animated showcase */}
      <ProductDemo />

      {/* Features Section */}
      <section className="section-padding-sm sm:section-padding border-t-2 border-foreground bg-secondary">
        <div className="container px-4 sm:px-6">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerContainer}
          >
            {/* Section Header */}
            <motion.div variants={fadeInUp} className="mb-8 sm:mb-12 md:mb-20">
              <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
                <div>
                  <p className="text-sm font-bold uppercase tracking-wide text-muted-foreground mb-4">{tx.features_label || "Bizning imkoniyatlar"}</p>
                  <h2 className="text-headline">
                    {tx.features_heading_line1 || "MUVAFFAQIYAT"}
                    <br />
                    {tx.features_heading_line2 || "UCHUN KERAK"}
                    <br />
                    <span>{tx.features_heading_line3 || "BO'LGAN HAMMA NARSA"}</span>
                  </h2>
                </div>
                <p className="text-muted-foreground max-w-md leading-relaxed md:text-right">
                  {tx.features_description || "Universitetga qabul jarayonining har bir bosqichida sizga yo'ldosh bo'ladigan vositalar."}
                </p>
              </div>
            </motion.div>

            {/* Feature Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 md:gap-6">
              {features.map((feature, i) => (
                <motion.div
                  key={feature.title}
                  variants={fadeInUp}
                  whileHover={{ y: -8 }}
                  transition={{ type: "spring", stiffness: 400 }}
                  className="group"
                >
                  <div className={cn(
                    "p-5 sm:p-6 md:p-8 lg:p-10 h-full",
                    "bg-card border-2 border-foreground",
                    "hover:shadow-brutal transition-all duration-300"
                  )}>
                    {/* Icon */}
                    <div className={cn(
                      "w-11 h-11 sm:w-14 sm:h-14 md:w-16 md:h-16 mb-4 sm:mb-6",
                      "flex items-center justify-center",
                      feature.color,
                      "transition-transform duration-300 group-hover:scale-110"
                    )}>
                      <feature.icon className="w-5 h-5 sm:w-7 sm:h-7 md:w-8 md:h-8 text-background" />
                    </div>

                    {/* Content */}
                    <h3 className="text-base sm:text-xl md:text-2xl font-bold uppercase tracking-tight mb-2 sm:mb-3">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-4 sm:mb-6">{feature.description}</p>

                    {/* Arrow */}
                    <div className="flex items-center text-sm font-bold uppercase tracking-wide text-muted-foreground group-hover:text-foreground transition-colors">
                      <span>{tx.feature_learn_more || "Batafsil"}</span>
                      <ArrowUpRight className="w-4 h-4 ml-2 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="section-padding-sm sm:section-padding border-t-2 border-foreground relative overflow-hidden">
        {/* Geometric accent */}
        <div className="absolute top-0 right-0 w-1/3 h-full bg-foreground/5 hidden lg:block" />
        
        <div className="container px-4 sm:px-6 relative">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerContainer}
          >
            <div className="grid lg:grid-cols-2 gap-8 sm:gap-12 lg:gap-20">
              {/* Left Content */}
              <motion.div variants={fadeInUp}>
                <p className="text-sm font-bold uppercase tracking-wide text-muted-foreground mb-4">{tx.benefits_label || "Nega EduPath"}</p>
                <h2 className="text-headline mb-6">
                  {tx.benefits_heading_line1 || "MAQSADGA"}
                  <br />
                  <span>{tx.benefits_heading_line2 || "INTILUVCHI"}</span>
                  <br />
                  {tx.benefits_heading_line3 || "O'QUVCHILAR UCHUN"}
                </h2>
                <p className="text-base sm:text-lg text-muted-foreground mb-8 sm:mb-10 leading-relaxed max-w-md">
                  {tx.benefits_description || "Murakkab qabul jarayonini oddiy va tushunarli qiladigan, sizga moslashgan platforma."}
                </p>
                <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                  <Button size="lg">
                    {tx.benefits_cta || "Boshlash"}
                    <ArrowRight className="w-5 h-5" />
                  </Button>
                </Link>
              </motion.div>

              {/* Right - Benefit Cards */}
              <div className="space-y-3 sm:space-y-4">
                {[
                  { icon: Zap, title: tx.benefit1_title || "Tezkor tavsiyalar", description: tx.benefit1_desc || "AI yordamida bir zumda shaxsiy tavsiyalar oling", color: "bg-accent" },
                  { icon: Shield, title: tx.benefit2_title || "Ma'lumot xavfsizligi", description: tx.benefit2_desc || "Sizning ma'lumotlaringiz har doim himoyalangan va shifrlangan", color: "bg-[hsl(210,85%,55%)]" },
                  { icon: TrendingUp, title: tx.benefit3_title || "Natijalarni kuzatish", description: tx.benefit3_desc || "Batafsil statistika va bosqichlar orqali o'z yo'lingizni kuzating", color: "bg-[hsl(160,70%,45%)]" },
                ].map((benefit, i) => (
                  <motion.div
                    key={benefit.title}
                    variants={fadeInUp}
                    whileHover={{ x: 8 }}
                    className={cn(
                      "flex items-start gap-3 sm:gap-5 p-4 sm:p-6",
                      "bg-card border-2 border-foreground",
                      "hover:shadow-brutal-sm transition-all duration-300"
                    )}
                  >
                    <div className={cn(
                      "w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center shrink-0",
                      benefit.color
                    )}>
                      <benefit.icon className="w-5 h-5 sm:w-6 sm:h-6 text-background" />
                    </div>
                    <div>
                      <h3 className="font-bold uppercase tracking-tight mb-1">{benefit.title}</h3>
                      <p className="text-muted-foreground text-sm leading-relaxed">{benefit.description}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="section-padding-sm sm:section-padding border-t-2 border-foreground bg-foreground text-background relative overflow-hidden">
        {/* Subtle color accents in CTA */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-accent/20 blur-[120px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-[hsl(210,85%,55%)]/15 blur-[100px] pointer-events-none" />
        <div className="container px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="max-w-4xl mx-auto text-center"
          >
            <div className="w-14 h-14 sm:w-20 sm:h-20 flex items-center justify-center mx-auto mb-6 sm:mb-10">
              <img src={edupathLogo} alt="EduPath" className="w-10 h-10 sm:w-16 sm:h-16 object-contain invert" />
            </div>
            <h2 className="text-title sm:text-headline mb-5 sm:mb-8 text-background">
              {tx.cta_heading_line1 || "O'Z UNIVERSITETINGIZNI"}
              <br />
              <span>{tx.cta_heading_line2 || "TOPISHGA TAYYORMISIZ?"}</span>
            </h2>
            <p className="text-sm sm:text-lg text-background/70 mb-8 sm:mb-12 max-w-xl mx-auto">
              {tx.cta_description || "Bugun EduPath bilan akademik muvaffaqiyat sari yo'l boshlang. Bepul ro'yxatdan o'ting."}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <Button 
                  size="lg" 
                  className="bg-background text-foreground border-background hover:bg-transparent hover:text-background w-full sm:w-auto"
                >
                  {tx.cta_primary || "Boshlash"}
                  <ArrowRight className="w-5 h-5" />
                </Button>
              </Link>
              <Link to="/pricing">
                <Button 
                  size="lg" 
                  variant="outline"
                  className="border-background text-background hover:bg-background hover:text-foreground w-full sm:w-auto"
                >
                  {tx.cta_secondary || "Obuna rejalarini ko'rish"}
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </Layout>
  );
}
