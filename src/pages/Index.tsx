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
  Brain,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useRef, Suspense, lazy } from "react";

const HeroScene = lazy(() =>
  import("@/components/landing/HeroScene").then((m) => ({ default: m.HeroScene }))
);

// Scroll reveal
function Reveal({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-60px" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20 }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export default function Index() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { texts: tx } = useTextMap("landing");

  const features = [
    { icon: Target, title: tx.feature1_title || "Universitetlar", desc: tx.feature1_desc || "Profilingizga mos universitetlar" },
    { icon: GraduationCap, title: tx.feature2_title || "Test tayyorgarlik", desc: tx.feature2_desc || "SAT, IELTS, TOEFL mashqlari" },
    { icon: Users, title: tx.feature3_title || "Faoliyatlar", desc: tx.feature3_desc || "Darsdan tashqari g'oyalar" },
    { icon: Brain, title: tx.feature4_title || "AI Ustoz", desc: tx.feature4_desc || "Shaxsiy AI maslahatchi" },
  ];

  return (
    <Layout>
      {/* ─── Hero ─── */}
      <section className="relative min-h-[100vh] flex items-center justify-center overflow-hidden bg-foreground text-background">
        {/* Three.js scene */}
        <Suspense fallback={null}>
          <HeroScene />
        </Suspense>

        {/* Content */}
        <div className="container relative z-10 px-5 sm:px-6 py-32 sm:py-40">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="max-w-2xl mx-auto text-center"
          >
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.05] mb-5"
            >
              {tx.hero_line1 || "Kelajagingizni"}{" "}
              <span className="text-accent">{tx.hero_line2 || "shakllantiring"}</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.45 }}
              className="text-base sm:text-lg text-background/40 max-w-md mx-auto mb-10"
            >
              {tx.hero_subtitle || "AI yordamida universitetga kirish yo'lingizni tuzing."}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.55 }}
            >
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <Button
                  size="lg"
                  className="bg-accent text-white hover:opacity-90 group"
                >
                  {tx.hero_cta_primary || "Boshlash — bepul"}
                  <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                </Button>
              </Link>
            </motion.div>
          </motion.div>
        </div>

        {/* Bottom gradient */}
        <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-background to-transparent" />
      </section>

      {/* ─── Features ─── */}
      <section className="py-20 sm:py-28 bg-background relative -mt-20 z-10">
        <div className="container px-5 sm:px-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {features.map((f, i) => (
              <Reveal key={f.title} delay={i * 0.06}>
                <motion.div
                  whileHover={{ y: -3 }}
                  transition={{ duration: 0.2 }}
                  className={cn(
                    "p-5 rounded-2xl border border-border bg-card",
                    "hover:shadow-lg transition-shadow duration-200 group"
                  )}
                >
                  <div className="w-9 h-9 rounded-xl bg-accent/10 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform duration-200">
                    <f.icon className="w-4 h-4 text-accent" />
                  </div>
                  <h3 className="font-semibold text-sm tracking-tight mb-1">{f.title}</h3>
                  <p className="text-muted-foreground text-xs leading-relaxed">{f.desc}</p>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CTA ─── */}
      <section className="py-20 sm:py-28 bg-background">
        <div className="container px-5 sm:px-6">
          <Reveal>
            <div className="max-w-lg mx-auto text-center">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-3">
                {tx.cta_heading_line1 || "Hoziroq boshlang"}
              </h2>
              <p className="text-muted-foreground text-sm mb-8">
                {tx.cta_description || "Bepul ro'yxatdan o'ting."}
              </p>
              <div className="flex gap-3 justify-center">
                <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                  <Button size="lg" className="group">
                    {tx.cta_primary || "Boshlash"}
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform duration-150" />
                  </Button>
                </Link>
                <Link to="/pricing">
                  <Button size="lg" variant="outline">
                    {tx.cta_secondary || "Obuna"}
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
