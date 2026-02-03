import { Layout } from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { Check, Crown, Sparkles, Zap, ExternalLink, MessageCircle, Users, BookOpen, Brain, ArrowRight } from "lucide-react";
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
    gradient: "from-gray-400 to-gray-500",
    features: [
      "3 AI advisor requests/month",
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
    currency: "SO'M",
    period: "/month",
    badge: "Most Popular",
    icon: Sparkles,
    gradient: "from-violet-500 to-purple-500",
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
    gradient: "from-amber-500 to-orange-500",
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
      <div className="py-16 sm:py-20 md:py-24 px-4 max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-8"
        >
          <Badge variant="secondary" className="mb-4 px-4 py-1.5">
            Simple, transparent pricing
          </Badge>
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold mb-4 tracking-tight">
            Invest in Your
            <span className="text-gradient"> Future</span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed">
            Join thousands of students who've already taken the first step toward their dream university.
          </p>
        </motion.div>

        {/* Social Proof Stats */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.5 }}
          className="flex flex-wrap justify-center gap-8 sm:gap-16 mb-14 sm:mb-20"
        >
          {stats.map((stat, i) => (
            <motion.div 
              key={i} 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + i * 0.1 }}
              className="flex items-center gap-3 text-muted-foreground"
            >
              <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center">
                <stat.icon className="h-5 w-5 text-foreground" />
              </div>
              <div>
                <span className="font-bold text-xl text-foreground">{stat.value}</span>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16 sm:mb-20">
          {plans.map((plan, index) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + index * 0.1, duration: 0.5 }}
              whileHover={{ y: -8 }}
              className="relative"
            >
              {/* Badge */}
              {plan.badge && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
                  <Badge className={cn(
                    "px-4 py-1.5 shadow-lg border-0",
                    plan.name === "Elite" 
                      ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-white"
                      : "bg-foreground text-background"
                  )}>
                    {plan.badge}
                  </Badge>
                </div>
              )}

              <Card className={cn(
                "relative h-full flex flex-col overflow-hidden",
                "transition-all duration-300",
                plan.highlighted 
                  ? "border-2 border-foreground shadow-2xl" 
                  : "hover:shadow-xl hover:border-border",
                tier === plan.current && !plan.highlighted && "border-foreground/30"
              )}>
                <CardContent className="pt-10 pb-8 px-6 flex-1 flex flex-col">
                  {/* Plan Header */}
                  <div className="mb-6">
                    <div className="flex items-center gap-3 mb-2">
                      <div className={cn(
                        "w-11 h-11 rounded-xl flex items-center justify-center bg-gradient-to-br",
                        plan.gradient
                      )}>
                        <plan.icon className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold">{plan.name}</h3>
                        <p className="text-xs text-muted-foreground">{plan.description}</p>
                      </div>
                    </div>
                  </div>

                  {/* Price */}
                  <div className="mb-6">
                    {plan.originalPrice && (
                      <div className="text-sm text-muted-foreground line-through mb-1">
                        {plan.originalPrice} {plan.currency}
                      </div>
                    )}
                    <div className="flex items-baseline gap-1">
                      <span className="text-4xl font-bold tracking-tight">{plan.price}</span>
                      <span className="text-base text-muted-foreground font-medium">{plan.currency}</span>
                      <span className="text-sm text-muted-foreground">{plan.period}</span>
                    </div>
                  </div>

                  {/* Features */}
                  <ul className="space-y-3 flex-1 mb-8">
                    {plan.features.map((feature, i) => (
                      <li key={i} className="flex items-start gap-3 text-sm">
                        <div className={cn(
                          "rounded-full p-0.5 mt-0.5 shrink-0",
                          plan.highlighted ? "bg-foreground text-background" : "bg-secondary text-foreground"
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
                        className="w-full h-12" 
                        variant="outline"
                        disabled
                      >
                        Current Plan
                      </Button>
                    ) : plan.name === "Free" ? (
                      <Button 
                        variant="outline" 
                        className="w-full h-12"
                        disabled
                      >
                        Default Plan
                      </Button>
                    ) : (
                      <Button 
                        asChild 
                        className={cn(
                          "w-full h-12 group",
                          plan.highlighted && "shadow-lg"
                        )}
                        variant={plan.highlighted ? "default" : "outline"}
                      >
                        <a href={TELEGRAM_LINK} target="_blank" rel="noopener noreferrer">
                          Get {plan.name}
                          <ArrowRight className="h-4 w-4 ml-2 transition-transform group-hover:translate-x-1" />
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
          transition={{ delay: 0.6 }}
          className="text-center mb-12"
        >
          <div className="flex flex-wrap justify-center gap-6 text-sm text-muted-foreground">
            <span className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-500" /> Instant activation
            </span>
            <span className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-500" /> Cancel anytime
            </span>
            <span className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-500" /> Secure payment via Telegram
            </span>
          </div>
        </motion.div>

        {/* Contact Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
        >
          <Card className="max-w-lg mx-auto border-dashed border-2 bg-secondary/30">
            <CardContent className="py-10 px-8 text-center">
              <div className="w-14 h-14 rounded-2xl bg-foreground flex items-center justify-center mx-auto mb-5">
                <MessageCircle className="h-6 w-6 text-background" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Ready to upgrade?</h3>
              <p className="text-sm text-muted-foreground mb-6 max-w-sm mx-auto">
                Message us on Telegram and we'll activate your subscription within minutes. 
                Join 2,000+ students already on their path to success.
              </p>
              <Button asChild size="lg" className="h-12 px-8 gap-2 group">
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
    </Layout>
  );
}