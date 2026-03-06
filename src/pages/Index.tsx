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

const fadeInUp = {
  initial: { opacity: 0, y: 30 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] }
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
      {/* Hero Section — Warm Futurism */}
      <section className="relative min-h-[100vh] flex items-center justify-center overflow-hidden">
        {/* Atmospheric gradient background */}
        <div className="absolute inset-0 hero-warm-gradient" />
        
        {/* Soft floating orbs */}
        <motion.div
          className="absolute top-[15%] left-[10%] w-[400px] h-[400px] rounded-full bg-[hsl(25,90%,80%)] opacity-30 blur-[120px]"
          animate={{ 
            x: [0, 30, -20, 0], 
            y: [0, -20, 15, 0],
            scale: [1, 1.1, 0.95, 1]
          }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute bottom-[10%] right-[5%] w-[350px] h-[350px] rounded-full bg-[hsl(280,60%,80%)] opacity-25 blur-[100px]"
          animate={{ 
            x: [0, -25, 15, 0], 
            y: [0, 20, -10, 0],
            scale: [1, 0.9, 1.05, 1]
          }}
          transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute top-[40%] right-[20%] w-[250px] h-[250px] rounded-full bg-[hsl(200,70%,85%)] opacity-30 blur-[80px]"
          animate={{ 
            x: [0, 15, -10, 0], 
            y: [0, -15, 20, 0]
          }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        />
        
        {/* Subtle grain texture overlay */}
        <div className="absolute inset-0 opacity-[0.03] bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIzMDAiIGhlaWdodD0iMzAwIj48ZmlsdGVyIGlkPSJhIj48ZmVUdXJidWxlbmNlIHR5cGU9ImZyYWN0YWxOb2lzZSIgYmFzZUZyZXF1ZW5jeT0iLjc1IiBzdGl0Y2hUaWxlcz0ic3RpdGNoIi8+PC9maWx0ZXI+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsdGVyPSJ1cmwoI2EpIi8+PC9zdmc+')]" />

        {/* Content */}
        <div className="container relative z-10 px-4 sm:px-6 py-20 sm:py-32 md:py-40 lg:py-48">
          <motion.div
            initial="initial"
            animate="animate"
            variants={staggerContainer}
            className="max-w-3xl mx-auto text-center flex flex-col items-center"
          >
            {/* Subtle pill badge */}
            <motion.div variants={fadeInUp} className="mb-8 sm:mb-10">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-foreground/5 backdrop-blur-sm border border-foreground/10 text-sm text-foreground/60 tracking-wide">
                <Sparkles className="w-3.5 h-3.5 text-accent" />
                <span>{tx.hero_badge || "AI bilan ishlaydigan platforma"}</span>
              </div>
            </motion.div>

            {/* Heading — large, airy, modern */}
            <motion.h1 
              variants={fadeInUp}
              className="text-[clamp(2.5rem,6vw,5.5rem)] font-semibold leading-[1.05] tracking-[-0.03em] mb-6 sm:mb-8 text-foreground/90"
            >
              {tx.hero_line1 || "Orzuingizdagi"}
              <br />
              <span className="text-foreground/50">{tx.hero_line2 || "universitetga"}</span>
              <br />
              {tx.hero_line3 || "yo'l oching"}
            </motion.h1>

            {/* Subtitle */}
            <motion.p 
              variants={fadeInUp}
              className="text-base sm:text-lg text-foreground/45 max-w-lg mx-auto mb-10 sm:mb-14 leading-relaxed tracking-wide font-light"
            >
              {tx.hero_subtitle || "Sun'iy intellekt yordamida universitetga qabul jarayonini osonlashtiring"}
            </motion.p>

            {/* CTA — clean, minimal */}
            <motion.div variants={fadeInUp} className="flex flex-col sm:flex-row gap-3 sm:gap-4 w-full max-w-sm sm:max-w-none sm:w-auto">
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <Button 
                  size="lg" 
                  className="w-full sm:w-auto rounded-full px-8 bg-foreground text-background hover:bg-foreground/90 shadow-lg shadow-foreground/10 transition-all duration-300 hover:shadow-xl hover:shadow-foreground/15"
                >
                  {tx.hero_cta_primary || "Boshlash"}
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
              <Link to="/pricing">
                <Button 
                  size="lg" 
                  variant="ghost"
                  className="w-full sm:w-auto rounded-full px-8 text-foreground/60 hover:text-foreground hover:bg-foreground/5 transition-all duration-300"
                >
                  {tx.cta_secondary || "Batafsil"}
                </Button>
              </Link>
            </motion.div>
          </motion.div>
        </div>

        {/* Bottom fade */}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-background to-transparent" />
      </section>
      {/* Product Demo - Apple-style animated showcase */}
      <ProductDemo />

      {/* Features Section */}
      <section className="section-padding-sm sm:section-padding">
        <div className="container px-4 sm:px-6">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerContainer}
          >
            {/* Section Header */}
            <motion.div variants={fadeInUp} className="mb-8 sm:mb-12 md:mb-20 text-center max-w-2xl mx-auto">
              <p className="text-sm font-medium uppercase tracking-[0.15em] text-foreground/40 mb-4">{tx.features_label || "Imkoniyatlar"}</p>
              <h2 className="text-[clamp(1.75rem,4vw,3.5rem)] font-semibold tracking-[-0.02em] leading-[1.1] text-foreground/85">
                {tx.features_heading_line1 || "Muvaffaqiyat uchun"}
                <br />
                <span className="text-foreground/45">{tx.features_heading_line3 || "kerak bo'lgan hamma narsa"}</span>
              </h2>
            </motion.div>

            {/* Feature Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 max-w-4xl mx-auto">
              {features.map((feature, i) => (
                <motion.div
                  key={feature.title}
                  variants={fadeInUp}
                  whileHover={{ y: -4, transition: { duration: 0.3 } }}
                  className="group"
                >
                  <div className="p-6 sm:p-8 h-full rounded-2xl bg-foreground/[0.02] border border-foreground/[0.06] hover:bg-foreground/[0.04] hover:border-foreground/[0.1] transition-all duration-500">
                    {/* Icon */}
                    <div className={cn(
                      "w-10 h-10 sm:w-12 sm:h-12 mb-5 rounded-xl flex items-center justify-center",
                      feature.color, "opacity-80"
                    )}>
                      <feature.icon className="w-5 h-5 sm:w-6 sm:h-6 text-background" />
                    </div>

                    <h3 className="text-base sm:text-lg font-medium tracking-tight mb-2 text-foreground/80">{feature.title}</h3>
                    <p className="text-sm text-foreground/40 leading-relaxed">{feature.description}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="section-padding-sm sm:section-padding relative overflow-hidden">
        {/* Soft atmospheric glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] bg-[hsl(25,80%,90%)] opacity-20 blur-[150px] pointer-events-none" />
        
        <div className="container px-4 sm:px-6 relative">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerContainer}
          >
            <div className="grid lg:grid-cols-2 gap-8 sm:gap-12 lg:gap-20 items-center">
              {/* Left Content */}
              <motion.div variants={fadeInUp}>
                <p className="text-sm font-medium uppercase tracking-[0.15em] text-foreground/40 mb-4">{tx.benefits_label || "Nega EduPath"}</p>
                <h2 className="text-[clamp(1.75rem,4vw,3.5rem)] font-semibold tracking-[-0.02em] leading-[1.1] mb-6 text-foreground/85">
                  {tx.benefits_heading_line1 || "Maqsadga"}
                  <br />
                  <span className="text-foreground/45">{tx.benefits_heading_line2 || "intiluvchi"}</span>
                  <br />
                  {tx.benefits_heading_line3 || "o'quvchilar uchun"}
                </h2>
                <p className="text-base text-foreground/40 mb-8 leading-relaxed max-w-md">
                  {tx.benefits_description || "Murakkab qabul jarayonini oddiy va tushunarli qiladigan, sizga moslashgan platforma."}
                </p>
                <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                  <Button size="lg" className="rounded-full px-8">
                    {tx.benefits_cta || "Boshlash"}
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                </Link>
              </motion.div>

              {/* Right - Benefit Cards */}
              <div className="space-y-3">
                {[
                  { icon: Zap, title: tx.benefit1_title || "Tezkor tavsiyalar", description: tx.benefit1_desc || "AI yordamida bir zumda shaxsiy tavsiyalar oling" },
                  { icon: Shield, title: tx.benefit2_title || "Ma'lumot xavfsizligi", description: tx.benefit2_desc || "Sizning ma'lumotlaringiz har doim himoyalangan va shifrlangan" },
                  { icon: TrendingUp, title: tx.benefit3_title || "Natijalarni kuzatish", description: tx.benefit3_desc || "Batafsil statistika va bosqichlar orqali o'z yo'lingizni kuzating" },
                ].map((benefit) => (
                  <motion.div
                    key={benefit.title}
                    variants={fadeInUp}
                    whileHover={{ x: 4, transition: { duration: 0.3 } }}
                    className="flex items-start gap-4 p-5 rounded-xl bg-foreground/[0.02] border border-foreground/[0.06] hover:bg-foreground/[0.04] transition-all duration-500"
                  >
                    <div className="w-10 h-10 rounded-lg bg-foreground/[0.06] flex items-center justify-center shrink-0">
                      <benefit.icon className="w-5 h-5 text-foreground/50" />
                    </div>
                    <div>
                      <h3 className="font-medium tracking-tight mb-1 text-foreground/80">{benefit.title}</h3>
                      <p className="text-foreground/40 text-sm leading-relaxed">{benefit.description}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="section-padding-sm sm:section-padding relative overflow-hidden">
        {/* Warm gradient background for CTA */}
        <div className="absolute inset-0 hero-warm-gradient opacity-60" />
        <div className="absolute top-0 right-0 w-64 h-64 bg-[hsl(280,60%,85%)] opacity-20 blur-[120px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-[hsl(25,80%,85%)] opacity-20 blur-[100px] pointer-events-none" />
        
        <div className="container px-4 sm:px-6 relative">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="max-w-2xl mx-auto text-center"
          >
            <div className="w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center mx-auto mb-8">
              <img src={edupathLogo} alt="EduPath" className="w-10 h-10 sm:w-12 sm:h-12 object-contain" />
            </div>
            <h2 className="text-[clamp(1.75rem,4vw,3.5rem)] font-semibold tracking-[-0.02em] leading-[1.1] mb-5 text-foreground/85">
              {tx.cta_heading_line1 || "Universitetingizni"}
              <br />
              <span className="text-foreground/45">{tx.cta_heading_line2 || "topishga tayyormisiz?"}</span>
            </h2>
            <p className="text-base text-foreground/40 mb-10 max-w-lg mx-auto leading-relaxed">
              {tx.cta_description || "Bugun EduPath bilan akademik muvaffaqiyat sari yo'l boshlang. Bepul ro'yxatdan o'ting."}
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <Button 
                  size="lg" 
                  className="rounded-full px-8 bg-foreground text-background hover:bg-foreground/90 w-full sm:w-auto"
                >
                  {tx.cta_primary || "Boshlash"}
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
              <Link to="/pricing">
                <Button 
                  size="lg" 
                  variant="ghost"
                  className="rounded-full px-8 text-foreground/60 hover:text-foreground w-full sm:w-auto"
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
