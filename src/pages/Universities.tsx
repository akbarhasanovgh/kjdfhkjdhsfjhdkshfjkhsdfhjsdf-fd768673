import { Layout } from "@/components/Layout";
import { useUniversities } from "@/hooks/useUniversities";
import { useSubscription } from "@/hooks/useSubscription";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

import { useNavigate } from "react-router-dom";
import { Layout, Lock, Robot } from "@phosphor-icons/react";

export default function Universities() {
  const { data: universities, isLoading } = useUniversities();
  const { tier } = useSubscription();
  const navigate = useNavigate();
  const isFree = tier === "free";

  const handleGetRoadmap = (universityName: string) => {
    if (isFree) {
      navigate("/pricing");
      return;
    }
    const systemPrompt = `${universityName} universitetiga qabul qilinish uchun aniq va real yo'l xaritasini ber. Mening profil ma'lumotlarimga asoslanib, aniq qadamlar, vaqt jadvali va amaliy maslahatlarni o'z ichiga olsin.`;
    const displayMessage = `${universityName} uchun shaxsiy yo'l xaritasi`;
    navigate("/advisor", { state: { initialPrompt: systemPrompt, displayMessage, universityName } });
  };

  return (
    <Layout>
      <div className="container py-12 px-4">
        <h1 className="text-3xl font-bold mb-2">Universities</h1>
        <p className="text-muted-foreground mb-8">Explore top universities worldwide</p>

        {isLoading ? (
          <div className="text-center py-12">Loading...</div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {universities?.map((uni, i) => (
              <motion.div key={uni.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <Card className="h-full hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-lg">{uni.name}</CardTitle>
                      {uni.ranking && <Badge variant="secondary">#{uni.ranking}</Badge>}
                    </div>
                    <p className="text-sm text-muted-foreground">{uni.city}, {uni.country}</p>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex flex-wrap gap-1">
                      {uni.popular_fields?.slice(0, 3).map(f => (
                        <Badge key={f} variant="outline" className="text-xs">{f}</Badge>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      {uni.sat_min && <div><span className="text-muted-foreground">SAT:</span> {uni.sat_min}+</div>}
                      {uni.ielts_min && <div><span className="text-muted-foreground">IELTS:</span> {uni.ielts_min}+</div>}
                      {uni.acceptance_rate && <div><span className="text-muted-foreground">Accept:</span> {uni.acceptance_rate}%</div>}
                      {uni.tuition_usd && <div><span className="text-muted-foreground">Tuition:</span> ${uni.tuition_usd.toLocaleString()}</div>}
                    </div>
                    <Button 
                      onClick={() => handleGetRoadmap(uni.name)} 
                      variant="outline" 
                      size="sm" 
                      className="w-full mt-3 gap-2"
                    >
                      {isFree ? <Lock className="h-4 w-4" /> : <Robot className="h-4 w-4" />}
                      ROADMAP OLISH
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}