import { Layout } from "@/components/Layout";
import { useProfile } from "@/hooks/useProfile";
import { useUniversities } from "@/hooks/useUniversities";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Brain, GraduationCap, Target, User } from "lucide-react";
import { motion } from "framer-motion";

export default function Dashboard() {
  const { profile, isLoading } = useProfile();
  const { data: universities } = useUniversities();

  if (isLoading) {
    return <Layout><div className="flex items-center justify-center min-h-[60vh]">Loading...</div></Layout>;
  }

  const completionItems = [
    { label: "Country", done: !!profile?.country },
    { label: "Field of Study", done: !!profile?.field_of_study },
    { label: "Target Countries", done: (profile?.target_countries?.length || 0) > 0 },
    { label: "Test Scores", done: !!profile?.sat_score || !!profile?.ielts_score },
  ];
  const completion = completionItems.filter(i => i.done).length / completionItems.length * 100;

  return (
    <Layout>
      <div className="container py-12 px-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-bold mb-2">
            Welcome{profile?.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}
          </h1>
          <p className="text-muted-foreground mb-8">Your university application journey starts here.</p>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <User className="w-4 h-4" /> Profile
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{Math.round(completion)}%</div>
                <p className="text-xs text-muted-foreground">Complete</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <GraduationCap className="w-4 h-4" /> Universities
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{universities?.length || 0}</div>
                <p className="text-xs text-muted-foreground">Available</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Target className="w-4 h-4" /> Target
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{profile?.target_countries?.length || 0}</div>
                <p className="text-xs text-muted-foreground">Countries</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Brain className="w-4 h-4" /> AI Advisor
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Link to="/advisor">
                  <Button size="sm" className="w-full">Start Chat</Button>
                </Link>
              </CardContent>
            </Card>
          </div>

          {completion < 100 && (
            <Card className="mb-8">
              <CardContent className="pt-6">
                <p className="mb-4">Complete your profile to get personalized recommendations:</p>
                <Link to="/profile"><Button>Complete Profile</Button></Link>
              </CardContent>
            </Card>
          )}
        </motion.div>
      </div>
    </Layout>
  );
}