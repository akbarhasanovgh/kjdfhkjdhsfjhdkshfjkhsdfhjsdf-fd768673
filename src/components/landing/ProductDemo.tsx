import { motion, useScroll, useTransform, useSpring, useInView } from "framer-motion";
import { useRef } from "react";
import { cn } from "@/lib/utils";
import { 
  BookOpen, Brain, Target, Trophy, BarChart3, 
  Sparkles, MessageSquare, GraduationCap 
} from "lucide-react";

const springConfig = { stiffness: 100, damping: 30, mass: 0.5 };

function AnimatedScreen({ 
  children, 
  className, 
  delay = 0 
}: { 
  children: React.ReactNode; 
  className?: string; 
  delay?: number;
}) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 80, scale: 0.9 }}
      animate={isInView ? { opacity: 1, y: 0, scale: 1 } : {}}
      transition={{ 
        duration: 0.8, 
        delay, 
        ease: [0.22, 1, 0.36, 1] 
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function MockDashboard() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-50px" });

  const stats = [
    { label: "SAT Ball", value: 1420, color: "bg-foreground" },
    { label: "IELTS", value: 7.5, color: "bg-foreground" },
    { label: "Testlar", value: 24, color: "bg-foreground" },
  ];

  return (
    <div ref={ref} className="bg-card border-2 border-foreground p-4 sm:p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-foreground flex items-center justify-center">
            <BarChart3 className="w-4 h-4 text-background" />
          </div>
          <span className="font-bold text-sm uppercase tracking-wide">Dashboard</span>
        </div>
        <div className="w-6 h-6 bg-foreground/10 flex items-center justify-center">
          <Sparkles className="w-3 h-3 text-foreground" />
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={isInView ? { opacity: 1, scale: 1 } : {}}
            transition={{ delay: 0.3 + i * 0.15, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="border-2 border-foreground/10 p-2 sm:p-3"
          >
            <div className={cn("w-full h-1 mb-2", stat.color)} />
            <motion.span 
              className="text-lg sm:text-2xl font-black block"
              initial={{ opacity: 0 }}
              animate={isInView ? { opacity: 1 } : {}}
              transition={{ delay: 0.6 + i * 0.15, duration: 0.4 }}
            >
              {stat.value}
            </motion.span>
            <span className="text-[10px] sm:text-xs text-muted-foreground font-bold uppercase tracking-wide">
              {stat.label}
            </span>
          </motion.div>
        ))}
      </div>

      {/* Progress Bars */}
      <div className="space-y-2">
        {[
          { label: "Readiness", pct: 78, color: "bg-foreground" },
          { label: "Mock Tests", pct: 65, color: "bg-foreground" },
        ].map((bar, i) => (
          <div key={bar.label}>
            <div className="flex justify-between text-xs font-bold uppercase tracking-wide mb-1">
              <span>{bar.label}</span>
              <span>{bar.pct}%</span>
            </div>
            <div className="h-2 bg-secondary border border-foreground/10">
              <motion.div
                className={cn("h-full", bar.color)}
                initial={{ width: 0 }}
                animate={isInView ? { width: `${bar.pct}%` } : {}}
                transition={{ delay: 0.8 + i * 0.2, duration: 1, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MockAIChat() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-50px" });

  const messages = [
    { role: "user", text: "SAT 1400 va IELTS 7.0 bilan qaysi universitetlarga arizam qabul qilinishi mumkin?" },
    { role: "ai", text: "Sizning ballaringiz bilan 50+ universitetga murojaat qilishingiz mumkin. Top tanlovlar: UMass Amherst, ASU, va University of Minnesota." },
  ];

  return (
    <div ref={ref} className="bg-card border-2 border-foreground p-4 sm:p-6 space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <div className="w-8 h-8 bg-foreground flex items-center justify-center">
          <Brain className="w-4 h-4 text-background" />
        </div>
        <span className="font-bold text-sm uppercase tracking-wide">AI Ustoz</span>
      </div>

      <div className="space-y-3">
        {messages.map((msg, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: msg.role === "user" ? 30 : -30 }}
            animate={isInView ? { opacity: 1, x: 0 } : {}}
            transition={{ delay: 0.4 + i * 0.5, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "p-3 text-xs sm:text-sm leading-relaxed max-w-[85%]",
              msg.role === "user" 
                ? "ml-auto bg-foreground text-background" 
                : "bg-secondary border border-foreground/10"
            )}
          >
            {msg.text}
          </motion.div>
        ))}
      </div>

      {/* Typing indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={isInView ? { opacity: 1 } : {}}
        transition={{ delay: 1.6 }}
        className="flex gap-1 p-3 bg-secondary border border-foreground/10 w-fit"
      >
        {[0, 1, 2].map(i => (
          <motion.div
            key={i}
            className="w-1.5 h-1.5 bg-foreground/40 rounded-full"
            animate={{ scale: [1, 1.4, 1] }}
            transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
          />
        ))}
      </motion.div>
    </div>
  );
}

function MockTestPreview() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-50px" });

  return (
    <div ref={ref} className="bg-card border-2 border-foreground p-4 sm:p-6 space-y-4">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 bg-foreground flex items-center justify-center">
          <BookOpen className="w-4 h-4 text-background" />
        </div>
        <span className="font-bold text-sm uppercase tracking-wide">Mock Test</span>
      </div>

      {/* Question preview */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={isInView ? { opacity: 1, y: 0 } : {}}
        transition={{ delay: 0.3, duration: 0.6 }}
        className="space-y-3"
      >
        <div className="h-2 bg-foreground/10 w-3/4" />
        <div className="h-2 bg-foreground/10 w-full" />
        <div className="h-2 bg-foreground/10 w-5/6" />
      </motion.div>

      {/* Answer options */}
      <div className="space-y-2">
        {["A", "B", "C", "D"].map((opt, i) => (
          <motion.div
            key={opt}
            initial={{ opacity: 0, x: -20 }}
            animate={isInView ? { opacity: 1, x: 0 } : {}}
            transition={{ delay: 0.6 + i * 0.1, duration: 0.4 }}
            className={cn(
              "flex items-center gap-3 p-2.5 border-2 transition-all cursor-pointer",
              i === 1 
                ? "border-foreground bg-foreground/5" 
                : "border-foreground/10 hover:border-foreground/30"
            )}
          >
            <div className={cn(
              "w-6 h-6 flex items-center justify-center text-xs font-black shrink-0",
              i === 1 ? "bg-foreground text-background" : "bg-secondary"
            )}>
              {opt}
            </div>
            <div className={cn("h-2 rounded-none", i === 1 ? "bg-foreground/30" : "bg-foreground/10")} 
              style={{ width: `${50 + Math.random() * 40}%` }} 
            />
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export function ProductDemo() {
  const containerRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"]
  });

  const y1 = useSpring(useTransform(scrollYProgress, [0, 1], [100, -100]), springConfig);
  const y2 = useSpring(useTransform(scrollYProgress, [0, 1], [150, -50]), springConfig);
  const y3 = useSpring(useTransform(scrollYProgress, [0, 1], [80, -120]), springConfig);
  const rotate = useSpring(useTransform(scrollYProgress, [0, 1], [5, -5]), springConfig);

  return (
    <section 
      ref={containerRef}
      className="section-padding border-t-2 border-foreground bg-background relative overflow-hidden"
    >
      {/* Background grid pattern */}
      <div className="absolute inset-0 opacity-[0.015]" 
        style={{ 
          backgroundImage: `repeating-linear-gradient(0deg, transparent, transparent 59px, currentColor 59px, currentColor 60px),
                            repeating-linear-gradient(90deg, transparent, transparent 59px, currentColor 59px, currentColor 60px)` 
        }} 
      />

      <div className="container px-4 sm:px-6 relative">
        {/* Section Header */}
        <AnimatedScreen className="text-center mb-16 sm:mb-24">
          <p className="text-sm font-bold uppercase tracking-wide text-muted-foreground mb-4">
            Platforma ko'rinishi
          </p>
          <h2 className="text-headline mb-6">
            PLATFORMANI
            <br />
            <span>ICHIDAN KO'RING</span>
          </h2>
          <p className="text-muted-foreground max-w-lg mx-auto leading-relaxed">
            Real vaqtda natijalar, AI tavsiyalar va testlar — barchasi bitta platformada.
          </p>
        </AnimatedScreen>

        {/* Floating Demo Screens */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {/* Dashboard */}
          <motion.div style={{ y: y1, rotate }} className="lg:mt-12">
            <AnimatedScreen delay={0.1}>
              <MockDashboard />
            </AnimatedScreen>
          </motion.div>

          {/* AI Chat */}
          <motion.div style={{ y: y2 }}>
            <AnimatedScreen delay={0.3}>
              <MockAIChat />
            </AnimatedScreen>
          </motion.div>

          {/* Mock Test */}
          <motion.div style={{ y: y3, rotate }} className="md:col-span-2 lg:col-span-1 lg:mt-8">
            <AnimatedScreen delay={0.5}>
              <MockTestPreview />
            </AnimatedScreen>
          </motion.div>
        </div>

        {/* Bottom accent */}
        <motion.div 
          className="flex justify-center mt-16 sm:mt-20 gap-3"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.8, duration: 0.6 }}
        >
          {[
            { icon: Target, label: "Universitetlar", color: "bg-foreground" },
            { icon: Brain, label: "AI Ustoz", color: "bg-foreground" },
            { icon: Trophy, label: "Muvaffaqiyat", color: "bg-foreground" },
          ].map((item, i) => (
            <motion.div
              key={item.label}
              whileHover={{ y: -4, scale: 1.05 }}
              transition={{ type: "spring", stiffness: 400 }}
              className="flex flex-col items-center gap-2"
            >
              <div className={cn("w-12 h-12 flex items-center justify-center", item.color)}>
                <item.icon className="w-5 h-5 text-background" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                {item.label}
              </span>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
