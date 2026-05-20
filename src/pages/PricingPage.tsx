import { Layout } from "@/components/Layout";
import { SeasonalBackdrop } from "@/components/SeasonalBackdrop";
import { useSEO } from "@/hooks/useSEO";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import {
  Check, Crown, Sparkles, Zap, ExternalLink, MessageCircle, ArrowUpRight
} from "lucide-react";
import { useSubscription } from "@/hooks/useSubscription";
import { cn } from "@/lib/utils";
import { PromocodeInput } from "@/components/pricing/PromocodeInput";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const TELEGRAM_LINK = "https://t.me/edupath_support";
const TELEGRAM_HANDLE = "@edupath_support";

function useUserPromoDiscount() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["user-promo-discount", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data: activations } = await supabase
        .from("promocode_activations")
        .select("promocode_id, promocodes(code, tier, discount_percent)")
        .eq("user_id", user.id);
      if (!activations || activations.length === 0) return null;
      for (const activation of activations) {
        const promo = activation.promocodes as any;
        if (promo && promo.discount_percent > 0) {
          return { discount: promo.discount_percent, code: promo.code };
        }
      }
      return null;
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
  });
}

type PlanTone = {
  badge: string;
  iconWrap: string;
  iconColor: string;
  ctaBtn: string;
  ringHover: string;
  priceText: string;
};

const TONES: Record<"free" | "premium" | "elite", PlanTone> = {
  free: {
    badge: "bg-muted text-foreground/70 ring-border/60",
    iconWrap: "bg-muted ring-border/60",
    iconColor: "text-foreground/70",
    ctaBtn: "",
    ringHover: "hover:shadow-[0_20px_60px_-20px_hsl(var(--foreground)/0.15)]",
    priceText: "text-foreground",
  },
  premium: {
    badge: "bg-primary/10 text-primary ring-primary/20",
    iconWrap: "bg-gradient-to-br from-primary/20 to-primary/10 ring-primary/20",
    iconColor: "text-primary",
    ctaBtn: "bg-foreground text-background hover:bg-foreground/90",
    ringHover: "hover:shadow-[0_24px_70px_-20px_hsl(var(--primary)/0.35)]",
    priceText: "text-foreground",
  },
  elite: {
    badge: "bg-gradient-to-r from-amber-500/15 to-primary/10 text-amber-600 dark:text-amber-400 ring-amber-500/20",
    iconWrap: "bg-gradient-to-br from-amber-500/20 to-primary/10 ring-amber-500/20",
    iconColor: "text-amber-500",
    ctaBtn: "bg-gradient-to-r from-amber-500 to-primary text-white hover:opacity-90",
    ringHover: "hover:shadow-[0_24px_70px_-20px_hsl(40_90%_55%/0.40)]",
    priceText: "text-foreground",
  },
};

const basePlans = [
  {
    key: "free" as const,
    name: "Bepul",
    description: "Sayohatingizni boshlang",
    basePrice: 0,
    currency: "SO'M",
    period: "/abadiy",
    icon: Zap,
    valueLine: "Tanishuv uchun zarur narsa",
    features: [
      "3 ta doska / oy",
      "20 ta lug'atga so'z qo'shish / oy",
      "1 ta yangi jild / oy",
      "SAT mock testlar — cheksiz",
      "SAT & IELTS Must-Know to'plamlari — cheksiz",
      "Cheksiz darslar va kurslar (Study Hub)",
      "Universitetlar va tanlovlar bazasi",
    ],
    notIncluded: [
      "Tarjima",
      "AI tavsiyalar (Explore)",
    ],
    highlighted: false,
  },
  {
    key: "premium" as const,
    name: "Scholar",
    description: "Faol o'quvchilar uchun",
    basePrice: 50000,
    currency: "SO'M",
    period: "/oy",
    icon: Sparkles,
    valueLine: "Eng ko'p tanlanadigan reja",
    features: [
      "10 ta doska / oy",
      "150 ta lug'atga so'z qo'shish / oy",
      "5 ta yangi jild / oy",
      "50 ta tarjima / oy",
      "2 ta AI tavsiyalar / oy",
      "SAT mock testlar — cheksiz, to'liq kirish",
      "SAT & IELTS Must-Know — cheksiz",
      "Barcha darslar va kurslar (Study Hub)",
      "Universitetlar va tanlovlarga to'liq kirish",
    ],
    highlighted: true,
  },
  {
    key: "elite" as const,
    name: "Ivy",
    description: "Eng yuqori natijaga",
    basePrice: 85000,
    currency: "SO'M",
    period: "/oy",
    icon: Crown,
    valueLine: "Cheklovlarsiz ishlash uchun",
    features: [
      "30 ta doska / oy",
      "300 ta lug'atga so'z qo'shish / oy",
      "10 ta yangi jild / oy",
      "100 ta tarjima / oy",
      "5 ta AI tavsiyalar / oy",
      "SAT mock testlar — cheksiz, to'liq kirish",
      "Barcha to'plamlar — cheksiz",
      "Eksklyuziv tayyorgarlik materiallari",
      "Ustuvor qo'llab-quvvatlash",
    ],
    highlighted: false,
  },
];

function formatPrice(price: number): string {
  if (price === 0) return "0";
  return price.toLocaleString("uz-UZ").replace(/\s/g, ",");
}

const fadeIn = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
};

export default function PricingPage() {
  const { tier } = useSubscription();
  const { data: promoDiscount } = useUserPromoDiscount();

  useSEO({
    title: "Narxlar – bepul va premium rejalar",
    description: "EduPath bepul va premium rejalarini solishtiring. SAT, IELTS tayyorgarlik, doska, lug'at va boshqa imkoniyatlar.",
    keywords: "EduPath narxlar, premium reja, bepul ta'lim, subscription, obuna",
  });

  const discountPercent = promoDiscount?.discount || 0;

  return (
    <Layout>
      <div className="relative min-h-[calc(100vh-3.5rem)] overflow-hidden">
        <SeasonalBackdrop />
        {/* Ambient background glows */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-[520px] w-[760px] rounded-full bg-gradient-to-br from-primary/20 via-primary/10 to-transparent blur-3xl" />
          <div className="absolute top-80 -right-32 h-[360px] w-[360px] rounded-full bg-gradient-to-br from-amber-500/15 via-primary/10 to-transparent blur-3xl" />
          <div className="absolute top-[600px] -left-24 h-[320px] w-[320px] rounded-full bg-gradient-to-br from-primary/10 to-transparent blur-3xl" />
        </div>

        {/* Subtle dot grid */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage: "radial-gradient(circle, hsl(var(--foreground)) 1px, transparent 1px)",
            backgroundSize: "22px 22px",
          }}
        />

        <div className="container-app relative max-w-6xl pt-[clamp(2.5rem,6vw,5rem)] pb-[clamp(3rem,6vw,4rem)]">
          {/* Header */}
          <motion.div {...fadeIn} className="mb-[clamp(2.5rem,5vw,4rem)] text-center">
            <h1 className="text-display mb-3">
              O'zingizga mos rejani tanlang
            </h1>
            <p className="text-muted-foreground text-body max-w-xl mx-auto">
              Bepul boshlang, kerak bo'lganda Scholar yoki Ivy rejasiga o'ting.
              Istalgan vaqtda bekor qiling — yashirin to'lovlar yo'q.
            </p>

            {/* Quick value strip — high-converting micro-trust */}
            <div className="mt-7 flex flex-wrap justify-center gap-x-5 gap-y-2 text-[12.5px] text-foreground/70">
              {[
                "Cheksiz SAT mock testlar",
                "Cheksiz Must-Know to'plamlar",
                "Telegram orqali 1 daqiqada faollashtirish",
              ].map((t) => (
                <span key={t} className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-primary" strokeWidth={3} />
                  {t}
                </span>
              ))}
            </div>
          </motion.div>

          {/* Pricing Cards — tablet shows all 3 cards side by side */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6 mb-14 sm:mb-16">
            {basePlans.map((plan, index) => {
              const tone = TONES[plan.key];
              const hasDiscount = discountPercent > 0 && plan.basePrice > 0;
              const discountedPrice = hasDiscount
                ? Math.round(plan.basePrice * (1 - discountPercent / 100))
                : plan.basePrice;
              const displayPrice = formatPrice(discountedPrice);
              const isCurrent = tier === plan.key;
              const Icon = plan.icon;

              return (
                <motion.div
                  key={plan.name}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.08, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  className={cn(
                    "relative",
                    plan.highlighted && "md:-mt-4"
                  )}
                >
                  {/* "Popular" floating badge for premium */}
                  {plan.highlighted && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
                      <div className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-primary to-primary px-3 py-1 text-[11px] font-medium text-white shadow-lg shadow-primary/30">
                        <Sparkles className="h-3 w-3" /> Eng mashhur
                      </div>
                    </div>
                  )}

                  {/* Discount sticker */}
                  {hasDiscount && (
                    <div className="absolute -top-2 right-4 z-10">
                      <div className="inline-flex items-center rounded-full bg-amber-500 px-2.5 py-0.5 text-[11px] font-medium text-white ring-2 ring-background">
                        −{discountPercent}%
                      </div>
                    </div>
                  )}

                  <div
                    className={cn(
                      "relative h-full flex flex-col rounded-[2rem] backdrop-blur-xl overflow-hidden transition-all duration-300",
                      plan.highlighted
                        ? "bg-card/85 border border-primary/30 shadow-[0_24px_70px_-20px_hsl(var(--primary)/0.30)] ring-1 ring-inset ring-primary/15"
                        : "bg-card/70 border border-border/60 shadow-[0_10px_40px_-20px_hsl(var(--foreground)/0.12)]",
                      tone.ringHover,
                      isCurrent && "ring-2 ring-primary/40"
                    )}
                  >
                    {/* Top inner glow */}
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-0 opacity-70"
                      style={{
                        background: plan.highlighted
                          ? "radial-gradient(ellipse 80% 50% at 50% 0%, hsl(var(--primary) / 0.12), transparent 70%)"
                          : plan.key === "elite"
                            ? "radial-gradient(ellipse 80% 50% at 50% 0%, hsl(40 90% 55% / 0.10), transparent 70%)"
                            : "radial-gradient(ellipse 80% 50% at 50% 0%, hsl(var(--foreground) / 0.04), transparent 70%)",
                      }}
                    />

                    <div className="relative p-7 sm:p-8 flex-1 flex flex-col">
                      {/* Plan icon + name */}
                      <div className="flex items-start justify-between mb-5">
                        <div
                          className={cn(
                            "h-12 w-12 rounded-2xl flex items-center justify-center ring-1 ring-inset",
                            tone.iconWrap
                          )}
                        >
                          <Icon className={cn("h-5 w-5", tone.iconColor)} />
                        </div>
                        {isCurrent && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-medium text-amber-600 dark:text-amber-400 dark:text-amber-600 dark:text-amber-400 ring-1 ring-inset ring-amber-500/20">
                            <Check className="h-3 w-3" /> Joriy
                          </span>
                        )}
                      </div>

                      <h3 className="text-2xl font-semibold tracking-tight">{plan.name}</h3>
                      <p className="text-sm text-muted-foreground mt-1">
                        {plan.description}
                      </p>
                      <p className={cn(
                        "text-[11.5px] font-semibold uppercase tracking-wider mt-3 mb-5",
                        plan.highlighted ? "text-primary" : plan.key === "elite" ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground/80"
                      )}>
                        {plan.valueLine}
                      </p>

                      {/* Price block */}
                      <div className="mb-7">
                        {hasDiscount && (
                          <div className="text-sm text-muted-foreground/70 line-through mb-1">
                            {formatPrice(plan.basePrice)} {plan.currency}
                          </div>
                        )}
                        <div className="flex items-baseline gap-1.5">
                          <span className={cn("text-5xl font-semibold tracking-tight", tone.priceText)}>
                            {displayPrice}
                          </span>
                          <div className="flex flex-col">
                            <span className="text-xs font-medium text-muted-foreground">
                              {plan.currency}
                            </span>
                            <span className="text-xs text-muted-foreground/70">
                              {plan.period}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Features */}
                      <ul className="space-y-3 flex-1 mb-7">
                        {plan.features.map((feature, i) => (
                          <li key={i} className="flex items-start gap-2.5 text-sm">
                            <div
                              className={cn(
                                "h-4 w-4 rounded-full flex items-center justify-center shrink-0 mt-0.5 ring-1 ring-inset",
                                plan.highlighted
                                  ? "bg-primary/15 ring-primary/30 text-primary"
                                  : plan.key === "elite"
                                    ? "bg-amber-500/15 ring-amber-500/30 text-amber-500"
                                    : "bg-muted ring-border/60 text-foreground/60"
                              )}
                            >
                              <Check className="h-2.5 w-2.5" strokeWidth={3} />
                            </div>
                            <span className="text-foreground/75 leading-snug">
                              {feature}
                            </span>
                          </li>
                        ))}
                      </ul>

                      {/* CTA */}
                      <div className="mt-auto">
                        {isCurrent ? (
                          <Button
                            disabled
                            className="w-full h-11 rounded-full text-sm font-medium bg-muted text-foreground/60"
                          >
                            Joriy reja
                          </Button>
                        ) : plan.key === "free" ? (
                          <Button
                            disabled
                            variant="ghost"
                            className="w-full h-11 rounded-full text-sm font-medium bg-muted/50 text-foreground/60 hover:bg-muted/50"
                          >
                            Standart reja
                          </Button>
                        ) : (
                          <Button
                            asChild
                            className={cn(
                              "w-full h-11 rounded-full text-sm font-medium gap-1.5 group transition-all",
                              tone.ctaBtn
                            )}
                          >
                            <a href={TELEGRAM_LINK} target="_blank" rel="noopener noreferrer">
                              {plan.name} olish
                              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                            </a>
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Trust row */}
          <motion.div
            {...fadeIn}
            transition={{ delay: 0.25 }}
            className="flex flex-wrap justify-center gap-x-6 gap-y-3 text-sm mb-14"
          >
            {[
              "Tezkor faollashtirish",
              "Istalgan vaqtda bekor qilish",
              "Telegram orqali xavfsiz to'lov",
            ].map((text) => (
              <span
                key={text}
                className="inline-flex items-center gap-2 rounded-full bg-card/60 backdrop-blur-xl border border-border/60 px-3.5 py-1.5 text-xs font-medium text-foreground/75"
              >
                <div className="h-4 w-4 rounded-full bg-amber-500/15 ring-1 ring-inset ring-amber-500/30 flex items-center justify-center">
                  <Check className="h-2.5 w-2.5 text-amber-600 dark:text-amber-400" strokeWidth={3} />
                </div>
                {text}
              </span>
            ))}
          </motion.div>

          {/* Promocode Section */}
          <motion.div {...fadeIn} transition={{ delay: 0.3 }} className="max-w-lg mx-auto mb-12">
            <PromocodeInput />
          </motion.div>

          {/* FAQ — conversion accelerator */}
          <motion.div {...fadeIn} transition={{ delay: 0.32 }} className="max-w-2xl mx-auto mb-14">
            <h2 className="text-center text-xl sm:text-2xl font-semibold tracking-[-0.02em] mb-6">
              Tez-tez beriladigan savollar
            </h2>
            <div className="space-y-3">
              {[
                {
                  q: "Bepul reja qancha vaqtga ishlaydi?",
                  a: "Bepul reja muddatsiz. Asosiy darslar, SAT mock testlar va Must-Know to'plamlarga doimo kirish bor.",
                },
                {
                  q: "Obunani istalgan vaqtda bekor qila olamanmi?",
                  a: "Ha. Telegram orqali bitta xabar — obuna bekor qilinadi, qo'shimcha to'lov olinmaydi.",
                },
                {
                  q: "AI tavsiyalar nima?",
                  a: "Explore sahifasidagi universitet, grant va faoliyat tavsiyalari — sizning profilingiz asosida tayyorlanadi. Scholar — 2/oy, Ivy — 5/oy.",
                },
                {
                  q: "SAT va IELTS Must-Know to'plamlari cheklangan emasmi?",
                  a: "Yo'q. Tayyor to'plamlardan istalgan miqdorda so'z saqlash mumkin — limit faqat hikoyalardan qo'shilgan shaxsiy so'zlarga taalluqli.",
                },
              ].map((item) => (
                <details
                  key={item.q}
                  className="group rounded-2xl bg-card/70 backdrop-blur-xl border border-border/60 px-5 py-4 transition-colors hover:bg-card/90"
                >
                  <summary className="flex items-center justify-between cursor-pointer text-sm font-semibold text-foreground list-none">
                    {item.q}
                    <span className="text-muted-foreground transition-transform group-open:rotate-45 text-lg leading-none">+</span>
                  </summary>
                  <p className="text-sm text-muted-foreground leading-relaxed mt-3">{item.a}</p>
                </details>
              ))}
            </div>
          </motion.div>


          {/* Contact Card */}
          <motion.div {...fadeIn} transition={{ delay: 0.35 }} className="max-w-lg mx-auto">
            <div className="relative rounded-[2rem] bg-card/70 backdrop-blur-xl border border-border/60 shadow-[0_20px_70px_-20px_hsl(var(--foreground)/0.18)] overflow-hidden">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 opacity-70"
                style={{
                  background: "radial-gradient(ellipse 80% 60% at 50% 0%, hsl(350 85% 60% / 0.10), transparent 70%)",
                }}
              />
              <div className="relative py-10 px-8 text-center">
                <div className="h-14 w-14 mx-auto mb-5 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 ring-1 ring-inset ring-primary/20 flex items-center justify-center">
                  <MessageCircle className="h-7 w-7 text-primary" />
                </div>
                <h3 className="text-2xl font-semibold tracking-tight mb-2">
                  Tayyormisiz?
                </h3>
                <p className="text-sm text-muted-foreground mb-7 max-w-sm mx-auto">
                  Telegramda bizga yozing va obunangizni bir necha daqiqada faollashtiramiz.
                </p>
                <Button
                  asChild
                  size="lg"
                  className="rounded-full h-11 px-6 gap-2 group bg-foreground text-background hover:bg-foreground/90 text-sm font-medium"
                >
                  <a href={TELEGRAM_LINK} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="h-4 w-4" />
                    {TELEGRAM_HANDLE} ga yozish
                    <ExternalLink className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </a>
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </Layout>
  );
}
