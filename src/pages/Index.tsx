import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion, useMotionValue, useTransform, useSpring } from "framer-motion";
import { Button } from "@/components/ui/button";
import edupathLogo from "@/assets/edupath-logo.png";
import { Layout } from "@/components/Layout";
import { ProductDemo } from "@/components/landing/ProductDemo";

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
        {/* Animated ambient gradient orbs */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <motion.div 
            className="absolute -top-1/4 -right-1/4 w-[60vw] h-[60vw] rounded-full bg-accent/[0.05] blur-[120px]"
            animate={{ 
              x: [0, 80, -40, 0], 
              y: [0, -60, 40, 0],
              scale: [1, 1.15, 0.95, 1],
            }}
            transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div 
            className="absolute -bottom-1/4 -left-1/4 w-[50vw] h-[50vw] rounded-full bg-[hsl(210,85%,55%)]/[0.04] blur-[100px]"
            animate={{ 
              x: [0, -60, 50, 0], 
              y: [0, 50, -30, 0],
              scale: [1, 0.9, 1.1, 1],
            }}
            transition={{ duration: 25, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div 
            className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[35vw] h-[35vw] rounded-full bg-[hsl(350,80%,60%)]/[0.03] blur-[80px]"
            animate={{ 
              x: [0, 40, -60, 0], 
              y: [0, -40, 20, 0],
              scale: [1, 1.2, 0.9, 1],
            }}
            transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>
        {/* Grain texture overlay */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")` }} />

        {/* ═══ Foreground content ═══ */}
        <div className="container relative z-10 px-4 sm:px-6 py-16 sm:py-20 md:py-24 lg:py-28">
          <motion.div
            ref={heroRef}
            initial="initial"
            animate="animate"
            variants={staggerContainer}
            style={{ rotateX, rotateY, perspective: 800 }}
            className="flex flex-col items-center text-center"
          >
            {/* Product Demo as main hero element */}
            <motion.div 
              variants={fadeInUp}
              className="w-full max-w-5xl mb-8 sm:mb-10"
            >
              <ProductDemo />
            </motion.div>

            {/* Subtitle */}
            <motion.p 
              variants={fadeInUp}
              className="text-muted-foreground text-base sm:text-lg max-w-lg mb-8 leading-relaxed"
            >
              {tx.hero_subtitle || "SAT, IELTS tayyorgarlik, universitetlar, grantlar — barchasi bitta platformada."}
            </motion.p>

            {/* CTA */}
            <motion.div 
              variants={fadeInUp}
              className="w-full max-w-xs sm:max-w-sm relative"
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
          </motion.div>
        </div>
      </section>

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
