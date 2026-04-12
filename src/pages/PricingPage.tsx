import { Layout } from "@/components/Layout";
import { useSEO } from "@/hooks/useSEO";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";

import { useSubscription } from "@/hooks/useSubscription";
import { cn } from "@/lib/utils";
import { PromocodeInput } from "@/components/pricing/PromocodeInput";
import { ArrowSquareOut, ArrowSquareUpRight, ChatCircleDots, Check, Crown, CurrencyDollar, Layout, Lightning, Sparkle } from "@phosphor-icons/react";

const TELEGRAM_LINK = "https://t.me/akbariouz";

const plans = [
{
  name: "Free",
  description: "Sayohatingizni boshlang",
  price: "0",
  currency: "SO'M",
  period: "/abadiy",
  badge: null,
  icon: Lightning,
  color: "bg-secondary",
  iconColor: "text-foreground",
  accentColor: "border-foreground",
  features: [
    "3 ta AI so'rov/oy (Maslahatchi, Tutor, Insho tahlili)",
    "3 ta doska/oy (cloud sinxronizatsiya)",
    "IELTS/SAT/DTM/AP — bepul darslar",
    "SAT/IELTS mock testlar (cheklangan)",
    "1 ta qo'shimcha faoliyat tahlili/oy",
    "Universitetlar va tanlovlarni ko'rish",
    "Cheksiz kurs ko'rish (Study Hub)",
    "Cheksiz insho yozish",
  ],
  highlighted: false,
  current: "free" as const,
},
{
  name: "Premium",
  description: "Ambitsiyali talabalar uchun",
  price: "19,990",
  originalPrice: "40,000",
  currency: "SO'M",
  period: "/oy",
  badge: "50% CHEGIRMA",
  badgeColor: "bg-green-brand",
  icon: Sparkle,
  color: "bg-blue-brand",
  iconColor: "text-white",
  accentColor: "border-blue-brand",
  features: [
    "50 ta AI so'rov/oy (Maslahatchi, Tutor, Insho tahlili)",
    "10 ta doska/oy (cloud sinxronizatsiya)",
    "IELTS/SAT/DTM/AP — barcha darslar",
    "SAT/IELTS mock testlarga to'liq kirish",
    "3 ta qo'shimcha faoliyat tahlili/oy",
    "AI Tutor — testda tushuntirish olish",
    "Universitet roadmap generatori",
    "Tanlov (grant) AI maslahati",
    "Cheksiz insho yozish + 5 ta tahlil/oy",
  ],
  highlighted: true,
  current: "premium" as const,
},
{
  name: "Elite",
  description: "Maksimal imkoniyat",
  price: "40,000",
  originalPrice: "80,000",
  currency: "SO'M",
  period: "/oy",
  badge: "50% CHEGIRMA",
  badgeColor: "bg-green-brand",
  icon: Crown,
  color: "bg-coral",
  iconColor: "text-white",
  accentColor: "border-coral",
  features: [
    "100 ta AI so'rov/oy (Maslahatchi, Tutor, Insho tahlili)",
    "30 ta doska/oy (cloud sinxronizatsiya)",
    "IELTS/SAT/DTM/AP — barcha + eksklyuziv materiallar",
    "SAT/IELTS mock testlarga to'liq kirish",
    "10 ta qo'shimcha faoliyat tahlili/oy",
    "AI Tutor — testda tushuntirish olish",
    "Universitet roadmap generatori",
    "Tanlov (grant) AI maslahati",
    "Cheksiz insho yozish + 10 ta tahlil/oy",
    "Ustuvor qo'llab-quvvatlash",
  ],
  highlighted: false,
  current: "elite" as const,
}];

const fadeInUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.3 }
  })
};

export default function PricingPage() {
  const { tier } = useSubscription();

  useSEO({
    title: "Narxlar – bepul va premium rejalar",
    description: "EduPath bepul va premium rejalarini solishtiring. SAT, IELTS tayyorgarlik, AI maslahatchi va boshqa imkoniyatlar.",
    keywords: "EduPath narxlar, premium reja, bepul ta'lim, subscription, obuna",
  });

  return (
    <Layout>
      <div className="min-h-screen">
        {/* Bauhaus Header */}
        <div className="bg-yellow-brand dark:bg-yellow-brand/15 border-b-4 border-foreground dark:border-yellow-brand/30">
          <div className="container py-12 sm:py-16 md:py-20 px-4 max-w-6xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="flex flex-col md:flex-row md:items-center gap-6">

              <div className="w-20 h-20 md:w-24 md:h-24 bg-foreground dark:bg-yellow-brand/20 border-2 border-foreground dark:border-yellow-brand/40 flex items-center justify-center shrink-0">
                <CurrencyDollar className="h-10 w-10 md:h-12 md:w-12 text-yellow-brand dark:text-yellow-brand" />
              </div>
              <div>
                <Badge className="mb-3 bg-foreground dark:bg-yellow-brand/20 text-background dark:text-yellow-brand font-bold uppercase border-0">
                  KELAJAK UCHUN SARMOYA!
                </Badge>
                <h1 className="text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight text-foreground mb-2">
                  OBUNALAR
                </h1>
                <p className="text-foreground/80 font-medium max-w-xl">
                  O'zingizga mos rejani tanlang va orzu qilgan universitetingiz sari yo'l boshlang.
                </p>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Pricing Cards */}
        <div className="container py-12 sm:py-16 px-4 max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
            {plans.map((plan, index) =>
            <motion.div
              key={plan.name}
              custom={index}
              initial="hidden"
              animate="visible"
              variants={fadeInUp}
              className="relative">

                {/* Badge */}
                {plan.badge &&
              <div className="absolute -top-3 left-4 z-10">
                    <Badge className={cn(
                  "px-3 py-1 font-black uppercase text-xs border-2 border-foreground dark:border-green-brand/50",
                  plan.badgeColor,
                  "text-white"
                )}>
                      {plan.badge}
                    </Badge>
                  </div>
              }

                <Card className={cn(
                "relative h-full flex flex-col border-2",
                "hover:shadow-brutal dark:hover:shadow-lg hover:-translate-y-1 transition-all duration-300",
                plan.highlighted ? "border-4 border-blue-brand" : "border-foreground dark:border-border",
                tier === plan.current && "bg-secondary"
              )}>
                  {/* Color bar */}
                  <div className={cn("h-3", plan.color)} />
                  
                  <CardContent className="pt-8 pb-8 px-6 flex-1 flex flex-col">
                    {/* Plan Header */}
                    <div className="mb-6">
                      <div className="flex items-center gap-3 mb-3">
                      <div className={cn(
                        "w-14 h-14 flex items-center justify-center border-2 border-foreground dark:border-border",
                        plan.color, "dark:opacity-90"
                      )}>
                          <plan.icon className={cn("h-7 w-7", plan.iconColor)} />
                        </div>
                      </div>
                      <h3 className="text-2xl font-black uppercase tracking-tight">{plan.name}</h3>
                      <p className="text-sm text-muted-foreground font-medium">{plan.description}</p>
                    </div>

                    {/* Price */}
                    <div className={cn("mb-8 p-4 border-2 dark:border-border", plan.accentColor)}>
                      {plan.originalPrice &&
                    <div className="text-sm text-muted-foreground line-through mb-1 font-medium">
                          {plan.originalPrice} {plan.currency}
                        </div>
                    }
                      <div className="flex items-baseline gap-1">
                        <span className="text-4xl font-black tracking-tight">{plan.price}</span>
                        <span className="text-base text-muted-foreground font-bold">{plan.currency}</span>
                        <span className="text-sm text-muted-foreground font-medium">{plan.period}</span>
                      </div>
                    </div>

                    {/* Features */}
                    <ul className="space-y-3 flex-1 mb-8">
                      {plan.features.map((feature, i) =>
                    <li key={i} className="flex items-start gap-3 text-sm">
                          <div className={cn(
                        "w-5 h-5 flex items-center justify-center shrink-0 mt-0.5 border",
                        plan.highlighted ?
                        "bg-blue-brand border-blue-brand" :
                        "bg-foreground border-foreground dark:bg-muted-foreground dark:border-muted-foreground"
                      )}>
                            <Check className="h-3 w-3 text-white" />
                          </div>
                          <span className="text-muted-foreground font-medium">{feature}</span>
                        </li>
                    )}
                    </ul>

                    {/* CTA Button */}
                    <div className="mt-auto">
                      {tier === plan.current ?
                    <Button
                      className="w-full font-bold uppercase tracking-wide border-2 border-foreground dark:border-border"
                      variant="outline"
                      disabled>

                          Joriy reja
                        </Button> :
                    plan.name === "Free" ?
                    <Button
                      variant="outline"
                      className="w-full font-bold uppercase tracking-wide border-2 border-foreground dark:border-border"
                      disabled>

                          Standart reja
                        </Button> :

                    <Button
                      asChild
                      className={cn(
                        "w-full group font-bold uppercase tracking-wide border-2 border-foreground dark:border-border",
                        "shadow-brutal-sm hover:shadow-brutal dark:shadow-lg",
                        plan.highlighted ?
                        "bg-blue-brand hover:bg-blue-brand/90 text-white" :
                        "bg-foreground text-background dark:bg-coral dark:text-white dark:border-coral/50"
                      )}>

                          <a href={TELEGRAM_LINK} target="_blank" rel="noopener noreferrer">
                            {plan.name} olish
                            <ArrowSquareUpRight className="h-4 w-4 ml-2 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                          </a>
                        </Button>
                    }
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </div>

          {/* Promocode Section */}
          <div className="max-w-lg mx-auto mb-12">
            <PromocodeInput />
          </div>

          {/* Trust Builder */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="flex flex-wrap justify-center gap-6 text-sm mb-16">

            {[
            "Tezkor faollashtirish",
            "Istalgan vaqtda bekor qilish",
            "Telegram orqali xavfsiz to'lov"].
            map((text) =>
            <span key={text} className="flex items-center gap-2 font-medium">
                <div className="w-6 h-6 bg-green-brand border-2 border-foreground dark:border-green-brand flex items-center justify-center">
                  <Check className="h-3 w-3 text-white" />
                </div>
                {text}
              </span>
            )}
          </motion.div>

          {/* Contact Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}>

            <Card className="max-w-lg mx-auto border-2 border-foreground dark:border-border hover:shadow-brutal dark:hover:shadow-lg transition-all duration-300">
              <div className="h-3 bg-coral" />
              <CardContent className="py-10 px-8 text-center">
                <div className="w-20 h-20 bg-foreground dark:bg-coral/20 border-2 border-foreground dark:border-coral/40 flex items-center justify-center mx-auto mb-6">
                  <ChatCircleDots className="h-10 w-10 text-coral dark:text-coral" />
                </div>
                <h3 className="text-2xl font-black uppercase tracking-tight mb-2">TAYYORMISIZ?</h3>
                <p className="text-sm text-muted-foreground mb-8 max-w-sm mx-auto font-medium">
                  Telegramda bizga yozing va obunangizni bir necha daqiqada faollashtiramiz.
                </p>
                <Button
                  asChild
                  size="lg"
                  className="gap-2 group font-bold uppercase tracking-wide bg-coral text-white border-2 border-foreground dark:border-coral/50 shadow-brutal-sm hover:shadow-brutal dark:shadow-lg hover:bg-coral/90">

                  <a href={TELEGRAM_LINK} target="_blank" rel="noopener noreferrer">
                    <ChatCircleDots className="h-4 w-4" />
                    @akbariouz ga yozish
                    <ArrowSquareOut className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </a>
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </Layout>);

}
