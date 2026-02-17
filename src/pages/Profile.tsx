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
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useState, useEffect } from "react";
import { 
  Loader2, Check, Award, User, MapPin, GraduationCap, Target, FileText, Save, Pencil,
  Crown, Sparkles, Code, MessageSquare, NotebookPen, TrendingUp, Zap,
  PlayCircle, Clock, BookOpen
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { motion } from "framer-motion";
import * as Icons from "lucide-react";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import { usePT } from "@/hooks/usePlatformTexts";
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

// Readiness score calculation
function calcReadiness(satScore?: number | null, ieltsScore?: number | null, toeflScore?: number | null, hasEC = false, completion = 0) {
  let score = 0, factors = 0;
  if (satScore) { factors++; score += satScore >= 1500 ? 3 : satScore >= 1400 ? 2.5 : satScore >= 1300 ? 2 : satScore >= 1200 ? 1.5 : satScore >= 1100 ? 1 : 0.5; }
  if (ieltsScore) { factors++; score += ieltsScore >= 8 ? 3 : ieltsScore >= 7.5 ? 2.5 : ieltsScore >= 7 ? 2 : ieltsScore >= 6.5 ? 1.5 : ieltsScore >= 6 ? 1 : 0.5; }
  if (toeflScore && !ieltsScore) { factors++; score += toeflScore >= 110 ? 3 : toeflScore >= 100 ? 2.5 : toeflScore >= 90 ? 2 : toeflScore >= 80 ? 1.5 : toeflScore >= 70 ? 1 : 0.5; }
  if (completion > 0) { factors++; score += (completion / 100) * 2; }
  if (hasEC) { factors++; score += 1.5; }
  if (factors === 0) return 0;
  return Math.max(1, Math.min(10, Math.round((score / (factors * 3)) * 10)));
}

export default function Profile() {
  const { t } = useTranslation();
  const pt = usePT("profile");
  const { user } = useAuth();
  const { profile, isLoading, updateProfile } = useProfile();
  const { data: userBadges } = useUserBadges();
  const { data: progressStats, isLoading: loadingProgress } = useLearningProgressStats();
  const { tier, getLimits } = useSubscription();
  const limits = getLimits();
  const [sheetOpen, setSheetOpen] = useState(false);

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
    const extracurricularsArray = formData.extracurriculars.split("\n").map(l => l.trim()).filter(l => l.length > 0);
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
    }, { onSuccess: () => setSheetOpen(false) });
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
          <Loader2 className="w-10 h-10 animate-spin" />
        </div>
      </Layout>
    );
  }

  const completionItems = [
    { done: !!profile?.country },
    { done: !!profile?.field_of_study },
    { done: (profile?.target_countries?.length || 0) > 0 },
    { done: !!profile?.sat_score || !!profile?.ielts_score },
  ];
  const completion = completionItems.filter(i => i.done).length / completionItems.length * 100;
  const readiness = calcReadiness(profile?.sat_score, profile?.ielts_score, profile?.toefl_score, (profile?.extracurriculars?.length || 0) > 0, completion);

  const formatHours = (minutes: number) => {
    if (minutes < 60) return `${minutes} daq`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}s ${mins}d` : `${hours}s`;
  };

  const getScoreColor = () => {
    if (readiness >= 8) return "bg-green-brand";
    if (readiness >= 6) return "bg-yellow-brand";
    if (readiness >= 4) return "bg-coral";
    return "bg-pink-brand";
  };

  const getScoreTextColor = () => {
    if (readiness >= 8) return "text-green-brand";
    if (readiness >= 6) return "text-yellow-brand";
    if (readiness >= 4) return "text-coral";
    return "text-pink-brand";
  };

  const tierColor = tier === "elite" ? "bg-coral" : tier === "premium" ? "bg-blue-brand" : "bg-secondary";
  const tierLabel = tier === "elite" ? "Elite" : tier === "premium" ? "Premium" : "Bepul";
  const tierIcon = tier === "elite" ? Sparkles : tier === "premium" ? Crown : Zap;
  const TierIcon = tierIcon;

  return (
    <Layout>
      <div className="h-[calc(100vh-64px)] flex flex-col overflow-hidden">
        {/* Compact Header */}
        <div className="bg-pink-brand border-b-4 border-foreground shrink-0">
          <div className="container px-3 sm:px-4 lg:px-6 max-w-7xl mx-auto py-3 sm:py-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-foreground border-2 border-foreground flex items-center justify-center shrink-0">
                  <User className="h-5 w-5 sm:h-6 sm:w-6 text-pink-brand" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <h1 className="text-lg sm:text-xl font-black tracking-tight uppercase text-foreground truncate">
                      {profile?.full_name || "Profil"}
                    </h1>
                    <Badge className={cn("font-bold uppercase border-2 border-foreground text-xs shrink-0", tier === "free" ? "bg-secondary" : tier === "premium" ? "bg-blue-brand text-white" : "bg-coral text-white")}>
                      <TierIcon className="w-3 h-3 mr-0.5" /> {tierLabel}
                    </Badge>
                  </div>
                  <p className="text-foreground/70 font-medium text-xs sm:text-sm truncate">
                    {profile?.email || user?.email}
                    {profile?.country && <span className="ml-2 text-foreground/50">· {profile.country}</span>}
                    {profile?.grade && <span className="text-foreground/50"> · {profile.grade}</span>}
                  </p>
                </div>
              </div>
              <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
                <SheetTrigger asChild>
                  <Button size="sm" className="font-bold uppercase text-xs bg-foreground text-background border-2 border-foreground shadow-brutal-sm hover:shadow-brutal shrink-0">
                    <Pencil className="h-3.5 w-3.5 mr-1.5" />
                    <span className="hidden sm:inline">Tahrirlash</span>
                  </Button>
                </SheetTrigger>
                <SheetContent className="w-full sm:max-w-lg border-l-4 border-foreground p-0 overflow-hidden">
                  <SheetHeader className="px-5 py-4 border-b-2 border-foreground bg-blue-brand/5">
                    <SheetTitle className="font-black uppercase tracking-tight flex items-center gap-2">
                      <Pencil className="h-4 w-4" /> Profilni tahrirlash
                    </SheetTitle>
                  </SheetHeader>
                  <ScrollArea className="h-[calc(100vh-80px)]">
                    <div className="px-5 py-5 space-y-6">
                      {/* Location */}
                      <div>
                        <div className="flex items-center gap-2 mb-3">
                          <div className="w-6 h-6 bg-coral border border-foreground flex items-center justify-center"><MapPin className="h-3 w-3 text-white" /></div>
                          <h3 className="font-black uppercase text-sm tracking-tight">Joylashuv va sinf</h3>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <Label className="text-xs font-bold uppercase">Mamlakat</Label>
                            <Select value={formData.country} onValueChange={v => setFormData(p => ({ ...p, country: v }))}>
                              <SelectTrigger className="h-10 border-2 border-foreground text-sm"><SelectValue placeholder="Tanlang" /></SelectTrigger>
                              <SelectContent className="border-2 border-foreground"><ScrollArea className="h-[250px]">{ALL_COUNTRIES.map(c => <SelectItem key={c} value={c} className="text-sm">{c}</SelectItem>)}</ScrollArea></SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs font-bold uppercase">Sinf</Label>
                            <Select value={formData.grade} onValueChange={v => setFormData(p => ({ ...p, grade: v }))}>
                              <SelectTrigger className="h-10 border-2 border-foreground text-sm"><SelectValue placeholder="Tanlang" /></SelectTrigger>
                              <SelectContent className="border-2 border-foreground">{GRADES.map(g => <SelectItem key={g} value={g} className="text-sm">{g}</SelectItem>)}</SelectContent>
                            </Select>
                          </div>
                        </div>
                      </div>
                      {/* Field */}
                      <div>
                        <div className="flex items-center gap-2 mb-3">
                          <div className="w-6 h-6 bg-green-brand border border-foreground flex items-center justify-center"><GraduationCap className="h-3 w-3 text-white" /></div>
                          <h3 className="font-black uppercase text-sm tracking-tight">Qiziqish sohasi</h3>
                        </div>
                        <Select value={formData.field_of_study} onValueChange={v => setFormData(p => ({ ...p, field_of_study: v }))}>
                          <SelectTrigger className="h-10 border-2 border-foreground text-sm"><SelectValue placeholder="Tanlang" /></SelectTrigger>
                          <SelectContent className="border-2 border-foreground"><ScrollArea className="h-[250px]">{ALL_MAJORS.map(f => <SelectItem key={f} value={f} className="text-sm">{f}</SelectItem>)}</ScrollArea></SelectContent>
                        </Select>
                      </div>
                      {/* Target Countries */}
                      <div>
                        <div className="flex items-center gap-2 mb-3">
                          <div className="w-6 h-6 bg-blue-brand border border-foreground flex items-center justify-center"><Target className="h-3 w-3 text-white" /></div>
                          <h3 className="font-black uppercase text-sm tracking-tight">Maqsadli mamlakatlar <span className="text-muted-foreground font-medium">({formData.target_countries.length})</span></h3>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {TARGET_COUNTRIES.map(c => (
                            <Button key={c} size="sm" variant="outline" onClick={() => toggleTargetCountry(c)}
                              className={cn("gap-1 h-7 text-xs px-2 font-bold border-2 transition-all",
                                formData.target_countries.includes(c) ? "bg-blue-brand text-white border-blue-brand" : "border-foreground hover:bg-secondary"
                              )}>
                              {formData.target_countries.includes(c) && <Check className="h-2.5 w-2.5" />}{c}
                            </Button>
                          ))}
                        </div>
                      </div>
                      {/* Scores */}
                      <div>
                        <div className="flex items-center gap-2 mb-3">
                          <div className="w-6 h-6 bg-yellow-brand border border-foreground flex items-center justify-center"><FileText className="h-3 w-3 text-foreground" /></div>
                          <h3 className="font-black uppercase text-sm tracking-tight">Test natijalari</h3>
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                          <div className="space-y-1.5">
                            <Label className="text-xs font-bold uppercase">SAT</Label>
                            <Input type="number" placeholder="1600" value={formData.sat_score} onChange={e => setFormData(p => ({ ...p, sat_score: e.target.value }))} className="h-10 border-2 border-foreground text-sm" />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs font-bold uppercase">IELTS</Label>
                            <Input type="number" step="0.5" placeholder="7.0" value={formData.ielts_score} onChange={e => setFormData(p => ({ ...p, ielts_score: e.target.value }))} className="h-10 border-2 border-foreground text-sm" />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs font-bold uppercase">TOEFL</Label>
                            <Input type="number" placeholder="100" value={formData.toefl_score} onChange={e => setFormData(p => ({ ...p, toefl_score: e.target.value }))} className="h-10 border-2 border-foreground text-sm" />
                          </div>
                        </div>
                      </div>
                      {/* EC */}
                      <div>
                        <div className="flex items-center gap-2 mb-3">
                          <div className="w-6 h-6 bg-pink-brand border border-foreground flex items-center justify-center"><Award className="h-3 w-3 text-foreground" /></div>
                          <h3 className="font-black uppercase text-sm tracking-tight">Qo'shimcha faoliyat</h3>
                        </div>
                        <Textarea placeholder="Har bir faoliyatni yangi qatorda yozing" value={formData.extracurriculars} onChange={e => setFormData(p => ({ ...p, extracurriculars: e.target.value }))} className="min-h-[100px] resize-none border-2 border-foreground text-sm" />
                      </div>
                      {/* Save */}
                      <Button onClick={handleSave} disabled={updateProfile.isPending} className="w-full h-12 font-black uppercase tracking-wide bg-foreground text-background border-2 border-foreground shadow-brutal-sm hover:shadow-brutal">
                        {updateProfile.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                        Saqlash
                      </Button>
                    </div>
                  </ScrollArea>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>

        {/* Main Content - scrollable on mobile, fits on desktop */}
        <div className="flex-1 overflow-y-auto">
          <div className="container px-3 sm:px-4 lg:px-6 max-w-7xl mx-auto py-3 sm:py-4">
            {/* Top Row: Readiness + Profile Info + Subscription */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 mb-3 sm:mb-4">
              
              {/* Readiness Score - Compact */}
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
                <Card className="h-full border-2 border-foreground hover:shadow-brutal transition-all duration-300">
                  <div className={cn("h-1.5", getScoreColor())} />
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4">
                      {/* Circle */}
                      <div className="relative shrink-0">
                        <svg className="w-20 h-20 -rotate-90" viewBox="0 0 100 100">
                          <circle cx="50" cy="50" r="42" stroke="currentColor" strokeWidth="8" fill="none" className="text-secondary" />
                          <motion.circle cx="50" cy="50" r="42" stroke="currentColor" strokeWidth="8" fill="none" className={getScoreTextColor()}
                            initial={{ strokeDashoffset: 2 * Math.PI * 42 }}
                            animate={{ strokeDashoffset: readiness > 0 ? (2 * Math.PI * 42) - (readiness / 10) * (2 * Math.PI * 42) : 2 * Math.PI * 42 }}
                            transition={{ duration: 1, ease: "easeOut", delay: 0.3 }}
                            style={{ strokeDasharray: 2 * Math.PI * 42 }}
                          />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          <span className={cn("text-2xl font-black", getScoreTextColor())}>{readiness > 0 ? readiness : "?"}</span>
                          <span className="text-[10px] text-muted-foreground font-bold">/10</span>
                        </div>
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-black text-sm uppercase tracking-tight mb-1">Tayorlik darajasi</h3>
                        <p className="text-xs text-muted-foreground font-medium mb-2">
                          {readiness >= 7 ? "Ajoyib natija!" : readiness >= 4 ? "Yaxshi yo'ldasiz" : "Profilni to'ldiring"}
                        </p>
                        <div className="flex gap-1.5">
                          <Link to="/learning/mock-tests">
                            <Button size="sm" className="h-7 text-[10px] font-bold uppercase bg-coral text-white border border-foreground">
                              Test topshirish
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Quick Stats */}
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05, duration: 0.3 }}>
                <Card className="h-full border-2 border-foreground hover:shadow-brutal transition-all duration-300">
                  <div className="h-1.5 bg-blue-brand" />
                  <CardContent className="p-4">
                    <h3 className="font-black text-sm uppercase tracking-tight mb-3 flex items-center gap-2">
                      <div className="w-6 h-6 bg-blue-brand border border-foreground flex items-center justify-center">
                        <FileText className="h-3 w-3 text-white" />
                      </div>
                      Ma'lumotlarim
                    </h3>
                    <div className="space-y-2">
                      {[
                        { label: "Qiziqish", value: profile?.field_of_study || "—", icon: GraduationCap },
                        { label: "SAT", value: profile?.sat_score ? `${profile.sat_score}` : "—", icon: Target },
                        { label: "IELTS", value: profile?.ielts_score ? `${profile.ielts_score}` : "—", icon: FileText },
                        { label: "Mamlakatlar", value: profile?.target_countries?.length ? `${profile.target_countries.length} ta` : "—", icon: MapPin },
                      ].map(item => (
                        <div key={item.label} className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground font-bold uppercase">{item.label}</span>
                          <span className="font-black truncate max-w-[120px] text-right">{item.value}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Subscription */}
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.3 }}>
                <Card className="h-full border-2 border-foreground hover:shadow-brutal transition-all duration-300">
                  <div className="h-1.5 bg-coral" />
                  <CardContent className="p-4">
                    <h3 className="font-black text-sm uppercase tracking-tight mb-3 flex items-center gap-2">
                      <div className={cn("w-6 h-6 flex items-center justify-center border border-foreground", tierColor)}>
                        <Crown className={cn("h-3 w-3", tier === "free" ? "text-foreground" : "text-white")} />
                      </div>
                      Obuna
                    </h3>
                    <div className="space-y-2">
                      {[
                        { label: "AI Ustoz", used: limits.ai_requests.used, max: limits.ai_requests.max, color: "bg-coral" },
                        { label: "Qaydlar", used: limits.notes_created.used, max: limits.notes_created.max, color: "bg-blue-brand" },
                        { label: "Tahlil", used: limits.extracurricular_analysis.used, max: limits.extracurricular_analysis.max, color: "bg-yellow-brand" },
                      ].map(item => (
                        <div key={item.label} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground font-bold uppercase">{item.label}</span>
                            <span className="font-black">{item.used}/{item.max}</span>
                          </div>
                          <Progress value={(item.used / item.max) * 100} className="h-1.5" />
                        </div>
                      ))}
                    </div>
                    {tier === "free" && (
                      <Link to="/pricing" className="block mt-3">
                        <Button size="sm" className="w-full h-8 text-xs font-bold uppercase bg-foreground text-background border-2 border-foreground">
                          <Crown className="h-3 w-3 mr-1" /> Obunani yangilash
                        </Button>
                      </Link>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            </div>

            {/* Bottom Row: Learning Progress + Achievements */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
              {/* Learning Progress */}
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.3 }}>
                <Card className="h-full border-2 border-foreground hover:shadow-brutal transition-all duration-300">
                  <div className="h-1.5 bg-green-brand" />
                  <CardContent className="p-4">
                    <h3 className="font-black text-sm uppercase tracking-tight mb-3 flex items-center gap-2">
                      <div className="w-6 h-6 bg-green-brand border border-foreground flex items-center justify-center">
                        <BookOpen className="h-3 w-3 text-white" />
                      </div>
                      O'rganish jarayoni
                    </h3>
                    {loadingProgress ? (
                      <div className="text-center py-4 text-muted-foreground text-xs">Yuklanmoqda...</div>
                    ) : (
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { icon: PlayCircle, label: "Videolar", value: progressStats?.totalVideosCompleted || 0, color: "bg-coral" },
                          { icon: Clock, label: "Vaqt", value: formatHours(progressStats?.totalWatchedMinutes || 0), color: "bg-blue-brand" },
                          { icon: BookOpen, label: "Davom", value: progressStats?.coursesInProgress || 0, color: "bg-yellow-brand" },
                        ].map(stat => (
                          <div key={stat.label} className="p-3 border-2 border-foreground bg-secondary text-center">
                            <div className={cn("w-7 h-7 mx-auto mb-2 flex items-center justify-center border border-foreground", stat.color)}>
                              <stat.icon className="h-3.5 w-3.5 text-white" />
                            </div>
                            <div className="text-xl font-black">{stat.value}</div>
                            <div className="text-[10px] text-muted-foreground uppercase font-bold">{stat.label}</div>
                          </div>
                        ))}
                      </div>
                    )}
                    {(progressStats?.totalVideosCompleted || 0) === 0 && !loadingProgress && (
                      <div className="mt-3 text-center">
                        <Link to="/learning">
                          <Button size="sm" className="h-8 text-xs font-bold uppercase bg-green-brand text-white border border-foreground">
                            <PlayCircle className="h-3 w-3 mr-1" /> O'rganishni boshlash
                          </Button>
                        </Link>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>

              {/* Achievements - Compact */}
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.3 }}>
                <AchievementsBoard />
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}