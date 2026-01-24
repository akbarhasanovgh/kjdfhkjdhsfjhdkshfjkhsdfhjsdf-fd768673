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
      <section className="min-h-[90vh] flex items-center justify-center px-4">
        <div className="container max-w-4xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary text-sm mb-6">
              <Brain className="w-4 h-4 text-accent" />
              {t("home.aiPowered")}
            </div>
            
            <h1 className="text-5xl md:text-6xl font-bold tracking-tight mb-6">
              {t("home.heroTitle")}
              <span className="text-gradient"> {t("home.heroHighlight")}</span>
            </h1>
            
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
              {t("home.heroSubtitle")}
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to={user ? "/dashboard" : "/auth?mode=signup"}>
                <Button size="lg" className="shadow-accent">
                  {t("home.getStarted")}
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <Link to="/universities">
                <Button size="lg" variant="outline">
                  {t("home.exploreUniversities")}
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="py-20 border-t border-border">
        <div className="container px-4">
          <div className="grid md:grid-cols-3 gap-8">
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
                className="p-6 rounded-xl border border-border bg-card"
              >
                <item.icon className="w-10 h-10 text-accent mb-4" />
                <h3 className="text-lg font-semibold mb-2">{t(item.titleKey)}</h3>
                <p className="text-muted-foreground">{t(item.descKey)}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </Layout>
  );
}