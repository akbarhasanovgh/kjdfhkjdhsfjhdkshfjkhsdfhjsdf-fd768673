import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion, useInView } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Layout } from "@/components/Layout";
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
  Zap,
  Shield,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useRef } from "react";

// Scroll-triggered reveal wrapper
function Reveal({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 30 }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.05,
    },
  },
};

const fadeInUp = {
  initial: { opacity: 0, y: 30 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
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
    },
    {
      icon: GraduationCap,
      title: tx.feature2_title || "Testga tayyorgarlik",
      description: tx.feature2_desc || "SAT, IELTS va TOEFL bo'yicha mashq testlari va materiallar",
    },
    {
      icon: Users,
      title: tx.feature3_title || "Faoliyat",
      description: tx.feature3_desc || "Darsdan tashqari faoliyat va g'oyalar to'plami",
    },
    {
      icon: Brain,
      title: tx.feature4_title || "AI Ustoz",
      description: tx.feature4_desc || "Istalgan vaqtda shaxsiy maslahat beradigan sun'iy intellekt ustozingiz",
    },
  ];

  return (
    <Layout>
      {/* Hero Section */}
      <section className="relative min-h-[100vh] flex items-center overflow-hidden bg-background">
        {/* Subtle gradient orb */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-1/4 right-1/4 w-[600px] h-[600px] rounded-full bg-accent/5 blur-[120px]" />
          <div className="absolute bottom-1/4 left-1/3 w-[400px] h-[400px] rounded-full bg-accent/3 blur-[100px]" />
        </div>

        <div className="container relative px-5 sm:px-6 py-32 sm:py-40 md:py-48">
          <motion.div
            initial="initial"
            animate="animate"
            variants={staggerContainer}
            className="max-w-3xl"
          >
            {/* Badge */}
            <motion.div variants={fadeInUp} className="mb-6">
              <div className={cn(
                "inline-flex items-center gap-2 px-4 py-1.5 rounded-full",
                "bg-accent/10 text-accent",
                "text-sm font-medium"
              )}>
                <Sparkles className="w-3.5 h-3.5" />
                <span>{tx.hero_badge || "AI bilan ishlaydigan platforma"}</span>
              </div>
            </motion.div>

            {/* Heading */}
            <motion.h1
              variants={fadeInUp}
              className="text-display mb-6"
            >
              {tx.hero_line1 || "Orzuingizdagi"}
              <br />
              <span className="text-accent">{tx.hero_line2 || "universitetga"}</span>
              <br />
              {tx.hero_line3 || "yo'l oching"}
            </motion.h1>

            {/* Subtitle */}
            <motion.p
              variants={fadeInUp}
              className="text-lg sm:text-xl text-muted-foreground max-w-xl mb-10 leading-relaxed"
            >
              {tx.hero_subtitle || "Sun'iy intellekt yordamida o'zingizga mos universitetni toping, shaxsiy yo'l xaritangizni tuzing va muvaffaqiyatga erishish uchun tayyorlaning."}
            </motion.p>

            {/* CTAs */}
            <motion.div
              variants={fadeInUp}
              className="flex flex-col sm:flex-row gap-3"
            >
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <Button size="lg" className="w-full sm:w-auto group">
                  {tx.hero_cta_primary || "Boshlash"}
                  <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                </Button>
              </Link>
              <Link to="/explore/universities">
                <Button size="lg" variant="outline" className="w-full sm:w-auto">
                  {tx.hero_cta_secondary || "Universitetlarni ko'rish"}
                </Button>
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="section-padding bg-background">
        <div className="container px-5 sm:px-6">
          {/* Section Header */}
          <Reveal>
            <div className="max-w-2xl mb-16 sm:mb-20">
              <p className="text-sm font-medium text-accent mb-3">{tx.features_label || "Imkoniyatlar"}</p>
              <h2 className="text-headline mb-4">
                {tx.features_heading_line1 || "Muvaffaqiyat"}
                {" "}
                {tx.features_heading_line2 || "uchun kerak"}
                {" "}
                <span className="text-muted-foreground">{tx.features_heading_line3 || "bo'lgan hamma narsa"}</span>
              </h2>
              <p className="text-muted-foreground text-lg leading-relaxed">
                {tx.features_description || "Universitetga qabul jarayonining har bir bosqichida sizga yo'ldosh bo'ladigan vositalar."}
              </p>
            </div>
          </Reveal>

          {/* Feature Grid */}
          <div className="grid md:grid-cols-2 gap-4 sm:gap-5">
            {features.map((feature, i) => (
              <Reveal key={feature.title} delay={i * 0.08}>
                <motion.div
                  whileHover={{ y: -3 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className="group h-full"
                >
                  <div className={cn(
                    "p-7 sm:p-8 h-full",
                    "bg-card border border-border rounded-2xl",
                    "hover:shadow-lg hover:border-border/80",
                    "transition-all duration-200"
                  )}>
                    {/* Icon */}
                    <div className="w-11 h-11 mb-5 rounded-xl bg-accent/10 flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                      <feature.icon className="w-5 h-5 text-accent" />
                    </div>

                    {/* Content */}
                    <h3 className="text-lg font-semibold tracking-tight mb-2">{feature.title}</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">{feature.description}</p>
                  </div>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="section-padding bg-secondary/50">
        <div className="container px-5 sm:px-6">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-20">
            {/* Left Content */}
            <Reveal>
              <div>
                <p className="text-sm font-medium text-accent mb-3">{tx.benefits_label || "Nega EduPath"}</p>
                <h2 className="text-headline mb-5">
                  {tx.benefits_heading_line1 || "Maqsadga"}
                  {" "}
                  <span className="text-accent">{tx.benefits_heading_line2 || "intiluvchi"}</span>
                  {" "}
                  {tx.benefits_heading_line3 || "o'quvchilar uchun"}
                </h2>
                <p className="text-lg text-muted-foreground mb-8 leading-relaxed max-w-md">
                  {tx.benefits_description || "Murakkab qabul jarayonini oddiy va tushunarli qiladigan, sizga moslashgan platforma."}
                </p>
                <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                  <Button size="lg">
                    {tx.benefits_cta || "Boshlash"}
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              </div>
            </Reveal>

            {/* Right - Benefit Cards */}
            <div className="space-y-3">
              {[
                { icon: Zap, title: tx.benefit1_title || "Tezkor tavsiyalar", description: tx.benefit1_desc || "AI yordamida bir zumda shaxsiy tavsiyalar oling" },
                { icon: Shield, title: tx.benefit2_title || "Ma'lumot xavfsizligi", description: tx.benefit2_desc || "Sizning ma'lumotlaringiz har doim himoyalangan va shifrlangan" },
                { icon: TrendingUp, title: tx.benefit3_title || "Natijalarni kuzatish", description: tx.benefit3_desc || "Batafsil statistika va bosqichlar orqali o'z yo'lingizni kuzating" },
              ].map((benefit, i) => (
                <Reveal key={benefit.title} delay={i * 0.08}>
                  <motion.div
                    whileHover={{ x: 4 }}
                    transition={{ duration: 0.15 }}
                    className={cn(
                      "flex items-start gap-4 p-5",
                      "bg-card border border-border rounded-2xl",
                      "hover:shadow-md",
                      "transition-all duration-200"
                    )}
                  >
                    <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center shrink-0">
                      <benefit.icon className="w-5 h-5 text-accent" />
                    </div>
                    <div>
                      <h3 className="font-semibold tracking-tight mb-1">{benefit.title}</h3>
                      <p className="text-muted-foreground text-sm leading-relaxed">{benefit.description}</p>
                    </div>
                  </motion.div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="section-padding bg-foreground text-background rounded-t-[2.5rem]">
        <div className="container px-5 sm:px-6">
          <Reveal>
            <div className="max-w-3xl mx-auto text-center">
              <div className="w-14 h-14 bg-accent rounded-2xl flex items-center justify-center mx-auto mb-8">
                <GraduationCap className="w-7 h-7 text-white" />
              </div>
              <h2 className="text-headline mb-5 text-background">
                {tx.cta_heading_line1 || "O'z universitetingizni"}
                <br />
                <span className="text-accent">{tx.cta_heading_line2 || "topishga tayyormisiz?"}</span>
              </h2>
              <p className="text-lg text-background/60 mb-10 max-w-lg mx-auto">
                {tx.cta_description || "Bugun EduPath bilan akademik muvaffaqiyat sari yo'l boshlang. Bepul ro'yxatdan o'ting."}
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                  <Button
                    size="lg"
                    className="bg-background text-foreground hover:opacity-90 w-full sm:w-auto"
                  >
                    {tx.cta_primary || "Boshlash"}
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
                <Link to="/pricing">
                  <Button
                    size="lg"
                    variant="outline"
                    className="border-background/20 text-background hover:bg-background/10 w-full sm:w-auto"
                  >
                    {tx.cta_secondary || "Obuna rejalarini ko'rish"}
                  </Button>
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </Layout>
  );
}
