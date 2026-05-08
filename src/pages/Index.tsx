import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import edupathLogo from "@/assets/edupath-logo.png";
import { Layout } from "@/components/Layout";
import { ProductDemo } from "@/components/landing/ProductDemo";
import { useAuth } from "@/lib/auth";
import { useTextMap } from "@/hooks/usePlatformTexts";
import {
  ArrowRight,
  ArrowUpRight,
  Target,
  GraduationCap,
  Users,
  Brain,
  Sparkles,
  CheckCircle2,
} from "lucide-react";

const EASE = [0.22, 1, 0.36, 1] as const;

const fadeUp = {
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: EASE },
};

const stagger = {
  animate: { transition: { staggerChildren: 0.07, delayChildren: 0.04 } },
};

export default function Index() {
  const { user } = useAuth();
  const { texts: tx } = useTextMap("landing");

  const features = [
    {
      icon: Target,
      title: tx.feature1_title || "Universitetni topish",
      description:
        tx.feature1_desc ||
        "AI sizning profilingiz, ballaringiz va qiziqishlaringizga mos universitetlarni tanlaydi.",
    },
    {
      icon: GraduationCap,
      title: tx.feature2_title || "Testga tayyorgarlik",
      description:
        tx.feature2_desc ||
        "SAT, IELTS va AP bo'yicha mashq testlari, jonli izoh va o'lchov.",
    },
    {
      icon: Users,
      title: tx.feature3_title || "Faoliyat",
      description:
        tx.feature3_desc ||
        "Darsdan tashqari faoliyat va g'oyalar to'plami bir joyda.",
    },
    {
      icon: Brain,
      title: tx.feature4_title || "AI Ustoz",
      description:
        tx.feature4_desc ||
        "Istalgan vaqtda shaxsiy maslahat beradigan sun'iy intellekt yo'ldosh.",
    },
  ];

  const steps = [
    {
      n: "01",
      title: "Profil",
      desc: "O'zingiz, maqsadingiz va kuchli tomonlaringizni qisqa anketada belgilaymiz.",
    },
    {
      n: "02",
      title: "Reja",
      desc: "AI sizga moslashtirilgan tayyorgarlik yo'lini va testlar jadvalini tuzadi.",
    },
    {
      n: "03",
      title: "Natija",
      desc: "Har bir mashqdan keyin progress, zaif joylar va keyingi qadam.",
    },
  ];

  const audiences = [
    { label: "O'quvchilar", desc: "SAT · IELTS · AP" },
    { label: "Mustaqil o'rganuvchilar", desc: "Istalgan mavzu" },
    { label: "O'qituvchilar", desc: "Material va sinflar" },
  ];

  // Floating preview cards (desktop only)
  const floats = [
    {
      side: "left" as const,
      top: "14%",
      offset: "-14%",
      rotate: -4,
      delay: 0.25,
      content: (
        <div className="w-[230px]">
          <div className="flex items-center gap-2 mb-3">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            <span className="text-[10px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
              IELTS · Reading
            </span>
          </div>
          <p className="text-[13px] leading-relaxed text-foreground">
            The author primarily uses the analogy to{" "}
            <span className="rounded bg-primary/15 text-primary px-1">
              illustrate a contrast
            </span>{" "}
            between…
          </p>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-[10px] text-muted-foreground">12 / 40</span>
            <span className="text-[10px] font-medium text-primary">Band 7.5</span>
          </div>
        </div>
      ),
    },
    {
      side: "right" as const,
      top: "10%",
      offset: "-10%",
      rotate: 5,
      delay: 0.35,
      content: (
        <div className="w-[210px]">
          <div className="flex items-center gap-2 mb-3">
            <Brain className="w-3.5 h-3.5 text-primary" />
            <span className="text-[10px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
              Bot
            </span>
          </div>
          <p className="text-[13px] leading-relaxed text-foreground">
            Bu yerda x ni ajratib oling — keyin ikkala tomonni 3 ga bo'lamiz.
          </p>
          <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5">
            <span className="h-1 w-1 rounded-full bg-primary animate-pulse" />
            <span className="text-[10px] text-muted-foreground">javob bermoqda</span>
          </div>
        </div>
      ),
    },
    {
      side: "left" as const,
      top: "62%",
      offset: "-8%",
      rotate: 3,
      delay: 0.5,
      content: (
        <div className="w-[200px]">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
              SAT · Math
            </span>
            <span className="text-[10px] font-medium text-primary">+40</span>
          </div>
          <div className="flex items-end gap-1 h-10">
            {[40, 55, 48, 70, 62, 82, 90].map((h, i) => (
              <div
                key={i}
                className="flex-1 rounded-sm bg-primary/25"
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
          <p className="mt-2 text-[10px] text-muted-foreground">7 kunlik o'sish</p>
        </div>
      ),
    },
    {
      side: "right" as const,
      top: "58%",
      offset: "-12%",
      rotate: -5,
      delay: 0.6,
      content: (
        <div className="w-[200px]">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            <span className="text-[10px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
              So'z
            </span>
          </div>
          <p className="text-lg font-semibold tracking-tight text-foreground">
            ubiquitous
          </p>
          <p className="text-[12px] text-muted-foreground mt-0.5">
            keng tarqalgan, hamma joyda mavjud
          </p>
          <div className="mt-3 flex gap-1">
            {[1, 2, 3, 4, 5].map((i) => (
              <span
                key={i}
                className={`h-1 flex-1 rounded-full ${i <= 3 ? "bg-primary" : "bg-muted"}`}
              />
            ))}
          </div>
        </div>
      ),
    },
  ];

  return (
    <Layout>
      {/* ───────────────────────── HERO ───────────────────────── */}
      <section className="relative min-h-[100svh] flex flex-col items-center justify-center overflow-hidden bg-background px-4 sm:px-6 pt-24 pb-20">
        {/* Faint dot grid */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.35] dark:opacity-[0.18]"
          style={{
            backgroundImage:
              "radial-gradient(hsl(var(--foreground) / 0.18) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
            maskImage:
              "radial-gradient(ellipse 70% 60% at 50% 45%, black 40%, transparent 80%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 70% 60% at 50% 45%, black 40%, transparent 80%)",
          }}
        />
        {/* Soft ambient wash */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 65% 50% at 50% 32%, hsl(var(--primary) / 0.10), transparent 70%)",
          }}
        />

        {/* Floating preview cards (desktop) */}
        <div aria-hidden className="hidden lg:block">
          {floats.map((f, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20, rotate: f.rotate }}
              animate={{ opacity: 1, y: 0, rotate: f.rotate }}
              transition={{ duration: 0.9, ease: EASE, delay: f.delay }}
              className="absolute pointer-events-none"
              style={{
                top: f.top,
                ...(f.side === "left" ? { left: f.offset } : { right: f.offset }),
              }}
            >
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{
                  duration: 6 + i,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="rounded-2xl border border-border bg-card/95 backdrop-blur-xl p-4 shadow-md"
              >
                {f.content}
              </motion.div>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: EASE }}
          className="relative z-10 flex flex-col items-center text-center max-w-4xl"
        >
          {/* Eyebrow */}
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 mb-7 shadow-xs">
            <span className="relative inline-flex">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary" />
              <span className="absolute inset-0 rounded-full bg-primary/60 animate-ping" />
            </span>
            <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-[0.14em]">
              O'quvchi · O'rganuvchi · O'qituvchi
            </span>
          </div>

          <h1 className="text-[44px] xs:text-5xl sm:text-7xl md:text-[92px] leading-[0.95] tracking-[-0.045em] font-semibold text-foreground">
            O'rganishning
            <br />
            <span className="relative inline-block">
              sokin maydoni.
              <svg
                aria-hidden
                viewBox="0 0 300 14"
                className="absolute left-0 -bottom-2 w-full h-3 text-primary/70"
                fill="none"
              >
                <path
                  d="M2 9 Q 75 2, 150 7 T 298 5"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h1>

          <p className="mt-8 text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed">
            SAT, IELTS yoki istalgan mavzu — o'quvchi, mustaqil o'rganuvchi va
            o'qituvchi uchun bitta toza ish maydoni. AI yordamchi, jonli
            mashqlar, aniq reja.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center gap-3">
            <Link to={user ? "/home" : "/auth?mode=signup"}>
              <Button
                size="lg"
                className="h-12 px-7 rounded-full text-[15px] font-medium bg-foreground text-background hover:bg-foreground/90 shadow-none group"
              >
                {user ? "Ilovaga o'tish" : "Bepul boshlash"}
                <ArrowRight className="w-4 h-4 ml-1.5 transition-transform group-hover:translate-x-0.5" />
              </Button>
            </Link>
            {!user && (
              <Link to="/home">
                <Button
                  size="lg"
                  variant="ghost"
                  className="h-12 px-7 rounded-full text-[15px] font-medium border border-border text-foreground hover:bg-muted/50"
                >
                  Ilovani ko'rib chiqish
                </Button>
              </Link>
            )}
          </div>
          {!user && (
            <p className="mt-4 text-xs text-muted-foreground">
              Karta talab qilinmaydi · Istalgan vaqt bekor qilasiz
            </p>
          )}

          {/* Audience strip */}
          <div className="mt-14 grid grid-cols-3 gap-3 sm:gap-6 w-full max-w-2xl">
            {audiences.map((a) => (
              <div
                key={a.label}
                className="text-left sm:text-center"
              >
                <p className="text-[13px] sm:text-sm font-semibold tracking-tight text-foreground">
                  {a.label}
                </p>
                <p className="text-[11px] sm:text-xs text-muted-foreground mt-0.5">
                  {a.desc}
                </p>
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* ───────────────────────── PRODUCT DEMO ───────────────────────── */}
      <section className="relative pb-20 sm:pb-28 -mt-8 sm:-mt-12">
        <div className="container px-4 sm:px-6 max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.7, ease: EASE }}
            className="rounded-2xl border border-border bg-card p-2 sm:p-3 shadow-md overflow-hidden"
          >
            <div className="overflow-hidden rounded-xl">
              <ProductDemo />
            </div>
          </motion.div>
        </div>
      </section>

      {/* ───────────────────────── HOW IT WORKS ───────────────────────── */}
      <section className="relative py-20 sm:py-28 border-t border-border/60">
        <div className="container px-4 sm:px-6 max-w-6xl mx-auto">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-80px" }}
            variants={stagger}
          >
            <motion.div variants={fadeUp} className="max-w-2xl mb-12 sm:mb-16">
              <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-[0.14em]">
                Qanday ishlaydi
              </span>
              <h2 className="mt-3 text-3xl sm:text-5xl font-semibold tracking-[-0.03em] text-foreground">
                Uch qadam. Sizga mos reja.
              </h2>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
              {steps.map((s) => (
                <motion.div
                  key={s.n}
                  variants={fadeUp}
                  className="group relative rounded-2xl border border-border bg-card p-7 shadow-xs hover:shadow-md hover:-translate-y-px transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                >
                  <div className="flex items-baseline justify-between mb-8">
                    <span className="text-xs font-mono text-muted-foreground tracking-wider">
                      {s.n}
                    </span>
                    <span className="h-1.5 w-1.5 rounded-full bg-primary opacity-60" />
                  </div>
                  <h3 className="text-lg font-semibold tracking-tight text-foreground mb-2">
                    {s.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {s.desc}
                  </p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ───────────────────────── FEATURES ───────────────────────── */}
      <section className="relative py-20 sm:py-28 border-t border-border/60">
        <div className="container px-4 sm:px-6 max-w-6xl mx-auto">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-80px" }}
            variants={stagger}
          >
            <motion.div variants={fadeUp} className="max-w-2xl mb-12 sm:mb-16">
              <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-[0.14em]">
                {tx.features_label || "Imkoniyatlar"}
              </span>
              <h2 className="mt-3 text-3xl sm:text-5xl font-semibold tracking-[-0.03em] text-foreground">
                Hammasi bir ish maydonida.
              </h2>
              <p className="mt-4 text-muted-foreground leading-relaxed">
                {tx.features_description ||
                  "Universitetga qabul jarayonining har bir bosqichida sizga yo'ldosh bo'ladigan vositalar."}
              </p>
            </motion.div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
              {features.map((f) => (
                <motion.div
                  key={f.title}
                  variants={fadeUp}
                  className="group relative rounded-2xl border border-border bg-card p-7 sm:p-8 shadow-xs hover:shadow-md hover:-translate-y-px transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary mb-6">
                    <f.icon className="w-5 h-5" strokeWidth={2.2} />
                  </div>
                  <h3 className="text-lg sm:text-xl font-semibold tracking-tight mb-2 text-foreground">
                    {f.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed mb-6">
                    {f.description}
                  </p>
                  <div className="inline-flex items-center text-sm font-medium text-foreground/70 group-hover:text-primary transition-colors">
                    <span>{tx.feature_learn_more || "Batafsil"}</span>
                    <ArrowUpRight className="w-4 h-4 ml-1 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ───────────────────────── BENEFITS / PROMISE ───────────────────────── */}
      <section className="relative py-20 sm:py-28 border-t border-border/60">
        <div className="container px-4 sm:px-6 max-w-6xl mx-auto">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-80px" }}
            variants={stagger}
            className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-start"
          >
            <motion.div variants={fadeUp}>
              <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-[0.14em]">
                {tx.benefits_label || "Nega EduPath"}
              </span>
              <h2 className="mt-3 text-3xl sm:text-5xl font-semibold tracking-[-0.03em] text-foreground">
                Sokin. Aniq. Sizga moslashgan.
              </h2>
              <p className="mt-5 text-base sm:text-lg text-muted-foreground leading-relaxed max-w-md">
                {tx.benefits_description ||
                  "Murakkab qabul jarayonini oddiy va tushunarli qiladigan, sizga moslashgan platforma."}
              </p>

              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <Button
                  size="lg"
                  className="mt-8 h-12 px-6 rounded-full text-[15px] font-medium bg-foreground text-background hover:bg-foreground/90 shadow-none"
                >
                  {tx.benefits_cta || "Boshlash"}
                  <ArrowRight className="w-4 h-4 ml-1.5" />
                </Button>
              </Link>
            </motion.div>

            <motion.ul variants={fadeUp} className="divide-y divide-border rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
              {[
                {
                  t: "Tezkor, shaxsiy tavsiyalar",
                  d: "AI sizning natijangizga qarab keyingi qadamni taklif qiladi.",
                },
                {
                  t: "Ma'lumot xavfsizligi",
                  d: "Maxfiylik birinchi o'rinda. Hammasi shifrlangan va sizga tegishli.",
                },
                {
                  t: "Aniq o'lchov",
                  d: "Har bir mashq, har bir ball — toza statistika orqali kuzatiladi.",
                },
                {
                  t: "Bir xil til, bir xil oqim",
                  d: "Universitet, test va faoliyat — bir vaqt bir ish maydonida.",
                },
              ].map((b) => (
                <li key={b.t} className="flex items-start gap-4 px-6 py-5">
                  <CheckCircle2 className="w-5 h-5 text-primary mt-0.5 shrink-0" strokeWidth={2.2} />
                  <div>
                    <h3 className="text-[15px] font-semibold tracking-tight text-foreground">
                      {b.t}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed mt-0.5">
                      {b.d}
                    </p>
                  </div>
                </li>
              ))}
            </motion.ul>
          </motion.div>
        </div>
      </section>

      {/* ───────────────────────── CTA ───────────────────────── */}
      <section className="relative py-20 sm:py-28 border-t border-border/60">
        <div className="container relative px-4 sm:px-6 max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6, ease: EASE }}
            className="relative rounded-2xl border border-border bg-card p-10 sm:p-14 md:p-20 text-center shadow-xs overflow-hidden"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-60"
              style={{
                background:
                  "radial-gradient(ellipse 60% 60% at 50% 0%, hsl(var(--primary) / 0.10), transparent 70%)",
              }}
            />
            <div className="relative">
              <div className="inline-flex w-14 h-14 rounded-2xl border border-border bg-background items-center justify-center mb-6 shadow-xs">
                <img
                  src={edupathLogo}
                  alt="EduPath"
                  className="w-8 h-8 object-contain dark:invert"
                />
              </div>
              <h2 className="text-3xl sm:text-5xl font-semibold tracking-[-0.03em] text-foreground">
                Birinchi qadamni
                <br />
                bugun qo'ying.
              </h2>
              <p className="mt-5 text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                {tx.cta_description ||
                  "EduPath bilan akademik muvaffaqiyat sari yo'l boshlang. Bepul ro'yxatdan o'ting."}
              </p>
              <div className="mt-10 flex flex-col sm:flex-row gap-3 justify-center">
                <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                  <Button
                    size="lg"
                    className="h-12 px-7 rounded-full text-[15px] font-medium bg-foreground text-background hover:bg-foreground/90 shadow-none w-full sm:w-auto"
                  >
                    {tx.cta_primary || "Bepul boshlash"}
                    <ArrowRight className="w-4 h-4 ml-1.5" />
                  </Button>
                </Link>
                <Link to="/pricing">
                  <Button
                    size="lg"
                    variant="ghost"
                    className="h-12 px-6 rounded-full text-[15px] font-medium border border-border text-foreground hover:bg-muted/50 w-full sm:w-auto"
                  >
                    <Sparkles className="w-4 h-4 mr-1.5 text-primary" />
                    {tx.cta_secondary || "Obuna rejalarini ko'rish"}
                  </Button>
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>
    </Layout>
  );
}
