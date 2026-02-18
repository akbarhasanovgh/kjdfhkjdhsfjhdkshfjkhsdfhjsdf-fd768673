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

const fadeUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
};

const stagger = {
  animate: { transition: { staggerChildren: 0.08, delayChildren: 0.2 } }
};

export default function Index() {
  const { user } = useAuth();

  const features = [
    { 
      icon: Target, 
      title: "Universitetlar", 
      desc: "AI sizga mos universitetlarni topadi",
    },
    { 
      icon: GraduationCap, 
      title: "Test tayyorgarlik", 
      desc: "SAT, IELTS, TOEFL mashqlari",
    },
    { 
      icon: Users, 
      title: "Faoliyat", 
      desc: "Darsdan tashqari g'oyalar",
    },
    { 
      icon: Brain, 
      title: "AI Ustoz", 
      desc: "Shaxsiy sun'iy intellekt maslahatchi",
    },
  ];

  return (
    <Layout showFooter={false}>
      {/* Hero — Massive typography, breathing room */}
      <section className="min-h-[90vh] flex items-center justify-center">
        <div className="container px-6 sm:px-8">
          <motion.div
            initial="initial"
            animate="animate"
            variants={stagger}
            className="max-w-4xl mx-auto text-center"
          >
            <motion.p
              variants={fadeUp}
              transition={{ duration: 0.5 }}
              className="text-sm sm:text-base font-medium uppercase tracking-[0.2em] text-muted-foreground mb-6 sm:mb-8"
            >
              O'qish platformasi
            </motion.p>

            <motion.h1
              variants={fadeUp}
              transition={{ duration: 0.6 }}
              className="text-[2.75rem] sm:text-6xl md:text-7xl lg:text-8xl font-black tracking-tight leading-[0.95] mb-8 sm:mb-10"
            >
              Orzuingizdagi
              <br />
              universitetga yo'l.
            </motion.h1>

            <motion.p
              variants={fadeUp}
              transition={{ duration: 0.6 }}
              className="text-lg sm:text-xl text-muted-foreground max-w-lg mx-auto mb-10 sm:mb-14 leading-relaxed"
            >
              AI yordamida tayyorlaning, universitetni tanlang va muvaffaqiyatga erishing.
            </motion.p>

            <motion.div
              variants={fadeUp}
              transition={{ duration: 0.5 }}
              className="flex flex-col sm:flex-row gap-4 justify-center"
            >
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <Button size="lg" className="w-full sm:w-auto group rounded-full px-8">
                  Boshlash
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Button>
              </Link>
              <Link to="/explore/universities">
                <Button size="lg" variant="outline" className="w-full sm:w-auto rounded-full px-8">
                  Universitetlar
                </Button>
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Divider — subtle accent line */}
      <div className="container px-6 sm:px-8">
        <div className="h-px bg-border" />
      </div>

      {/* Features — Clean grid, icon + text */}
      <section className="py-24 sm:py-32 md:py-40">
        <div className="container px-6 sm:px-8">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-80px" }}
            variants={stagger}
          >
            <motion.p
              variants={fadeUp}
              transition={{ duration: 0.5 }}
              className="text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground mb-4 text-center"
            >
              Imkoniyatlar
            </motion.p>
            <motion.h2
              variants={fadeUp}
              transition={{ duration: 0.6 }}
              className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-center mb-16 sm:mb-20 leading-tight"
            >
              Muvaffaqiyat uchun
              <br />
              kerak bo'lgan hamma narsa.
            </motion.h2>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-1">
              {features.map((f, i) => (
                <motion.div
                  key={f.title}
                  variants={fadeUp}
                  transition={{ duration: 0.5 }}
                  className="group relative p-8 sm:p-10 rounded-2xl hover:bg-secondary/60 transition-colors duration-500"
                >
                  <div className={cn(
                    "w-12 h-12 rounded-2xl flex items-center justify-center mb-6",
                    "bg-foreground/[0.04] group-hover:bg-foreground/[0.08] transition-colors duration-500"
                  )}>
                    <f.icon className="w-5 h-5 text-foreground/70" strokeWidth={1.5} />
                  </div>
                  <h3 className="text-lg font-semibold tracking-tight mb-2">{f.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* CTA — Calm, confident, focused */}
      <section className="py-24 sm:py-32 md:py-40">
        <div className="container px-6 sm:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="max-w-2xl mx-auto text-center"
          >
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-6 leading-tight">
              Kelajagingizni
              <br />
              bugun boshlang.
            </h2>
            <p className="text-muted-foreground mb-10 text-lg">
              Bepul ro'yxatdan o'ting.
            </p>
            <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
              <Button size="lg" className="group rounded-full px-8">
                Ro'yxatdan o'tish
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>
    </Layout>
  );
}
