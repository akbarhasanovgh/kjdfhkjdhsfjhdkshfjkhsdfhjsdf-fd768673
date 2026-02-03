import { Layout } from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { Check, Crown, Sparkles, Zap, ExternalLink, MessageCircle, Users, BookOpen, Brain, ArrowRight, ArrowUpRight } from "lucide-react";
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
    color: "bg-secondary",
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
    color: "bg-blue-brand",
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
    color: "bg-coral",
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

const fadeInUp = {
  initial: { opacity: 0, y: 30 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] }
};

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.1
    }
  }
};

export default function PricingPage() {
  const { tier } = useSubscription();

  return (
    <Layout>
      <div className="min-h-screen">
        {/* Header Section */}
        <div className="border-b-2 border-foreground bg-foreground text-background">
          <div className="container py-16 sm:py-24 px-4 max-w-6xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="text-center"
            >
              <Badge className="mb-6 bg-coral border-coral text-white">
                Simple Pricing
              </Badge>
              <h1 className="text-headline mb-6 text-background">
                INVEST IN YOUR
                <br />
                <span className="text-coral">FUTURE</span>
              </h1>
              <p className="text-lg text-background/70 max-w-xl mx-auto leading-relaxed">
                Join thousands of students who've already taken the first step toward their dream university.
              </p>
            </motion.div>
          </div>
        </div>

        {/* Stats Section */}
        <div className="border-b-2 border-foreground bg-secondary">
          <div className="container py-8 px-4 max-w-6xl mx-auto">
            <motion.div
              initial="initial"
              animate="animate"
              variants={staggerContainer}
              className="grid grid-cols-3 gap-4 sm:gap-8"
            >
              {stats.map((stat, i) => (
                <motion.div 
                  key={i}
                  variants={fadeInUp}
                  className="text-center"
                >
                  <div className="text-2xl sm:text-3xl md:text-4xl font-black">{stat.value}</div>
                  <p className="text-xs sm:text-sm text-muted-foreground uppercase tracking-wide font-medium">{stat.label}</p>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </div>

        {/* Pricing Cards */}
        <div className="container py-12 sm:py-20 px-4 max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 mb-16">
            {plans.map((plan, index) => (
              <motion.div
                key={plan.name}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + index * 0.1, duration: 0.5 }}
                whileHover={{ y: -8 }}
                className="relative"
              >
                {/* Badge */}
                {plan.badge && (
                  <div className="absolute -top-3 left-4 z-10">
                    <Badge className={cn(
                      "px-3 py-1",
                      plan.name === "Elite" 
                        ? "bg-green-brand border-green-brand"
                        : "bg-foreground border-foreground"
                    )}>
                      {plan.badge}
                    </Badge>
                  </div>
                )}

                <Card className={cn(
                  "relative h-full flex flex-col",
                  "hover:shadow-brutal transition-all duration-300",
                  plan.highlighted && "border-4",
                  tier === plan.current && "bg-secondary"
                )}>
                  <CardContent className="pt-10 pb-8 px-6 flex-1 flex flex-col">
                    {/* Plan Header */}
                    <div className="mb-6">
                      <div className="flex items-center gap-3 mb-3">
                        <div className={cn(
                          "w-12 h-12 flex items-center justify-center",
                          plan.color
                        )}>
                          <plan.icon className="h-6 w-6 text-white" />
                        </div>
                      </div>
                      <h3 className="text-xl font-black uppercase tracking-tight">{plan.name}</h3>
                      <p className="text-sm text-muted-foreground">{plan.description}</p>
                    </div>

                    {/* Price */}
                    <div className="mb-8">
                      {plan.originalPrice && (
                        <div className="text-sm text-muted-foreground line-through mb-1">
                          {plan.originalPrice} {plan.currency}
                        </div>
                      )}
                      <div className="flex items-baseline gap-1">
                        <span className="text-4xl font-black tracking-tight">{plan.price}</span>
                        <span className="text-base text-muted-foreground font-bold">{plan.currency}</span>
                        <span className="text-sm text-muted-foreground">{plan.period}</span>
                      </div>
                    </div>

                    {/* Features */}
                    <ul className="space-y-3 flex-1 mb-8">
                      {plan.features.map((feature, i) => (
                        <li key={i} className="flex items-start gap-3 text-sm">
                          <div className={cn(
                            "w-5 h-5 flex items-center justify-center shrink-0 mt-0.5",
                            plan.highlighted ? "bg-foreground" : "bg-foreground/10"
                          )}>
                            <Check className={cn(
                              "h-3 w-3",
                              plan.highlighted ? "text-background" : "text-foreground"
                            )} />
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
                          className="w-full group"
                          variant={plan.highlighted ? "default" : "outline"}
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

          {/* Trust Builder */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="flex flex-wrap justify-center gap-6 text-sm text-muted-foreground mb-16"
          >
            {[
              "Instant activation",
              "Cancel anytime",
              "Secure payment via Telegram"
            ].map((text) => (
              <span key={text} className="flex items-center gap-2">
                <div className="w-5 h-5 bg-green-brand flex items-center justify-center">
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
            transition={{ delay: 0.6 }}
          >
            <Card className="max-w-lg mx-auto bg-secondary hover:shadow-brutal transition-all duration-300">
              <CardContent className="py-10 px-8 text-center">
                <div className="w-16 h-16 bg-foreground flex items-center justify-center mx-auto mb-6">
                  <MessageCircle className="h-8 w-8 text-background" />
                </div>
                <h3 className="text-xl font-black uppercase tracking-tight mb-2">Ready to upgrade?</h3>
                <p className="text-sm text-muted-foreground mb-8 max-w-sm mx-auto">
                  Message us on Telegram and we'll activate your subscription within minutes.
                </p>
                <Button asChild size="lg" className="gap-2 group">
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
