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
      <section className="min-h-[85vh] sm:min-h-[90vh] flex items-center justify-center px-4 py-8 sm:py-0">
        <div className="container max-w-4xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-secondary text-xs sm:text-sm mb-4 sm:mb-6">
              <Brain className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-accent" />
              {t("home.aiPowered")}
            </div>
            
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-4 sm:mb-6 leading-tight">
              {t("home.heroTitle")}
              <span className="text-gradient"> {t("home.heroHighlight")}</span>
            </h1>
            
            <p className="text-base sm:text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-6 sm:mb-8 px-2 leading-relaxed">
              {t("home.heroSubtitle")}
            </p>

            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center px-4 sm:px-0">
              <Link to={user ? "/dashboard" : "/auth?mode=signup"} className="w-full sm:w-auto">
                <Button size="lg" className="w-full sm:w-auto shadow-accent min-h-[48px] text-base">
                  {t("home.getStarted")}
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <Link to="/universities" className="w-full sm:w-auto">
                <Button size="lg" variant="outline" className="w-full sm:w-auto min-h-[48px] text-base">
                  {t("home.exploreUniversities")}
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="py-12 sm:py-16 md:py-20 border-t border-border">
        <div className="container px-4">
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6 md:gap-8">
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
                className="p-5 sm:p-6 rounded-xl border border-border bg-card"
              >
                <item.icon className="w-8 h-8 sm:w-10 sm:h-10 text-accent mb-3 sm:mb-4" />
                <h3 className="text-base sm:text-lg font-semibold mb-2">{t(item.titleKey)}</h3>
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">{t(item.descKey)}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </Layout>
  );
}