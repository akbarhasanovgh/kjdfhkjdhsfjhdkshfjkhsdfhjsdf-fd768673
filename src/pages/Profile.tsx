import { Layout } from "@/components/Layout";
import { useProfile } from "@/hooks/useProfile";
import { useUserBadges } from "@/hooks/useBadges";
import { useLearningProgressStats } from "@/hooks/useLearningProgress";
import { useSubscription } from "@/hooks/useSubscription";
import { useAutoAwardBadges } from "@/hooks/useAutoAwardBadges";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useState, useEffect } from "react";
import { 
  Loader2, Check, Award, User, MapPin, GraduationCap, Target, FileText, Save,
  Crown, Sparkles, Code, MessageSquare, NotebookPen, TrendingUp, Zap,
  PlayCircle, Clock, BookOpen, ArrowRight
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { motion } from "framer-motion";
import * as Icons from "lucide-react";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import { usePT } from "@/hooks/usePlatformTexts";
import { ReadinessScore } from "@/components/dashboard/ReadinessScore";
import { AchievementsBoard } from "@/components/dashboard/AchievementsBoard";
import { Link } from "react-router-dom";

const ALL_COUNTRIES = [
  "Afghanistan", "Albania", "Algeria", "Andorra", "Angola", "Antigua and Barbuda", "Argentina", "Armenia", "Australia", "Austria",
  "Azerbaijan", "Bahamas", "Bahrain", "Bangladesh", "Barbados", "Belarus", "Belgium", "Belize", "Benin", "Bhutan",
  "Bolivia", "Bosnia and Herzegovina", "Botswana", "Brazil", "Brunei", "Bulgaria", "Burkina Faso", "Burundi", "Cambodia", "Cameroon",
  "Canada", "Cape Verde", "Central African Republic", "Chad", "Chile", "China", "Colombia", "Comoros", "Congo", "Costa Rica",
  "Croatia", "Cuba", "Cyprus", "Czech Republic", "Denmark", "Djibouti", "Dominica", "Dominican Republic", "East Timor", "Ecuador",
  "Egypt", "El Salvador", "Equatorial Guinea", "Eritrea", "Estonia", "Eswatini", "Ethiopia", "Fiji", "Finland", "France",
  "Gabon", "Gambia", "Georgia", "Germany", "Ghana", "Greece", "Grenada", "Guatemala", "Guinea", "Guinea-Bissau",
  "Guyana", "Haiti", "Honduras", "Hungary", "Iceland", "India", "Indonesia", "Iran", "Iraq", "Ireland",
  "Israel", "Italy", "Ivory Coast", "Jamaica", "Japan", "Jordan", "Kazakhstan", "Kenya", "Kiribati", "Kosovo",
  "Kuwait", "Kyrgyzstan", "Laos", "Latvia", "Lebanon", "Lesotho", "Liberia", "Libya", "Liechtenstein", "Lithuania",
  "Luxembourg", "Madagascar", "Malawi", "Malaysia", "Maldives", "Mali", "Malta", "Marshall Islands", "Mauritania", "Mauritius",
  "Mexico", "Micronesia", "Moldova", "Monaco", "Mongolia", "Montenegro", "Morocco", "Mozambique", "Myanmar", "Namibia",
  "Nauru", "Nepal", "Netherlands", "New Zealand", "Nicaragua", "Niger", "Nigeria", "North Korea", "North Macedonia", "Norway",
  "Oman", "Pakistan", "Palau", "Palestine", "Panama", "Papua New Guinea", "Paraguay", "Peru", "Philippines", "Poland",
  "Portugal", "Qatar", "Romania", "Russia", "Rwanda", "Saint Kitts and Nevis", "Saint Lucia", "Saint Vincent", "Samoa", "San Marino",
  "Sao Tome and Principe", "Saudi Arabia", "Senegal", "Serbia", "Seychelles", "Sierra Leone", "Singapore", "Slovakia", "Slovenia", "Solomon Islands",
  "Somalia", "South Africa", "South Korea", "South Sudan", "Spain", "Sri Lanka", "Sudan", "Suriname", "Sweden", "Switzerland",
  "Syria", "Taiwan", "Tajikistan", "Tanzania", "Thailand", "Togo", "Tonga", "Trinidad and Tobago", "Tunisia", "Turkey",
  "Turkmenistan", "Tuvalu", "Uganda", "Ukraine", "United Arab Emirates", "United Kingdom", "United States", "Uruguay", "Uzbekistan", "Vanuatu",
  "Vatican City", "Venezuela", "Vietnam", "Yemen", "Zambia", "Zimbabwe"
];

const TARGET_COUNTRIES = [
  "United States", "United Kingdom", "Canada", "Germany", "Australia", "Netherlands", "Switzerland", "Singapore", 
  "France", "Japan", "South Korea", "Sweden", "Ireland", "New Zealand", "Denmark", "Austria", "Belgium", 
  "Norway", "Finland", "Italy", "Spain", "China", "Hong Kong", "United Arab Emirates", "Malaysia"
];

const ALL_MAJORS = [
  "Architecture", "Interior Design", "Landscape Architecture", "Urban Planning",
  "Animation", "Fashion Design", "Film & Media Production", "Fine Arts", "Graphic Design", "Music", "Photography", "Theater Arts",
  "Accounting", "Business Administration", "Entrepreneurship", "Finance", "Human Resources", "International Business", "Marketing", "Supply Chain Management",
  "Education", "Educational Technology", "Special Education",
  "Aerospace Engineering", "Artificial Intelligence", "Biomedical Engineering", "Chemical Engineering", "Civil Engineering", 
  "Computer Science", "Cybersecurity", "Data Science", "Electrical Engineering", "Mechanical Engineering",
  "Dentistry", "Nursing", "Pharmacy", "Pre-Medicine", "Psychology", "Public Health",
  "Communications", "English Literature", "History", "Journalism", "Languages", "Philosophy",
  "Criminal Justice", "Pre-Law", "Public Policy",
  "Astronomy", "Biology", "Chemistry", "Environmental Science", "Mathematics", "Neuroscience", "Physics",
  "Anthropology", "Economics", "International Relations", "Political Science", "Sociology",
  "Athletic Training", "Kinesiology", "Sports Management"
];

const GRADES = ["9th Grade", "10th Grade", "11th Grade", "12th Grade", "Gap Year", "University Transfer"];

export default function Profile() {
  const { t } = useTranslation();
  const pt = usePT("profile");
  const { user } = useAuth();
  const { profile, isLoading, updateProfile } = useProfile();
  const { data: userBadges } = useUserBadges();
  const { data: progressStats, isLoading: loadingProgress } = useLearningProgressStats();
  const { tier, getLimits } = useSubscription();
  const limits = getLimits();

  useAutoAwardBadges();

  const [formData, setFormData] = useState({
    country: "", grade: "", field_of_study: "", target_countries: [] as string[],
    sat_score: "", ielts_score: "", toefl_score: "", extracurriculars: "",
  });

  const getIcon = (iconName: string): LucideIcon => {
    const IconComponent = (Icons as unknown as Record<string, LucideIcon>)[iconName];
    return IconComponent || Award;
  };

  useEffect(() => {
    if (profile) {
      setFormData({
        country: profile.country || "",
        grade: profile.grade || "",
        field_of_study: profile.field_of_study || "",
        target_countries: profile.target_countries || [],
        sat_score: profile.sat_score?.toString() || "",
        ielts_score: profile.ielts_score?.toString() || "",
        toefl_score: profile.toefl_score?.toString() || "",
        extracurriculars: profile.extracurriculars?.join("\n") || "",
      });
    }
  }, [profile]);

  const handleSave = () => {
    const extracurricularsArray = formData.extracurriculars
      .split("\n")
      .map(line => line.trim())
      .filter(line => line.length > 0);
    
    updateProfile.mutate({
      country: formData.country || null,
      grade: formData.grade || null,
      field_of_study: formData.field_of_study || null,
      target_countries: formData.target_countries,
      sat_score: formData.sat_score ? parseInt(formData.sat_score) : null,
      ielts_score: formData.ielts_score ? parseFloat(formData.ielts_score) : null,
      toefl_score: formData.toefl_score ? parseInt(formData.toefl_score) : null,
      extracurriculars: extracurricularsArray.length > 0 ? extracurricularsArray : null,
      onboarding_completed: true,
    });
  };

  const toggleTargetCountry = (country: string) => {
    setFormData(p => ({
      ...p,
      target_countries: p.target_countries.includes(country)
        ? p.target_countries.filter(x => x !== country)
        : [...p.target_countries, country]
    }));
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="w-10 h-10 animate-spin" />
            <span className="text-muted-foreground text-sm uppercase tracking-wide font-bold">Yuklanmoqda...</span>
          </div>
        </div>
      </Layout>
    );
  }

  const completionItems = [
    { label: "Mamlakat", done: !!profile?.country },
    { label: "Qiziqish sohasi", done: !!profile?.field_of_study },
    { label: "Maqsadli mamlakatlar", done: (profile?.target_countries?.length || 0) > 0 },
    { label: "Test natijalari", done: !!profile?.sat_score || !!profile?.ielts_score },
  ];
  const completion = completionItems.filter(i => i.done).length / completionItems.length * 100;

  const formatHours = (minutes: number) => {
    if (minutes < 60) return `${minutes} daq`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours} soat ${mins} daq` : `${hours} soat`;
  };

  const getTierBadge = () => {
    if (tier === "elite") return (
      <Badge className="bg-coral text-white font-bold uppercase border-2 border-foreground">
        <Sparkles className="w-3 h-3 mr-1" /> Elite
      </Badge>
    );
    if (tier === "premium") return (
      <Badge className="bg-blue-brand text-white font-bold uppercase border-2 border-foreground">
        <Crown className="w-3 h-3 mr-1" /> Premium
      </Badge>
    );
    return (
      <Badge className="bg-secondary font-bold uppercase border-2 border-foreground">
        <Zap className="w-3 h-3 mr-1" /> Bepul
      </Badge>
    );
  };

  return (
    <Layout>
      <div className="min-h-screen">
        {/* Header */}
        <div className="bg-pink-brand border-b-4 border-foreground">
          <div className="container py-6 sm:py-8 md:py-12 px-3 sm:px-4 lg:px-6 max-w-5xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
            >
              <div className="flex items-start gap-3 sm:gap-4 md:gap-6">
                <div className="w-12 h-12 sm:w-16 sm:h-16 md:w-20 md:h-20 bg-foreground border-2 border-foreground flex items-center justify-center shrink-0">
                  <User className="h-6 w-6 sm:h-8 sm:w-8 md:h-10 md:w-10 text-pink-brand" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-1">
                    <h1 className="text-xl xs:text-2xl sm:text-3xl md:text-4xl font-black tracking-tight uppercase text-foreground truncate">
                      {profile?.full_name || "Profil"}
                    </h1>
                    {getTierBadge()}
                  </div>
                  <p className="text-foreground/70 font-medium text-sm sm:text-base">
                    {profile?.email || user?.email || ""}
                  </p>
                  {profile?.country && (
                    <p className="text-foreground/60 font-medium text-xs sm:text-sm mt-0.5">
                      <MapPin className="inline w-3 h-3 mr-1" />{profile.country}
                      {profile.grade && ` · ${profile.grade}`}
                    </p>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        <div className="container py-4 sm:py-6 lg:py-8 px-3 sm:px-4 lg:px-6 max-w-5xl mx-auto space-y-4 sm:space-y-6">
          
          {/* Readiness Score */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.3 }}>
            <ReadinessScore
              satScore={profile?.sat_score}
              ieltsScore={profile?.ielts_score}
              toeflScore={profile?.toefl_score}
              hasExtracurriculars={(profile?.extracurriculars?.length || 0) > 0}
              profileCompletion={completion}
            />
          </motion.div>

          {/* Stats Row: Subscription + Learning Progress */}
          <div className="grid lg:grid-cols-3 gap-4 sm:gap-6">
            {/* Subscription */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.3 }} className="lg:col-span-1">
              <Card className="h-full border-2 border-foreground hover:shadow-brutal transition-all duration-300">
                <div className="h-2 bg-coral" />
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-3 text-base font-black uppercase tracking-tight">
                    <div className={cn(
                      "w-8 h-8 flex items-center justify-center border-2 border-foreground",
                      tier === "elite" ? "bg-coral" : tier === "premium" ? "bg-blue-brand" : "bg-secondary"
                    )}>
                      <Crown className={cn("w-4 h-4", tier === "elite" || tier === "premium" ? "text-white" : "text-foreground")} />
                    </div>
                    Obuna
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-4">
                    {[
                      { icon: MessageSquare, label: "AI Ustoz", used: limits.ai_requests.used, max: limits.ai_requests.max, color: "bg-coral" },
                      { icon: NotebookPen, label: "Qaydlar", used: limits.notes_created.used, max: limits.notes_created.max, color: "bg-blue-brand" },
                      { icon: TrendingUp, label: "Faoliyat tahlili", used: limits.extracurricular_analysis.used, max: limits.extracurricular_analysis.max, color: "bg-yellow-brand" },
                    ].map((item) => (
                      <div key={item.label} className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <div className={cn("w-6 h-6 flex items-center justify-center border border-foreground", item.color)}>
                              <item.icon className="h-3 w-3 text-white" />
                            </div>
                            <span className="text-muted-foreground font-bold text-xs uppercase">{item.label}</span>
                          </div>
                          <span className="font-black text-xs">{item.used}/{item.max}</span>
                        </div>
                        <Progress value={(item.used / item.max) * 100} className="h-2" />
                      </div>
                    ))}
                    <div className="flex items-center justify-between text-sm pt-4 border-t-2 border-foreground">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 flex items-center justify-center bg-pink-brand border border-foreground">
                          <Code className="h-3 w-3 text-foreground" />
                        </div>
                        <span className="text-muted-foreground font-bold text-xs uppercase">Kod kompilyatori</span>
                      </div>
                      {tier === "premium" || tier === "elite" ? (
                        <Badge className="text-xs font-bold bg-green-brand text-white border-0">Ochiq</Badge>
                      ) : (
                        <Badge className="text-xs font-bold bg-secondary border-2 border-foreground">Yopiq</Badge>
                      )}
                    </div>
                  </div>
                  {tier === "free" && (
                    <div className="pt-4 border-t-2 border-foreground">
                      <Link to="/pricing">
                        <Button className="w-full font-bold uppercase tracking-wide bg-foreground text-background border-2 border-foreground shadow-brutal-sm hover:shadow-brutal">
                          <Crown className="h-4 w-4 mr-2" />
                          Obunani yangilash
                        </Button>
                      </Link>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>

            {/* Learning Progress */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.3 }} className="lg:col-span-2">
              <Card className="h-full border-2 border-foreground hover:shadow-brutal transition-all duration-300">
                <div className="h-2 bg-green-brand" />
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-3 text-base font-black uppercase tracking-tight">
                    <div className="w-8 h-8 bg-green-brand border-2 border-foreground flex items-center justify-center">
                      <BookOpen className="w-4 h-4 text-white" />
                    </div>
                    O'rganish jarayoni
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {loadingProgress ? (
                    <div className="text-center py-8 text-muted-foreground text-sm font-medium">Yuklanmoqda...</div>
                  ) : (
                    <div className="space-y-6">
                      <div className="grid grid-cols-3 gap-3 sm:gap-4">
                        {[
                          { icon: PlayCircle, label: "Videolar", value: progressStats?.totalVideosCompleted || 0, color: "bg-coral" },
                          { icon: Clock, label: "Vaqt", value: formatHours(progressStats?.totalWatchedMinutes || 0), color: "bg-blue-brand" },
                          { icon: BookOpen, label: "Davom etmoqda", value: progressStats?.coursesInProgress || 0, color: "bg-yellow-brand" },
                        ].map((stat) => (
                          <div key={stat.label} className="p-4 border-2 border-foreground bg-secondary">
                            <div className="flex items-center gap-2 mb-3">
                              <div className={cn("w-8 h-8 flex items-center justify-center border-2 border-foreground", stat.color)}>
                                <stat.icon className="h-4 w-4 text-white" />
                              </div>
                            </div>
                            <div className="text-2xl sm:text-3xl font-black">{stat.value}</div>
                            <div className="text-xs text-muted-foreground uppercase tracking-wide font-bold">{stat.label}</div>
                          </div>
                        ))}
                      </div>
                      {(progressStats?.totalVideosCompleted || 0) === 0 && (
                        <div className="text-center pt-4 border-t-2 border-foreground">
                          <p className="text-sm text-muted-foreground mb-4 font-medium">Taraqqiyotingizni kuzatish uchun o'rganishni boshlang</p>
                          <Link to="/learning">
                            <Button className="font-bold uppercase tracking-wide bg-green-brand text-white border-2 border-foreground shadow-brutal-sm hover:shadow-brutal">
                              <PlayCircle className="h-4 w-4 mr-2" />
                              O'rganishga o'tish
                            </Button>
                          </Link>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* Achievements */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.3 }}>
            <AchievementsBoard />
          </motion.div>

          {/* Badges */}
          {userBadges && userBadges.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.3 }}>
              <Card className="border-2 border-foreground hover:shadow-brutal transition-all duration-300">
                <div className="h-2 bg-yellow-brand" />
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-3 font-black uppercase tracking-tight">
                    <div className="w-10 h-10 bg-yellow-brand border-2 border-foreground flex items-center justify-center">
                      <Award className="h-5 w-5 text-foreground" />
                    </div>
                    Nishonlaringiz
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {userBadges.map((ub) => {
                      const Icon = getIcon(ub.badge.icon);
                      return (
                        <Badge key={ub.id} className="gap-1.5 py-1.5 px-3 text-sm bg-foreground text-background font-bold border-2 border-foreground">
                          <Icon className="h-4 w-4" />
                          {ub.badge.name}
                        </Badge>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Profile Edit Form */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 0.3 }}>
            <Card className="border-2 border-foreground">
              <div className="h-2 bg-blue-brand" />
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-3 text-base font-black uppercase tracking-tight">
                  <div className="w-8 h-8 bg-blue-brand border-2 border-foreground flex items-center justify-center">
                    <User className="w-4 h-4 text-white" />
                  </div>
                  Profilni tahrirlash
                </CardTitle>
              </CardHeader>
              <CardContent className="pb-8 px-6">
                <div className="space-y-8">
                  {/* Location Section */}
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-8 h-8 bg-coral border-2 border-foreground flex items-center justify-center">
                        <MapPin className="h-4 w-4 text-white" />
                      </div>
                      <h3 className="font-black uppercase tracking-tight">Joylashuv va sinf</h3>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-sm font-bold uppercase">Mamlakatningiz</Label>
                        <Select value={formData.country} onValueChange={v => setFormData(p => ({ ...p, country: v }))}>
                          <SelectTrigger className="h-12 border-2 border-foreground font-medium">
                            <SelectValue placeholder="Mamlakatni tanlang" />
                          </SelectTrigger>
                          <SelectContent className="border-2 border-foreground">
                            <ScrollArea className="h-[300px]">
                              {ALL_COUNTRIES.map(c => (
                                <SelectItem key={c} value={c} className="font-medium">{c}</SelectItem>
                              ))}
                            </ScrollArea>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-bold uppercase">Sinf darajasi</Label>
                        <Select value={formData.grade} onValueChange={v => setFormData(p => ({ ...p, grade: v }))}>
                          <SelectTrigger className="h-12 border-2 border-foreground font-medium">
                            <SelectValue placeholder="Sinfni tanlang" />
                          </SelectTrigger>
                          <SelectContent className="border-2 border-foreground">
                            {GRADES.map(g => <SelectItem key={g} value={g} className="font-medium">{g}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>

                  {/* Field of Interest */}
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-8 h-8 bg-green-brand border-2 border-foreground flex items-center justify-center">
                        <GraduationCap className="h-4 w-4 text-white" />
                      </div>
                      <h3 className="font-black uppercase tracking-tight">Qiziqish sohasi</h3>
                    </div>
                    <Select value={formData.field_of_study} onValueChange={v => setFormData(p => ({ ...p, field_of_study: v }))}>
                      <SelectTrigger className="h-12 border-2 border-foreground font-medium">
                        <SelectValue placeholder="Qiziqish sohangizni tanlang" />
                      </SelectTrigger>
                      <SelectContent className="border-2 border-foreground">
                        <ScrollArea className="h-[300px]">
                          {ALL_MAJORS.map(f => (
                            <SelectItem key={f} value={f} className="font-medium">{f}</SelectItem>
                          ))}
                        </ScrollArea>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Target Countries */}
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-8 h-8 bg-blue-brand border-2 border-foreground flex items-center justify-center">
                        <Target className="h-4 w-4 text-white" />
                      </div>
                      <h3 className="font-black uppercase tracking-tight">
                        Maqsadli mamlakatlar
                        <span className="text-muted-foreground font-medium ml-2">
                          ({formData.target_countries.length} ta tanlangan)
                        </span>
                      </h3>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {TARGET_COUNTRIES.map(c => (
                        <Button 
                          key={c} 
                          size="sm" 
                          variant="outline"
                          onClick={() => toggleTargetCountry(c)}
                          className={cn(
                            "gap-1.5 h-9 text-xs sm:text-sm px-3 font-bold border-2 transition-all",
                            formData.target_countries.includes(c) 
                              ? "bg-blue-brand text-white border-blue-brand" 
                              : "border-foreground hover:bg-secondary"
                          )}
                        >
                          {formData.target_countries.includes(c) && <Check className="h-3 w-3" />}
                          {c}
                        </Button>
                      ))}
                    </div>
                  </div>

                  {/* Test Scores */}
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-8 h-8 bg-yellow-brand border-2 border-foreground flex items-center justify-center">
                        <FileText className="h-4 w-4 text-foreground" />
                      </div>
                      <h3 className="font-black uppercase tracking-tight">Test natijalari</h3>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label className="text-sm font-bold uppercase">SAT bali</Label>
                        <Input type="number" placeholder="1600" value={formData.sat_score} onChange={e => setFormData(p => ({ ...p, sat_score: e.target.value }))} className="h-12 border-2 border-foreground font-medium" />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-bold uppercase">IELTS bali</Label>
                        <Input type="number" step="0.5" placeholder="7.0" value={formData.ielts_score} onChange={e => setFormData(p => ({ ...p, ielts_score: e.target.value }))} className="h-12 border-2 border-foreground font-medium" />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-bold uppercase">TOEFL bali</Label>
                        <Input type="number" placeholder="100" value={formData.toefl_score} onChange={e => setFormData(p => ({ ...p, toefl_score: e.target.value }))} className="h-12 border-2 border-foreground font-medium" />
                      </div>
                    </div>
                  </div>

                  {/* Extracurriculars */}
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-8 h-8 bg-pink-brand border-2 border-foreground flex items-center justify-center">
                        <Award className="h-4 w-4 text-foreground" />
                      </div>
                      <h3 className="font-black uppercase tracking-tight">Qo'shimcha faoliyat</h3>
                    </div>
                    <Textarea 
                      placeholder="Qo'shimcha faoliyatingizni kiriting (har birini yangi qatorda)&#10;&#10;Misol:&#10;Debat klubi rahbari&#10;Mahalliy oziq-ovqat bankida ko'ngillilik&#10;Texnologiya haqida shaxsiy blog"
                      value={formData.extracurriculars}
                      onChange={e => setFormData(p => ({ ...p, extracurriculars: e.target.value }))}
                      className="min-h-[140px] resize-none border-2 border-foreground font-medium"
                    />
                    <p className="text-xs text-muted-foreground mt-2 font-medium">
                      Har bir faoliyatni yangi qatorda yozing. Bu AI Ustozga yaxshiroq tavsiyalar berishga yordam beradi.
                    </p>
                  </div>

                  {/* Save Button */}
                  <Button 
                    onClick={handleSave} 
                    disabled={updateProfile.isPending} 
                    className="w-full h-14 text-lg font-black uppercase tracking-wide bg-foreground text-background border-2 border-foreground shadow-brutal-sm hover:shadow-brutal"
                  >
                    {updateProfile.isPending ? (
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    ) : (
                      <Save className="w-5 h-5 mr-2" />
                    )}
                    Profilni saqlash
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </Layout>
  );
}