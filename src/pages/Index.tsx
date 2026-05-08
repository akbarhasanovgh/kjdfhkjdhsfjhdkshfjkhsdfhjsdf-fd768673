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
          HERO — Editorial spec-sheet (Superdry-inspired)
         ═══════════════════════════════════════════════════ */}
      <section className="relative bg-background px-4 sm:px-6 pt-24 pb-16 sm:pb-24">
        <div className="mx-auto w-full max-w-7xl">
          {/* Top marquee strip */}
          <div className="mb-3 flex items-center gap-3 overflow-hidden text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 shrink-0">
              <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
              Yangi · IELTS Cambridge 19 qo'shildi
            </span>
            <span className="hidden sm:inline truncate">
              SAT Math · IELTS Reading · AP Calculus · DTM matematika · O'qituvchilar uchun materiallar
            </span>
          </div>

          {/* Wordmark row — Header of the spec sheet */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EASE }}
            className="rounded-t-2xl border border-border border-b-0 bg-card px-5 sm:px-8 py-6 sm:py-8 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6"
          >
            <div className="flex items-end gap-3">
              <h1 className="text-[44px] xs:text-6xl sm:text-7xl lg:text-[112px] leading-[0.85] tracking-[-0.05em] font-semibold text-foreground">
                EduPath
                <span className="text-primary">®</span>
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-[13px] font-medium text-foreground">
                O'quvchilar
                <span className="text-[10px] text-muted-foreground tabular-nums">12k+ faol</span>
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-[13px] font-medium text-foreground">
                O'qituvchilar
                <span className="text-[10px] text-muted-foreground tabular-nums">450+ sinf</span>
              </span>
              <span className="inline-flex items-center rounded-full bg-primary/10 text-primary border border-primary/20 px-4 py-2 text-[13px] font-semibold tabular-nums">
                Bepul boshlash
              </span>
            </div>
          </motion.div>

          {/* MAIN GRID — left rail · spec sheet · right stack */}
          <div className="grid grid-cols-12 gap-2 border-x border-b border-border rounded-b-2xl bg-background overflow-hidden">
            {/* LEFT RAIL — categorical breadcrumbs */}
            <motion.aside
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.7, ease: EASE, delay: 0.1 }}
              className="col-span-12 lg:col-span-2 border-r border-border px-5 sm:px-6 py-7 lg:py-9 flex flex-col gap-7"
            >
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground mb-3">
                  Bo'lim
                </p>
                <ul className="space-y-1.5 text-[13px] text-foreground">
                  <li className="text-foreground font-medium">Bosh sahifa &nbsp;—</li>
                  <li className="text-muted-foreground">Imtihonlar &nbsp;—</li>
                  <li className="text-muted-foreground">AI Ustoz &nbsp;—</li>
                  <li className="text-muted-foreground">O'quv doskasi</li>
                </ul>
              </div>

              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground mb-3">
                  Til
                </p>
                <p className="text-[13px] text-foreground">O'zbekcha</p>
              </div>

              <div className="mt-auto hidden lg:block">
                <div className="h-12 w-12 rounded-xl border border-border bg-card flex items-center justify-center shadow-xs">
                  <img
                    src={edupathLogo}
                    alt="EduPath"
                    className="h-7 w-7 object-contain dark:invert"
                  />
                </div>
              </div>
            </motion.aside>

            {/* CENTER — Spec sheet block */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: EASE, delay: 0.15 }}
              className="col-span-12 lg:col-span-7 border-y lg:border-y-0 border-border bg-muted px-6 sm:px-10 py-9 sm:py-12"
            >
              {/* Section tabs */}
              <div className="flex flex-wrap items-center gap-x-8 gap-y-2 border-b border-border pb-3 mb-8">
                <span className="text-[11px] uppercase tracking-[0.18em] font-semibold text-foreground">
                  Tarkib
                </span>
                <span className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                  Imkoniyatlar
                </span>
                <span className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                  Yetkazib berish
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-8">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground mb-2">
                    Kim uchun
                  </p>
                  <ul className="text-[14px] text-foreground space-y-1">
                    <li>O'rta maktab o'quvchilari</li>
                    <li>Mustaqil o'rganuvchilar</li>
                    <li>Repetitor va o'qituvchilar</li>
                    <li>Universitetga tayyorgarlik</li>
                  </ul>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground mb-2">
                    Imtihonlar
                  </p>
                  <ul className="text-[14px] text-foreground space-y-1">
                    <li>SAT — Math &amp; English</li>
                    <li>IELTS — to'rt qism</li>
                    <li>AP — barcha kurslar</li>
                    <li>DTM va maktab darslari</li>
                  </ul>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground mb-2">
                    Vositalar
                  </p>
                  <ul className="text-[14px] text-foreground space-y-1">
                    <li>AI Ustoz va Maslahatchi</li>
                    <li>O'quv doskasi va inshollar</li>
                    <li>Flashkartalar va so'zliklar</li>
                    <li>Statistika va reja</li>
                  </ul>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground mb-2">
                    Yetkazib berish
                  </p>
                  <p className="text-[14px] text-foreground leading-relaxed">
                    Bir necha soniyada ishga tushadi. Brauzer, telefon va planshet — qurilmangiz qaerda bo'lsa, sinfingiz ham shu yerda.
                  </p>
                </div>
              </div>

              {/* CTA row inside spec sheet */}
              <div className="mt-10 pt-7 border-t border-border flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <span className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground sm:mr-auto">
                  Narx · <span className="text-foreground font-semibold tabular-nums">0 UZS</span> boshlanishi
                </span>
                <Link to={user ? "/home" : "/auth?mode=signup"} className="contents">
                  <Button
                    size="lg"
                    className="h-12 px-7 rounded-full text-[14px] font-semibold bg-foreground text-background hover:bg-foreground/90 shadow-none uppercase tracking-wider group"
                  >
                    {user ? "Ilovaga o'tish" : "Boshlash"}
                    <ArrowRight className="w-4 h-4 ml-1.5 transition-transform group-hover:translate-x-0.5" />
                  </Button>
                </Link>
              </div>
            </motion.div>

            {/* RIGHT STACK — micro feature cards */}
            <motion.div
              initial="initial"
              animate="animate"
              variants={stagger}
              className="col-span-12 lg:col-span-3 grid grid-cols-2 lg:grid-cols-1 gap-2 p-2"
            >
              {/* Card 1 — IELTS */}
              <motion.div
                variants={fadeUp}
                className="rounded-xl border border-border bg-card p-4 flex flex-col justify-between min-h-[150px] shadow-xs hover:shadow-md transition-all duration-300"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                    IELTS
                  </span>
                  <GraduationCap className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                    Band 7+
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    To'liq simulyatsiya
                  </p>
                </div>
              </motion.div>

              {/* Card 2 — AI Tutor (accent) */}
              <motion.div
                variants={fadeUp}
                className="rounded-xl border border-primary/20 bg-primary/10 p-4 flex flex-col justify-between min-h-[150px]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase tracking-[0.16em] text-primary">
                    AI Ustoz
                  </span>
                  <Brain className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-[15px] font-medium text-foreground leading-snug">
                    Har bir savolga jonli, sokin izoh.
                  </p>
                </div>
              </motion.div>

              {/* Card 3 — SAT */}
              <motion.div
                variants={fadeUp}
                className="rounded-xl border border-border bg-card p-4 flex flex-col justify-between min-h-[150px] shadow-xs hover:shadow-md transition-all duration-300"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                    SAT
                  </span>
                  <Target className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <div className="flex items-end gap-1 h-8 mb-1">
                    {[40, 55, 48, 70, 62, 82, 90].map((h, i) => (
                      <div
                        key={i}
                        className="flex-1 rounded-sm bg-primary/40"
                        style={{ height: `${h}%` }}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    O'rtacha +120 ball
                  </p>
                </div>
              </motion.div>

              {/* Card 4 — O'qituvchilar */}
              <motion.div
                variants={fadeUp}
                className="rounded-xl border border-border bg-foreground text-background p-4 flex flex-col justify-between min-h-[150px]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase tracking-[0.16em] text-background/70">
                    O'qituvchi
                  </span>
                  <Users className="w-4 h-4 text-background" />
                </div>
                <div>
                  <p className="text-[14px] font-medium leading-snug">
                    Sinf, materiallar va o'lchov — bir joyda.
                  </p>
                  <span className="inline-flex items-center mt-2 text-[11px] text-background/80">
                    Batafsil <ArrowUpRight className="w-3 h-3 ml-1" />
                  </span>
                </div>
              </motion.div>
            </motion.div>
          </div>

          {/* Bottom utility strip */}
          <div className="mt-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
            <span>© EduPath {new Date().getFullYear()} — O'rganishning sokin maydoni</span>
            <div className="flex items-center gap-4">
              <Link to="/pricing" className="hover:text-foreground transition-colors">
                Narxlar
              </Link>
              <Link to="/blog" className="hover:text-foreground transition-colors">
                Blog
              </Link>
              <Link to="/home" className="hover:text-foreground transition-colors">
                Ko'rib chiqish
              </Link>
            </div>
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
