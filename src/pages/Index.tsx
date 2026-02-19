import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import mascotBars from "@/assets/mascot-bars.png";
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
        
        {/* ═══ Background ornamental layer ═══ */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
          {/* Large mandala — top right */}
          <motion.svg
            className="absolute -top-20 -right-20 w-[500px] h-[500px] sm:w-[600px] sm:h-[600px] md:w-[700px] md:h-[700px]"
            viewBox="0 0 700 700"
            animate={{ rotate: 360 }}
            transition={{ duration: 180, repeat: Infinity, ease: "linear" }}
          >
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((angle) => (
              <g key={angle} transform={`rotate(${angle} 350 350)`}>
                <path d="M350 60 L370 110 L350 160 L330 110 Z" fill="none" stroke="hsl(var(--foreground))" strokeWidth="1" opacity="0.06" />
                <path d="M340 90 Q350 75 360 90" fill="none" stroke="hsl(var(--primary))" strokeWidth="0.8" opacity="0.08" />
                <circle cx="350" cy="55" r="3" fill="hsl(var(--primary))" opacity="0.06" />
              </g>
            ))}
            <circle cx="350" cy="350" r="280" fill="none" stroke="hsl(var(--foreground))" strokeWidth="0.5" opacity="0.05" strokeDasharray="6 12" />
            <circle cx="350" cy="350" r="220" fill="none" stroke="hsl(var(--primary))" strokeWidth="0.5" opacity="0.04" strokeDasharray="3 9" />
          </motion.svg>

          {/* Large mandala — bottom left */}
          <motion.svg
            className="absolute -bottom-32 -left-32 w-[500px] h-[500px] sm:w-[650px] sm:h-[650px]"
            viewBox="0 0 650 650"
            animate={{ rotate: -360 }}
            transition={{ duration: 200, repeat: Infinity, ease: "linear" }}
          >
            {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
              <g key={angle} transform={`rotate(${angle} 325 325)`}>
                <path d="M325 50 Q345 80 335 110 Q325 95 315 110 Q305 80 325 50" fill="hsl(var(--primary))" opacity="0.05" />
                <path d="M310 100 L325 70 L340 100" fill="none" stroke="hsl(var(--foreground))" strokeWidth="0.8" opacity="0.06" />
              </g>
            ))}
            <circle cx="325" cy="325" r="260" fill="none" stroke="hsl(var(--foreground))" strokeWidth="0.5" opacity="0.04" />
          </motion.svg>

          {/* Diamond grid pattern — scattered */}
          <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1200 800">
            {[
              { x: 100, y: 120 }, { x: 200, y: 650 }, { x: 1050, y: 180 },
              { x: 1100, y: 600 }, { x: 600, y: 80 }, { x: 550, y: 720 },
              { x: 80, y: 400 }, { x: 1120, y: 380 },
            ].map(({ x, y }, i) => (
              <g key={i}>
                <rect x={x-16} y={y-16} width={32} height={32} fill="none" stroke="hsl(var(--foreground))" strokeWidth="1" opacity="0.05" transform={`rotate(45 ${x} ${y})`} />
                <rect x={x-8} y={y-8} width={16} height={16} fill="hsl(var(--primary))" opacity="0.04" transform={`rotate(45 ${x} ${y})`} />
                <rect x={x-3} y={y-3} width={6} height={6} fill="hsl(var(--foreground))" opacity="0.06" transform={`rotate(45 ${x} ${y})`} />
              </g>
            ))}
          </svg>

          {/* Floral vine — left edge */}
          <motion.svg
            className="absolute left-0 top-1/4 w-16 h-64 sm:w-24 sm:h-80"
            viewBox="0 0 80 300"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1.5, delay: 0.5 }}
          >
            <path d="M40 0 Q60 50 40 100 Q20 150 40 200 Q60 250 40 300" fill="none" stroke="hsl(var(--foreground))" strokeWidth="1" opacity="0.06" />
            {[50, 100, 150, 200, 250].map((cy, i) => (
              <g key={i}>
                <path d={`M40 ${cy} Q${i % 2 === 0 ? 65 : 15} ${cy - 15} ${i % 2 === 0 ? 55 : 25} ${cy - 25}`} fill="none" stroke="hsl(var(--primary))" strokeWidth="0.8" opacity="0.08" />
                <circle cx={i % 2 === 0 ? 55 : 25} cy={cy - 25} r="3" fill="hsl(var(--primary))" opacity="0.06" />
              </g>
            ))}
          </motion.svg>

          {/* Floral vine — right edge */}
          <motion.svg
            className="absolute right-0 top-1/3 w-16 h-64 sm:w-24 sm:h-80"
            viewBox="0 0 80 300"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1.5, delay: 0.7 }}
          >
            <path d="M40 0 Q20 50 40 100 Q60 150 40 200 Q20 250 40 300" fill="none" stroke="hsl(var(--foreground))" strokeWidth="1" opacity="0.06" />
            {[50, 100, 150, 200, 250].map((cy, i) => (
              <g key={i}>
                <path d={`M40 ${cy} Q${i % 2 === 0 ? 15 : 65} ${cy - 15} ${i % 2 === 0 ? 25 : 55} ${cy - 25}`} fill="none" stroke="hsl(var(--primary))" strokeWidth="0.8" opacity="0.08" />
                <circle cx={i % 2 === 0 ? 25 : 55} cy={cy - 25} r="3" fill="hsl(var(--primary))" opacity="0.06" />
              </g>
            ))}
          </motion.svg>

          {/* Mascot — background watermark */}
          <motion.img
            src={mascotBars}
            alt=""
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] sm:w-[400px] sm:h-[400px] md:w-[500px] md:h-[500px] object-contain opacity-[0.04]"
            animate={{ y: [0, -10, 0], scale: [1, 1.02, 1] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>

        {/* ═══ Foreground content ═══ */}
        <div className="container relative z-10 px-4 sm:px-6 py-24 sm:py-32 md:py-40 flex items-center justify-center">
          <motion.div
            initial="initial"
            animate="animate"
            variants={staggerContainer}
            className="max-w-4xl text-center flex flex-col items-center"
          >
            {/* Badge */}
            <motion.div variants={fadeInUp} className="mb-6 sm:mb-8">
              <div className={cn(
                "inline-flex items-center gap-2 px-4 py-2",
                "border-2 border-foreground bg-background",
                "text-sm font-bold uppercase tracking-wide"
              )}>
                <Sparkles className="w-4 h-4" />
                <span>{tx.hero_badge || "AI bilan ishlaydigan platforma"}</span>
              </div>
            </motion.div>

            {/* Heading */}
            <motion.h1 
              variants={fadeInUp}
              className="text-display mb-8 sm:mb-10"
            >
              {tx.hero_line1 || "ORZUINGIZDAGI"}
              <br />
              <span className="text-coral">{tx.hero_line2 || "UNIVERSITETGA"}</span>
              <br />
              {tx.hero_line3 || "YO'L OCHING"}
            </motion.h1>

            {/* CTA */}
            <motion.div 
              variants={fadeInUp}
              className="w-full max-w-md"
            >
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <motion.div whileTap={{ scale: 0.98 }}>
                  <Button size="xl" className="w-full group">
                    {tx.hero_cta_primary || "Boshlash"}
                    <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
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
