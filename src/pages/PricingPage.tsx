import { Layout } from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { Check, Crown, Sparkles, Zap, ExternalLink, MessageCircle, Users, BookOpen, Brain } from "lucide-react";
import { useSubscription } from "@/hooks/useSubscription";
import { cn } from "@/lib/utils";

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
    features: [
      "3 AI advisor requests/month",
      "10 dictionary lookups/month",
      "5 notes/month",
      "1 extracurricular analysis/month",
      "Unlimited course watching",
      "Browse universities & scholarships",
      "Read free blogs",
    ],
    highlighted: false,
    current: "free" as const,
  },
  {
    name: "Premium",
    description: "For ambitious students",
    price: "19,990",
    currency: "SO'M",
    period: "/month",
    badge: "Most Popular",
    icon: Sparkles,
    features: [
      "50 AI advisor requests/month",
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
      "Premium blog content",
      "Sponsor badge",
    ],
    highlighted: true,
    current: "premium" as const,
  },
  {
    name: "Elite",
    description: "Maximum potential",
    price: "25,000",
    originalPrice: "50,000",
    currency: "SO'M",
    period: "/month",
    badge: "50% OFF",
    icon: Crown,
    features: [
      "100 AI advisor requests/month",
      "Unlimited dictionary lookups",
      "100 notes/month",
      "10 deep extracurricular analyses",
      "University roadmap generator",
      "Scholarship AI advice",
      "Extracurricular AI advice",
      "Essay analysis tool",
      "Mock tests & Code compiler",
      "AI learning assistant",
      "Access ALL blog content",
      "Elite Sponsor badge",
      "Priority support",
    ],
    highlighted: false,
    current: "elite" as const,
  },
];

const stats = [
  { icon: Users, value: "2,000+", label: "Students trust us" },
  { icon: BookOpen, value: "500+", label: "Universities covered" },
  { icon: Brain, value: "10,000+", label: "AI sessions completed" },
];

export default function PricingPage() {
  const { tier } = useSubscription();

  return (
    <Layout>
      <div className="py-8 sm:py-12 md:py-16 px-4 max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-6"
        >
          <Badge variant="secondary" className="mb-3 sm:mb-4 px-3 sm:px-4 py-1 sm:py-1.5 text-xs sm:text-sm font-medium">
            Simple, transparent pricing
          </Badge>
          <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold mb-3 sm:mb-4 tracking-tight">
            Invest in Your Future
          </h1>
          <p className="text-sm sm:text-base md:text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed px-4">
            Join thousands of students who've already taken the first step toward their dream university.
          </p>
        </motion.div>

        {/* Social Proof Stats */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex flex-wrap justify-center gap-4 sm:gap-8 md:gap-16 mb-8 sm:mb-14"
        >
          {stats.map((stat, i) => (
            <div key={i} className="flex items-center gap-2 sm:gap-3 text-muted-foreground">
              <stat.icon className="h-4 w-4 sm:h-5 sm:w-5" />
              <div className="text-sm sm:text-base">
                <span className="font-semibold text-foreground">{stat.value}</span>
                <span className="ml-1 sm:ml-1.5 text-xs sm:text-sm">{stat.label}</span>
              </div>
            </div>
          ))}
        </motion.div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 mb-10 sm:mb-16">
          {plans.map((plan, index) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + index * 0.1 }}
              className="relative"
            >
              {/* Popular indicator */}
              {plan.highlighted && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
                  <Badge className="bg-foreground text-background hover:bg-foreground px-4 py-1 shadow-lg">
                    {plan.badge}
                  </Badge>
                </div>
              )}

              {/* Elite 50% OFF badge */}
              {plan.name === "Elite" && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
                  <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white px-4 py-1 shadow-lg border-0">
                    {plan.badge}
                  </Badge>
                </div>
              )}

              <Card className={cn(
                "relative h-full flex flex-col transition-all duration-300",
                plan.highlighted 
                  ? "border-2 border-foreground shadow-xl scale-[1.02] bg-card" 
                  : "border border-border hover:border-foreground/30 hover:shadow-lg",
                tier === plan.current && !plan.highlighted && "border-primary"
              )}>
                <CardContent className="pt-7 sm:pt-8 pb-5 sm:pb-6 px-4 sm:px-6 flex-1 flex flex-col">
                  {/* Plan Header */}
                  <div className="mb-5 sm:mb-6">
                    <div className="flex items-center gap-2 sm:gap-2.5 mb-2">
                      <div className={cn(
                        "p-1.5 sm:p-2 rounded-lg",
                        plan.highlighted ? "bg-foreground text-background" : "bg-muted"
                      )}>
                        <plan.icon className="h-4 w-4" />
                      </div>
                      <h3 className="text-base sm:text-lg font-semibold">{plan.name}</h3>
                    </div>
                    <p className="text-xs sm:text-sm text-muted-foreground">{plan.description}</p>
                  </div>

                  {/* Price */}
                  <div className="mb-5 sm:mb-6">
                    {plan.originalPrice && (
                      <div className="text-xs sm:text-sm text-muted-foreground line-through mb-0.5">
                        {plan.originalPrice} {plan.currency}
                      </div>
                    )}
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl sm:text-4xl font-bold tracking-tight">{plan.price}</span>
                      <span className="text-sm sm:text-base text-muted-foreground font-medium">{plan.currency}</span>
                      <span className="text-xs sm:text-sm text-muted-foreground">{plan.period}</span>
                    </div>
                  </div>

                  {/* Features */}
                  <ul className="space-y-2.5 sm:space-y-3 flex-1 mb-5 sm:mb-6">
                    {plan.features.map((feature, i) => (
                      <li key={i} className="flex items-start gap-2.5 sm:gap-3 text-xs sm:text-sm">
                        <div className={cn(
                          "rounded-full p-0.5 mt-0.5 shrink-0",
                          plan.highlighted ? "bg-foreground text-background" : "bg-primary/10 text-primary"
                        )}>
                          <Check className="h-3 w-3" />
                        </div>
                        <span className="text-muted-foreground">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  {/* CTA Button */}
                  <div className="mt-auto">
                    {tier === plan.current ? (
                      <Button 
                        className="w-full" 
                        variant="outline"
                        disabled
                      >
                        Current Plan
                      </Button>
                    ) : plan.name === "Free" ? (
                      <Button 
                        variant="outline" 
                        className="w-full"
                        disabled
                      >
                        Default Plan
                      </Button>
                    ) : (
                      <Button 
                        asChild 
                        className={cn(
                          "w-full",
                          plan.highlighted 
                            ? "bg-foreground text-background hover:bg-foreground/90" 
                            : ""
                        )}
                        variant={plan.highlighted ? "default" : "outline"}
                      >
                        <a href={TELEGRAM_LINK} target="_blank" rel="noopener noreferrer">
                          Get {plan.name}
                          <ExternalLink className="h-3.5 w-3.5 ml-2" />
                        </a>
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Trust Builder */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-center mb-8 sm:mb-12"
        >
          <p className="text-xs sm:text-sm text-muted-foreground mb-4 sm:mb-6 flex flex-wrap justify-center gap-2 sm:gap-4">
            <span>✓ Instant activation</span>
            <span>✓ Cancel anytime</span>
            <span>✓ Secure payment via Telegram</span>
          </p>
        </motion.div>

        {/* Contact Card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          <Card className="max-w-lg mx-auto border-dashed">
            <CardContent className="py-6 sm:py-8 px-4 sm:px-6 text-center">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-muted flex items-center justify-center mx-auto mb-3 sm:mb-4">
                <MessageCircle className="h-4 w-4 sm:h-5 sm:w-5 text-foreground" />
              </div>
              <h3 className="text-base sm:text-lg font-semibold mb-2">Ready to upgrade?</h3>
              <p className="text-xs sm:text-sm text-muted-foreground mb-4 sm:mb-5 max-w-sm mx-auto">
                Message us on Telegram and we'll activate your subscription within minutes. 
                Join 2,000+ students already on their path to success.
              </p>
              <Button asChild size="lg" className="gap-2 h-11 sm:h-12 px-5 sm:px-6 text-sm sm:text-base">
                <a href={TELEGRAM_LINK} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="h-4 w-4" />
                  Contact @akbariouz
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </Button>
            </CardContent>
          </Card>
        </motion.div>

        {/* FAQ teaser */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="text-center mt-8 sm:mt-12 pb-4"
        >
          <p className="text-xs sm:text-sm text-muted-foreground">
            Have questions? <a href={TELEGRAM_LINK} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-foreground transition-colors">We're here to help</a>
          </p>
        </motion.div>
      </div>
    </Layout>
  );
}
