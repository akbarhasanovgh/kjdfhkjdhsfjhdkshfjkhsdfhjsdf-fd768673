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

  return (
    <Layout>
      {/* ═══════════════════════════════════════════════════
          HERO — Bento + broken-grid (Mase × Litebox)
         ═══════════════════════════════════════════════════ */}
      <section className="relative bg-foreground px-3 sm:px-5 pt-24 pb-5">
        {/* Tiny utility bar */}
        <div className="mx-auto max-w-7xl flex items-center justify-between text-background/70 text-[11px] uppercase tracking-[0.18em] mb-4 sm:mb-5">
          <span>EduPath® · Toshkent</span>
          <span className="tabular-nums">
            {new Date().toLocaleString("en-GB", {
              day: "2-digit",
              month: "long",
              year: "numeric",
            })}
          </span>
        </div>

        <motion.div
          initial="initial"
          animate="animate"
          variants={stagger}
          className="mx-auto max-w-7xl grid grid-cols-12 auto-rows-[120px] sm:auto-rows-[150px] gap-3 sm:gap-4"
        >
          {/* ─── A · HELLO block (massive type) ─── */}
          <motion.div
            variants={fadeUp}
            className="col-span-12 lg:col-span-7 row-span-4 rounded-3xl bg-card p-7 sm:p-10 flex flex-col justify-between relative overflow-hidden"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                Salom 👋 — Men
              </span>
              <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                Jonli
              </span>
            </div>

            <h1 className="text-[44px] xs:text-6xl sm:text-7xl lg:text-[104px] leading-[0.88] tracking-[-0.05em] font-semibold text-foreground">
              EduPath
              <span className="text-primary">.</span>
              <br />
              O'rganishni
              <br />
              qaytadan kashf
              <br />
              qiling
              <span className="text-primary">_</span>
            </h1>

            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-wrap gap-x-6 gap-y-1 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                <Link to="/home" className="hover:text-foreground transition-colors">
                  Ilova
                </Link>
                <Link to="/pricing" className="hover:text-foreground transition-colors">
                  Narxlar
                </Link>
                <Link to="/blog" className="hover:text-foreground transition-colors">
                  Blog
                </Link>
                <Link to="/explore" className="hover:text-foreground transition-colors">
                  Kashf etish
                </Link>
              </div>
              <span className="text-[11px] text-muted-foreground tabular-nums">v3.0</span>
            </div>
          </motion.div>

          {/* ─── B · Brand mark tile ─── */}
          <motion.div
            variants={fadeUp}
            className="col-span-6 lg:col-span-3 row-span-2 rounded-3xl bg-card p-6 flex items-center justify-center relative overflow-hidden"
          >
            <img
              src={edupathLogo}
              alt="EduPath"
              className="h-20 sm:h-24 w-auto object-contain dark:invert"
            />
            <span className="absolute top-4 left-4 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              01 / Belgi
            </span>
          </motion.div>

          {/* ─── C · ONLINE status pill ─── */}
          <motion.div
            variants={fadeUp}
            className="col-span-3 lg:col-span-2 row-span-1 rounded-3xl bg-card p-4 flex items-center justify-between"
          >
            <span className="text-[11px] uppercase tracking-[0.2em] text-foreground font-semibold">
              Onlayn
            </span>
            <span className="h-7 w-7 rounded-full bg-primary text-primary-foreground inline-flex items-center justify-center text-base leading-none font-medium">
              +
            </span>
          </motion.div>

          {/* ─── D · Accent CTA tile (primary block) ─── */}
          <motion.div variants={fadeUp} className="col-span-3 lg:col-span-2 row-span-1">
            <Link to={user ? "/home" : "/auth?mode=signup"} className="group block h-full">
              <div className="h-full rounded-3xl bg-primary text-primary-foreground p-4 flex flex-col justify-between relative overflow-hidden">
                <span className="text-[11px] uppercase tracking-[0.2em] opacity-80">
                  {user ? "Davom" : "Bepul"}
                </span>
                <div className="flex items-end justify-between">
                  <span className="text-xl font-semibold tracking-tight">
                    {user ? "Ilova" : "Boshla"}
                  </span>
                  <ArrowUpRight className="w-5 h-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </div>
            </Link>
          </motion.div>

          {/* ─── E · IELTS card ─── */}
          <motion.div
            variants={fadeUp}
            className="col-span-6 lg:col-span-3 row-span-2 rounded-3xl bg-card p-5 sm:p-6 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                02 / IELTS
              </span>
              <GraduationCap className="w-4 h-4 text-primary" />
            </div>
            <div>
              <p className="text-4xl sm:text-5xl font-semibold tracking-[-0.04em] text-foreground tabular-nums">
                Band 7+
              </p>
              <p className="text-[12px] text-muted-foreground mt-1.5">
                To'liq Cambridge simulyatsiyasi · 4 qism
              </p>
            </div>
          </motion.div>

          {/* ─── F · Numbered inverted tile ─── */}
          <motion.div
            variants={fadeUp}
            className="col-span-6 lg:col-span-2 row-span-2 rounded-3xl bg-background p-5 flex flex-col justify-between border border-border/30"
          >
            <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              03 / AI
            </span>
            <div>
              <p className="text-2xl font-semibold tracking-[-0.03em] text-foreground leading-tight">
                Bot bilan
                <br />
                jonli izoh.
              </p>
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-muted px-2 py-1">
                <span className="h-1 w-1 rounded-full bg-primary animate-pulse" />
                <span className="text-[10px] text-muted-foreground">javob bermoqda</span>
              </div>
            </div>
          </motion.div>

          {/* ─── G · SAT progress chart ─── */}
          <motion.div
            variants={fadeUp}
            className="col-span-6 lg:col-span-3 row-span-2 rounded-3xl bg-card p-5 sm:p-6 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                04 / SAT
              </span>
              <span className="text-[11px] font-semibold text-primary tabular-nums">+120</span>
            </div>
            <div>
              <div className="flex items-end gap-1.5 h-14 mb-3">
                {[40, 55, 48, 70, 62, 82, 95].map((h, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-md bg-primary/30"
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
              <p className="text-[12px] text-muted-foreground">
                7 kunlik o'rtacha o'sish
              </p>
            </div>
          </motion.div>

          {/* ─── H · Vocabulary card ─── */}
          <motion.div
            variants={fadeUp}
            className="col-span-6 lg:col-span-2 row-span-2 rounded-3xl bg-card p-5 flex flex-col justify-between"
          >
            <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              05 / So'z
            </span>
            <div>
              <p className="text-2xl font-semibold tracking-[-0.03em] text-foreground">
                ubiquitous
              </p>
              <p className="text-[11px] text-muted-foreground mt-1">
                keng tarqalgan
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
          </motion.div>

          {/* ─── I · Audience tile (dark / inverted within gutter) ─── */}
          <motion.div
            variants={fadeUp}
            className="col-span-6 lg:col-span-2 row-span-2 rounded-3xl border border-background/10 p-5 flex flex-col justify-between text-background"
          >
            <span className="text-[10px] uppercase tracking-[0.2em] text-background/60">
              06 / Kim uchun
            </span>
            <ul className="text-[13px] space-y-1 text-background">
              <li>O'quvchilar</li>
              <li>O'rganuvchilar</li>
              <li>O'qituvchilar</li>
            </ul>
            <Users className="w-5 h-5 text-background/80" />
          </motion.div>

          {/* ─── J · O'quv doskasi tile (wide) ─── */}
          <motion.div
            variants={fadeUp}
            className="col-span-12 lg:col-span-5 row-span-2 rounded-3xl bg-card p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden"
          >
            {/* Faint grid in corner */}
            <div
              aria-hidden
              className="pointer-events-none absolute -right-10 -bottom-10 h-48 w-48 opacity-50"
              style={{
                backgroundImage:
                  "linear-gradient(hsl(var(--border)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--border)) 1px, transparent 1px)",
                backgroundSize: "18px 18px",
                maskImage: "radial-gradient(circle at center, black 0%, transparent 70%)",
                WebkitMaskImage: "radial-gradient(circle at center, black 0%, transparent 70%)",
              }}
            />
            <div className="flex items-center justify-between relative">
              <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                07 / O'quv doskasi
              </span>
              <Brain className="w-4 h-4 text-primary" />
            </div>
            <div className="relative">
              <p className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-foreground leading-tight">
                Cheksiz cheksiz cheksiz <span className="text-primary">cheksiz</span> sahifa.
              </p>
              <p className="text-[13px] text-muted-foreground mt-2 max-w-md">
                Yozing, chizing, masala yeching va AI yordamida tushuntirib oling — bitta sokin maydonda.
              </p>
            </div>
          </motion.div>

          {/* ─── K · Big numbered "08" — broken grid wink ─── */}
          <motion.div
            variants={fadeUp}
            className="col-span-12 lg:col-span-5 row-span-2 rounded-3xl bg-primary/10 p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden"
          >
            <span className="text-[10px] uppercase tracking-[0.2em] text-primary font-semibold">
              08 / Hammasi bir joyda
            </span>
            <p className="text-[64px] sm:text-[88px] leading-[0.85] tracking-[-0.05em] font-semibold text-foreground">
              SAT<span className="text-primary">·</span>
              <br />
              IELTS<span className="text-primary">·</span>
              <br />
              AP<span className="text-primary">·</span>DTM
            </p>
            <span className="text-[11px] text-muted-foreground self-end">
              Bir hisob, bitta oqim
            </span>
          </motion.div>
        </motion.div>

        {/* Bottom CTA bar across the gutter */}
        <div className="mx-auto max-w-7xl mt-4 sm:mt-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 rounded-3xl bg-card p-4 sm:p-5">
          <p className="text-[14px] sm:text-[15px] text-foreground font-medium tracking-tight">
            Sokin ish maydoniga xush kelibsiz.{" "}
            <span className="text-muted-foreground">
              Karta talab qilinmaydi · Istalgan vaqt bekor qilasiz.
            </span>
          </p>
          <div className="flex items-center gap-2">
            {!user && (
              <Link to="/home">
                <Button
                  size="lg"
                  variant="ghost"
                  className="h-11 px-5 rounded-full text-[14px] font-medium border border-border text-foreground hover:bg-muted/50"
                >
                  Ko'rib chiqish
                </Button>
              </Link>
            )}
            <Link to={user ? "/home" : "/auth?mode=signup"}>
              <Button
                size="lg"
                className="h-11 px-6 rounded-full text-[14px] font-semibold bg-foreground text-background hover:bg-foreground/90 shadow-none group"
              >
                {user ? "Ilovaga o'tish" : "Bepul boshlash"}
                <ArrowRight className="w-4 h-4 ml-1.5 transition-transform group-hover:translate-x-0.5" />
              </Button>
            </Link>
          </div>
        </div>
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
