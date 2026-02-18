import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion, useInView, useMotionValue, useTransform, animate } from "framer-motion";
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
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useRef, useEffect } from "react";

// Scroll-triggered reveal
function Reveal({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-60px" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 24 }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// Animated dot grid background
function DotGrid() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {/* Dot pattern */}
      <div
        className="absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage: `radial-gradient(circle, hsl(var(--muted-foreground) / 0.3) 1px, transparent 1px)`,
          backgroundSize: "32px 32px",
        }}
      />
      {/* Animated gradient orbs */}
      <motion.div
        animate={{
          x: [0, 30, 0],
          y: [0, -20, 0],
        }}
        transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
        className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[800px] h-[800px] rounded-full"
        style={{
          background: "radial-gradient(circle, hsl(var(--accent) / 0.08) 0%, transparent 70%)",
        }}
      />
      <motion.div
        animate={{
          x: [0, -20, 0],
          y: [0, 15, 0],
        }}
        transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
        className="absolute top-1/2 left-1/3 w-[500px] h-[500px] rounded-full"
        style={{
          background: "radial-gradient(circle, hsl(var(--accent) / 0.05) 0%, transparent 70%)",
        }}
      />
    </div>
  );
}

export default function Index() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { texts: tx } = useTextMap("landing");

  const features = [
    {
      icon: Target,
      title: tx.feature1_title || "Universitetlar",
      description: tx.feature1_desc || "Profilingizga mos universitetlarni toping",
    },
    {
      icon: GraduationCap,
      title: tx.feature2_title || "Test tayyorgarlik",
      description: tx.feature2_desc || "SAT, IELTS, TOEFL mashqlari",
    },
    {
      icon: Users,
      title: tx.feature3_title || "Faoliyatlar",
      description: tx.feature3_desc || "Darsdan tashqari g'oyalar to'plami",
    },
    {
      icon: Brain,
      title: tx.feature4_title || "AI Ustoz",
      description: tx.feature4_desc || "Shaxsiy sun'iy intellekt maslahatchi",
    },
  ];

  return (
    <Layout>
      {/* ─── Hero ─── */}
      <section className="relative min-h-[100vh] flex items-center justify-center overflow-hidden bg-foreground text-background">
        <DotGrid />

        <div className="container relative px-5 sm:px-6 py-32 sm:py-40 md:py-48">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-3xl mx-auto text-center"
          >
            {/* Badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              className="mb-8 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-background/10 border border-background/10 text-background/70 text-sm"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{tx.hero_badge || "AI bilan ishlaydigan platforma"}</span>
            </motion.div>

            {/* Heading */}
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
              className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.05] mb-6"
            >
              {tx.hero_line1 || "Orzuingizdagi universitetga"}
              <br />
              <span className="text-accent">{tx.hero_line2 || "yo'l oching"}</span>
            </motion.h1>

            {/* Subtitle - concise */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="text-base sm:text-lg text-background/50 max-w-lg mx-auto mb-10 leading-relaxed"
            >
              {tx.hero_subtitle || "AI yordamida universitetni toping, testlarga tayyorlaning va muvaffaqiyatga erishing."}
            </motion.p>

            {/* CTA */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col sm:flex-row gap-3 justify-center"
            >
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <Button
                  size="lg"
                  className="w-full sm:w-auto bg-accent text-white hover:opacity-90 group"
                >
                  {tx.hero_cta_primary || "Boshlash — bepul"}
                  <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                </Button>
              </Link>
            </motion.div>

            {/* Social proof */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.5 }}
              className="mt-10 flex items-center justify-center gap-3"
            >
              {/* Avatar stack */}
              <div className="flex -space-x-2">
                {[0,1,2,3].map(i => (
                  <div
                    key={i}
                    className="w-8 h-8 rounded-full border-2 border-foreground bg-background/20 backdrop-blur-sm"
                    style={{
                      background: `hsl(${220 + i * 30} 60% ${60 + i * 5}% / 0.4)`,
                    }}
                  />
                ))}
              </div>
              <span className="text-sm text-background/40">
                1,000+ o'quvchilar ishonadi
              </span>
            </motion.div>
          </motion.div>
        </div>

        {/* Bottom fade */}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-background to-transparent" />
      </section>

      {/* ─── Features ─── */}
      <section className="section-padding-sm bg-background -mt-16 relative z-10">
        <div className="container px-5 sm:px-6">
          <Reveal>
            <div className="text-center max-w-xl mx-auto mb-14">
              <p className="text-sm font-medium text-accent mb-2">{tx.features_label || "Imkoniyatlar"}</p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
                {tx.features_heading_line1 || "Muvaffaqiyat uchun hamma narsa"}
              </h2>
            </div>
          </Reveal>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {features.map((feature, i) => (
              <Reveal key={feature.title} delay={i * 0.06}>
                <motion.div
                  whileHover={{ y: -3 }}
                  transition={{ duration: 0.2 }}
                  className={cn(
                    "p-6 h-full rounded-2xl",
                    "bg-card border border-border",
                    "hover:shadow-lg transition-shadow duration-200",
                    "group"
                  )}
                >
                  <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center mb-4 transition-transform duration-200 group-hover:scale-105">
                    <feature.icon className="w-5 h-5 text-accent" />
                  </div>
                  <h3 className="font-semibold tracking-tight mb-1">{feature.title}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">{feature.description}</p>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CTA ─── */}
      <section className="section-padding-sm bg-background">
        <div className="container px-5 sm:px-6">
          <Reveal>
            <div className="max-w-2xl mx-auto text-center">
              <div className="w-12 h-12 bg-accent rounded-2xl flex items-center justify-center mx-auto mb-6">
                <GraduationCap className="w-6 h-6 text-white" />
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4">
                {tx.cta_heading_line1 || "Hoziroq boshlang"}
              </h2>
              <p className="text-muted-foreground mb-8 max-w-md mx-auto">
                {tx.cta_description || "Bepul ro'yxatdan o'ting va o'z yo'lingizni tuzing."}
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                  <Button size="lg" className="w-full sm:w-auto group">
                    {tx.cta_primary || "Boshlash"}
                    <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                  </Button>
                </Link>
                <Link to="/pricing">
                  <Button size="lg" variant="outline" className="w-full sm:w-auto">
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
