import { useState, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useUniversities } from "@/hooks/useUniversities";
import { useProfile } from "@/hooks/useProfile";
import { useSubscription } from "@/hooks/useSubscription";
import { useAuth } from "@/lib/auth";
import { matchAllUniversities, UniversityMatch, MatchCategory } from "@/lib/universityMatch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Target, Shield, Rocket, ArrowLeft, User, Sparkles, 
  MapPin, Crown, ExternalLink, ChevronDown, ChevronUp,
  AlertCircle, CheckCircle, XCircle, Minus
} from "lucide-react";
import { LogoLoader } from "@/components/LoadingSpinner";
import { cn } from "@/lib/utils";

const CATEGORY_CONFIG: Record<MatchCategory, {
  label: string;
  labelUz: string;
  icon: typeof Shield;
  color: string;
  bgColor: string;
  borderColor: string;
  description: string;
}> = {
  safety: {
    label: "Safety",
    labelUz: "Xavfsiz",
    icon: Shield,
    color: "text-green-600 dark:text-green-400",
    bgColor: "bg-green-50 dark:bg-green-950/30",
    borderColor: "border-green-500",
    description: "Sizning ko'rsatkichlaringiz talablardan yuqori",
  },
  target: {
    label: "Target",
    labelUz: "Maqsadli",
    icon: Target,
    color: "text-orange-600 dark:text-orange-400",
    bgColor: "bg-orange-50 dark:bg-orange-950/30",
    borderColor: "border-orange-500",
    description: "Sizning imkoniyatingiz yaxshi, lekin raqobat bor",
  },
  reach: {
    label: "Reach",
    labelUz: "Qiyin",
    icon: Rocket,
    color: "text-red-600 dark:text-red-400",
    bgColor: "bg-red-50 dark:bg-red-950/30",
    borderColor: "border-red-500",
    description: "Juda raqobatbardosh, lekin imkonsiz emas",
  },
};

function ScoreIndicator({ match: m }: { match: "above" | "meets" | "below" | "no_data" }) {
  if (m === "no_data") return <Minus className="h-3.5 w-3.5 text-muted-foreground" />;
  if (m === "above") return <CheckCircle className="h-3.5 w-3.5 text-green-500" />;
  if (m === "meets") return <AlertCircle className="h-3.5 w-3.5 text-orange-500" />;
  return <XCircle className="h-3.5 w-3.5 text-red-500" />;
}

function MatchCard({ match, index, onGetRoadmap, isPremium }: { 
  match: UniversityMatch; 
  index: number;
  onGetRoadmap: (name: string) => void;
  isPremium: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const uni = match.university;
  const config = CATEGORY_CONFIG[match.category];

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.04, 0.4), duration: 0.3 }}
    >
      <Card className={cn(
        "border-2 transition-all hover:shadow-brutal-sm",
        config.borderColor
      )}>
        <CardHeader className="p-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <CardTitle className="text-sm sm:text-base font-black uppercase tracking-tight leading-snug line-clamp-2">
                {uni.name}
              </CardTitle>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1">
                <MapPin className="h-3 w-3 shrink-0" />
                <span className="truncate">{uni.city}, {uni.country}</span>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1 shrink-0">
              {uni.ranking && (
                <Badge className="bg-foreground text-background font-black text-xs">
                  #{uni.ranking}
                </Badge>
              )}
              {match.details.countryMatch && (
                <Badge variant="outline" className="text-[10px] border-blue-500 text-blue-600">
                  🎯 Target
                </Badge>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-4 pt-0 space-y-3">
          {/* Match Score Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wide">
                Mos kelish: {match.matchScore}%
              </span>
              <span className={cn("font-black uppercase", config.color)}>
                {config.labelUz}
              </span>
            </div>
            <Progress value={match.matchScore} className="h-2.5" />
          </div>

          {/* Quick Stats */}
          <div className="flex items-center gap-3 text-xs">
            <div className="flex items-center gap-1">
              <ScoreIndicator match={match.details.satMatch} />
              <span className="text-muted-foreground">SAT</span>
            </div>
            <div className="flex items-center gap-1">
              <ScoreIndicator match={match.details.ieltsMatch} />
              <span className="text-muted-foreground">IELTS</span>
            </div>
            {uni.acceptance_rate && (
              <span className="text-muted-foreground ml-auto">
                Qabul: {uni.acceptance_rate}%
              </span>
            )}
          </div>

          {/* Expandable details */}
          <Button
            variant="ghost"
            size="sm"
            className="w-full h-7 text-xs text-muted-foreground"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? <ChevronUp className="h-3 w-3 mr-1" /> : <ChevronDown className="h-3 w-3 mr-1" />}
            {expanded ? "Yopish" : "Batafsil"}
          </Button>

          <AnimatePresence>
            {expanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="space-y-3 pt-2 border-t border-foreground/10">
                  {/* Detail stats */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {uni.sat_min && (
                      <div className="bg-secondary p-2 border border-foreground/10">
                        <p className="text-muted-foreground">SAT Min</p>
                        <p className="font-black text-sm">{uni.sat_min}+</p>
                      </div>
                    )}
                    {uni.ielts_min && (
                      <div className="bg-secondary p-2 border border-foreground/10">
                        <p className="text-muted-foreground">IELTS Min</p>
                        <p className="font-black text-sm">{uni.ielts_min}+</p>
                      </div>
                    )}
                    {uni.tuition_usd && (
                      <div className="bg-secondary p-2 border border-foreground/10">
                        <p className="text-muted-foreground">To'lov/yil</p>
                        <p className="font-black text-sm">${(uni.tuition_usd / 1000).toFixed(0)}K</p>
                      </div>
                    )}
                    {uni.acceptance_rate && (
                      <div className="bg-secondary p-2 border border-foreground/10">
                        <p className="text-muted-foreground">Qabul %</p>
                        <p className="font-black text-sm">{uni.acceptance_rate}%</p>
                      </div>
                    )}
                  </div>

                  {/* Fields */}
                  {uni.popular_fields && uni.popular_fields.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {uni.popular_fields.slice(0, 4).map((f) => (
                        <Badge key={f} variant="secondary" className="text-[10px]">{f}</Badge>
                      ))}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex gap-2">
                    {isPremium ? (
                      <Button
                        size="sm"
                        className="flex-1 text-xs h-8"
                        onClick={() => onGetRoadmap(uni.name)}
                      >
                        <Sparkles className="h-3 w-3 mr-1" />
                        Roadmap
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 text-xs h-8 border-yellow-brand text-yellow-brand"
                        asChild
                      >
                        <Link to="/pricing">
                          <Crown className="h-3 w-3 mr-1" />
                          Roadmap
                        </Link>
                      </Button>
                    )}
                    {uni.website && (
                      <Button variant="ghost" size="sm" className="text-xs h-8" asChild>
                        <a href={uni.website} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </Button>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function CategorySection({ 
  category, 
  matches, 
  onGetRoadmap, 
  isPremium 
}: { 
  category: MatchCategory; 
  matches: UniversityMatch[];
  onGetRoadmap: (name: string) => void;
  isPremium: boolean;
}) {
  const config = CATEGORY_CONFIG[category];
  const Icon = config.icon;
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? matches : matches.slice(0, 6);

  if (matches.length === 0) return null;

  return (
    <div className="space-y-4">
      <div className={cn("p-4 border-2 flex items-center gap-3", config.borderColor, config.bgColor)}>
        <div className={cn("w-10 h-10 flex items-center justify-center border-2", config.borderColor)}>
          <Icon className={cn("h-5 w-5", config.color)} />
        </div>
        <div className="flex-1">
          <h2 className="font-black uppercase tracking-tight text-base sm:text-lg">
            {config.labelUz} ({config.label}) — {matches.length}
          </h2>
          <p className="text-xs text-muted-foreground">{config.description}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {visible.map((match, i) => (
          <MatchCard
            key={match.university.id}
            match={match}
            index={i}
            onGetRoadmap={onGetRoadmap}
            isPremium={isPremium}
          />
        ))}
      </div>

      {matches.length > 6 && (
        <Button
          variant="outline"
          size="sm"
          className="w-full border-2 font-bold uppercase text-xs"
          onClick={() => setShowAll(!showAll)}
        >
          {showAll ? "Kamroq ko'rsatish" : `Yana ${matches.length - 6} ta ko'rish`}
        </Button>
      )}
    </div>
  );
}

export default function SmartMatchPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { profile, isLoading: profileLoading } = useProfile();
  const { data: universities, isLoading: uniLoading } = useUniversities();
  const { isPremium } = useSubscription();

  const hasProfile = profile && (profile.sat_score || profile.ielts_score || profile.toefl_score);

  const results = useMemo(() => {
    if (!universities || !profile || !hasProfile) return null;
    return matchAllUniversities(universities, profile);
  }, [universities, profile, hasProfile]);

  const handleGetRoadmap = (universityName: string) => {
    if (!isPremium) {
      navigate("/pricing");
      return;
    }
    const systemPrompt = `Give me a clear and realistic roadmap to get accepted into ${universityName} based on my profile information. Include specific steps, timeline, and actionable advice.`;
    navigate("/advisor", { state: { initialPrompt: systemPrompt, displayMessage: `Roadmap for ${universityName}`, universityName } });
  };

  if (!user) {
    return (
      <SidebarLayout>
        <div className="p-6 text-center py-20">
          <Target className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h2 className="text-2xl font-black uppercase tracking-tight mb-2">Smart Match</h2>
          <p className="text-muted-foreground mb-6">Tizimga kiring va profilingizni to'ldiring</p>
          <Button asChild className="bg-foreground text-background font-bold uppercase">
            <Link to="/auth">Kirish</Link>
          </Button>
        </div>
      </SidebarLayout>
    );
  }

  if (profileLoading || uniLoading) {
    return <SidebarLayout><LogoLoader /></SidebarLayout>;
  }

  // No scores in profile
  if (!hasProfile) {
    return (
      <SidebarLayout>
        <div className="max-w-lg mx-auto p-6 text-center py-20">
          <div className="w-16 h-16 bg-yellow-brand/10 border-2 border-yellow-brand mx-auto mb-6 flex items-center justify-center">
            <User className="h-8 w-8 text-yellow-brand" />
          </div>
          <h2 className="text-2xl font-black uppercase tracking-tight mb-3">
            Profilingizni to'ldiring
          </h2>
          <p className="text-muted-foreground mb-2 text-sm">
            Smart Match tizimi sizning SAT, IELTS yoki TOEFL ballaringiz asosida universitetlarni tahlil qiladi.
          </p>
          <p className="text-muted-foreground mb-6 text-sm">
            Profilingizga kamida bitta test natijasini kiriting.
          </p>
          <Button 
            onClick={() => navigate("/profile")}
            className="bg-foreground text-background font-bold uppercase border-2 border-foreground shadow-brutal-sm"
          >
            <User className="h-4 w-4 mr-2" />
            Profilga o'tish
          </Button>
        </div>
      </SidebarLayout>
    );
  }

  const totalMatched = (results?.safety.length || 0) + (results?.target.length || 0) + (results?.reach.length || 0);

  return (
    <SidebarLayout>
      <div className="min-h-screen">
        {/* Header */}
        <div className="border-b-2 border-foreground bg-gradient-to-r from-green-600 via-orange-500 to-red-500 text-white">
          <div className="p-4 sm:p-6 lg:p-10 max-w-7xl mx-auto">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-white/80 hover:text-white hover:bg-white/10 mb-3 -ml-2"
                onClick={() => navigate("/explore")}
              >
                <ArrowLeft className="h-4 w-4 mr-1" />
                Ortga
              </Button>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 sm:w-14 sm:h-14 bg-white flex items-center justify-center shrink-0">
                  <Target className="h-6 w-6 sm:h-7 sm:w-7 text-orange-500" />
                </div>
              </div>
              <h1 className="text-2xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight mb-2">
                Smart Match
              </h1>
              <p className="text-white/80 max-w-xl text-sm sm:text-base">
                Sizning profilingiz asosida {totalMatched} ta universitetni Safety / Target / Reach toifalarga ajratdik
              </p>

              {/* Profile summary */}
              <div className="flex flex-wrap gap-2 mt-4">
                {profile?.sat_score && (
                  <Badge className="bg-white/20 text-white border-white/30 font-bold">
                    SAT: {profile.sat_score}
                  </Badge>
                )}
                {profile?.ielts_score && (
                  <Badge className="bg-white/20 text-white border-white/30 font-bold">
                    IELTS: {profile.ielts_score}
                  </Badge>
                )}
                {profile?.toefl_score && (
                  <Badge className="bg-white/20 text-white border-white/30 font-bold">
                    TOEFL: {profile.toefl_score}
                  </Badge>
                )}
                {profile?.target_countries?.map((c) => (
                  <Badge key={c} className="bg-white/20 text-white border-white/30">
                    🎯 {c}
                  </Badge>
                ))}
              </div>
            </motion.div>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="border-b-2 border-foreground bg-secondary">
          <div className="p-3 sm:p-4 lg:p-6 max-w-7xl mx-auto">
            <div className="grid grid-cols-3 gap-2 sm:gap-4">
              {(["safety", "target", "reach"] as MatchCategory[]).map((cat) => {
                const config = CATEGORY_CONFIG[cat];
                const Icon = config.icon;
                const count = results?.[cat].length || 0;
                return (
                  <motion.div
                    key={cat}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: cat === "safety" ? 0.1 : cat === "target" ? 0.2 : 0.3 }}
                    className={cn(
                      "p-3 sm:p-4 border-2 text-center",
                      config.borderColor, config.bgColor
                    )}
                  >
                    <Icon className={cn("h-5 w-5 sm:h-6 sm:w-6 mx-auto mb-1", config.color)} />
                    <p className="text-xl sm:text-3xl font-black">{count}</p>
                    <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wide text-muted-foreground">
                      {config.labelUz}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Results */}
        <div className="p-3 sm:p-4 lg:p-6 xl:p-10 max-w-7xl mx-auto space-y-8">
          {results && (
            <>
              <CategorySection category="safety" matches={results.safety} onGetRoadmap={handleGetRoadmap} isPremium={isPremium} />
              <CategorySection category="target" matches={results.target} onGetRoadmap={handleGetRoadmap} isPremium={isPremium} />
              <CategorySection category="reach" matches={results.reach} onGetRoadmap={handleGetRoadmap} isPremium={isPremium} />
            </>
          )}
        </div>
      </div>
    </SidebarLayout>
  );
}
