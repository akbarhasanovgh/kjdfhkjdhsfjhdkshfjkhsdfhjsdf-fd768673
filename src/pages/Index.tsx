import { Link } from "react-router-dom";
import { motion, useScroll, useTransform } from "framer-motion";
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
import { useRef } from "react";

const fadeIn = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] }
};

const stagger = {
  animate: {
    transition: { staggerChildren: 0.08, delayChildren: 0.15 }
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
  const heroOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);
  const heroScale = useTransform(scrollYProgress, [0, 1], [1, 0.96]);

  const features = [
    { 
      icon: Target, 
      title: tx.feature1_title || "Universitetni topish", 
      description: tx.feature1_desc || "AI sizning profilingiz, ballaringiz va qiziqishlaringizga mos universitetlarni tanlaydi",
      iconColor: "text-accent",
    },
    { 
      icon: GraduationCap, 
      title: tx.feature2_title || "Testga tayyorgarlik", 
      description: tx.feature2_desc || "SAT, IELTS va TOEFL bo'yicha mashq testlari va materiallar",
      iconColor: "text-blue-brand",
    },
    { 
      icon: Users, 
      title: tx.feature3_title || "Faoliyat", 
      description: tx.feature3_desc || "Darsdan tashqari faoliyat va g'oyalar to'plami",
      iconColor: "text-coral",
    },
    { 
      icon: Brain, 
      title: tx.feature4_title || "AI Ustoz", 
      description: tx.feature4_desc || "Istalgan vaqtda shaxsiy maslahat beradigan sun'iy intellekt ustozingiz",
      iconColor: "text-pink-brand",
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
        {/* Ambient gradient orbs */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          <div className="absolute -top-[30%] -left-[10%] w-[60vw] h-[60vw] rounded-full bg-accent/[0.07] blur-[120px]" />
          <div className="absolute -top-[10%] -right-[15%] w-[50vw] h-[50vw] rounded-full bg-blue-brand/[0.06] blur-[120px]" />
          <div className="absolute -bottom-[20%] left-[20%] w-[50vw] h-[50vw] rounded-full bg-pink-brand/[0.05] blur-[120px]" />
        </div>

        {/* Content */}
        <motion.div 
          style={{ opacity: heroOpacity, scale: heroScale }}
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
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-foreground/[0.04] backdrop-blur-md border border-foreground/[0.06] text-muted-foreground text-sm font-medium">
                <Sparkles className="w-3.5 h-3.5 text-accent" />
                <span>{tx.hero_badge || "AI bilan ishlaydigan platforma"}</span>
              </div>
            </motion.div>

            {/* Heading */}
            <motion.h1 
              variants={fadeIn}
              className="text-display mb-6"
            >
              {tx.hero_line1 || "Orzuingizdagi"}
              <br />
              <span className="text-gradient">{tx.hero_line2 || "universitetga"}</span>
              <br />
              {tx.hero_line3 || "yo'l oching"}
            </motion.h1>

            {/* Sub text */}
            <motion.p
              variants={fadeIn}
              className="text-lg sm:text-xl text-muted-foreground mb-10 max-w-lg mx-auto leading-relaxed"
            >
              {tx.hero_subtitle || "Sun'iy intellekt yordamida o'qishga qabul jarayonini osonlashtiring"}
            </motion.p>

            {/* CTA */}
            <motion.div 
              variants={fadeIn}
              className="flex flex-col sm:flex-row gap-3 justify-center items-center"
            >
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <motion.div whileTap={{ scale: 0.97 }}>
                  <Button 
                    size="lg" 
                    className="h-12 px-8 rounded-full text-base font-semibold shadow-lg shadow-primary/20"
                  >
                    {tx.hero_cta_primary || "Boshlash"}
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                </motion.div>
              </Link>
              <Link to="/explore">
                <Button 
                  variant="outline" 
                  size="lg"
                  className="h-12 px-8 rounded-full text-base font-medium bg-background/60 backdrop-blur-sm border-foreground/[0.08] hover:bg-background/80"
                >
                  {tx.hero_cta_secondary || "Tadqiq qilish"}
                </Button>
              </Link>
            </motion.div>
          </motion.div>
        </motion.div>
      </section>

      {/* ═══════════════ STATS ═══════════════ */}
      <section className="relative z-20 -mt-20 pb-20 sm:pb-28">
        <div className="container px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4"
          >
            {stats.map((stat) => (
              <div 
                key={stat.label}
                className="text-center p-6 sm:p-8 rounded-2xl bg-background/60 backdrop-blur-xl border border-foreground/[0.06] shadow-sm"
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
            <div className="grid md:grid-cols-2 gap-4">
              {features.map((feature) => (
                <motion.div
                  key={feature.title}
                  variants={fadeIn}
                  whileHover={{ y: -4 }}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  className="group"
                >
                  <div className={cn(
                    "p-8 sm:p-10 h-full rounded-3xl",
                    "bg-background/50 backdrop-blur-xl",
                    "border border-foreground/[0.06]",
                    "hover:shadow-lg hover:border-foreground/[0.1] transition-all duration-500"
                  )}>
                    <div className={cn(
                      "w-11 h-11 rounded-2xl flex items-center justify-center mb-6",
                      "bg-foreground/[0.04]",
                      feature.iconColor,
                      "transition-transform duration-300 group-hover:scale-110"
                    )}>
                      <feature.icon className="w-5 h-5" />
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
      <section className="section-padding relative overflow-hidden">
        {/* Subtle ambient */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[50vw] h-[50vw] rounded-full bg-accent/[0.03] blur-[100px]" />

        <div className="container px-4 sm:px-6 relative">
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
                    className="h-12 px-8 rounded-full font-semibold shadow-lg shadow-primary/20"
                  >
                    {tx.benefits_cta || "Boshlash"}
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                </Link>
              </motion.div>

              {/* Right - Benefit Cards */}
              <div className="space-y-3">
                {[
                  { icon: Zap, title: tx.benefit1_title || "Tezkor tavsiyalar", description: tx.benefit1_desc || "AI yordamida bir zumda shaxsiy tavsiyalar oling", iconColor: "text-yellow-brand" },
                  { icon: Shield, title: tx.benefit2_title || "Ma'lumot xavfsizligi", description: tx.benefit2_desc || "Sizning ma'lumotlaringiz har doim himoyalangan va shifrlangan", iconColor: "text-blue-brand" },
                  { icon: TrendingUp, title: tx.benefit3_title || "Natijalarni kuzatish", description: tx.benefit3_desc || "Batafsil statistika va bosqichlar orqali o'z yo'lingizni kuzating", iconColor: "text-accent" },
                ].map((benefit) => (
                  <motion.div
                    key={benefit.title}
                    variants={fadeIn}
                    whileHover={{ x: 4 }}
                    className="flex items-start gap-4 p-5 rounded-2xl bg-background/50 backdrop-blur-xl border border-foreground/[0.06] hover:shadow-md hover:border-foreground/[0.1] transition-all duration-500"
                  >
                    <div className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-foreground/[0.04]",
                      benefit.iconColor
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
        {/* Ambient orbs */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[40vw] h-[40vw] rounded-full bg-accent/[0.04] blur-[100px]" />
          <div className="absolute top-1/3 right-1/4 w-[30vw] h-[30vw] rounded-full bg-blue-brand/[0.03] blur-[80px]" />
        </div>

        <div className="container px-4 sm:px-6 relative">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="max-w-3xl mx-auto text-center"
          >
            <div className="w-14 h-14 rounded-2xl bg-foreground/[0.04] backdrop-blur-sm flex items-center justify-center mx-auto mb-8">
              <GraduationCap className="w-7 h-7 text-accent" />
            </div>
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
                <Button size="lg" className="h-12 px-8 rounded-full font-semibold shadow-lg shadow-primary/20">
                  {tx.cta_primary || "Boshlash"}
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
              <Link to="/pricing">
                <Button 
                  size="lg" 
                  variant="outline"
                  className="h-12 px-8 rounded-full font-medium bg-background/60 backdrop-blur-sm border-foreground/[0.08]"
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
