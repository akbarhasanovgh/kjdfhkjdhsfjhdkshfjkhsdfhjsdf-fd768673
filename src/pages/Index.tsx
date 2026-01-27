import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Layout } from "@/components/Layout";
import { useAuth } from "@/lib/auth";
import { ArrowRight, Brain, GraduationCap, Target, Users } from "lucide-react";

export default function Index() {
  const { t } = useTranslation();
  const { user } = useAuth();

  return (
    <Layout>
      <section className="min-h-[80vh] sm:min-h-[85vh] flex items-center justify-center px-3 sm:px-4 py-6 sm:py-8">
        <div className="container max-w-4xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-1 sm:py-2 rounded-full bg-secondary text-[11px] sm:text-sm mb-3 sm:mb-6">
              <Brain className="w-3 h-3 sm:w-4 sm:h-4 text-accent" />
              {t("home.aiPowered")}
            </div>
            
            <h1 className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-3 sm:mb-6 leading-tight px-2">
              {t("home.heroTitle")}
              <span className="text-gradient"> {t("home.heroHighlight")}</span>
            </h1>
            
            <p className="text-sm sm:text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-5 sm:mb-8 px-3 leading-relaxed">
              {t("home.heroSubtitle")}
            </p>

            <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-4 justify-center px-4 sm:px-0">
              <Link to={user ? "/dashboard" : "/auth?mode=signup"} className="w-full sm:w-auto">
                <Button size="lg" className="w-full sm:w-auto shadow-accent min-h-[44px] sm:min-h-[48px] text-sm sm:text-base">
                  {t("home.getStarted")}
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <Link to="/pricing" className="w-full sm:w-auto">
                <Button size="lg" variant="outline" className="w-full sm:w-auto min-h-[44px] sm:min-h-[48px] text-sm sm:text-base">
                  View Pricing
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="py-10 sm:py-16 md:py-20 border-t border-border">
        <div className="container px-3 sm:px-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-6 md:gap-8">
            {[
              { icon: Target, titleKey: "home.featureMatching", descKey: "home.featureMatchingDesc" },
              { icon: GraduationCap, titleKey: "home.featureTestPrep", descKey: "home.featureTestPrepDesc" },
              { icon: Users, titleKey: "home.featureExtracurriculars", descKey: "home.featureExtracurricularsDesc" },
            ].map((item, i) => (
              <motion.div
                key={item.titleKey}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="p-4 sm:p-6 rounded-xl border border-border bg-card"
              >
                <item.icon className="w-7 h-7 sm:w-10 sm:h-10 text-accent mb-2.5 sm:mb-4" />
                <h3 className="text-sm sm:text-lg font-semibold mb-1.5 sm:mb-2">{t(item.titleKey)}</h3>
                <p className="text-xs sm:text-base text-muted-foreground leading-relaxed">{t(item.descKey)}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </Layout>
  );
}