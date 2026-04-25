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
  ArrowUpRight,
  Sparkles,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";

const fadeInUp = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
};

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.05,
    },
  },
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
      tone: { bg: "bg-sky-500/10", ring: "ring-sky-500/20", icon: "text-sky-500", glow: "from-sky-500/20" },
    },
    {
      icon: GraduationCap,
      title: tx.feature2_title || "Testga tayyorgarlik",
      description: tx.feature2_desc || "SAT, IELTS va AP bo'yicha mashq testlari va materiallar",
      tone: { bg: "bg-violet-500/10", ring: "ring-violet-500/20", icon: "text-violet-500", glow: "from-violet-500/20" },
    },
    {
      icon: Users,
      title: tx.feature3_title || "Faoliyat",
      description: tx.feature3_desc || "Darsdan tashqari faoliyat va g'oyalar to'plami",
      tone: { bg: "bg-emerald-500/10", ring: "ring-emerald-500/20", icon: "text-emerald-500", glow: "from-emerald-500/20" },
    },
    {
      icon: Brain,
      title: tx.feature4_title || "AI Ustoz",
      description: tx.feature4_desc || "Istalgan vaqtda shaxsiy maslahat beradigan sun'iy intellekt ustozingiz",
      tone: { bg: "bg-rose-500/10", ring: "ring-rose-500/20", icon: "text-rose-500", glow: "from-rose-500/20" },
    },
  ];

  const benefits = [
    {
      icon: Zap,
      title: tx.benefit1_title || "Tezkor tavsiyalar",
      description: tx.benefit1_desc || "AI yordamida bir zumda shaxsiy tavsiyalar oling",
      tone: { bg: "bg-amber-500/10", ring: "ring-amber-500/20", icon: "text-amber-500" },
    },
    {
      icon: Shield,
      title: tx.benefit2_title || "Ma'lumot xavfsizligi",
      description: tx.benefit2_desc || "Sizning ma'lumotlaringiz har doim himoyalangan va shifrlangan",
      tone: { bg: "bg-sky-500/10", ring: "ring-sky-500/20", icon: "text-sky-500" },
    },
    {
      icon: TrendingUp,
      title: tx.benefit3_title || "Natijalarni kuzatish",
      description: tx.benefit3_desc || "Batafsil statistika va bosqichlar orqali o'z yo'lingizni kuzating",
      tone: { bg: "bg-emerald-500/10", ring: "ring-emerald-500/20", icon: "text-emerald-500" },
    },
  ];

  return (
    <Layout>
      {/* ═══════════════════════════════════════
                          HERO
         ═══════════════════════════════════════ */}
      <section className="relative min-h-[100svh] flex items-start overflow-hidden bg-background">
        {/* Ambient glows */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-[640px] w-[1100px] rounded-full bg-gradient-to-br from-primary/25 via-sky-500/15 to-transparent blur-3xl" />
          <div className="absolute top-40 -left-40 h-[420px] w-[420px] rounded-full bg-gradient-to-br from-violet-500/20 to-transparent blur-3xl" />
          <div className="absolute top-60 -right-40 h-[420px] w-[420px] rounded-full bg-gradient-to-br from-rose-500/15 to-transparent blur-3xl" />
        </div>
        {/* Subtle dot grid */}
        <div
          className="pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]"
          style={{
            backgroundImage: `radial-gradient(circle, hsl(var(--muted-foreground) / 0.18) 1px, transparent 1px)`,
            backgroundSize: '22px 22px',
          }}
        />

        <div className="container relative z-10 px-4 sm:px-6 pt-10 sm:pt-16 md:pt-20 pb-20">
          <motion.div
            initial="initial"
            animate="animate"
            variants={staggerContainer}
            className="flex flex-col items-center text-center"
          >
            {/* Pill badge */}
            <motion.div variants={fadeInUp}>
              <div className="inline-flex items-center gap-2 rounded-full bg-card/60 backdrop-blur-xl border border-border/60 px-3.5 py-1.5 mb-7 shadow-sm">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                <span className="text-xs font-medium text-muted-foreground">O'zbekistonning yetakchi AI ta'lim platformasi</span>
              </div>
            </motion.div>

            {/* Heading */}
            <motion.h1
              variants={fadeInUp}
              className="text-4xl xs:text-5xl sm:text-6xl md:text-7xl font-semibold tracking-tight mb-5 max-w-4xl"
            >
              Orzuingizdagi <span className="bg-gradient-to-br from-primary via-sky-500 to-violet-500 bg-clip-text text-transparent">universitetga</span>
              <br className="hidden sm:block" />
              <span className="sm:inline"> </span>AI bilan tayyorlaning
            </motion.h1>

            {/* Description */}
            <motion.p
              variants={fadeInUp}
              className="text-muted-foreground text-base sm:text-lg max-w-2xl mb-8 leading-relaxed"
            >
              SAT, IELTS, AP va DTM uchun shaxsiylashtirilgan tayyorgarlik. Universitet topish, insho yozish va
              roadmap yaratish — bitta platformada.
            </motion.p>

            {/* CTAs */}
            <motion.div variants={fadeInUp} className="flex flex-col sm:flex-row items-center gap-3 mb-12">
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <Button
                  size="lg"
                  className="group h-12 px-7 rounded-full text-base font-semibold shadow-xl shadow-primary/25"
                >
                  {tx.hero_cta_primary || "Bepul boshlash"}
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Button>
              </Link>
              <Link to="/pricing">
                <Button
                  size="lg"
                  variant="ghost"
                  className="h-12 px-6 rounded-full text-base font-medium bg-card/60 backdrop-blur-xl border border-border/60 hover:bg-card/80"
                >
                  Obuna rejalari
                </Button>
              </Link>
            </motion.div>

            {/* Trust line */}
            <motion.div
              variants={fadeInUp}
              className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground mb-10"
            >
              {["Bepul ro'yxat", "Kredit karta talab qilinmaydi", "AI Ustoz qo'llab-quvvatlash"].map((item) => (
                <span key={item} className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-500" strokeWidth={3} />
                  {item}
                </span>
              ))}
            </motion.div>

            {/* Product Demo */}
            <motion.div
              variants={fadeInUp}
              className="w-full max-w-5xl relative"
            >
              <div className="relative rounded-3xl bg-card/40 backdrop-blur-2xl border border-border/60 p-2 sm:p-3 shadow-2xl shadow-primary/10">
                <div className="absolute -inset-px rounded-3xl bg-gradient-to-br from-primary/30 via-transparent to-violet-500/20 -z-10 blur-xl opacity-60" />
                <div className="overflow-hidden rounded-2xl">
                  <ProductDemo />
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ═══════════════════════════════════════
                          FEATURES
         ═══════════════════════════════════════ */}
      <section className="relative py-20 sm:py-28 overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute top-20 right-0 h-[480px] w-[480px] rounded-full bg-gradient-to-bl from-primary/10 to-transparent blur-3xl" />
        </div>

        <div className="container relative px-4 sm:px-6 max-w-6xl mx-auto">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-80px" }}
            variants={staggerContainer}
          >
            {/* Section Header */}
            <motion.div variants={fadeInUp} className="text-center mb-14 sm:mb-20">
              <div className="inline-flex items-center gap-2 rounded-full bg-card/60 backdrop-blur-xl border border-border/60 px-3 py-1 mb-5">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {tx.features_label || "Imkoniyatlar"}
                </span>
              </div>
              <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight mb-4">
                Muvaffaqiyat uchun <br className="hidden sm:block" />
                <span className="bg-gradient-to-br from-primary to-violet-500 bg-clip-text text-transparent">
                  hamma narsa bir joyda
                </span>
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                {tx.features_description || "Universitetga qabul jarayonining har bir bosqichida sizga yo'ldosh bo'ladigan vositalar."}
              </p>
            </motion.div>

            {/* Feature Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
              {features.map((feature) => (
                <motion.div
                  key={feature.title}
                  variants={fadeInUp}
                  whileHover={{ y: -4 }}
                  transition={{ type: "spring", stiffness: 300, damping: 25 }}
                  className="group relative"
                >
                  {/* Hover glow */}
                  <div
                    className={cn(
                      "absolute -inset-px rounded-3xl bg-gradient-to-br to-transparent opacity-0 group-hover:opacity-100 transition-opacity blur-xl -z-10",
                      feature.tone.glow
                    )}
                  />
                  <div className="relative h-full rounded-3xl bg-card/60 backdrop-blur-xl border border-border/60 group-hover:border-primary/40 p-6 sm:p-8 transition-colors">
                    <div
                      className={cn(
                        "w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center mb-5 ring-1 ring-inset",
                        feature.tone.bg,
                        feature.tone.ring
                      )}
                    >
                      <feature.icon className={cn("w-6 h-6 sm:w-7 sm:h-7", feature.tone.icon)} strokeWidth={2.2} />
                    </div>
                    <h3 className="text-lg sm:text-xl font-semibold tracking-tight mb-2">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-5">{feature.description}</p>
                    <div className="inline-flex items-center text-sm font-medium text-foreground/70 group-hover:text-primary transition-colors">
                      <span>{tx.feature_learn_more || "Batafsil"}</span>
                      <ArrowUpRight className="w-4 h-4 ml-1 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ═══════════════════════════════════════
                          BENEFITS
         ═══════════════════════════════════════ */}
      <section className="relative py-20 sm:py-28 overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute top-1/2 -left-40 h-[400px] w-[400px] rounded-full bg-gradient-to-br from-violet-500/10 to-transparent blur-3xl" />
        </div>

        <div className="container relative px-4 sm:px-6 max-w-6xl mx-auto">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-80px" }}
            variants={staggerContainer}
          >
            <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-start">
              <motion.div variants={fadeInUp}>
                <div className="inline-flex items-center gap-2 rounded-full bg-card/60 backdrop-blur-xl border border-border/60 px-3 py-1 mb-5">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    {tx.benefits_label || "Nega EduPath"}
                  </span>
                </div>
                <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight mb-5">
                  Maqsadga <br />
                  <span className="bg-gradient-to-br from-primary to-sky-500 bg-clip-text text-transparent">
                    intiluvchi
                  </span>{" "}
                  o'quvchilar uchun
                </h2>
                <p className="text-base sm:text-lg text-muted-foreground mb-8 leading-relaxed max-w-md">
                  {tx.benefits_description || "Murakkab qabul jarayonini oddiy va tushunarli qiladigan, sizga moslashgan platforma."}
                </p>
                <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                  <Button
                    size="lg"
                    className="group h-12 px-6 rounded-full text-base font-semibold shadow-xl shadow-primary/25"
                  >
                    {tx.benefits_cta || "Boshlash"}
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </Button>
                </Link>
              </motion.div>

              <div className="space-y-3 sm:space-y-4">
                {benefits.map((benefit) => (
                  <motion.div
                    key={benefit.title}
                    variants={fadeInUp}
                    whileHover={{ x: 4 }}
                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                    className="flex items-start gap-4 p-5 sm:p-6 rounded-3xl bg-card/60 backdrop-blur-xl border border-border/60 hover:border-primary/40 transition-colors"
                  >
                    <div
                      className={cn(
                        "w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ring-1 ring-inset",
                        benefit.tone.bg,
                        benefit.tone.ring
                      )}
                    >
                      <benefit.icon className={cn("w-5 h-5", benefit.tone.icon)} strokeWidth={2.2} />
                    </div>
                    <div>
                      <h3 className="font-semibold tracking-tight mb-1">{benefit.title}</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">{benefit.description}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ═══════════════════════════════════════
                          CTA
         ═══════════════════════════════════════ */}
      <section className="relative py-20 sm:py-28 overflow-hidden">
        <div className="container relative px-4 sm:px-6 max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="relative rounded-[2rem] overflow-hidden border border-border/60 bg-card/60 backdrop-blur-2xl p-8 sm:p-14 md:p-20 text-center shadow-2xl shadow-primary/10"
          >
            {/* Inner ambient glows */}
            <div className="pointer-events-none absolute inset-0">
              <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-[480px] w-[760px] rounded-full bg-gradient-to-br from-primary/30 via-violet-500/20 to-transparent blur-3xl" />
              <div className="absolute -bottom-40 right-0 h-[320px] w-[320px] rounded-full bg-gradient-to-br from-sky-500/20 to-transparent blur-3xl" />
            </div>

            <div className="relative">
              <div className="inline-flex w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-card/80 backdrop-blur-xl border border-border/60 items-center justify-center mb-6">
                <img src={edupathLogo} alt="EduPath" className="w-8 h-8 sm:w-10 sm:h-10 object-contain dark:invert" />
              </div>
              <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight mb-5">
                O'z universitetingizni
                <br />
                <span className="bg-gradient-to-br from-primary via-sky-500 to-violet-500 bg-clip-text text-transparent">
                  topishga tayyormisiz?
                </span>
              </h2>
              <p className="text-base sm:text-lg text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed">
                {tx.cta_description ||
                  "Bugun EduPath bilan akademik muvaffaqiyat sari yo'l boshlang. Bepul ro'yxatdan o'ting."}
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                  <Button
                    size="lg"
                    className="group h-12 px-7 rounded-full text-base font-semibold shadow-xl shadow-primary/25 w-full sm:w-auto"
                  >
                    {tx.cta_primary || "Bepul boshlash"}
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </Button>
                </Link>
                <Link to="/pricing">
                  <Button
                    size="lg"
                    variant="ghost"
                    className="h-12 px-6 rounded-full text-base font-medium bg-card/80 backdrop-blur-xl border border-border/60 hover:bg-card w-full sm:w-auto"
                  >
                    {tx.cta_secondary || "Obuna rejalarini ko'rish"}
                  </Button>
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>
    </Layout>
  );
}
