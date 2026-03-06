import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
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
  Brain,
  Zap,
  Shield,
  TrendingUp,
  ArrowUpRight
} from "lucide-react";
import { cn } from "@/lib/utils";

const fadeInUp = {
  initial: { opacity: 0, y: 30 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] }
};

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.15,
      delayChildren: 0.2
    }
  }
};

export default function Index() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { texts: tx } = useTextMap("landing");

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
      {/* ═══════════════════════════════════════
          HERO — Product-first, cinematic layout
         ═══════════════════════════════════════ */}
      <section className="relative min-h-[100svh] flex flex-col items-center justify-center overflow-hidden bg-background">
        {/* Animated ambient gradient orbs */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <motion.div 
            className="absolute -top-[20%] -right-[15%] w-[55vw] h-[55vw] rounded-full bg-accent/[0.06] blur-[140px]"
            animate={{ 
              x: [0, 60, -30, 0], 
              y: [0, -40, 30, 0],
              scale: [1, 1.1, 0.95, 1],
            }}
            transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div 
            className="absolute -bottom-[20%] -left-[15%] w-[45vw] h-[45vw] rounded-full bg-[hsl(210,85%,55%)]/[0.04] blur-[120px]"
            animate={{ 
              x: [0, -40, 40, 0], 
              y: [0, 40, -20, 0],
              scale: [1, 0.92, 1.08, 1],
            }}
            transition={{ duration: 28, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div 
            className="absolute top-[40%] left-[45%] w-[30vw] h-[30vw] rounded-full bg-[hsl(350,80%,60%)]/[0.03] blur-[100px]"
            animate={{ 
              x: [0, 30, -50, 0], 
              y: [0, -30, 15, 0],
              scale: [1, 1.15, 0.9, 1],
            }}
            transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>

        {/* Subtle grain */}
        <div className="absolute inset-0 opacity-[0.025] pointer-events-none" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")` }} />

        {/* Content */}
        <div className="container relative z-10 px-4 sm:px-6 pt-20 sm:pt-24 pb-12 sm:pb-16 flex flex-col items-center">
          {/* Headline */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="text-center mb-8 sm:mb-10"
          >
            <motion.h1 
              className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.1] mb-4"
              initial={{ opacity: 0, y: 20, filter: "blur(10px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.8, delay: 0.1 }}
            >
              {tx.hero_line1 || "Universitetga"}{" "}
              <span className="bg-gradient-to-r from-accent to-[hsl(25,95%,60%)] bg-clip-text text-transparent">
                {tx.hero_line2 || "yo'l ochuvchi"}
              </span>{" "}
              {tx.hero_line3 || "platforma"}
            </motion.h1>
            <motion.p 
              className="text-muted-foreground text-sm sm:text-base max-w-md mx-auto"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4, duration: 0.6 }}
            >
              {tx.hero_subtitle || "Testlar, AI maslahatchi, grantlar — barchasi bitta joyda."}
            </motion.p>
          </motion.div>

          {/* Product Demo — the star */}
          <motion.div 
            initial={{ opacity: 0, y: 40, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 1, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-3xl mb-8 sm:mb-10"
          >
            <ProductDemo />
          </motion.div>

          {/* CTA */}
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.6 }}
            className="flex flex-col sm:flex-row items-center gap-3"
          >
            <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
              <Button size="lg" className="group px-8 rounded-full shadow-lg shadow-accent/20">
                {tx.hero_cta_primary || "Bepul boshlash"}
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </Link>
            <Link to="/explore">
              <Button size="lg" variant="ghost" className="rounded-full text-muted-foreground hover:text-foreground">
                {tx.hero_cta_secondary || "Ko'proq bilish"}
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="section-padding-sm sm:section-padding bg-secondary/50">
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
                  <p className="text-sm font-medium uppercase tracking-widest text-muted-foreground mb-3">{tx.features_label || "Imkoniyatlar"}</p>
                  <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight">
                    {tx.features_heading_line1 || "Muvaffaqiyat uchun"}
                    <br />
                    <span className="text-muted-foreground">{tx.features_heading_line2 || "kerak bo'lgan hamma narsa"}</span>
                  </h2>
                </div>
                <p className="text-muted-foreground max-w-md leading-relaxed md:text-right text-sm">
                  {tx.features_description || "Universitetga qabul jarayonining har bir bosqichida sizga yo'ldosh bo'ladigan vositalar."}
                </p>
              </div>
            </motion.div>

            {/* Feature Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 md:gap-5">
              {features.map((feature, i) => (
                <motion.div
                  key={feature.title}
                  variants={fadeInUp}
                  whileHover={{ y: -6 }}
                  transition={{ type: "spring", stiffness: 400 }}
                  className="group"
                >
                  <div className={cn(
                    "p-5 sm:p-6 md:p-8 lg:p-10 h-full rounded-2xl",
                    "bg-card border border-foreground/[0.06]",
                    "hover:shadow-xl hover:shadow-foreground/[0.04] hover:border-foreground/[0.12] transition-all duration-300"
                  )}>
                    <div className={cn(
                      "w-10 h-10 sm:w-12 sm:h-12 mb-4 sm:mb-5 rounded-xl",
                      "flex items-center justify-center",
                      feature.color,
                      "transition-transform duration-300 group-hover:scale-110"
                    )}>
                      <feature.icon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                    </div>

                    <h3 className="text-base sm:text-lg md:text-xl font-semibold tracking-tight mb-2">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-4 sm:mb-6">{feature.description}</p>

                    <div className="flex items-center text-sm font-medium text-muted-foreground group-hover:text-foreground transition-colors">
                      <span>{tx.feature_learn_more || "Batafsil"}</span>
                      <ArrowUpRight className="w-4 h-4 ml-1.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="section-padding-sm sm:section-padding relative overflow-hidden">
        <div className="absolute top-0 right-0 w-1/3 h-full bg-foreground/[0.02] hidden lg:block rounded-l-[80px]" />
        
        <div className="container px-4 sm:px-6 relative">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerContainer}
          >
            <div className="grid lg:grid-cols-2 gap-8 sm:gap-12 lg:gap-20">
              <motion.div variants={fadeInUp}>
                <p className="text-sm font-medium uppercase tracking-widest text-muted-foreground mb-3">{tx.benefits_label || "Nega EduPath"}</p>
                <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight mb-5">
                  {tx.benefits_heading_line1 || "Maqsadga"}
                  <br />
                  <span className="text-muted-foreground">{tx.benefits_heading_line2 || "intiluvchi"}</span>
                  <br />
                  {tx.benefits_heading_line3 || "o'quvchilar uchun"}
                </h2>
                <p className="text-sm sm:text-base text-muted-foreground mb-8 leading-relaxed max-w-md">
                  {tx.benefits_description || "Murakkab qabul jarayonini oddiy va tushunarli qiladigan, sizga moslashgan platforma."}
                </p>
                <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                  <Button size="lg" className="rounded-full">
                    {tx.benefits_cta || "Boshlash"}
                    <ArrowRight className="w-5 h-5" />
                  </Button>
                </Link>
              </motion.div>

              <div className="space-y-3 sm:space-y-4">
                {[
                  { icon: Zap, title: tx.benefit1_title || "Tezkor tavsiyalar", description: tx.benefit1_desc || "AI yordamida bir zumda shaxsiy tavsiyalar oling", color: "bg-accent" },
                  { icon: Shield, title: tx.benefit2_title || "Ma'lumot xavfsizligi", description: tx.benefit2_desc || "Sizning ma'lumotlaringiz har doim himoyalangan va shifrlangan", color: "bg-[hsl(210,85%,55%)]" },
                  { icon: TrendingUp, title: tx.benefit3_title || "Natijalarni kuzatish", description: tx.benefit3_desc || "Batafsil statistika va bosqichlar orqali o'z yo'lingizni kuzating", color: "bg-[hsl(160,70%,45%)]" },
                ].map((benefit, i) => (
                  <motion.div
                    key={benefit.title}
                    variants={fadeInUp}
                    whileHover={{ x: 6 }}
                    className={cn(
                      "flex items-start gap-3 sm:gap-5 p-4 sm:p-6 rounded-2xl",
                      "bg-card border border-foreground/[0.06]",
                      "hover:shadow-lg hover:shadow-foreground/[0.03] transition-all duration-300"
                    )}
                  >
                    <div className={cn(
                      "w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0",
                      benefit.color
                    )}>
                      <benefit.icon className="w-5 h-5 text-white" />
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

      {/* CTA Section */}
      <section className="section-padding-sm sm:section-padding bg-foreground text-background relative overflow-hidden rounded-t-[32px] sm:rounded-t-[48px]">
        <div className="absolute top-0 right-0 w-64 h-64 bg-accent/20 blur-[120px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-[hsl(210,85%,55%)]/15 blur-[100px] pointer-events-none" />
        <div className="container px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="max-w-3xl mx-auto text-center"
          >
            <div className="w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center mx-auto mb-6 sm:mb-8">
              <img src={edupathLogo} alt="EduPath" className="w-10 h-10 sm:w-12 sm:h-12 object-contain invert" />
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight mb-4 sm:mb-6 text-background">
              {tx.cta_heading_line1 || "O'z universitetingizni"}
              <br />
              <span className="text-background/70">{tx.cta_heading_line2 || "topishga tayyormisiz?"}</span>
            </h2>
            <p className="text-sm sm:text-base text-background/60 mb-8 sm:mb-10 max-w-xl mx-auto">
              {tx.cta_description || "Bugun EduPath bilan akademik muvaffaqiyat sari yo'l boshlang. Bepul ro'yxatdan o'ting."}
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <Button 
                  size="lg" 
                  className="bg-background text-foreground hover:bg-background/90 w-full sm:w-auto rounded-full"
                >
                  {tx.cta_primary || "Boshlash"}
                  <ArrowRight className="w-5 h-5" />
                </Button>
              </Link>
              <Link to="/pricing">
                <Button 
                  size="lg" 
                  variant="outline"
                  className="border-background/30 text-background hover:bg-background/10 w-full sm:w-auto rounded-full"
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
