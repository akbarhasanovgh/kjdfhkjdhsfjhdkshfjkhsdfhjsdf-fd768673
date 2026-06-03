import { useState } from "react";
import { Layout } from "@/components/Layout";
import { useSEO } from "@/hooks/useSEO";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { Check, ArrowUpRight, MessageCircle } from "lucide-react";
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

type Plan = {
  key: "free" | "premium" | "elite";
  name: string;
  tagline: string;
  monthlyPrice: number;
  yearlyPrice: number;
  features: string[];
  highlighted?: boolean;
};

const PLANS: Plan[] = [
  {
    key: "free",
    name: "Bepul",
    tagline: "Boshlash uchun",
    monthlyPrice: 0,
    yearlyPrice: 0,
    features: [
      "SAT mock testlar — cheksiz",
      "SAT & IELTS Must-Know to'plamlari — cheksiz",
      "Barcha darslar va kurslar",
      "20 ta lug'atga so'z qo'shish / oy",
      "1 ta yangi jild / oy",
      "2 ta YouTube video doskaga / oy",
      "5 ta daftar yozuvi / oy",
    ],
  },
  {
    key: "premium",
    name: "Scholar",
    tagline: "Faol o'quvchilar uchun",
    monthlyPrice: 49000,
    yearlyPrice: 399000,
    highlighted: true,
    features: [
      "Bepul rejadagi hamma narsa",
      "150 ta lug'atga so'z qo'shish / oy",
      "5 ta yangi jild / oy",
      "50 ta tarjima / oy",
      "30 ta doska / oy — to'liq funksiya (barcha widgetlar, kitob, PDF)",
      "10 ta YouTube video doskaga / oy",

      "2 ta AI tavsiyalar / oy",
      "25 ta daftar yozuvi / oy",
      "Portfolio builder — to'liq",
    ],
  },
  {
    key: "elite",
    name: "Ivy",
    tagline: "Maksimal natija uchun",
    monthlyPrice: 79000,
    yearlyPrice: 799000,
    features: [
      "Scholar rejadagi hamma narsa",
      "300 ta lug'atga so'z qo'shish / oy",
      "10 ta yangi jild / oy",
      "100 ta tarjima / oy",
      "70 ta doska / oy — to'liq funksiya (barcha widgetlar, kitob, PDF)",
      "30 ta YouTube video doskaga / oy",

      "5 ta AI tavsiyalar / oy",
      "50 ta daftar yozuvi / oy",
      "Portfolio builder — to'liq",
      "Ustuvor qo'llab-quvvatlash",
    ],
  },
];

function formatPrice(price: number): string {
  if (price === 0) return "0";
  return price.toLocaleString("uz-UZ").replace(/\s/g, ",");
}

const fadeIn = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
};

export default function PricingPage() {
  const { tier } = useSubscription();
  const { data: promoDiscount } = useUserPromoDiscount();
  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");

  useSEO({
    title: "Narxlar – bepul va premium rejalar",
    description: "EduPath bepul va premium rejalarini solishtiring. SAT, IELTS tayyorgarlik, doska, lug'at va boshqa imkoniyatlar.",
    keywords: "EduPath narxlar, premium reja, bepul ta'lim, subscription, obuna",
  });

  const discountPercent = promoDiscount?.discount || 0;

  return (
    <Layout>
      <div className="min-h-[calc(100vh-3.5rem)] bg-background">
        <div className="container-app max-w-5xl pt-[clamp(2.5rem,6vw,4.5rem)] pb-[clamp(3rem,6vw,4rem)]">
          {/* Header */}
          <motion.div {...fadeIn} className="mb-8 sm:mb-10 text-center">
            <h1 className="text-[2rem] sm:text-[2.75rem] font-semibold tracking-[-0.035em] leading-[1.05] text-foreground">
              O'zingizga mos rejani tanlang
            </h1>
            <p className="mt-3 text-foreground/65 text-[15px] sm:text-base max-w-xl mx-auto leading-relaxed">
              Bepul boshlang. Kerak bo'lganda Scholar yoki Ivy rejasiga o'ting.
              Istalgan vaqtda bekor qiling.
            </p>
          </motion.div>

          {/* Billing cycle toggle */}
          <div className="mb-10 flex justify-center">
            <div className="inline-flex items-center rounded-full border border-border bg-card p-1">
              {(["monthly", "yearly"] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => setCycle(c)}
                  className={cn(
                    "relative px-4 py-1.5 rounded-full text-[13px] font-semibold tracking-tight transition-colors",
                    cycle === c
                      ? "bg-foreground text-background"
                      : "text-foreground/65 hover:text-foreground"
                  )}
                >
                  {c === "monthly" ? "Oylik" : "Yillik"}
                  {c === "yearly" && (
                    <span
                      className={cn(
                        "ml-1.5 inline-flex items-center rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.08em]",
                        cycle === "yearly"
                          ? "bg-background/15 text-background"
                          : "bg-primary/10 text-primary"
                      )}
                    >
                      −30%
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Pricing Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-16">
            {PLANS.map((plan, idx) => {
              const isYearly = cycle === "yearly" && plan.monthlyPrice > 0;
              const basePrice = isYearly ? plan.yearlyPrice : plan.monthlyPrice;
              const hasDiscount = discountPercent > 0 && basePrice > 0;
              const discountedPrice = hasDiscount
                ? Math.round(basePrice * (1 - discountPercent / 100))
                : basePrice;
              const isCurrent = tier === plan.key;
              const yearlySavings = isYearly
                ? plan.monthlyPrice * 12 - plan.yearlyPrice
                : 0;

              return (
                <motion.div
                  key={plan.key}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.06, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="relative"
                >
                  {plan.highlighted && (
                    <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-10">
                      <div className="px-2.5 py-0.5 rounded-full bg-foreground text-background text-[10.5px] font-semibold uppercase tracking-[0.1em]">
                        Eng mashhur
                      </div>
                    </div>
                  )}

                  <div
                    className={cn(
                      "relative h-full flex flex-col rounded-2xl border bg-card p-7 transition-all duration-300 shadow-xs",
                      plan.highlighted
                        ? "border-foreground/25 shadow-md"
                        : "border-border hover:shadow-md hover:-translate-y-px",
                      isCurrent && "ring-2 ring-primary/40",
                    )}
                  >
                    {/* Header */}
                    <div className="mb-5">
                      <div className="flex items-center gap-2 mb-1.5">
                        <h3 className="text-lg font-semibold tracking-tight text-foreground">
                          {plan.name}
                        </h3>
                        {isCurrent && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary ring-1 ring-inset ring-primary/20">
                            <Check className="h-2.5 w-2.5" strokeWidth={3} /> Joriy
                          </span>
                        )}
                      </div>
                      <p className="text-[13px] text-foreground/60">{plan.tagline}</p>
                    </div>

                    {/* Price */}
                    <div className="mb-6 pb-6 border-b border-border/70">
                      {hasDiscount && (
                        <div className="text-[13px] text-foreground/40 line-through mb-1">
                          {formatPrice(basePrice)} so'm
                        </div>
                      )}
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-[2.5rem] font-semibold tracking-[-0.03em] text-foreground leading-none">
                          {formatPrice(discountedPrice)}
                        </span>
                        <span className="text-sm font-medium text-foreground/60">
                          {basePrice === 0
                            ? "so'm"
                            : isYearly
                              ? "so'm / yil"
                              : "so'm / oy"}
                        </span>
                      </div>
                      {isYearly && yearlySavings > 0 && (
                        <div className="mt-2 inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary ring-1 ring-inset ring-primary/20">
                          {formatPrice(yearlySavings)} so'm tejaysiz
                        </div>
                      )}
                      {!isYearly && plan.monthlyPrice > 0 && (
                        <div className="mt-2 text-[11.5px] text-foreground/50">
                          yoki yillik {formatPrice(plan.yearlyPrice)} so'm
                        </div>
                      )}
                    </div>


                    {/* Features */}
                    <ul className="space-y-2.5 flex-1 mb-7">
                      {plan.features.map((feature, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-[13.5px]">
                          <Check
                            className={cn(
                              "h-4 w-4 shrink-0 mt-0.5",
                              plan.highlighted ? "text-foreground" : "text-foreground/55",
                            )}
                            strokeWidth={2.5}
                          />
                          <span className="text-foreground/80 leading-snug">{feature}</span>
                        </li>
                      ))}
                    </ul>

                    {/* CTA */}
                    {isCurrent ? (
                      <Button
                        disabled
                        className="w-full h-11 rounded-xl text-sm font-semibold bg-muted text-foreground/60 hover:bg-muted"
                      >
                        Joriy reja
                      </Button>
                    ) : plan.key === "free" ? (
                      <Button
                        disabled
                        variant="ghost"
                        className="w-full h-11 rounded-xl text-sm font-semibold bg-muted/50 text-foreground/60 hover:bg-muted/50"
                      >
                        Standart reja
                      </Button>
                    ) : (
                      <Button
                        asChild
                        className={cn(
                          "w-full h-11 rounded-xl text-sm font-semibold gap-1.5 group",
                          plan.highlighted
                            ? "bg-foreground text-background hover:bg-foreground/90"
                            : "bg-secondary text-foreground border border-border hover:bg-muted",
                        )}
                      >
                        <a href={TELEGRAM_LINK} target="_blank" rel="noopener noreferrer">
                          {plan.name} olish
                          <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </a>
                      </Button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Promocode */}
          <motion.div {...fadeIn} transition={{ delay: 0.2 }} className="max-w-md mx-auto mb-14">
            <PromocodeInput />
          </motion.div>

          {/* FAQ */}
          <motion.div {...fadeIn} transition={{ delay: 0.25 }} className="max-w-2xl mx-auto mb-14">
            <h2 className="text-center text-xl sm:text-2xl font-semibold tracking-[-0.025em] mb-6 text-foreground">
              Tez-tez beriladigan savollar
            </h2>
            <div className="divide-y divide-border border-y border-border">
              {[
                {
                  q: "Bepul reja muddatlimi?",
                  a: "Yo'q, bepul reja muddatsiz. SAT mock testlar va Must-Know to'plamlar har doim ochiq.",
                },
                {
                  q: "Obunani qanday bekor qilaman?",
                  a: "Telegram orqali bitta xabar — obuna bekor qilinadi, keyingi oydan to'lov olinmaydi.",
                },
                {
                  q: "Must-Know to'plamlarida limit bormi?",
                  a: "Yo'q. SAT va IELTS Must-Know to'plamlaridan istalgan miqdorda so'z saqlash mumkin.",
                },
                {
                  q: "To'lov qanday amalga oshiriladi?",
                  a: "Telegram orqali. Obuna 1-2 daqiqada faollashtiriladi.",
                },
              ].map((item) => (
                <details key={item.q} className="group py-4">
                  <summary className="flex items-center justify-between cursor-pointer text-[14.5px] font-semibold text-foreground list-none">
                    {item.q}
                    <span className="text-foreground/40 transition-transform group-open:rotate-45 text-lg leading-none">
                      +
                    </span>
                  </summary>
                  <p className="text-[13.5px] text-foreground/65 leading-relaxed mt-2.5">{item.a}</p>
                </details>
              ))}
            </div>
          </motion.div>

          {/* Contact CTA */}
          <motion.div {...fadeIn} transition={{ delay: 0.3 }} className="max-w-md mx-auto">
            <div className="rounded-2xl border border-border bg-card p-7 text-center">
              <h3 className="text-lg font-semibold tracking-tight text-foreground mb-1.5">
                Savol bormi?
              </h3>
              <p className="text-[13.5px] text-foreground/65 mb-5">
                Telegramda yozing — obunani bir necha daqiqada faollashtiramiz.
              </p>
              <Button
                asChild
                className="rounded-xl h-11 px-5 gap-2 bg-foreground text-background hover:bg-foreground/90 text-sm font-semibold"
              >
                <a href={TELEGRAM_LINK} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="h-4 w-4" />
                  {TELEGRAM_HANDLE}
                </a>
              </Button>
            </div>
          </motion.div>
        </div>
      </div>
    </Layout>
  );
}

