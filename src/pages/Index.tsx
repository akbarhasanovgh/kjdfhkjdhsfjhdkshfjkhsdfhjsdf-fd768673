import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Layout } from "@/components/Layout";
import { useAuth } from "@/lib/auth";
import { 
  ArrowRight, 
  GraduationCap, 
  Target, 
  Users, 
  Brain,
} from "lucide-react";
import { cn } from "@/lib/utils";

const fadeIn = {
  initial: { opacity: 0, y: 30 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] }
};

const stagger = {
  animate: { transition: { staggerChildren: 0.1, delayChildren: 0.15 } }
};

export default function Index() {
  const { user } = useAuth();

  const features = [
    { icon: Target, title: "Universitetlar", color: "bg-coral", accent: "text-coral" },
    { icon: GraduationCap, title: "Test tayyorgarlik", color: "bg-blue-brand", accent: "text-blue-brand" },
    { icon: Users, title: "Faoliyat", color: "bg-yellow-brand", accent: "text-yellow-brand" },
    { icon: Brain, title: "AI Ustoz", color: "bg-pink-brand", accent: "text-pink-brand" },
  ];

  return (
    <Layout showFooter={false}>
      {/* HERO — Full viewport Bauhaus composition */}
      <section className="relative min-h-[100vh] flex items-center overflow-hidden bg-background">
        {/* Geometric composition */}
        <div className="absolute inset-0 pointer-events-none">
          {/* Large coral circle — top right */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
            className="absolute -top-32 -right-32 sm:top-[-10%] sm:right-[-5%] w-[320px] h-[320px] sm:w-[500px] sm:h-[500px] lg:w-[600px] lg:h-[600px] rounded-full bg-coral"
          />

          {/* Blue horizontal bar */}
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.9, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="absolute top-[55%] -left-4 w-[200px] sm:w-[350px] h-4 sm:h-6 bg-blue-brand origin-left"
          />

          {/* Yellow block — bottom right */}
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.5 }}
            className="absolute bottom-0 right-0 w-[120px] sm:w-[200px] h-[180px] sm:h-[280px] bg-yellow-brand"
          />

          {/* Small pink circle */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.5, delay: 0.7 }}
            className="absolute bottom-[30%] left-[15%] w-6 h-6 sm:w-10 sm:h-10 rounded-full bg-pink-brand hidden sm:block"
          />

          {/* Grid overlay */}
          <div className="absolute inset-0 bg-grid-pattern opacity-20" />
        </div>

        <div className="container relative px-4 sm:px-6 py-24 sm:py-32">
          <motion.div initial="initial" animate="animate" variants={stagger} className="max-w-3xl">
            <motion.h1 variants={fadeIn} className="text-display mb-8 sm:mb-10">
              KELAJAKNI
              <br />
              <span className="text-coral">SHU YERDAN</span>
              <br />
              BOSHLANG
            </motion.h1>

            <motion.div variants={fadeIn} className="flex flex-col sm:flex-row gap-4">
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <Button size="xl" className="w-full sm:w-auto group">
                  Boshlash
                  <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
                </Button>
              </Link>
              <Link to="/explore/universities">
                <Button size="xl" variant="outline" className="w-full sm:w-auto">
                  Universitetlar
                </Button>
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* FEATURES — Bold grid cards */}
      <section className="border-t-2 border-foreground bg-foreground text-background">
        <div className="container px-4 sm:px-6">
          <div className="grid grid-cols-2 lg:grid-cols-4">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className={cn(
                  "flex flex-col items-center justify-center text-center p-8 sm:p-12 lg:p-16",
                  "border-r border-b border-background/10 last:border-r-0",
                  "hover:bg-background/5 transition-colors duration-300 group"
                )}
              >
                <div className={cn(
                  "w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center mb-5 sm:mb-6",
                  f.color,
                  "transition-transform duration-300 group-hover:scale-110"
                )}>
                  <f.icon className="w-7 h-7 sm:w-9 sm:h-9 text-white" />
                </div>
                <span className="text-sm sm:text-base font-bold uppercase tracking-wide">
                  {f.title}
                </span>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA — Minimal bottom section */}
      <section className="section-padding bg-background relative overflow-hidden">
        {/* Accent block */}
        <div className="absolute top-0 left-0 w-full h-2 bg-coral" />
        <motion.div
          initial={{ scale: 0 }}
          whileInView={{ scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1 }}
          className="absolute -bottom-40 -left-40 w-[300px] h-[300px] sm:w-[400px] sm:h-[400px] rounded-full bg-blue-brand/10"
        />

        <div className="container px-4 sm:px-6 relative">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="max-w-2xl"
          >
            <h2 className="text-headline mb-8">
              O'Z YO'LINGIZNI
              <br />
              <span className="text-coral">HOZIR TOPING</span>
            </h2>
            <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
              <Button size="xl" className="group">
                Ro'yxatdan o'tish
                <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>
    </Layout>
  );
}
