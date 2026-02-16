import { Layout } from "@/components/Layout";
import { usePT } from "@/hooks/usePlatformTexts";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { Check, Crown, Sparkles, Zap, ExternalLink, MessageCircle, ArrowUpRight, DollarSign } from "lucide-react";
import { useSubscription } from "@/hooks/useSubscription";
import { cn } from "@/lib/utils";
import { PromocodeInput } from "@/components/pricing/PromocodeInput";

const TELEGRAM_LINK = "https://t.me/akbariouz";

const plans = [
  {
    name: "Free",
    description: "Start your journey",
    price: "0",
    currency: "SO'M",
    period: "/forever",
    badge: null,
    icon: Zap,
    color: "bg-secondary",
    iconColor: "text-foreground",
    accentColor: "border-foreground",
    features: [
      "3 AI requests/month (shared across all AI tools)",
      "1 Research AI request/month",
      "10 dictionary lookups/month",
      "5 notes/month",
      "1 extracurricular analysis/month",
      "Unlimited course watching",
      "Browse universities & scholarships",
    ],
    highlighted: false,
    current: "free" as const,
  },
  {
    name: "Premium",
    description: "For ambitious students",
    price: "19,990",
    originalPrice: "40,000",
    currency: "SO'M",
    period: "/month",
    badge: "50% OFF",
    badgeColor: "bg-green-brand",
    icon: Sparkles,
    color: "bg-blue-brand",
    iconColor: "text-white",
    accentColor: "border-blue-brand",
    features: [
      "50 AI requests/month (Coach, Course AI, Research AI)",
      "20 Research AI requests/month",
      "Unlimited dictionary lookups",
      "30 notes/month",
      "3 deep extracurricular analyses",
      "University roadmap generator",
      "Scholarship AI advice",
      "Extracurricular AI advice",
      "Essay analysis tool",
      "Mock tests access",
      "Code compiler access",
      "AI learning assistant",
    ],
    highlighted: true,
    current: "premium" as const,
  },
  {
    name: "Elite",
    description: "Maximum potential",
    price: "40,000",
    originalPrice: "80,000",
    currency: "SO'M",
    period: "/month",
    badge: "50% OFF",
    badgeColor: "bg-green-brand",
    icon: Crown,
    color: "bg-coral",
    iconColor: "text-white",
    accentColor: "border-coral",
    features: [
      "100 AI requests/month (Coach, Course AI, Research AI)",
      "100 Research AI requests/month",
      "Unlimited dictionary lookups",
      "100 notes/month",
      "10 deep extracurricular analyses",
      "University roadmap generator",
      "Scholarship AI advice",
      "Extracurricular AI advice",
      "Essay analysis tool",
      "Mock tests & Code compiler",
      "AI learning assistant",
      "Priority support",
    ],
    highlighted: false,
    current: "elite" as const,
  },
];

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
  const pt = usePT("pricing");

  return (
    <Layout>
      <div className="min-h-screen">
        {/* Bauhaus Header */}
        <div className="bg-yellow-brand border-b-4 border-foreground">
          <div className="container py-12 sm:py-16 md:py-20 px-4 max-w-6xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="flex flex-col md:flex-row md:items-center gap-6"
            >
              <div className="w-20 h-20 md:w-24 md:h-24 bg-foreground border-2 border-foreground flex items-center justify-center shrink-0">
                <DollarSign className="h-10 w-10 md:h-12 md:w-12 text-yellow-brand" />
              </div>
              <div>
                <Badge className="mb-3 bg-foreground text-background font-bold uppercase border-0">
                  Simple Pricing
                </Badge>
                <h1 className="text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight text-foreground mb-2">
                  {pt("title", "Invest in Your Future")}
                </h1>
                <p className="text-foreground/80 font-medium max-w-xl">
                  {pt("subtitle", "Choose the plan that fits your needs and start your journey toward your dream university.")}
                </p>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Pricing Cards */}
        <div className="container py-12 sm:py-16 px-4 max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
            {plans.map((plan, index) => (
              <motion.div
                key={plan.name}
                custom={index}
                initial="hidden"
                animate="visible"
                variants={fadeInUp}
                className="relative"
              >
                {/* Badge */}
                {plan.badge && (
                  <div className="absolute -top-3 left-4 z-10">
                    <Badge className={cn(
                      "px-3 py-1 font-black uppercase text-xs border-2 border-foreground",
                      plan.badgeColor,
                      plan.badgeColor === "bg-green-brand" ? "text-white" : "text-white"
                    )}>
                      {plan.badge}
                    </Badge>
                  </div>
                )}

                <Card className={cn(
                  "relative h-full flex flex-col border-2",
                  "hover:shadow-brutal hover:-translate-y-1 transition-all duration-300",
                  plan.highlighted ? "border-4 border-blue-brand" : "border-foreground",
                  tier === plan.current && "bg-secondary"
                )}>
                  {/* Color bar */}
                  <div className={cn("h-3", plan.color)} />
                  
                  <CardContent className="pt-8 pb-8 px-6 flex-1 flex flex-col">
                    {/* Plan Header */}
                    <div className="mb-6">
                      <div className="flex items-center gap-3 mb-3">
                        <div className={cn(
                          "w-14 h-14 flex items-center justify-center border-2 border-foreground",
                          plan.color
                        )}>
                          <plan.icon className={cn("h-7 w-7", plan.iconColor)} />
                        </div>
                      </div>
                      <h3 className="text-2xl font-black uppercase tracking-tight">{plan.name}</h3>
                      <p className="text-sm text-muted-foreground font-medium">{plan.description}</p>
                    </div>

                    {/* Price */}
                    <div className={cn("mb-8 p-4 border-2", plan.accentColor)}>
                      {plan.originalPrice && (
                        <div className="text-sm text-muted-foreground line-through mb-1 font-medium">
                          {plan.originalPrice} {plan.currency}
                        </div>
                      )}
                      <div className="flex items-baseline gap-1">
                        <span className="text-4xl font-black tracking-tight">{plan.price}</span>
                        <span className="text-base text-muted-foreground font-bold">{plan.currency}</span>
                        <span className="text-sm text-muted-foreground font-medium">{plan.period}</span>
                      </div>
                    </div>

                    {/* Features */}
                    <ul className="space-y-3 flex-1 mb-8">
                      {plan.features.map((feature, i) => (
                        <li key={i} className="flex items-start gap-3 text-sm">
                          <div className={cn(
                            "w-5 h-5 flex items-center justify-center shrink-0 mt-0.5 border",
                            plan.highlighted 
                              ? "bg-blue-brand border-blue-brand" 
                              : "bg-foreground border-foreground"
                          )}>
                            <Check className="h-3 w-3 text-white" />
                          </div>
                          <span className="text-muted-foreground font-medium">{feature}</span>
                        </li>
                      ))}
                    </ul>

                    {/* CTA Button */}
                    <div className="mt-auto">
                      {tier === plan.current ? (
                        <Button 
                          className="w-full font-bold uppercase tracking-wide border-2 border-foreground" 
                          variant="outline"
                          disabled
                        >
                          Current Plan
                        </Button>
                      ) : plan.name === "Free" ? (
                        <Button 
                          variant="outline" 
                          className="w-full font-bold uppercase tracking-wide border-2 border-foreground"
                          disabled
                        >
                          Default Plan
                        </Button>
                      ) : (
                        <Button 
                          asChild 
                          className={cn(
                            "w-full group font-bold uppercase tracking-wide border-2 border-foreground",
                            "shadow-brutal-sm hover:shadow-brutal",
                            plan.highlighted 
                              ? "bg-blue-brand hover:bg-blue-brand/90 text-white" 
                              : "bg-foreground text-background"
                          )}
                        >
                          <a href={TELEGRAM_LINK} target="_blank" rel="noopener noreferrer">
                            Get {plan.name}
                            <ArrowUpRight className="h-4 w-4 ml-2 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                          </a>
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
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
            className="flex flex-wrap justify-center gap-6 text-sm mb-16"
          >
            {[
              "Instant activation",
              "Cancel anytime",
              "Secure payment via Telegram"
            ].map((text) => (
              <span key={text} className="flex items-center gap-2 font-medium">
                <div className="w-6 h-6 bg-green-brand border-2 border-foreground flex items-center justify-center">
                  <Check className="h-3 w-3 text-white" />
                </div>
                {text}
              </span>
            ))}
          </motion.div>

          {/* Contact Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <Card className="max-w-lg mx-auto border-2 border-foreground hover:shadow-brutal transition-all duration-300">
              <div className="h-3 bg-coral" />
              <CardContent className="py-10 px-8 text-center">
                <div className="w-20 h-20 bg-foreground border-2 border-foreground flex items-center justify-center mx-auto mb-6">
                  <MessageCircle className="h-10 w-10 text-coral" />
                </div>
                <h3 className="text-2xl font-black uppercase tracking-tight mb-2">Ready to upgrade?</h3>
                <p className="text-sm text-muted-foreground mb-8 max-w-sm mx-auto font-medium">
                  Message us on Telegram and we'll activate your subscription within minutes.
                </p>
                <Button 
                  asChild 
                  size="lg" 
                  className="gap-2 group font-bold uppercase tracking-wide bg-coral text-white border-2 border-foreground shadow-brutal-sm hover:shadow-brutal hover:bg-coral/90"
                >
                  <a href={TELEGRAM_LINK} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="h-4 w-4" />
                    Contact @akbariouz
                    <ExternalLink className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </a>
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </Layout>
  );
}
