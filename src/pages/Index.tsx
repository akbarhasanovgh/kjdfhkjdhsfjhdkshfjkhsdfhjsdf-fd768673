import { useState } from "react";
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
  ArrowUpRight } from
"lucide-react";
import { cn } from "@/lib/utils";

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
  const [ctaHovered, setCtaHovered] = useState(false);



  const features = [
  {
    icon: Target,
    title: tx.feature1_title || "Universitetni topish",
    description: tx.feature1_desc || "AI sizning profilingiz, ballaringiz va qiziqishlaringizga mos universitetlarni tanlaydi",
    color: "bg-coral",
    accent: "border-coral",
    hoverText: "group-hover:text-coral",
  },
  {
    icon: GraduationCap,
    title: tx.feature2_title || "Testga tayyorgarlik",
    description: tx.feature2_desc || "SAT, IELTS va TOEFL bo'yicha mashq testlari va materiallar",
    color: "bg-blue-brand",
    accent: "border-blue-brand",
    hoverText: "group-hover:text-blue-brand",
  },
  {
    icon: Users,
    title: tx.feature3_title || "Faoliyat",
    description: tx.feature3_desc || "Darsdan tashqari faoliyat va g'oyalar to'plami",
    color: "bg-green-brand",
    accent: "border-green-brand",
    hoverText: "group-hover:text-green-brand",
  },
  {
    icon: Brain,
    title: tx.feature4_title || "AI Ustoz",
    description: tx.feature4_desc || "Istalgan vaqtda shaxsiy maslahat beradigan sun'iy intellekt ustozingiz",
    color: "bg-pink-brand",
    accent: "border-pink-brand",
    hoverText: "group-hover:text-pink-brand",
  }];


  return (
    <Layout>
      {/* ═══════════════════════════════════════
                                HERO — Bauhaus geometric, bold
                               ═══════════════════════════════════════ */}
      <section className="relative min-h-[100svh] flex items-start overflow-hidden bg-background border-b-2 border-foreground">
        {/* Dotted grid background with lines */}
        <div
          className="absolute inset-0 z-0"
          style={{
            backgroundImage: `
              radial-gradient(circle, hsl(var(--muted-foreground) / 0.15) 1px, transparent 1px),
              linear-gradient(hsl(var(--muted-foreground) / 0.07) 1px, transparent 1px),
              linear-gradient(90deg, hsl(var(--muted-foreground) / 0.07) 1px, transparent 1px)
            `,
            backgroundSize: '24px 24px, 24px 24px, 24px 24px',
          }}
        />
        {/* Content */}
        <div className="container relative z-10 px-4 sm:px-6 pt-6 sm:pt-8 md:pt-10 pb-20">
          <motion.div
            initial="initial"
            animate="animate"
            variants={staggerContainer}
            className="flex flex-col items-center text-center">
            
            {/* Heading above demo */}
            <motion.h1
              variants={fadeInUp}
              className="text-xl xs:text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black uppercase tracking-tight mb-6 sm:mb-10 text-center relative">
              <span className="block relative inline-block">
                O'ZBEKISTONNING{" "}
                <span className="relative inline-block">
                  YETAKCHI
                  {/* Crown scribble above YETAKCHI */}
                  <motion.svg
                    initial={{ opacity: 0 }}
                    animate={ctaHovered ? { opacity: 1 } : { opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="absolute left-1/2 -translate-x-1/2 -top-5 sm:-top-8 md:-top-10 w-10 sm:w-16 md:w-20 h-6 sm:h-10 md:h-12 pointer-events-none hidden sm:block"
                    viewBox="0 0 80 48"
                    fill="none"
                  >
                    <motion.path
                      d="M8 38L20 12L32 28L44 8L56 28L68 12L76 38"
                      stroke="hsl(var(--primary))"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={{ pathLength: 0 }}
                      animate={ctaHovered ? { pathLength: 1 } : { pathLength: 0 }}
                      transition={{ duration: 0.6, ease: "easeOut", delay: 0.1 }}
                    />
                    <motion.path
                      d="M4 40H76"
                      stroke="hsl(var(--primary))"
                      strokeWidth="2"
                      strokeLinecap="round"
                      initial={{ pathLength: 0 }}
                      animate={ctaHovered ? { pathLength: 1 } : { pathLength: 0 }}
                      transition={{ duration: 0.3, delay: 0.6, ease: "easeOut" }}
                    />
                    {/* Crown jewels */}
                    <motion.circle
                      cx="20" cy="10" r="2"
                      fill="hsl(var(--primary))"
                      initial={{ opacity: 0, scale: 0 }}
                      animate={ctaHovered ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0 }}
                      transition={{ duration: 0.2, delay: 0.7 }}
                    />
                    <motion.circle
                      cx="44" cy="6" r="2.5"
                      fill="hsl(var(--primary))"
                      initial={{ opacity: 0, scale: 0 }}
                      animate={ctaHovered ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0 }}
                      transition={{ duration: 0.2, delay: 0.75 }}
                    />
                    <motion.circle
                      cx="68" cy="10" r="2"
                      fill="hsl(var(--primary))"
                      initial={{ opacity: 0, scale: 0 }}
                      animate={ctaHovered ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0 }}
                      transition={{ duration: 0.2, delay: 0.8 }}
                    />
                  </motion.svg>
                </span>
              </span>
              <span className="block text-primary relative">
                TA'LIM PLATFORMASI
                {/* Underline scribble under TA'LIM PLATFORMASI */}
                <motion.svg
                  initial={{ opacity: 0 }}
                  animate={ctaHovered ? { opacity: 1 } : { opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="absolute left-0 -bottom-2 sm:-bottom-3 w-full h-4 sm:h-5 pointer-events-none"
                  viewBox="0 0 300 20"
                  fill="none"
                  preserveAspectRatio="none"
                >
                  <motion.path
                    d="M2 12C40 6 80 14 120 10C160 6 200 14 240 8C260 6 280 10 298 12"
                    stroke="hsl(var(--primary))"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={ctaHovered ? { pathLength: 1 } : { pathLength: 0 }}
                    transition={{ duration: 0.5, ease: "easeOut", delay: 0.2 }}
                  />
                  <motion.path
                    d="M10 16C50 10 90 18 130 14C170 10 210 16 250 12C270 10 290 14 298 16"
                    stroke="hsl(var(--primary))"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={ctaHovered ? { pathLength: 1 } : { pathLength: 0 }}
                    transition={{ duration: 0.5, ease: "easeOut", delay: 0.4 }}
                  />
                </motion.svg>
              </span>
            </motion.h1>

            {/* Product Demo with side scribbles */}
            <motion.div
              variants={fadeInUp}
              className="w-full max-w-3xl mb-4 sm:mb-6 relative">
              
              <ProductDemo />

              {/* Left side scribble bracket pointing to demo */}
              <motion.svg
                initial={{ opacity: 0 }}
                animate={ctaHovered ? { opacity: 1 } : { opacity: 0 }}
                transition={{ duration: 0.3, delay: 0.3 }}
                className="absolute -left-8 sm:-left-12 md:-left-16 top-1/2 -translate-y-1/2 w-8 sm:w-10 md:w-14 h-24 sm:h-32 pointer-events-none hidden sm:block"
                viewBox="0 0 50 120"
                fill="none"
              >
                <motion.path
                  d="M40 8C20 8 10 20 10 40C10 50 12 55 14 60C12 65 10 70 10 80C10 100 20 112 40 112"
                  stroke="hsl(var(--primary))"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={ctaHovered ? { pathLength: 1 } : { pathLength: 0 }}
                  transition={{ duration: 0.7, ease: "easeOut", delay: 0.3 }}
                />
                <motion.path
                  d="M14 60L4 56M14 60L4 64"
                  stroke="hsl(var(--primary))"
                  strokeWidth="2"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={ctaHovered ? { pathLength: 1 } : { pathLength: 0 }}
                  transition={{ duration: 0.3, delay: 0.9, ease: "easeOut" }}
                />
              </motion.svg>

              {/* Right side scribble bracket pointing to demo */}
              <motion.svg
                initial={{ opacity: 0 }}
                animate={ctaHovered ? { opacity: 1 } : { opacity: 0 }}
                transition={{ duration: 0.3, delay: 0.3 }}
                className="absolute -right-8 sm:-right-12 md:-right-16 top-1/2 -translate-y-1/2 w-8 sm:w-10 md:w-14 h-24 sm:h-32 pointer-events-none hidden sm:block"
                viewBox="0 0 50 120"
                fill="none"
              >
                <motion.path
                  d="M10 8C30 8 40 20 40 40C40 50 38 55 36 60C38 65 40 70 40 80C40 100 30 112 10 112"
                  stroke="hsl(var(--primary))"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={ctaHovered ? { pathLength: 1 } : { pathLength: 0 }}
                  transition={{ duration: 0.7, ease: "easeOut", delay: 0.4 }}
                />
                <motion.path
                  d="M36 60L46 56M36 60L46 64"
                  stroke="hsl(var(--primary))"
                  strokeWidth="2"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={ctaHovered ? { pathLength: 1 } : { pathLength: 0 }}
                  transition={{ duration: 0.3, delay: 1.0, ease: "easeOut" }}
                />
              </motion.svg>
            </motion.div>

            {/* Description */}
            <motion.p variants={fadeInUp} className="text-muted-foreground text-sm sm:text-base max-w-lg mb-6">
              Orzuingizdagi universitetingizga kirishda va umuman sifatli ta'lim olishda yordam beruvchi platforma!
            </motion.p>

            {/* CTA with scribble annotations */}
            <motion.div variants={fadeInUp} className="relative">
              <div
                onMouseEnter={() => setCtaHovered(true)}
                onMouseLeave={() => setCtaHovered(false)}
              >
                <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                  <Button size="lg" className="group px-10 text-base relative z-10">
                    {tx.hero_cta_primary || "Boshlash"}
                    <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
                  </Button>
                </Link>
              </div>

              {/* Scribble arrows pointing to button */}
              {/* Left scribble arrow */}
              <motion.svg
                initial={{ opacity: 0, pathLength: 0 }}
                animate={ctaHovered ? { opacity: 1 } : { opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="absolute -left-16 sm:-left-20 top-1/2 -translate-y-1/2 w-14 h-10 pointer-events-none hidden sm:block"
                viewBox="0 0 56 40"
                fill="none"
              >
                <motion.path
                  d="M2 30C10 28 20 20 30 18C35 17 42 16 48 14L42 8"
                  stroke="hsl(var(--primary))"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={ctaHovered ? { pathLength: 1 } : { pathLength: 0 }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                />
                <motion.path
                  d="M48 14L44 22"
                  stroke="hsl(var(--primary))"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={ctaHovered ? { pathLength: 1 } : { pathLength: 0 }}
                  transition={{ duration: 0.3, delay: 0.4, ease: "easeOut" }}
                />
              </motion.svg>

              {/* Right scribble arrow */}
              <motion.svg
                initial={{ opacity: 0 }}
                animate={ctaHovered ? { opacity: 1 } : { opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="absolute -right-16 sm:-right-20 top-1/2 -translate-y-1/2 w-14 h-10 pointer-events-none hidden sm:block"
                viewBox="0 0 56 40"
                fill="none"
              >
                <motion.path
                  d="M54 30C46 28 36 20 26 18C21 17 14 16 8 14L14 8"
                  stroke="hsl(var(--primary))"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={ctaHovered ? { pathLength: 1 } : { pathLength: 0 }}
                  transition={{ duration: 0.5, ease: "easeOut", delay: 0.1 }}
                />
                <motion.path
                  d="M8 14L12 22"
                  stroke="hsl(var(--primary))"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={ctaHovered ? { pathLength: 1 } : { pathLength: 0 }}
                  transition={{ duration: 0.3, delay: 0.5, ease: "easeOut" }}
                />
              </motion.svg>

              {/* Top scribble circle */}
              <motion.svg
                initial={{ opacity: 0 }}
                animate={ctaHovered ? { opacity: 1 } : { opacity: 0 }}
                transition={{ duration: 0.3, delay: 0.2 }}
                className="absolute left-1/2 -translate-x-1/2 -top-10 w-32 h-8 pointer-events-none"
                viewBox="0 0 128 32"
                fill="none"
              >
                <motion.path
                  d="M10 20C20 8 40 4 64 4C88 4 108 8 118 20"
                  stroke="hsl(var(--primary))"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeDasharray="4 4"
                  initial={{ pathLength: 0 }}
                  animate={ctaHovered ? { pathLength: 1 } : { pathLength: 0 }}
                  transition={{ duration: 0.6, delay: 0.2, ease: "easeOut" }}
                />
              </motion.svg>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="section-padding-sm sm:section-padding border-b-2 border-foreground bg-secondary">
        <div className="container px-4 sm:px-6">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerContainer}>
            
            {/* Section Header */}
            <motion.div variants={fadeInUp} className="mb-8 sm:mb-12 md:mb-20">
              <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
                <div>
                  <p className="text-base sm:text-lg font-bold uppercase tracking-wide text-muted-foreground mb-4">{tx.features_label || "Bizning imkoniyatlar"}</p>
                  <h2 className="text-headline">
                    {tx.features_heading_line1 || "MUVAFFAQIYAT"}
                    <br />
                    {tx.features_heading_line2 || "UCHUN KERAK"}
                    <br />
                    <span className="text-primary">{tx.features_heading_line3 || "BO'LGAN HAMMA NARSA"}</span>
                  </h2>
                </div>
                <p className="text-muted-foreground max-w-md leading-relaxed md:text-right">
                  {tx.features_description || "Universitetga qabul jarayonining har bir bosqichida sizga yo'ldosh bo'ladigan vositalar."}
                </p>
              </div>
            </motion.div>

            {/* Feature Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 md:gap-6">
              {features.map((feature, i) =>
              <motion.div
                key={feature.title}
                variants={fadeInUp}
                whileHover={{ y: -8 }}
                transition={{ type: "spring", stiffness: 400 }}
                className="group">
                
                  <div className={cn(
                  "h-full overflow-hidden",
                  "bg-card border-2 border-foreground",
                  "hover:shadow-brutal transition-all duration-300"
                )}>
                    <div className={cn("h-1.5", feature.color)} />
                    <div className="p-5 sm:p-6 md:p-8 lg:p-10">
                      <div className={cn(
                      "w-11 h-11 sm:w-14 sm:h-14 md:w-16 md:h-16 mb-4 sm:mb-6",
                      "flex items-center justify-center",
                      feature.color,
                      "transition-transform duration-300 group-hover:scale-110"
                    )}>
                        <feature.icon className="w-5 h-5 sm:w-7 sm:h-7 md:w-8 md:h-8 text-background" />
                      </div>

                      <h3 className={cn("text-base sm:text-xl md:text-2xl font-bold uppercase tracking-tight mb-2 sm:mb-3 transition-colors", feature.hoverText)}>{feature.title}</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed mb-4 sm:mb-6">{feature.description}</p>

                      <div className={cn("flex items-center text-sm font-bold uppercase tracking-wide text-muted-foreground transition-colors", feature.hoverText)}>
                        <span>{tx.feature_learn_more || "Batafsil"}</span>
                        <ArrowUpRight className="w-4 h-4 ml-2 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="section-padding-sm sm:section-padding border-b-2 border-foreground relative overflow-hidden">
        <div className="absolute top-0 right-0 w-1/3 h-full bg-foreground/5 hidden lg:block" />
        
        <div className="container px-4 sm:px-6 relative">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerContainer}>
            
            <div className="grid lg:grid-cols-2 gap-8 sm:gap-12 lg:gap-20">
              <motion.div variants={fadeInUp}>
                <p className="text-base sm:text-lg font-bold uppercase tracking-wide text-muted-foreground mb-4">{tx.benefits_label || "Nega EduPath"}</p>
                <h2 className="text-headline mb-6">
                  {tx.benefits_heading_line1 || "MAQSADGA"}
                  <br />
                  <span className="text-primary">{tx.benefits_heading_line2 || "INTILUVCHI"}</span>
                  <br />
                  {tx.benefits_heading_line3 || "O'QUVCHILAR UCHUN"}
                </h2>
                <p className="text-base sm:text-lg text-muted-foreground mb-8 sm:mb-10 leading-relaxed max-w-md">
                  {tx.benefits_description || "Murakkab qabul jarayonini oddiy va tushunarli qiladigan, sizga moslashgan platforma."}
                </p>
                <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                  <Button size="lg" className="shadow-brutal">
                    {tx.benefits_cta || "Boshlash"}
                    <ArrowRight className="w-5 h-5" />
                  </Button>
                </Link>
              </motion.div>

              <div className="space-y-3 sm:space-y-4">
                {[
                { icon: Zap, title: tx.benefit1_title || "Tezkor tavsiyalar", description: tx.benefit1_desc || "AI yordamida bir zumda shaxsiy tavsiyalar oling", color: "bg-accent" },
                { icon: Shield, title: tx.benefit2_title || "Ma'lumot xavfsizligi", description: tx.benefit2_desc || "Sizning ma'lumotlaringiz har doim himoyalangan va shifrlangan", color: "bg-blue-brand" },
                { icon: TrendingUp, title: tx.benefit3_title || "Natijalarni kuzatish", description: tx.benefit3_desc || "Batafsil statistika va bosqichlar orqali o'z yo'lingizni kuzating", color: "bg-green-brand" }].
                map((benefit, i) =>
                <motion.div
                  key={benefit.title}
                  variants={fadeInUp}
                  whileHover={{ x: 8 }}
                  className={cn(
                    "flex items-start gap-3 sm:gap-5 p-4 sm:p-6",
                    "bg-card border-2 border-foreground",
                    "hover:shadow-brutal-sm transition-all duration-300"
                  )}>
                  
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
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="section-padding-sm sm:section-padding bg-primary text-primary-foreground relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-pink-brand/30 blur-[120px] pointer-events-none" />
        <div className="container px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="max-w-4xl mx-auto text-center">
            
            <div className="w-14 h-14 sm:w-20 sm:h-20 flex items-center justify-center mx-auto mb-6 sm:mb-10">
              <img src={edupathLogo} alt="EduPath" className="w-10 h-10 sm:w-16 sm:h-16 object-contain dark:invert-0 invert" />
            </div>
            <h2 className="text-title sm:text-headline mb-5 sm:mb-8 text-background">
              {tx.cta_heading_line1 || "O'Z UNIVERSITETINGIZNI"}
              <br />
              <span className="text-primary-foreground">{tx.cta_heading_line2 || "TOPISHGA TAYYORMISIZ?"}</span>
            </h2>
            <p className="text-sm sm:text-lg text-background/70 mb-8 sm:mb-12 max-w-xl mx-auto">
              {tx.cta_description || "Bugun EduPath bilan akademik muvaffaqiyat sari yo'l boshlang. Bepul ro'yxatdan o'ting."}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <Button
                  size="lg"
                  className="bg-background text-foreground border-2 border-background hover:bg-transparent hover:text-background w-full sm:w-auto shadow-brutal">
                  
                  {tx.cta_primary || "Boshlash"}
                  <ArrowRight className="w-5 h-5" />
                </Button>
              </Link>
              <Link to="/pricing">
                <Button
                  size="lg"
                  variant="outline"
                  className="border-2 border-background text-background hover:bg-background hover:text-foreground w-full sm:w-auto">
                  
                  {tx.cta_secondary || "Obuna rejalarini ko'rish"}
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </Layout>);

}