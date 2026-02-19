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

// Geometric decoration components
const CircleShape = ({ className, color = "bg-coral" }: { className?: string; color?: string }) => (
  <div className={cn("rounded-full", color, className)} />
);

const RectShape = ({ className, color = "bg-blue-brand" }: { className?: string; color?: string }) => (
  <div className={cn(color, className)} />
);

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

  const features = [
    { 
      icon: Target, 
      title: tx.feature1_title || "Universitetni topish", 
      description: tx.feature1_desc || "AI sizning profilingiz, ballaringiz va qiziqishlaringizga mos universitetlarni tanlaydi",
      color: "bg-coral"
    },
    { 
      icon: GraduationCap, 
      title: tx.feature2_title || "Testga tayyorgarlik", 
      description: tx.feature2_desc || "SAT, IELTS va TOEFL bo'yicha mashq testlari va materiallar",
      color: "bg-blue-brand"
    },
    { 
      icon: Users, 
      title: tx.feature3_title || "Faoliyat", 
      description: tx.feature3_desc || "Darsdan tashqari faoliyat va g'oyalar to'plami",
      color: "bg-yellow-brand"
    },
    { 
      icon: Brain, 
      title: tx.feature4_title || "AI Ustoz", 
      description: tx.feature4_desc || "Istalgan vaqtda shaxsiy maslahat beradigan sun'iy intellekt ustozingiz",
      color: "bg-pink-brand"
    },
  ];


  return (
    <Layout>
      {/* Hero Section */}
      <section className="relative min-h-[100vh] flex items-center overflow-hidden bg-background">
        {/* Geometric Background Elements */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {/* Large circle - coral */}
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="absolute -top-20 -right-20 sm:top-10 sm:right-10 w-48 h-48 sm:w-80 sm:h-80 md:w-[400px] md:h-[400px] rounded-full bg-coral/90"
          />
          
          {/* Blue rectangle */}
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.8, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="absolute top-1/3 -left-10 w-40 sm:w-60 md:w-80 h-8 sm:h-12 bg-blue-brand origin-left"
          />
          
          {/* Yellow pill shape */}
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="absolute bottom-20 right-10 sm:right-20 w-20 sm:w-32 h-48 sm:h-64 rounded-full bg-yellow-brand"
          />
          
          {/* Small circles */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.5, delay: 0.8 }}
            className="absolute top-1/2 left-1/4 w-8 h-8 sm:w-12 sm:h-12 rounded-full bg-pink-brand hidden sm:block"
          />
          
          {/* Grid pattern overlay */}
          <div className="absolute inset-0 bg-grid-pattern opacity-30" />
        </div>
        
        <div className="container relative px-4 sm:px-6 py-24 sm:py-32 md:py-40 flex items-center justify-center">
          <motion.div
            initial="initial"
            animate="animate"
            variants={staggerContainer}
            className="max-w-4xl text-center flex flex-col items-center"
          >
            {/* Badge */}
            <motion.div variants={fadeInUp} className="mb-6 sm:mb-8">
              <div className={cn(
                "inline-flex items-center gap-2 px-5 py-2.5 rounded-full",
                "border border-foreground/20 bg-background/80 backdrop-blur-sm",
                "text-sm font-bold uppercase tracking-wide shadow-sm"
              )}>
                <Sparkles className="w-4 h-4 text-coral" />
                <span>{tx.hero_badge || "AI bilan ishlaydigan platforma"}</span>
              </div>
            </motion.div>

            {/* Heading */}
            <motion.h1 
              variants={fadeInUp}
              className="text-display mb-6 sm:mb-8"
            >
              {tx.hero_line1 || "ORZUINGIZDAGI"}
              <br />
              <span className="text-coral">{tx.hero_line2 || "UNIVERSITETGA"}</span>
              <br />
              {tx.hero_line3 || "YO'L OCHING"}
            </motion.h1>

            {/* Subtitle */}
            <motion.p 
              variants={fadeInUp}
              className="text-lg sm:text-xl text-muted-foreground max-w-xl mb-10 sm:mb-14 leading-relaxed"
            >
              {tx.hero_subtitle || "Sun'iy intellekt yordamida o'zingizga mos universitetni toping, shaxsiy yo'l xaritangizni tuzing va muvaffaqiyatga erishish uchun tayyorlaning."}
            </motion.p>

            {/* CTAs */}
            <motion.div 
              variants={fadeInUp}
              className="flex flex-col sm:flex-row gap-4 justify-center"
            >
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <motion.div whileTap={{ scale: 0.98 }}>
                  <Button size="xl" className="w-full sm:w-auto group rounded-full px-10">
                    {tx.hero_cta_primary || "Boshlash"}
                    <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
                  </Button>
                </motion.div>
              </Link>
              <Link to="/explore/universities">
                <motion.div whileTap={{ scale: 0.98 }}>
                  <Button size="xl" variant="outline" className="w-full sm:w-auto rounded-full px-10">
                    {tx.hero_cta_secondary || "Universitetlarni ko'rish"}
                  </Button>
                </motion.div>
              </Link>
            </motion.div>

          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="section-padding border-t-2 border-foreground bg-secondary">
        <div className="container px-4 sm:px-6">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerContainer}
          >
            {/* Section Header */}
            <motion.div variants={fadeInUp} className="mb-12 sm:mb-20">
              <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
                <div>
                  <p className="text-sm font-bold uppercase tracking-wide text-muted-foreground mb-4">{tx.features_label || "Bizning imkoniyatlar"}</p>
                  <h2 className="text-headline">
                    {tx.features_heading_line1 || "MUVAFFAQIYAT"}
                    <br />
                    {tx.features_heading_line2 || "UCHUN KERAK"}
                    <br />
                    <span className="text-coral">{tx.features_heading_line3 || "BO'LGAN HAMMA NARSA"}</span>
                  </h2>
                </div>
                <p className="text-muted-foreground max-w-md leading-relaxed md:text-right">
                  {tx.features_description || "Universitetga qabul jarayonining har bir bosqichida sizga yo'ldosh bo'ladigan vositalar."}
                </p>
              </div>
            </motion.div>

            {/* Feature Grid */}
            <div className="grid md:grid-cols-2 gap-4 sm:gap-6">
              {features.map((feature, i) => (
                <motion.div
                  key={feature.title}
                  variants={fadeInUp}
                  whileHover={{ y: -8 }}
                  transition={{ type: "spring", stiffness: 400 }}
                  className="group"
                >
                  <div className={cn(
                    "p-6 sm:p-8 md:p-10 h-full",
                    "bg-card border-2 border-foreground",
                    "hover:shadow-brutal transition-all duration-300"
                  )}>
                    {/* Icon */}
                    <div className={cn(
                      "w-14 h-14 sm:w-16 sm:h-16 mb-6",
                      "flex items-center justify-center",
                      feature.color,
                      "transition-transform duration-300 group-hover:scale-110"
                    )}>
                      <feature.icon className="w-7 h-7 sm:w-8 sm:h-8 text-white" />
                    </div>

                    {/* Content */}
                    <h3 className="text-xl sm:text-2xl font-bold uppercase tracking-tight mb-3">{feature.title}</h3>
                    <p className="text-muted-foreground leading-relaxed mb-6">{feature.description}</p>

                    {/* Arrow */}
                    <div className="flex items-center text-sm font-bold uppercase tracking-wide text-muted-foreground group-hover:text-foreground transition-colors">
                      <span>{tx.feature_learn_more || "Batafsil"}</span>
                      <ArrowUpRight className="w-4 h-4 ml-2 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="section-padding border-t-2 border-foreground relative overflow-hidden">
        {/* Geometric accent */}
        <div className="absolute top-0 right-0 w-1/3 h-full bg-coral/10 hidden lg:block" />
        
        <div className="container px-4 sm:px-6 relative">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerContainer}
          >
            <div className="grid lg:grid-cols-2 gap-12 lg:gap-20">
              {/* Left Content */}
              <motion.div variants={fadeInUp}>
                <p className="text-sm font-bold uppercase tracking-wide text-muted-foreground mb-4">{tx.benefits_label || "Nega EduPath"}</p>
                <h2 className="text-headline mb-6">
                  {tx.benefits_heading_line1 || "MAQSADGA"}
                  <br />
                  <span className="text-blue-brand">{tx.benefits_heading_line2 || "INTILUVCHI"}</span>
                  <br />
                  {tx.benefits_heading_line3 || "O'QUVCHILAR UCHUN"}
                </h2>
                <p className="text-lg text-muted-foreground mb-10 leading-relaxed max-w-md">
                  {tx.benefits_description || "Murakkab qabul jarayonini oddiy va tushunarli qiladigan, sizga moslashgan platforma."}
                </p>
                <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                  <Button size="lg">
                    {tx.benefits_cta || "Boshlash"}
                    <ArrowRight className="w-5 h-5" />
                  </Button>
                </Link>
              </motion.div>

              {/* Right - Benefit Cards */}
              <div className="space-y-4">
                {[
                  { icon: Zap, title: tx.benefit1_title || "Tezkor tavsiyalar", description: tx.benefit1_desc || "AI yordamida bir zumda shaxsiy tavsiyalar oling", color: "bg-yellow-brand" },
                  { icon: Shield, title: tx.benefit2_title || "Ma'lumot xavfsizligi", description: tx.benefit2_desc || "Sizning ma'lumotlaringiz har doim himoyalangan va shifrlangan", color: "bg-blue-brand" },
                  { icon: TrendingUp, title: tx.benefit3_title || "Natijalarni kuzatish", description: tx.benefit3_desc || "Batafsil statistika va bosqichlar orqali o'z yo'lingizni kuzating", color: "bg-coral" },
                ].map((benefit, i) => (
                  <motion.div
                    key={benefit.title}
                    variants={fadeInUp}
                    whileHover={{ x: 8 }}
                    className={cn(
                      "flex items-start gap-5 p-6",
                      "bg-card border-2 border-foreground",
                      "hover:shadow-brutal-sm transition-all duration-300"
                    )}
                  >
                    <div className={cn(
                      "w-12 h-12 flex items-center justify-center shrink-0",
                      benefit.color
                    )}>
                      <benefit.icon className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="font-bold uppercase tracking-tight mb-1">{benefit.title}</h3>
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
      <section className="section-padding border-t-2 border-foreground bg-foreground text-background">
        <div className="container px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="max-w-4xl mx-auto text-center"
          >
            <div className="w-20 h-20 bg-coral flex items-center justify-center mx-auto mb-10">
              <GraduationCap className="w-10 h-10 text-white" />
            </div>
            <h2 className="text-headline mb-8 text-background">
              {tx.cta_heading_line1 || "O'Z UNIVERSITETINGIZNI"}
              <br />
              <span className="text-coral">{tx.cta_heading_line2 || "TOPISHGA TAYYORMISIZ?"}</span>
            </h2>
            <p className="text-lg text-background/70 mb-12 max-w-xl mx-auto">
              {tx.cta_description || "Bugun EduPath bilan akademik muvaffaqiyat sari yo'l boshlang. Bepul ro'yxatdan o'ting."}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <Button 
                  size="lg" 
                  className="bg-background text-foreground border-background hover:bg-transparent hover:text-background w-full sm:w-auto"
                >
                  {tx.cta_primary || "Boshlash"}
                  <ArrowRight className="w-5 h-5" />
                </Button>
              </Link>
              <Link to="/pricing">
                <Button 
                  size="lg" 
                  variant="outline"
                  className="border-background text-background hover:bg-background hover:text-foreground w-full sm:w-auto"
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
