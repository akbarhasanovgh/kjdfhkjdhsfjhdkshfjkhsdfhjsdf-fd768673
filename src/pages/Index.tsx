import { Link } from "react-router-dom";
import { motion, useScroll, useTransform } from "framer-motion";
import { Button } from "@/components/ui/button";
import heroGradient from "@/assets/hero-gradient.jpg";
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
  BookOpen,
  Globe,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useRef } from "react";

const fadeIn = {
  initial: { opacity: 0, y: 30 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] }
};

const stagger = {
  animate: {
    transition: { staggerChildren: 0.1, delayChildren: 0.2 }
  }
};

export default function Index() {
  const { user } = useAuth();
  const { texts: tx } = useTextMap("landing");
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"]
  });
  const heroY = useTransform(scrollYProgress, [0, 1], ["0%", "30%"]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  const features = [
    { 
      icon: Target, 
      title: tx.feature1_title || "Universitetni topish", 
      description: tx.feature1_desc || "AI sizning profilingiz, ballaringiz va qiziqishlaringizga mos universitetlarni tanlaydi",
      gradient: "from-accent/10 to-blue-brand/10",
      iconBg: "bg-accent/10 text-accent",
    },
    { 
      icon: GraduationCap, 
      title: tx.feature2_title || "Testga tayyorgarlik", 
      description: tx.feature2_desc || "SAT, IELTS va TOEFL bo'yicha mashq testlari va materiallar",
      gradient: "from-blue-brand/10 to-accent/10",
      iconBg: "bg-blue-brand/10 text-blue-brand",
    },
    { 
      icon: Users, 
      title: tx.feature3_title || "Faoliyat", 
      description: tx.feature3_desc || "Darsdan tashqari faoliyat va g'oyalar to'plami",
      gradient: "from-coral/10 to-yellow-brand/10",
      iconBg: "bg-coral/10 text-coral",
    },
    { 
      icon: Brain, 
      title: tx.feature4_title || "AI Ustoz", 
      description: tx.feature4_desc || "Istalgan vaqtda shaxsiy maslahat beradigan sun'iy intellekt ustozingiz",
      gradient: "from-pink-brand/10 to-coral/10",
      iconBg: "bg-pink-brand/10 text-pink-brand",
    },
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
        {/* Gradient background image with parallax */}
        <motion.div 
          style={{ y: heroY }}
          className="absolute inset-0 z-0"
        >
          <img 
            src={heroGradient} 
            alt="" 
            className="w-full h-full object-cover scale-110"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-background/30 via-transparent to-background" />
        </motion.div>

        {/* Content */}
        <motion.div 
          style={{ opacity: heroOpacity }}
          className="relative z-10 container px-4 sm:px-6 py-32 sm:py-40"
        >
          <motion.div
            initial="initial"
            animate="animate"
            variants={stagger}
            className="max-w-3xl mx-auto text-center"
          >
            {/* Badge */}
            <motion.div variants={fadeIn} className="mb-8">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-dark border border-white/10 text-white/90 text-sm font-medium">
                <Sparkles className="w-4 h-4 text-accent" />
                <span>{tx.hero_badge || "AI bilan ishlaydigan platforma"}</span>
              </div>
            </motion.div>

            {/* Heading */}
            <motion.h1 
              variants={fadeIn}
              className="text-display text-white mb-6 [text-shadow:_0_2px_40px_rgba(0,0,0,0.3)]"
            >
              {tx.hero_line1 || "Orzuingizdagi"}
              <br />
              <span className="text-gradient-multi bg-clip-text text-transparent bg-gradient-to-r from-white via-white/90 to-white/70">
                {tx.hero_line2 || "universitetga"}
              </span>
              <br />
              {tx.hero_line3 || "yo'l oching"}
            </motion.h1>

            {/* Sub text */}
            <motion.p
              variants={fadeIn}
              className="text-lg sm:text-xl text-white/70 mb-10 max-w-lg mx-auto leading-relaxed"
            >
              {tx.hero_subtitle || "Sun'iy intellekt yordamida o'qishga qabul jarayonini osonlashtiring"}
            </motion.p>

            {/* CTA */}
            <motion.div 
              variants={fadeIn}
              className="flex flex-col sm:flex-row gap-4 justify-center items-center"
            >
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <motion.div whileTap={{ scale: 0.97 }}>
                  <Button 
                    size="lg" 
                    className="h-12 px-8 rounded-full text-base font-semibold bg-white text-foreground hover:bg-white/90 shadow-xl"
                  >
                    {tx.hero_cta_primary || "Boshlash"}
                    <ArrowRight className="w-5 h-5 ml-1" />
                  </Button>
                </motion.div>
              </Link>
              <Link to="/explore">
                <Button 
                  variant="ghost" 
                  size="lg"
                  className="h-12 px-8 rounded-full text-base font-medium text-white/80 hover:text-white hover:bg-white/10 border border-white/20"
                >
                  {tx.hero_cta_secondary || "Tadqiq qilish"}
                </Button>
              </Link>
            </motion.div>
          </motion.div>
        </motion.div>

        {/* Bottom fade */}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-background to-transparent z-10" />
      </section>

      {/* ═══════════════ STATS ═══════════════ */}
      <section className="relative z-20 -mt-16 pb-16 sm:pb-24">
        <div className="container px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-4"
          >
            {stats.map((stat, i) => (
              <div 
                key={stat.label}
                className="text-center p-6 sm:p-8 rounded-2xl bg-card border border-border/50 shadow-md"
              >
                <p className="text-3xl sm:text-4xl font-bold text-gradient mb-1">{stat.value}</p>
                <p className="text-sm text-muted-foreground font-medium">{stat.label}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ═══════════════ FEATURES ═══════════════ */}
      <section className="section-padding">
        <div className="container px-4 sm:px-6">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-100px" }}
            variants={stagger}
          >
            {/* Section Header */}
            <motion.div variants={fadeIn} className="text-center mb-16 sm:mb-20">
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
            </motion.div>

            {/* Feature Grid */}
            <div className="grid md:grid-cols-2 gap-5">
              {features.map((feature) => (
                <motion.div
                  key={feature.title}
                  variants={fadeIn}
                  whileHover={{ y: -4 }}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  className="group"
                >
                  <div className={cn(
                    "p-8 sm:p-10 h-full rounded-2xl",
                    "bg-gradient-to-br", feature.gradient,
                    "border border-border/50",
                    "hover:shadow-lg hover:border-border transition-all duration-500"
                  )}>
                    <div className={cn(
                      "w-12 h-12 rounded-xl flex items-center justify-center mb-6",
                      feature.iconBg,
                      "transition-transform duration-300 group-hover:scale-110"
                    )}>
                      <feature.icon className="w-6 h-6" />
                    </div>
                    <h3 className="text-xl font-semibold tracking-tight mb-3">{feature.title}</h3>
                    <p className="text-muted-foreground leading-relaxed">{feature.description}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ═══════════════ BENEFITS ═══════════════ */}
      <section className="section-padding bg-secondary/50">
        <div className="container px-4 sm:px-6">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-100px" }}
            variants={stagger}
          >
            <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
              {/* Left Content */}
              <motion.div variants={fadeIn}>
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
                  <Button 
                    size="lg" 
                    className="h-12 px-8 rounded-full font-semibold"
                  >
                    {tx.benefits_cta || "Boshlash"}
                    <ArrowRight className="w-5 h-5 ml-1" />
                  </Button>
                </Link>
              </motion.div>

              {/* Right - Benefit Cards */}
              <div className="space-y-4">
                {[
                  { icon: Zap, title: tx.benefit1_title || "Tezkor tavsiyalar", description: tx.benefit1_desc || "AI yordamida bir zumda shaxsiy tavsiyalar oling", iconBg: "bg-yellow-brand/10 text-yellow-brand" },
                  { icon: Shield, title: tx.benefit2_title || "Ma'lumot xavfsizligi", description: tx.benefit2_desc || "Sizning ma'lumotlaringiz har doim himoyalangan va shifrlangan", iconBg: "bg-blue-brand/10 text-blue-brand" },
                  { icon: TrendingUp, title: tx.benefit3_title || "Natijalarni kuzatish", description: tx.benefit3_desc || "Batafsil statistika va bosqichlar orqali o'z yo'lingizni kuzating", iconBg: "bg-accent/10 text-accent" },
                ].map((benefit, i) => (
                  <motion.div
                    key={benefit.title}
                    variants={fadeIn}
                    whileHover={{ x: 6 }}
                    className="flex items-start gap-5 p-6 rounded-2xl bg-card border border-border/50 hover:shadow-md hover:border-border transition-all duration-500"
                  >
                    <div className={cn(
                      "w-11 h-11 rounded-xl flex items-center justify-center shrink-0",
                      benefit.iconBg
                    )}>
                      <benefit.icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold tracking-tight mb-1">{benefit.title}</h3>
                      <p className="text-muted-foreground text-sm leading-relaxed">{benefit.description}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ═══════════════ FINAL CTA ═══════════════ */}
      <section className="section-padding relative overflow-hidden">
        {/* Background gradient orbs */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-accent/5 blur-3xl" />
          <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] rounded-full bg-blue-brand/5 blur-3xl" />
        </div>

        <div className="container px-4 sm:px-6 relative">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="max-w-3xl mx-auto text-center"
          >
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-accent to-blue-brand flex items-center justify-center mx-auto mb-8">
              <GraduationCap className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-headline mb-6">
              {tx.cta_heading_line1 || "O'z universitetingizni"}
              <br />
              <span className="text-gradient">{tx.cta_heading_line2 || "topishga tayyormisiz?"}</span>
            </h2>
            <p className="text-lg text-muted-foreground mb-10 max-w-xl mx-auto">
              {tx.cta_description || "Bugun EduPath bilan akademik muvaffaqiyat sari yo'l boshlang. Bepul ro'yxatdan o'ting."}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <Button 
                  size="lg" 
                  className="h-12 px-8 rounded-full font-semibold"
                >
                  {tx.cta_primary || "Boshlash"}
                  <ArrowRight className="w-5 h-5 ml-1" />
                </Button>
              </Link>
              <Link to="/pricing">
                <Button 
                  size="lg" 
                  variant="outline"
                  className="h-12 px-8 rounded-full font-semibold"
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
