import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Layout } from "@/components/Layout";
import { useAuth } from "@/lib/auth";
import { 
  ArrowRight, 
  GraduationCap, 
  Target, 
  Users, 
  Sparkles,
  Brain,
  BookOpen,
  Award,
  Globe,
  ChevronRight,
  Zap,
  Shield,
  TrendingUp
} from "lucide-react";
import { cn } from "@/lib/utils";

const fadeInUp = {
  initial: { opacity: 0, y: 30 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] }
};

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.1
    }
  }
};

const scaleIn = {
  initial: { opacity: 0, scale: 0.9 },
  animate: { opacity: 1, scale: 1 },
  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] }
};

export default function Index() {
  const { t } = useTranslation();
  const { user } = useAuth();

  const features = [
    { 
      icon: Target, 
      title: t("home.featureMatching"), 
      description: t("home.featureMatchingDesc"),
      gradient: "from-blue-500 to-cyan-400"
    },
    { 
      icon: GraduationCap, 
      title: t("home.featureTestPrep"), 
      description: t("home.featureTestPrepDesc"),
      gradient: "from-violet-500 to-purple-400"
    },
    { 
      icon: Users, 
      title: t("home.featureExtracurriculars"), 
      description: t("home.featureExtracurricularsDesc"),
      gradient: "from-orange-500 to-amber-400"
    },
  ];

  const stats = [
    { value: "500+", label: "Universities" },
    { value: "50K+", label: "Students" },
    { value: "95%", label: "Satisfaction" },
    { value: "24/7", label: "AI Support" },
  ];

  const benefits = [
    { icon: Zap, title: "Instant Insights", description: "Get personalized recommendations in seconds" },
    { icon: Shield, title: "Data Privacy", description: "Your information is always secure and protected" },
    { icon: TrendingUp, title: "Track Progress", description: "Monitor your journey with detailed analytics" },
  ];

  return (
    <Layout>
      {/* Hero Section */}
      <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden">
        {/* Background Elements */}
        <div className="absolute inset-0 bg-mesh opacity-60" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-accent/5 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-purple-500/5 rounded-full blur-3xl animate-float" style={{ animationDelay: '-3s' }} />
        
        <div className="container relative px-4 sm:px-6 py-20 sm:py-24">
          <motion.div
            initial="initial"
            animate="animate"
            variants={staggerContainer}
            className="max-w-4xl mx-auto text-center"
          >
            {/* Badge */}
            <motion.div variants={fadeInUp} className="mb-6 sm:mb-8">
              <div className={cn(
                "inline-flex items-center gap-2 px-4 py-2",
                "rounded-full border border-border/50",
                "bg-background/50 backdrop-blur-sm",
                "text-sm font-medium text-muted-foreground"
              )}>
                <Sparkles className="w-4 h-4 text-accent" />
                <span>AI-Powered University Guidance</span>
              </div>
            </motion.div>

            {/* Heading */}
            <motion.h1 
              variants={fadeInUp}
              className={cn(
                "text-4xl sm:text-5xl md:text-6xl lg:text-7xl",
                "font-bold tracking-tight",
                "mb-6 sm:mb-8",
                "leading-[1.1]"
              )}
            >
              {t("home.heroTitle")}
              <br />
              <span className="text-gradient">{t("home.heroHighlight")}</span>
            </motion.h1>

            {/* Subtitle */}
            <motion.p 
              variants={fadeInUp}
              className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 sm:mb-12 leading-relaxed"
            >
              {t("home.heroSubtitle")}
            </motion.p>

            {/* CTAs */}
            <motion.div 
              variants={fadeInUp}
              className="flex flex-col sm:flex-row gap-4 justify-center"
            >
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Button 
                    size="lg" 
                    className={cn(
                      "h-14 px-8 text-base font-medium",
                      "bg-foreground text-background",
                      "hover:bg-foreground/90",
                      "shadow-xl shadow-foreground/10",
                      "rounded-2xl",
                      "group"
                    )}
                  >
                    {t("home.getStarted")}
                    <ArrowRight className="w-5 h-5 ml-2 transition-transform group-hover:translate-x-1" />
                  </Button>
                </motion.div>
              </Link>
              <Link to="/explore/universities">
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Button 
                    size="lg" 
                    variant="outline"
                    className={cn(
                      "h-14 px-8 text-base font-medium",
                      "border-border/50 bg-background/50 backdrop-blur-sm",
                      "hover:bg-secondary hover:border-border",
                      "rounded-2xl"
                    )}
                  >
                    Explore Universities
                  </Button>
                </motion.div>
              </Link>
            </motion.div>

            {/* Trust Indicators */}
            <motion.div 
              variants={fadeInUp}
              className="mt-16 sm:mt-20"
            >
              <p className="text-sm text-muted-foreground mb-6">Trusted by students worldwide</p>
              <div className="flex flex-wrap justify-center gap-8 sm:gap-12">
                {stats.map((stat, i) => (
                  <motion.div
                    key={stat.label}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 + i * 0.1, duration: 0.5 }}
                    className="text-center"
                  >
                    <div className="text-2xl sm:text-3xl font-bold mb-1">{stat.value}</div>
                    <div className="text-sm text-muted-foreground">{stat.label}</div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="section-padding border-t border-border/50 bg-secondary/30">
        <div className="container px-4 sm:px-6">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerContainer}
            className="max-w-6xl mx-auto"
          >
            {/* Section Header */}
            <motion.div variants={fadeInUp} className="text-center mb-16 sm:mb-20">
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-4">
                Everything you need to
                <span className="text-gradient"> succeed</span>
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Comprehensive tools designed to guide you through every step of your university journey.
              </p>
            </motion.div>

            {/* Feature Cards */}
            <div className="grid md:grid-cols-3 gap-6 sm:gap-8">
              {features.map((feature, i) => (
                <motion.div
                  key={feature.title}
                  variants={fadeInUp}
                  whileHover={{ y: -8 }}
                  transition={{ type: "spring", stiffness: 300 }}
                  className={cn(
                    "group relative p-8 sm:p-10",
                    "bg-card rounded-3xl",
                    "border border-border/50",
                    "shadow-sm hover:shadow-xl",
                    "transition-shadow duration-500"
                  )}
                >
                  {/* Icon */}
                  <div className={cn(
                    "w-14 h-14 rounded-2xl mb-6",
                    "bg-gradient-to-br",
                    feature.gradient,
                    "flex items-center justify-center",
                    "shadow-lg",
                    "transition-transform duration-300 group-hover:scale-110"
                  )}>
                    <feature.icon className="w-7 h-7 text-white" />
                  </div>

                  {/* Content */}
                  <h3 className="text-xl font-semibold mb-3">{feature.title}</h3>
                  <p className="text-muted-foreground leading-relaxed">{feature.description}</p>

                  {/* Arrow */}
                  <div className="mt-6 flex items-center text-sm font-medium text-muted-foreground group-hover:text-foreground transition-colors">
                    <span>Learn more</span>
                    <ChevronRight className="w-4 h-4 ml-1 transition-transform group-hover:translate-x-1" />
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="section-padding">
        <div className="container px-4 sm:px-6">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerContainer}
            className="max-w-6xl mx-auto"
          >
            <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
              {/* Left Content */}
              <motion.div variants={fadeInUp}>
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-accent/10 text-accent text-sm font-medium mb-6">
                  <Brain className="w-4 h-4" />
                  Why EduPath
                </div>
                <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-6 leading-tight">
                  Built for ambitious
                  <br />
                  <span className="text-gradient">students like you</span>
                </h2>
                <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
                  We've helped thousands of students find their perfect university match. 
                  Our AI-powered platform makes the complex journey simple.
                </p>
                <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                  <Button 
                    size="lg" 
                    className={cn(
                      "h-12 px-6",
                      "bg-foreground text-background hover:bg-foreground/90",
                      "rounded-xl"
                    )}
                  >
                    Start Your Journey
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </motion.div>

              {/* Right - Benefit Cards */}
              <div className="space-y-4">
                {benefits.map((benefit, i) => (
                  <motion.div
                    key={benefit.title}
                    variants={fadeInUp}
                    className={cn(
                      "flex items-start gap-4 p-6",
                      "bg-secondary/50 rounded-2xl",
                      "border border-border/30",
                      "hover:bg-secondary transition-colors duration-300"
                    )}
                  >
                    <div className="w-12 h-12 rounded-xl bg-background flex items-center justify-center shrink-0 shadow-sm">
                      <benefit.icon className="w-6 h-6 text-accent" />
                    </div>
                    <div>
                      <h3 className="font-semibold mb-1">{benefit.title}</h3>
                      <p className="text-muted-foreground text-sm">{benefit.description}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="section-padding border-t border-border/50 bg-mesh">
        <div className="container px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="max-w-3xl mx-auto text-center"
          >
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-accent to-purple-500 flex items-center justify-center mx-auto mb-8 shadow-lg shadow-accent/20">
              <GraduationCap className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-6">
              Ready to find your
              <span className="text-gradient"> dream university?</span>
            </h2>
            <p className="text-lg text-muted-foreground mb-10 max-w-xl mx-auto">
              Join thousands of students who are already on their path to success with EduPath.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <Button 
                  size="lg" 
                  className={cn(
                    "h-14 px-8 text-base font-medium",
                    "bg-foreground text-background hover:bg-foreground/90",
                    "shadow-xl shadow-foreground/10",
                    "rounded-2xl"
                  )}
                >
                  Get Started Free
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </Link>
              <Link to="/pricing">
                <Button 
                  size="lg" 
                  variant="outline"
                  className={cn(
                    "h-14 px-8 text-base font-medium",
                    "border-border/50",
                    "rounded-2xl"
                  )}
                >
                  View Pricing
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </Layout>
  );
}