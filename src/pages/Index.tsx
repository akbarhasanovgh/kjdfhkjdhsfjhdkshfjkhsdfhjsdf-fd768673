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

const fadeUp = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
};

const stagger = {
  animate: { transition: { staggerChildren: 0.06, delayChildren: 0.15 } }
};

export default function Index() {
  const { user } = useAuth();

  const features = [
    { 
      icon: Target, 
      title: "Universitetlar", 
      desc: "AI sizga mos universitetlarni topadi",
      tint: "bg-tint-blue",
    },
    { 
      icon: GraduationCap, 
      title: "Test tayyorgarlik", 
      desc: "SAT, IELTS, TOEFL mashqlari",
      tint: "bg-tint-green",
    },
    { 
      icon: Users, 
      title: "Faoliyat", 
      desc: "Darsdan tashqari g'oyalar",
      tint: "bg-tint-yellow",
    },
    { 
      icon: Brain, 
      title: "AI Ustoz", 
      desc: "Shaxsiy sun'iy intellekt maslahatchi",
      tint: "bg-tint-coral",
    },
  ];

  return (
    <Layout showFooter={false}>
      {/* Hero */}
      <section className="min-h-[85vh] flex items-center justify-center">
        <div className="container px-6 sm:px-8">
          <motion.div
            initial="initial"
            animate="animate"
            variants={stagger}
            className="max-w-2xl mx-auto text-center"
          >
            <motion.p
              variants={fadeUp}
              transition={{ duration: 0.4 }}
              className="text-sm font-medium text-muted-foreground mb-4"
            >
              O'qish platformasi
            </motion.p>

            <motion.h1
              variants={fadeUp}
              transition={{ duration: 0.5 }}
              className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-[1.1] mb-6"
            >
              Orzuingizdagi
              <br />
              universitetga yo'l.
            </motion.h1>

            <motion.p
              variants={fadeUp}
              transition={{ duration: 0.5 }}
              className="text-base sm:text-lg text-muted-foreground max-w-md mx-auto mb-8 leading-relaxed"
            >
              AI yordamida tayyorlaning, universitetni tanlang va muvaffaqiyatga erishing.
            </motion.p>

            <motion.div
              variants={fadeUp}
              transition={{ duration: 0.4 }}
              className="flex flex-col sm:flex-row gap-3 justify-center"
            >
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <Button size="lg" className="w-full sm:w-auto group rounded-xl px-6">
                  Boshlash
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </Button>
              </Link>
              <Link to="/explore/universities">
                <Button size="lg" variant="outline" className="w-full sm:w-auto rounded-xl px-6">
                  Universitetlar
                </Button>
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Divider */}
      <div className="container px-6 sm:px-8">
        <div className="h-px bg-border/60" />
      </div>

      {/* Features */}
      <section className="py-20 sm:py-28">
        <div className="container px-6 sm:px-8">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-60px" }}
            variants={stagger}
          >
            <motion.p
              variants={fadeUp}
              transition={{ duration: 0.4 }}
              className="text-sm font-medium text-muted-foreground mb-3 text-center"
            >
              Imkoniyatlar
            </motion.p>
            <motion.h2
              variants={fadeUp}
              transition={{ duration: 0.5 }}
              className="text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-center mb-12 sm:mb-16"
            >
              Muvaffaqiyat uchun
              <br />
              kerak bo'lgan hamma narsa.
            </motion.h2>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {features.map((f) => (
                <motion.div
                  key={f.title}
                  variants={fadeUp}
                  transition={{ duration: 0.4 }}
                  className="group p-6 rounded-2xl hover:bg-secondary/60 transition-colors duration-300"
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${f.tint}`}>
                    <f.icon className="w-5 h-5 text-foreground/70" strokeWidth={1.5} />
                  </div>
                  <h3 className="text-sm font-semibold tracking-tight mb-1.5">{f.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 sm:py-28">
        <div className="container px-6 sm:px-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="max-w-lg mx-auto text-center"
          >
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight mb-4">
              Kelajagingizni
              <br />
              bugun boshlang.
            </h2>
            <p className="text-muted-foreground mb-8">
              Bepul ro'yxatdan o'ting.
            </p>
            <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
              <Button size="lg" className="group rounded-xl px-6">
                Ro'yxatdan o'tish
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>
    </Layout>
  );
}
