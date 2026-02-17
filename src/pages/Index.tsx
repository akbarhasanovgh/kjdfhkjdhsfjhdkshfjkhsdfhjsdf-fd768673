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
  Zap,
  Shield,
  TrendingUp,
  ArrowUpRight,
  Sparkles,
  BookOpen
} from "lucide-react";
import { cn } from "@/lib/utils";

const fadeInUp = {
  initial: { opacity: 0, y: 30 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] }
};

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.1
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
      color: "bg-blue-brand",
      lightBg: "bg-blue-50"
    },
    { 
      icon: GraduationCap, 
      title: tx.feature2_title || "Testga tayyorgarlik", 
      description: tx.feature2_desc || "SAT, IELTS va TOEFL bo'yicha mashq testlari va materiallar",
      color: "bg-teal-brand",
      lightBg: "bg-teal-50"
    },
    { 
      icon: Users, 
      title: tx.feature3_title || "Faoliyat", 
      description: tx.feature3_desc || "Darsdan tashqari faoliyat va g'oyalar to'plami",
      color: "bg-purple-brand",
      lightBg: "bg-purple-50"
    },
    { 
      icon: Brain, 
      title: tx.feature4_title || "AI Ustoz", 
      description: tx.feature4_desc || "Istalgan vaqtda shaxsiy maslahat beradigan sun'iy intellekt ustozingiz",
      color: "bg-coral",
      lightBg: "bg-red-50"
    },
  ];

  return (
    <Layout>
      {/* Hero Section — Clean, centered, OnePrep-inspired */}
      <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden">
        {/* Subtle background gradient */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[800px] rounded-full bg-accent/5 blur-3xl" />
          <div className="absolute bottom-0 right-0 w-[400px] h-[400px] rounded-full bg-blue-brand/5 blur-3xl" />
        </div>
        
        <div className="container relative px-4 sm:px-6 py-20 sm:py-28 md:py-36">
          <motion.div
            initial="initial"
            animate="animate"
            variants={staggerContainer}
            className="max-w-3xl mx-auto text-center"
          >
            {/* Badge */}
            <motion.div variants={fadeInUp} className="mb-8">
              <div className={cn(
                "inline-flex items-center gap-2 px-4 py-2 rounded-full",
                "bg-accent/10 text-accent",
                "text-sm font-medium"
              )}>
                <Sparkles className="w-4 h-4" />
                <span>{tx.hero_badge || "AI bilan ishlaydigan platforma"}</span>
              </div>
            </motion.div>

            {/* Big Heading */}
            <motion.h1 
              variants={fadeInUp}
              className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-black tracking-tighter leading-[0.95] mb-6 sm:mb-8"
            >
              {tx.hero_line1 || "Orzuingizdagi"}
              <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent to-blue-brand">
                {tx.hero_line2 || "universitetga"}
              </span>
              <br />
              {tx.hero_line3 || "yo'l oching."}
            </motion.h1>

            {/* Subtitle */}
            <motion.p 
              variants={fadeInUp}
              className="text-lg sm:text-xl text-muted-foreground max-w-xl mx-auto mb-10 sm:mb-12 leading-relaxed"
            >
              {tx.hero_subtitle || "Sun'iy intellekt yordamida o'zingizga mos universitetni toping, shaxsiy yo'l xaritangizni tuzing va muvaffaqiyatga erishish uchun tayyorlaning."}
            </motion.p>

            {/* CTAs */}
            <motion.div 
              variants={fadeInUp}
              className="flex flex-col sm:flex-row gap-3 justify-center"
            >
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <Button size="lg" className="w-full sm:w-auto text-base px-8 h-13 group">
                  {tx.hero_cta_primary || "Boshlash"}
                  <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
                </Button>
              </Link>
              <Link to="/explore/universities">
                <Button size="lg" variant="outline" className="w-full sm:w-auto text-base px-8 h-13">
                  {tx.hero_cta_secondary || "Universitetlarni ko'rish"}
                </Button>
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Features Section — Clean cards */}
      <section className="section-padding-sm bg-secondary/50">
        <div className="container px-4 sm:px-6">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-80px" }}
            variants={staggerContainer}
          >
            {/* Section Header */}
            <motion.div variants={fadeInUp} className="text-center mb-12 sm:mb-16">
              <p className="text-sm font-medium text-accent mb-3">{tx.features_label || "Bizning imkoniyatlar"}</p>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight">
                {tx.features_heading_line1 || "Muvaffaqiyat uchun kerak"}
                <br />
                <span className="text-muted-foreground">{tx.features_heading_line3 || "bo'lgan hamma narsa"}</span>
              </h2>
            </motion.div>

            {/* Feature Grid */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {features.map((feature) => (
                <motion.div
                  key={feature.title}
                  variants={fadeInUp}
                  whileHover={{ y: -4 }}
                  transition={{ type: "spring", stiffness: 400 }}
                  className="group"
                >
                  <div className={cn(
                    "p-6 sm:p-8 h-full rounded-2xl",
                    "bg-card border border-border",
                    "hover:shadow-lg hover:border-border/50 transition-all duration-300"
                  )}>
                    {/* Icon */}
                    <div className={cn(
                      "w-12 h-12 rounded-xl mb-5",
                      "flex items-center justify-center",
                      feature.color,
                      "transition-transform duration-300 group-hover:scale-110"
                    )}>
                      <feature.icon className="w-6 h-6 text-white" />
                    </div>

                    <h3 className="text-lg font-semibold tracking-tight mb-2">{feature.title}</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">{feature.description}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="section-padding relative overflow-hidden">
        <div className="container px-4 sm:px-6 relative">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-80px" }}
            variants={staggerContainer}
          >
            <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
              {/* Left Content */}
              <motion.div variants={fadeInUp}>
                <p className="text-sm font-medium text-accent mb-3">{tx.benefits_label || "Nega EduPath"}</p>
                <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-6">
                  {tx.benefits_heading_line1 || "Maqsadga intiluvchi"}
                  <br />
                  <span className="text-muted-foreground">{tx.benefits_heading_line3 || "o'quvchilar uchun"}</span>
                </h2>
                <p className="text-lg text-muted-foreground mb-8 leading-relaxed max-w-md">
                  {tx.benefits_description || "Murakkab qabul jarayonini oddiy va tushunarli qiladigan, sizga moslashgan platforma."}
                </p>
                <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                  <Button size="lg" className="group">
                    {tx.benefits_cta || "Boshlash"}
                    <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
                  </Button>
                </Link>
              </motion.div>

              {/* Right - Benefit Cards */}
              <div className="space-y-4">
                {[
                  { icon: Zap, title: tx.benefit1_title || "Tezkor tavsiyalar", description: tx.benefit1_desc || "AI yordamida bir zumda shaxsiy tavsiyalar oling", color: "bg-yellow-brand" },
                  { icon: Shield, title: tx.benefit2_title || "Ma'lumot xavfsizligi", description: tx.benefit2_desc || "Sizning ma'lumotlaringiz har doim himoyalangan va shifrlangan", color: "bg-blue-brand" },
                  { icon: TrendingUp, title: tx.benefit3_title || "Natijalarni kuzatish", description: tx.benefit3_desc || "Batafsil statistika va bosqichlar orqali o'z yo'lingizni kuzating", color: "bg-teal-brand" },
                ].map((benefit) => (
                  <motion.div
                    key={benefit.title}
                    variants={fadeInUp}
                    whileHover={{ x: 4 }}
                    className={cn(
                      "flex items-start gap-4 p-5 rounded-xl",
                      "bg-card border border-border",
                      "hover:shadow-md transition-all duration-300"
                    )}
                  >
                    <div className={cn(
                      "w-11 h-11 rounded-lg flex items-center justify-center shrink-0",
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
      <section className="section-padding bg-foreground text-background rounded-t-[2rem] sm:rounded-t-[3rem]">
        <div className="container px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="max-w-3xl mx-auto text-center"
          >
            <div className="w-16 h-16 rounded-2xl bg-accent flex items-center justify-center mx-auto mb-8">
              <GraduationCap className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-6 text-background">
              {tx.cta_heading_line1 || "O'z universitetingizni"}
              <br />
              <span className="text-accent">{tx.cta_heading_line2 || "topishga tayyormisiz?"}</span>
            </h2>
            <p className="text-lg text-background/60 mb-10 max-w-xl mx-auto leading-relaxed">
              {tx.cta_description || "Bugun EduPath bilan akademik muvaffaqiyat sari yo'l boshlang. Bepul ro'yxatdan o'ting."}
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <Button 
                  size="lg" 
                  className="bg-background text-foreground hover:bg-background/90 w-full sm:w-auto text-base px-8"
                >
                  {tx.cta_primary || "Boshlash"}
                  <ArrowRight className="w-5 h-5" />
                </Button>
              </Link>
              <Link to="/pricing">
                <Button 
                  size="lg" 
                  variant="outline"
                  className="border-background/30 text-background hover:bg-background/10 w-full sm:w-auto text-base px-8"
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
