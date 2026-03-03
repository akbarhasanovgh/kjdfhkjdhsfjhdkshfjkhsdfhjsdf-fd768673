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
      color: "bg-foreground"
    },
    { 
      icon: GraduationCap, 
      title: tx.feature2_title || "Testga tayyorgarlik", 
      description: tx.feature2_desc || "SAT, IELTS va TOEFL bo'yicha mashq testlari va materiallar",
      color: "bg-foreground"
    },
    { 
      icon: Users, 
      title: tx.feature3_title || "Faoliyat", 
      description: tx.feature3_desc || "Darsdan tashqari faoliyat va g'oyalar to'plami",
      color: "bg-foreground"
    },
    { 
      icon: Brain, 
      title: tx.feature4_title || "AI Ustoz", 
      description: tx.feature4_desc || "Istalgan vaqtda shaxsiy maslahat beradigan sun'iy intellekt ustozingiz",
      color: "bg-foreground"
    },
  ];


  return (
    <Layout>
      {/* Hero Section */}
      <section 
        className="relative min-h-[100vh] flex items-center overflow-hidden bg-background"
        onMouseMove={handleHeroMouse}
        onMouseLeave={handleHeroLeave}
      >
        {/* Interactive particle background */}
        <InteractiveHeroBackground />

        {/* Minimalist hand-drawn scribbles */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-[2]" xmlns="http://www.w3.org/2000/svg">
          {/* Top-right corner swoosh */}
          <motion.path
            d="M 85% 8% Q 90% 5%, 95% 9% Q 97% 12%, 93% 14%"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            className="text-foreground/10"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ delay: 1.8, duration: 1.2, ease: "easeOut" }}
          />
          {/* Small circle scribble - top left */}
          <motion.circle
            cx="12%"
            cy="18%"
            r="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            strokeLinecap="round"
            strokeDasharray="4 6"
            className="text-foreground/8"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ delay: 2.2, duration: 1 }}
          />
          {/* Wavy underline accent - bottom left */}
          <motion.path
            d="M 5% 78% Q 8% 75%, 11% 78% Q 14% 81%, 17% 78% Q 20% 75%, 23% 78%"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
            className="text-foreground/8"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ delay: 2.5, duration: 1 }}
          />
          {/* Small X mark - right side */}
          <motion.path
            d="M 88% 72% L 91% 75% M 91% 72% L 88% 75%"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
            className="text-foreground/10"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ delay: 2.8, duration: 0.6 }}
          />
          {/* Tiny arrow - bottom right */}
          <motion.path
            d="M 78% 88% L 82% 85% L 80% 88%"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-foreground/8"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ delay: 3, duration: 0.8 }}
          />
          {/* Dot cluster - left mid */}
          <motion.circle cx="8%" cy="50%" r="2" className="text-foreground/6 fill-current" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 2.6 }} />
          <motion.circle cx="10%" cy="48%" r="1.5" className="text-foreground/5 fill-current" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 2.8 }} />
          <motion.circle cx="9%" cy="52%" r="1" className="text-foreground/4 fill-current" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 3 }} />
        </svg>

        {/* ═══ Foreground content with 3D tilt ═══ */}
        <div className="container relative z-10 px-4 sm:px-6 py-24 sm:py-32 md:py-40 flex items-center justify-center">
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
                  "border-2 border-foreground bg-background",
                  "text-sm font-bold uppercase tracking-wide cursor-default"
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

            {/* Heading with character stagger */}
            <motion.h1 
              variants={fadeInUp}
              className="text-display mb-8 sm:mb-10"
            >
              {(tx.hero_line1 || "ORZUINGIZDAGI").split("").map((char, i) => (
                <motion.span
                  key={i}
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 + i * 0.03, duration: 0.4 }}
                  className="inline-block"
                  style={{ display: char === " " ? "inline" : "inline-block" }}
                >
                  {char === " " ? "\u00A0" : char}
                </motion.span>
              ))}
              <br />
              <span>
                {(tx.hero_line2 || "UNIVERSITETGA").split("").map((char, i) => (
                  <motion.span
                    key={i}
                    initial={{ opacity: 0, y: 40 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.8 + i * 0.03, duration: 0.4 }}
                    className="inline-block"
                    style={{ display: char === " " ? "inline" : "inline-block" }}
                  >
                    {char === " " ? "\u00A0" : char}
                  </motion.span>
                ))}
              </span>
              <br />
              {(tx.hero_line3 || "YO'L OCHING").split("").map((char, i) => (
                <motion.span
                  key={i}
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.2 + i * 0.03, duration: 0.4 }}
                  className="inline-block"
                  style={{ display: char === " " ? "inline" : "inline-block" }}
                >
                  {char === " " ? "\u00A0" : char}
                </motion.span>
              ))}
            </motion.h1>

            {/* Magnetic CTA */}
            <motion.div 
              variants={fadeInUp}
              className="w-full max-w-md"
            >
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <motion.div 
                  ref={btnRef}
                  onMouseMove={handleBtnMouse}
                  onMouseLeave={() => setBtnOffset({ x: 0, y: 0 })}
                  animate={{ x: btnOffset.x, y: btnOffset.y }}
                  transition={{ type: "spring", stiffness: 300, damping: 15 }}
                  whileTap={{ scale: 0.96 }}
                >
                  <Button size="xl" className="w-full group">
                    {tx.hero_cta_primary || "Boshlash"}
                    <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
                  </Button>
                </motion.div>
              </Link>
            </motion.div>

            {/* Scroll indicator */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 2 }}
              className="mt-16"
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
      <section className="section-padding border-t-2 border-foreground bg-secondary">
        <div className="container px-4 sm:px-6">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerContainer}
          >
            {/* Section Header */}
            <motion.div variants={fadeInUp} className="mb-12 sm:mb-20">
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
            <div className="grid md:grid-cols-2 gap-4 sm:gap-6">
              {features.map((feature, i) => (
                <motion.div
                  key={feature.title}
                  variants={fadeInUp}
                  whileHover={{ y: -8 }}
                  transition={{ type: "spring", stiffness: 400 }}
                  className="group"
                >
                  <div className={cn(
                    "p-6 sm:p-8 md:p-10 h-full",
                    "bg-card border-2 border-foreground",
                    "hover:shadow-brutal transition-all duration-300"
                  )}>
                    {/* Icon */}
                    <div className={cn(
                      "w-14 h-14 sm:w-16 sm:h-16 mb-6",
                      "flex items-center justify-center",
                      feature.color,
                      "transition-transform duration-300 group-hover:scale-110"
                    )}>
                      <feature.icon className="w-7 h-7 sm:w-8 sm:h-8 text-background" />
                    </div>

                    {/* Content */}
                    <h3 className="text-xl sm:text-2xl font-bold uppercase tracking-tight mb-3">{feature.title}</h3>
                    <p className="text-muted-foreground leading-relaxed mb-6">{feature.description}</p>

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
      <section className="section-padding border-t-2 border-foreground relative overflow-hidden">
        {/* Geometric accent */}
        <div className="absolute top-0 right-0 w-1/3 h-full bg-foreground/5 hidden lg:block" />
        
        <div className="container px-4 sm:px-6 relative">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerContainer}
          >
            <div className="grid lg:grid-cols-2 gap-12 lg:gap-20">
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
                <p className="text-lg text-muted-foreground mb-10 leading-relaxed max-w-md">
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
              <div className="space-y-4">
                {[
                  { icon: Zap, title: tx.benefit1_title || "Tezkor tavsiyalar", description: tx.benefit1_desc || "AI yordamida bir zumda shaxsiy tavsiyalar oling", color: "bg-foreground" },
                  { icon: Shield, title: tx.benefit2_title || "Ma'lumot xavfsizligi", description: tx.benefit2_desc || "Sizning ma'lumotlaringiz har doim himoyalangan va shifrlangan", color: "bg-foreground" },
                  { icon: TrendingUp, title: tx.benefit3_title || "Natijalarni kuzatish", description: tx.benefit3_desc || "Batafsil statistika va bosqichlar orqali o'z yo'lingizni kuzating", color: "bg-foreground" },
                ].map((benefit, i) => (
                  <motion.div
                    key={benefit.title}
                    variants={fadeInUp}
                    whileHover={{ x: 8 }}
                    className={cn(
                      "flex items-start gap-5 p-6",
                      "bg-card border-2 border-foreground",
                      "hover:shadow-brutal-sm transition-all duration-300"
                    )}
                  >
                    <div className={cn(
                      "w-12 h-12 flex items-center justify-center shrink-0",
                      benefit.color
                    )}>
                      <benefit.icon className="w-6 h-6 text-background" />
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
      <section className="section-padding border-t-2 border-foreground bg-foreground text-background">
        <div className="container px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="max-w-4xl mx-auto text-center"
          >
            <div className="w-20 h-20 flex items-center justify-center mx-auto mb-10">
              <img src={edupathLogo} alt="EduPath" className="w-16 h-16 object-contain invert" />
            </div>
            <h2 className="text-headline mb-8 text-background">
              {tx.cta_heading_line1 || "O'Z UNIVERSITETINGIZNI"}
              <br />
              <span>{tx.cta_heading_line2 || "TOPISHGA TAYYORMISIZ?"}</span>
            </h2>
            <p className="text-lg text-background/70 mb-12 max-w-xl mx-auto">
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
