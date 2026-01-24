import { useTranslation } from "react-i18next";
import { Layout } from "@/components/Layout";
import { useProfile } from "@/hooks/useProfile";
import { useUniversities } from "@/hooks/useUniversities";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Brain, GraduationCap, Target, User } from "lucide-react";
import { motion } from "framer-motion";

export default function Dashboard() {
  const { t } = useTranslation();
  const { profile, isLoading } = useProfile();
  const { data: universities } = useUniversities();

  if (isLoading) {
    return <Layout><div className="flex items-center justify-center min-h-[60vh]">{t("common.loading")}</div></Layout>;
  }

  const completionItems = [
    { label: t("profile.country"), done: !!profile?.country },
    { label: t("profile.fieldOfStudy"), done: !!profile?.field_of_study },
    { label: t("profile.targetCountries"), done: (profile?.target_countries?.length || 0) > 0 },
    { label: t("profile.testScores"), done: !!profile?.sat_score || !!profile?.ielts_score },
  ];
  const completion = completionItems.filter(i => i.done).length / completionItems.length * 100;

  return (
    <Layout>
      <div className="container py-12 px-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-bold mb-2">
            {t("dashboard.welcome")}{profile?.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}
          </h1>
          <p className="text-muted-foreground mb-8">{t("dashboard.subtitle")}</p>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <User className="w-4 h-4" /> {t("nav.profile")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{Math.round(completion)}%</div>
                <p className="text-xs text-muted-foreground">{t("dashboard.complete")}</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <GraduationCap className="w-4 h-4" /> {t("nav.universities")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{universities?.length || 0}</div>
                <p className="text-xs text-muted-foreground">{t("dashboard.available")}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Target className="w-4 h-4" /> {t("dashboard.target")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{profile?.target_countries?.length || 0}</div>
                <p className="text-xs text-muted-foreground">{t("dashboard.countries")}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Brain className="w-4 h-4" /> {t("nav.advisor")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Link to="/advisor">
                  <Button size="sm" className="w-full">{t("dashboard.startChat")}</Button>
                </Link>
              </CardContent>
            </Card>
          </div>

          {completion < 100 && (
            <Card className="mb-8">
              <CardContent className="pt-6">
                <p className="mb-4">{t("dashboard.completeProfile")}</p>
                <Link to="/profile"><Button>{t("profile.completeProfile")}</Button></Link>
              </CardContent>
            </Card>
          )}
        </motion.div>
      </div>
    </Layout>
  );
}