import { Layout } from "@/components/Layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { Check, X, Crown, Sparkles, Zap, ExternalLink, MessageCircle } from "lucide-react";
import { useSubscription } from "@/hooks/useSubscription";
import { cn } from "@/lib/utils";

const TELEGRAM_LINK = "https://t.me/akbariouz";

const plans = [
  {
    name: "Free",
    description: "Get started with basic features",
    price: "Free",
    badge: null,
    features: [
      { text: "3 AI advisor requests/month", included: true },
      { text: "10 dictionary lookups/month", included: true },
      { text: "5 notes/month", included: true },
      { text: "1 extracurricular analysis/month (basic)", included: true },
      { text: "Unlimited course watching", included: true },
      { text: "View universities, majors, scholarships", included: true },
      { text: "See mates (without contacts)", included: true },
      { text: "Read free blogs", included: true },
      { text: "Mock tests", included: false },
      { text: "Code compiler", included: false },
      { text: "Deep extracurricular analysis", included: false },
      { text: "Premium blog content", included: false },
    ],
    gradient: "from-slate-500 to-slate-600",
    current: "free" as const,
  },
  {
    name: "Premium",
    description: "For serious students",
    price: "Contact for pricing",
    badge: "Popular",
    badgeGradient: "from-purple-500 to-pink-500",
    features: [
      { text: "50 AI advisor requests/month", included: true },
      { text: "Unlimited dictionary lookups", included: true },
      { text: "30 notes/month", included: true },
      { text: "3 extracurricular analyses/month (deep)", included: true },
      { text: "Unlimited course watching", included: true },
      { text: "View universities, majors, scholarships", included: true },
      { text: "See mates with contacts", included: true },
      { text: "Read premium blogs", included: true },
      { text: "Mock tests access", included: true },
      { text: "Code compiler access", included: true },
      { text: "Sponsor badge", included: true },
      { text: "Elite blog content", included: false },
    ],
    gradient: "from-purple-500 to-pink-500",
    current: "premium" as const,
  },
  {
    name: "Elite",
    description: "Maximum power for achievers",
    price: "Contact for pricing",
    badge: "Best Value",
    badgeGradient: "from-amber-500 to-orange-500",
    features: [
      { text: "100 AI advisor requests/month", included: true },
      { text: "Unlimited dictionary lookups", included: true },
      { text: "100 notes/month", included: true },
      { text: "10 extracurricular analyses/month (deep)", included: true },
      { text: "Unlimited course watching", included: true },
      { text: "View universities, majors, scholarships", included: true },
      { text: "See mates with contacts", included: true },
      { text: "Read ALL blog content", included: true },
      { text: "Mock tests access", included: true },
      { text: "Code compiler access", included: true },
      { text: "Elite Sponsor badge", included: true },
      { text: "Priority support", included: true },
    ],
    gradient: "from-amber-500 to-orange-500",
    current: "elite" as const,
  },
];

export default function PricingPage() {
  const { tier } = useSubscription();

  return (
    <Layout>
      <div className="py-12 px-4 max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="text-4xl font-bold mb-4">
            Choose Your Path to Success
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Unlock powerful features to accelerate your university admission journey
          </p>
        </motion.div>

        {/* Pricing Cards */}
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          {plans.map((plan, index) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className={cn(
                "relative overflow-hidden h-full flex flex-col",
                tier === plan.current && "border-2 border-primary ring-2 ring-primary/20"
              )}>
                {/* Gradient Header */}
                <div className={cn("h-2 bg-gradient-to-r", plan.gradient)} />
                
                {/* Badge */}
                {plan.badge && (
                  <div className="absolute top-4 right-4">
                    <Badge className={cn("bg-gradient-to-r text-white border-0", plan.badgeGradient)}>
                      {plan.badge}
                    </Badge>
                  </div>
                )}

                <CardHeader>
                  <div className="flex items-center gap-2">
                    {plan.name === "Elite" && <Crown className="h-5 w-5 text-amber-500" />}
                    {plan.name === "Premium" && <Sparkles className="h-5 w-5 text-purple-500" />}
                    {plan.name === "Free" && <Zap className="h-5 w-5 text-slate-500" />}
                    <CardTitle>{plan.name}</CardTitle>
                  </div>
                  <CardDescription>{plan.description}</CardDescription>
                  <p className="text-2xl font-bold mt-2">{plan.price}</p>
                </CardHeader>

                <CardContent className="flex-1 flex flex-col">
                  <ul className="space-y-2 flex-1">
                    {plan.features.map((feature, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        {feature.included ? (
                          <Check className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
                        ) : (
                          <X className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                        )}
                        <span className={!feature.included ? "text-muted-foreground" : ""}>
                          {feature.text}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-6">
                    {tier === plan.current ? (
                      <Button className="w-full" disabled>
                        Current Plan
                      </Button>
                    ) : plan.name === "Free" ? (
                      <Button variant="outline" className="w-full" disabled>
                        Default Plan
                      </Button>
                    ) : (
                      <Button 
                        asChild 
                        className={cn("w-full bg-gradient-to-r text-white border-0", plan.gradient)}
                      >
                        <a href={TELEGRAM_LINK} target="_blank" rel="noopener noreferrer">
                          <MessageCircle className="h-4 w-4 mr-2" />
                          Contact to Upgrade
                          <ExternalLink className="h-3 w-3 ml-2" />
                        </a>
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* FAQ / Contact */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-center"
        >
          <Card className="max-w-xl mx-auto">
            <CardContent className="pt-6">
              <MessageCircle className="h-10 w-10 mx-auto mb-4 text-primary" />
              <h3 className="text-lg font-semibold mb-2">Ready to upgrade?</h3>
              <p className="text-muted-foreground mb-4">
                Contact us on Telegram to purchase Premium or Elite subscription. 
                We'll set up your account within 24 hours.
              </p>
              <Button asChild size="lg" className="gap-2">
                <a href={TELEGRAM_LINK} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="h-4 w-4" />
                  Contact @akbariouz
                  <ExternalLink className="h-3 w-3" />
                </a>
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </Layout>
  );
}
