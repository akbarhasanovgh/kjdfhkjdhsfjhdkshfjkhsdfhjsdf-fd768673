import { useState, useRef } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion, useInView } from "framer-motion";
import { Button } from "@/components/ui/button";
import edupathLogo from "@/assets/edupath-logo.png";
import { Layout } from "@/components/Layout";
import { ProductDemo } from "@/components/landing/ProductDemo";
import { useAuth } from "@/lib/auth";
import { useTextMap } from "@/hooks/usePlatformTexts";
import {
  ArrowRight,
  ArrowDownRight,
  GraduationCap,
  Target,
  Users,
  Brain,
  Zap,
  Shield,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

const fadeUp = {
  initial: { opacity: 0, y: 60 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] },
};

const stagger = {
  animate: { transition: { staggerChildren: 0.1, delayChildren: 0.15 } },
};

export default function Index() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { texts: tx } = useTextMap("landing");
  const featuresRef = useRef(null);
  const featuresInView = useInView(featuresRef, { once: true, margin: "-80px" });
  const benefitsRef = useRef(null);
  const benefitsInView = useInView(benefitsRef, { once: true, margin: "-80px" });

  const features = [
    {
      icon: Target,
      num: "01",
      title: tx.feature1_title || "Universitetni topish",
      description: tx.feature1_desc || "AI sizning profilingiz, ballaringiz va qiziqishlaringizga mos universitetlarni tanlaydi",
    },
    {
      icon: GraduationCap,
      num: "02",
      title: tx.feature2_title || "Testga tayyorgarlik",
      description: tx.feature2_desc || "SAT, IELTS va TOEFL bo'yicha mashq testlari va materiallar",
    },
    {
      icon: Users,
      num: "03",
      title: tx.feature3_title || "Faoliyat",
      description: tx.feature3_desc || "Darsdan tashqari faoliyat va g'oyalar to'plami",
    },
    {
      icon: Brain,
      num: "04",
      title: tx.feature4_title || "AI Ustoz",
      description: tx.feature4_desc || "Istalgan vaqtda shaxsiy maslahat beradigan sun'iy intellekt ustozingiz",
    },
  ];

  const benefits = [
    { icon: Zap, title: tx.benefit1_title || "Tezkor tavsiyalar", description: tx.benefit1_desc || "AI yordamida bir zumda shaxsiy tavsiyalar oling" },
    { icon: Shield, title: tx.benefit2_title || "Ma'lumot xavfsizligi", description: tx.benefit2_desc || "Sizning ma'lumotlaringiz har doim himoyalangan va shifrlangan" },
    { icon: TrendingUp, title: tx.benefit3_title || "Natijalarni kuzatish", description: tx.benefit3_desc || "Batafsil statistika va bosqichlar orqali o'z yo'lingizni kuzating" },
  ];

  return (
    <Layout>
      {/* ═══════════════════════════════════════
          HERO — Editorial / Brutalist
         ═══════════════════════════════════════ */}
      <section
        className="relative min-h-[100svh] flex flex-col overflow-hidden border-b-2 border-foreground"
        style={{ backgroundColor: "hsl(var(--landing-bg))" }}
      >
        {/* Thin horizontal lines */}
        <div className="absolute inset-0 pointer-events-none" style={{
          backgroundImage: `repeating-linear-gradient(0deg, transparent, transparent 79px, hsl(var(--landing-fg) / 0.06) 79px, hsl(var(--landing-fg) / 0.06) 80px)`,
        }} />

        {/* Top info bar */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.6 }}
          className="relative z-10 border-b border-foreground/10 px-4 sm:px-8 py-3 flex items-center justify-between text-[10px] sm:text-xs font-bold uppercase tracking-[0.12em] text-foreground/50"
        >
          <span>EduPath [Uzbekistan]</span>
          <span className="hidden sm:block">Ta'lim / Universitetlar / AI</span>
          <span>© {new Date().getFullYear()}</span>
        </motion.div>

        {/* Main hero content */}
        <div className="relative z-10 flex-1 flex flex-col justify-center px-4 sm:px-8 lg:px-16 py-8 sm:py-12">
          <motion.div initial="initial" animate="animate" variants={stagger}>
            {/* Giant headline */}
            <motion.div variants={fadeUp} className="mb-6 sm:mb-10">
              <h1
                className="font-black uppercase leading-[0.85] tracking-[-0.04em]"
                style={{ fontSize: "clamp(2.8rem, 10vw, 10rem)" }}
              >
                <span className="block">EDU</span>
                <span className="block">PATH—</span>
              </h1>
            </motion.div>

            {/* Subtext row */}
            <motion.div
              variants={fadeUp}
              className="flex flex-col md:flex-row md:items-end gap-6 md:gap-12 mb-10 sm:mb-16"
            >
              <div className="max-w-md">
                <p className="text-sm sm:text-base leading-relaxed text-foreground/70">
                  {tx.hero_subtitle || "O'zbekistonning yetakchi ta'lim platformasi. Orzuingizdagi universitetingizga kirishda va umuman sifatli ta'lim olishda yordam beruvchi platforma."}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                  <Button
                    size="lg"
                    className={cn(
                      "h-14 px-8 rounded-none",
                      "bg-foreground text-background",
                      "font-black uppercase tracking-wide text-sm",
                      "border-2 border-foreground",
                      "hover:bg-accent hover:border-accent hover:text-white",
                      "transition-all duration-300"
                    )}
                  >
                    {tx.hero_cta_primary || "Boshlash"}
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </Link>
                <motion.div
                  animate={{ y: [0, 6, 0] }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                >
                  <ArrowDownRight className="w-6 h-6 text-foreground/30" />
                </motion.div>
              </div>
            </motion.div>

            {/* Scroll to Explore text */}
            <motion.div
              variants={fadeUp}
              className="flex items-center gap-3 text-[10px] sm:text-xs font-bold uppercase tracking-[0.15em] text-foreground/40"
            >
              <div className="w-8 h-px bg-foreground/30" />
              <span>Scroll to Explore ↓</span>
            </motion.div>
          </motion.div>
        </div>

        {/* Bottom black strip like reference */}
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ delay: 0.6, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 h-12 sm:h-16 bg-foreground origin-left"
        />
      </section>

      {/* ═══════════════════════════════════════
          PRODUCT DEMO SECTION — Editorial
         ═══════════════════════════════════════ */}
      <section
        className="border-b-2 border-foreground"
        style={{ backgroundColor: "hsl(var(--landing-bg))" }}
      >
        {/* Split layout: left text, right demo */}
        <div className="grid lg:grid-cols-[1fr_1.2fr] min-h-[60vh]">
          {/* Left column */}
          <div className="flex flex-col justify-center px-4 sm:px-8 lg:px-16 py-12 sm:py-16 lg:border-r-2 border-foreground">
            <motion.div
              initial={{ opacity: 0, x: -40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
            >
              <p className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.15em] text-foreground/40 mb-4">
                [Live Demo]
              </p>
              <h2
                className="font-black uppercase leading-[0.9] tracking-[-0.03em] mb-6"
                style={{ fontSize: "clamp(2rem, 5vw, 4.5rem)" }}
              >
                PLATFORMANI
                <br />
                <span className="text-accent">KO'RING</span>
              </h2>
              <p className="text-sm sm:text-base text-foreground/60 leading-relaxed max-w-sm">
                {tx.demo_description || "Dashboard, kurslar, AI ustoz, testlar va boshqa imkoniyatlarni ko'rib chiqing."}
              </p>
            </motion.div>
          </div>

          {/* Right column — demo */}
          <div className="flex items-center justify-center px-4 sm:px-8 py-8 sm:py-12">
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: 0.2 }}
              className="w-full max-w-2xl"
            >
              <ProductDemo />
            </motion.div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════
          FEATURES — Editorial numbered grid
         ═══════════════════════════════════════ */}
      <section
        ref={featuresRef}
        className="border-b-2 border-foreground py-16 sm:py-24 lg:py-32"
        style={{ backgroundColor: "hsl(var(--landing-bg))" }}
      >
        <div className="px-4 sm:px-8 lg:px-16">
          {/* Section header */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={featuresInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.7 }}
            className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-12 sm:mb-20"
          >
            <div>
              <p className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.15em] text-foreground/40 mb-4">
                {tx.features_label || "Imkoniyatlar"}
              </p>
              <h2
                className="font-black uppercase leading-[0.9] tracking-[-0.03em]"
                style={{ fontSize: "clamp(2.2rem, 6vw, 6rem)" }}
              >
                {tx.features_heading_line1 || "MUVAFFAQIYAT"}
                <br />
                {tx.features_heading_line2 || "UCHUN KERAK"}
                <br />
                <span className="text-accent">{tx.features_heading_line3 || "BO'LGAN HAMMA NARSA"}</span>
              </h2>
            </div>
            <p className="text-sm sm:text-base text-foreground/50 max-w-sm leading-relaxed md:text-right">
              {tx.features_description || "Universitetga qabul jarayonining har bir bosqichida sizga yo'ldosh bo'ladigan vositalar."}
            </p>
          </motion.div>

          {/* Feature items — editorial list */}
          <div className="space-y-0">
            {features.map((feature, i) => (
              <motion.div
                key={feature.num}
                initial={{ opacity: 0, y: 30 }}
                animate={featuresInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.6, delay: i * 0.1 }}
              >
                <Link
                  to={user ? "/dashboard" : "/auth?mode=signup"}
                  className="group block border-t-2 border-foreground/15 py-6 sm:py-8 lg:py-10 hover:bg-foreground/[0.03] transition-colors duration-300"
                >
                  <div className="flex items-start gap-4 sm:gap-8 lg:gap-12">
                    {/* Number */}
                    <span className="text-xs sm:text-sm font-bold text-foreground/25 tracking-[0.1em] pt-1 shrink-0">
                      {feature.num}
                    </span>

                    {/* Title */}
                    <h3
                      className="font-black uppercase tracking-[-0.02em] leading-[1] flex-1 group-hover:text-accent transition-colors duration-300"
                      style={{ fontSize: "clamp(1.5rem, 3.5vw, 3.5rem)" }}
                    >
                      {feature.title}
                    </h3>

                    {/* Description — hidden on mobile, shown on lg */}
                    <p className="hidden lg:block text-sm text-foreground/50 max-w-xs leading-relaxed pt-2 shrink-0">
                      {feature.description}
                    </p>

                    {/* Arrow */}
                    <motion.div
                      className="pt-2 shrink-0 text-foreground/20 group-hover:text-accent transition-all duration-300"
                      whileHover={{ x: 4, y: -4 }}
                    >
                      <ArrowDownRight className="w-5 h-5 sm:w-6 sm:h-6 rotate-0 group-hover:-rotate-45 transition-transform duration-300" />
                    </motion.div>
                  </div>

                  {/* Mobile description */}
                  <p className="lg:hidden text-xs sm:text-sm text-foreground/50 mt-2 ml-8 sm:ml-12 leading-relaxed max-w-md">
                    {feature.description}
                  </p>
                </Link>
              </motion.div>
            ))}
            {/* Bottom border */}
            <div className="border-t-2 border-foreground/15" />
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════
          BENEFITS — Split editorial
         ═══════════════════════════════════════ */}
      <section
        ref={benefitsRef}
        className="border-b-2 border-foreground"
        style={{ backgroundColor: "hsl(var(--landing-bg))" }}
      >
        <div className="grid lg:grid-cols-2">
          {/* Left — big text */}
          <div className="px-4 sm:px-8 lg:px-16 py-16 sm:py-24 lg:py-32 lg:border-r-2 border-foreground">
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={benefitsInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.7 }}
            >
              <p className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.15em] text-foreground/40 mb-4">
                {tx.benefits_label || "Nega EduPath"}
              </p>
              <h2
                className="font-black uppercase leading-[0.9] tracking-[-0.03em] mb-8"
                style={{ fontSize: "clamp(2.2rem, 5vw, 5rem)" }}
              >
                {tx.benefits_heading_line1 || "MAQSADGA"}
                <br />
                <span className="text-accent">{tx.benefits_heading_line2 || "INTILUVCHI"}</span>
                <br />
                {tx.benefits_heading_line3 || "O'QUVCHILAR UCHUN"}
              </h2>
              <p className="text-sm sm:text-base text-foreground/50 mb-10 leading-relaxed max-w-sm">
                {tx.benefits_description || "Murakkab qabul jarayonini oddiy va tushunarli qiladigan, sizga moslashgan platforma."}
              </p>
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <Button
                  size="lg"
                  className={cn(
                    "h-14 px-8 rounded-none",
                    "bg-foreground text-background",
                    "font-black uppercase tracking-wide text-sm",
                    "border-2 border-foreground",
                    "hover:bg-accent hover:border-accent hover:text-white",
                    "transition-all duration-300"
                  )}
                >
                  {tx.benefits_cta || "Boshlash"}
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </Link>
            </motion.div>
          </div>

          {/* Right — benefit items */}
          <div className="flex flex-col">
            {benefits.map((benefit, i) => (
              <motion.div
                key={benefit.title}
                initial={{ opacity: 0, x: 30 }}
                animate={benefitsInView ? { opacity: 1, x: 0 } : {}}
                transition={{ duration: 0.6, delay: 0.2 + i * 0.12 }}
                className={cn(
                  "px-4 sm:px-8 lg:px-12 py-8 sm:py-10 flex-1 flex items-start gap-5",
                  i < benefits.length - 1 && "border-b-2 border-foreground/10"
                )}
              >
                <div className="w-12 h-12 bg-foreground flex items-center justify-center shrink-0">
                  <benefit.icon className="w-6 h-6 text-background" />
                </div>
                <div>
                  <h3 className="font-black uppercase tracking-tight text-lg sm:text-xl mb-2">
                    {benefit.title}
                  </h3>
                  <p className="text-sm text-foreground/50 leading-relaxed">
                    {benefit.description}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════
          CTA — Full black with massive type
         ═══════════════════════════════════════ */}
      <section className="bg-foreground text-background py-20 sm:py-28 lg:py-36 relative overflow-hidden">
        {/* Subtle accent glow */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-accent/10 blur-[150px] pointer-events-none" />

        <div className="px-4 sm:px-8 lg:px-16 relative">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="max-w-5xl"
          >
            <div className="flex items-center gap-4 mb-8">
              <img src={edupathLogo} alt="EduPath" className="w-10 h-10 sm:w-14 sm:h-14 object-contain invert" />
              <div className="w-12 h-px bg-background/20" />
            </div>

            <h2
              className="font-black uppercase leading-[0.9] tracking-[-0.03em] mb-8"
              style={{ fontSize: "clamp(2.5rem, 6vw, 7rem)" }}
            >
              {tx.cta_heading_line1 || "O'Z UNIVERSITETINGIZNI"}
              <br />
              <span className="text-accent">{tx.cta_heading_line2 || "TOPISHGA TAYYORMISIZ?"}</span>
            </h2>

            <p className="text-sm sm:text-lg text-background/50 mb-10 sm:mb-14 max-w-xl leading-relaxed">
              {tx.cta_description || "Bugun EduPath bilan akademik muvaffaqiyat sari yo'l boshlang. Bepul ro'yxatdan o'ting."}
            </p>

            <div className="flex flex-col sm:flex-row gap-4">
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <Button
                  size="lg"
                  className={cn(
                    "h-14 px-10 rounded-none",
                    "bg-background text-foreground",
                    "font-black uppercase tracking-wide text-sm",
                    "border-2 border-background",
                    "hover:bg-accent hover:border-accent hover:text-white",
                    "transition-all duration-300",
                    "w-full sm:w-auto"
                  )}
                >
                  {tx.cta_primary || "Boshlash"}
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </Link>
              <Link to="/pricing">
                <Button
                  size="lg"
                  variant="outline"
                  className={cn(
                    "h-14 px-10 rounded-none",
                    "border-2 border-background/30 text-background/80",
                    "font-bold uppercase tracking-wide text-sm",
                    "hover:bg-background hover:text-foreground",
                    "transition-all duration-300",
                    "w-full sm:w-auto"
                  )}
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
