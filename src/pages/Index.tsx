import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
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
  Search,
  Sparkles,
  BookOpen,
  Globe,
  Zap,
  Shield,
  TrendingUp,
  ArrowUpRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

const fadeIn = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
};

const stagger = {
  animate: { transition: { staggerChildren: 0.08, delayChildren: 0.15 } },
};

export default function Index() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { texts: tx } = useTextMap("landing");
  const [searchQuery, setSearchQuery] = useState("");

  const features = [
    {
      icon: Target,
      title: tx.feature1_title || "Universitetni topish",
      description: tx.feature1_desc || "AI sizning profilingiz, ballaringiz va qiziqishlaringizga mos universitetlarni tanlaydi",
      link: "/explore",
    },
    {
      icon: GraduationCap,
      title: tx.feature2_title || "Testga tayyorgarlik",
      description: tx.feature2_desc || "SAT, IELTS va TOEFL bo'yicha mashq testlari va materiallar",
      link: "/learning/mock-tests",
    },
    {
      icon: Users,
      title: tx.feature3_title || "Faoliyat",
      description: tx.feature3_desc || "Darsdan tashqari faoliyat va g'oyalar to'plami",
      link: "/explore",
    },
    {
      icon: Brain,
      title: tx.feature4_title || "AI Ustoz",
      description: tx.feature4_desc || "Istalgan vaqtda shaxsiy maslahat beradigan sun'iy intellekt ustozingiz",
      link: "/advisor",
    },
  ];

  const quickLinks = [
    { label: "Universitetlar", icon: Globe, to: "/explore" },
    { label: "Mock testlar", icon: BookOpen, to: "/learning/mock-tests" },
    { label: "AI Maslahat", icon: Sparkles, to: "/advisor" },
  ];

  return (
    <Layout showFooter={false}>
      <div className="min-h-[calc(100vh-5rem)] flex flex-col items-center px-4 sm:px-6 lg:px-8">
        {/* Search / Command Bar */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-2xl mt-6 sm:mt-10"
        >
          <div
            className={cn(
              "flex items-center gap-3 h-12 sm:h-14 px-4 sm:px-5",
              "rounded-full",
              "bg-card border border-border/60",
              "shadow-sm hover:shadow-md",
              "transition-shadow duration-300",
              "focus-within:border-foreground/20 focus-within:shadow-md"
            )}
          >
            <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center shrink-0">
              <Search className="w-4 h-4 text-muted-foreground" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tx.search_placeholder || "Universitetlar, testlar yoki maslahatni qidiring..."}
              className="flex-1 bg-transparent text-sm sm:text-base text-foreground placeholder:text-muted-foreground/60 outline-none"
              onKeyDown={(e) => {
                if (e.key === "Enter" && searchQuery.trim()) {
                  window.location.href = `/search?q=${encodeURIComponent(searchQuery)}`;
                }
              }}
            />
            <kbd className="hidden sm:inline-flex h-6 items-center px-2 rounded-md bg-secondary text-[11px] font-medium text-muted-foreground tracking-wide">
              ⏎
            </kbd>
          </div>
        </motion.div>

        {/* Main Content Container */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-4xl mt-6 sm:mt-8 flex-1 mb-8"
        >
          <div
            className={cn(
              "rounded-3xl border border-border/50",
              "bg-card shadow-sm",
              "overflow-hidden"
            )}
          >
            {/* Hero area inside the container */}
            <div className="px-6 sm:px-10 md:px-14 pt-10 sm:pt-14 pb-8 sm:pb-10 text-center">
              <motion.div initial="initial" animate="animate" variants={stagger}>
                <motion.div variants={fadeIn} className="mb-4">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-widest text-muted-foreground">
                    <Sparkles className="w-3.5 h-3.5" />
                    {tx.hero_badge || "AI bilan ishlaydigan platforma"}
                  </span>
                </motion.div>

                <motion.h1
                  variants={fadeIn}
                  className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight leading-[1.1] mb-4"
                >
                  {tx.hero_line1 || "Orzuingizdagi"}{" "}
                  <span className="text-coral">{tx.hero_line2 || "universitetga"}</span>
                  <br />
                  {tx.hero_line3 || "yo'l oching"}
                </motion.h1>

                <motion.p
                  variants={fadeIn}
                  className="text-muted-foreground text-sm sm:text-base max-w-md mx-auto mb-8 leading-relaxed"
                >
                  {tx.hero_subtitle || "Universitetga qabul jarayonini oddiy va shaxsiylashtirilgan qiladigan platforma"}
                </motion.p>

                <motion.div variants={fadeIn} className="flex flex-col sm:flex-row gap-3 justify-center">
                  <Link to={user ? "/profile" : "/auth?mode=signup"}>
                    <Button size="lg" className="rounded-full w-full sm:w-auto group">
                      {tx.hero_cta_primary || "Boshlash"}
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                    </Button>
                  </Link>
                  <Link to="/explore">
                    <Button size="lg" variant="outline" className="rounded-full w-full sm:w-auto">
                      {tx.hero_cta_secondary || "Ko'proq bilish"}
                    </Button>
                  </Link>
                </motion.div>
              </motion.div>
            </div>

            {/* Divider */}
            <div className="h-px bg-border/40 mx-6 sm:mx-10" />

            {/* Quick links row */}
            <div className="px-6 sm:px-10 md:px-14 py-4">
              <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide">
                <span className="text-xs text-muted-foreground/60 font-medium shrink-0 mr-1">Tezkor:</span>
                {quickLinks.map((link) => (
                  <Link key={link.to} to={link.to}>
                    <motion.button
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-secondary/70 hover:bg-secondary text-xs font-medium text-foreground/70 hover:text-foreground transition-colors shrink-0"
                    >
                      <link.icon className="w-3.5 h-3.5" />
                      {link.label}
                    </motion.button>
                  </Link>
                ))}
              </div>
            </div>

            {/* Divider */}
            <div className="h-px bg-border/40 mx-6 sm:mx-10" />

            {/* Feature cards grid */}
            <motion.div
              initial="initial"
              whileInView="animate"
              viewport={{ once: true }}
              variants={stagger}
              className="px-6 sm:px-10 md:px-14 py-8 sm:py-10"
            >
              <div className="grid sm:grid-cols-2 gap-3 sm:gap-4">
                {features.map((feature) => (
                  <Link key={feature.title} to={feature.link}>
                    <motion.div
                      variants={fadeIn}
                      whileHover={{ y: -2 }}
                      transition={{ type: "spring", stiffness: 500, damping: 30 }}
                      className={cn(
                        "group p-5 sm:p-6 rounded-2xl",
                        "border border-border/40 hover:border-border",
                        "bg-background hover:bg-secondary/30",
                        "transition-all duration-300 cursor-pointer h-full"
                      )}
                    >
                      <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                        <feature.icon className="w-5 h-5 text-foreground/70" />
                      </div>
                      <h3 className="text-sm font-semibold mb-1.5 tracking-tight">{feature.title}</h3>
                      <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                        {feature.description}
                      </p>
                      <div className="flex items-center gap-1 mt-3 text-[11px] font-medium text-muted-foreground/60 group-hover:text-foreground/60 transition-colors">
                        <span>Batafsil</span>
                        <ArrowUpRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </div>
                    </motion.div>
                  </Link>
                ))}
              </div>
            </motion.div>

            {/* Bottom stats bar */}
            <div className="border-t border-border/40 px-6 sm:px-10 md:px-14 py-5">
              <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-center">
                {[
                  { value: "500+", label: "Universitetlar" },
                  { value: "10K+", label: "Foydalanuvchilar" },
                  { value: "50+", label: "Grantlar" },
                ].map((stat) => (
                  <div key={stat.label} className="flex items-center gap-2">
                    <span className="text-lg sm:text-xl font-bold tracking-tight">{stat.value}</span>
                    <span className="text-xs text-muted-foreground">{stat.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </Layout>
  );
}
