import { SidebarLayout } from "@/components/SidebarLayout";
import { useProfile } from "@/hooks/useProfile";
import { useUserBadges } from "@/hooks/useBadges";

import { useSubscription } from "@/hooks/useSubscription";
import { useAutoAwardBadges } from "@/hooks/useAutoAwardBadges";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useState, useEffect } from "react";
import { 
  Loader2, Check, Award, User, MapPin, GraduationCap, Target, FileText, Save, Pencil,
  Crown, Sparkles, Zap, PlayCircle, Clock, BookOpen, TrendingUp, Globe, ChevronRight, Presentation, Play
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
import { AvatarPicker } from "@/components/profile/AvatarPicker";
import { ReferralSection } from "@/components/profile/ReferralSection";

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

const fadeIn = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
};

export default function Profile() {
  const { t } = useTranslation();
  const pt = usePT("profile");
  const { user } = useAuth();
  const { profile, isLoading, updateProfile } = useProfile();
  const { data: userBadges } = useUserBadges();
  
  const { tier, getLimits } = useSubscription();
  const limits = getLimits();
  const [sheetOpen, setSheetOpen] = useState(false);

  useAutoAwardBadges();

  const [formData, setFormData] = useState({
    country: "", grade: "", field_of_study: "", target_countries: [] as string[],
    sat_score: "", ielts_score: "", toefl_score: "", extracurriculars: "",
    avatar_url: "",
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
        avatar_url: profile.avatar_url || "",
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
      avatar_url: formData.avatar_url || null,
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
      <SidebarLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-10 h-10 animate-spin" />
        </div>
      </SidebarLayout>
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
    if (readiness >= 8) return "text-green-brand";
    if (readiness >= 6) return "text-yellow-brand";
    return "text-coral";
  };

  const getScoreBg = () => {
    if (readiness >= 8) return "bg-green-brand";
    if (readiness >= 6) return "bg-yellow-brand";
    return "bg-coral";
  };

  const tierColor = tier === "elite" ? "bg-coral" : tier === "premium" ? "bg-blue-brand" : "bg-secondary";
  const tierLabel = tier === "elite" ? "Elite" : tier === "premium" ? "Premium" : "Bepul";
  const TierIcon = tier === "elite" ? Sparkles : tier === "premium" ? Crown : Zap;

  const circumference = 2 * Math.PI * 42;

  return (
    <SidebarLayout>
      <div className="min-h-[calc(100vh-64px)] bg-background">
        {/* ═══ Hero Banner ═══ */}
        <div className="relative overflow-hidden">
          <div className="absolute inset-0 bg-foreground" />
          {/* Decorative geometry */}
          <div className="absolute top-0 right-0 w-64 h-64 opacity-[0.06]">
            <svg viewBox="0 0 200 200" className="w-full h-full">
              {[0, 45, 90, 135].map(a => (
                <rect key={a} x="80" y="80" width="40" height="40" fill="white" transform={`rotate(${a} 100 100)`} />
              ))}
              <circle cx="100" cy="100" r="60" fill="none" stroke="white" strokeWidth="1" />
            </svg>
          </div>

          <div className="container relative px-4 sm:px-6 max-w-5xl mx-auto py-8 sm:py-10">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4 sm:gap-5">
                {/* Avatar */}
                <motion.div 
                  {...fadeIn} 
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-background border-4 border-background overflow-hidden flex items-center justify-center shrink-0"
                >
                  {profile?.avatar_url ? (
                    <img src={profile.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <User className="h-8 w-8 sm:h-10 sm:w-10 text-foreground" />
                  )}
                </motion.div>
                
                <motion.div {...fadeIn} transition={{ delay: 0.05 }} className="min-w-0">
                  <div className="flex items-center gap-2.5 mb-1.5 flex-wrap">
                    <h1 className="text-xl sm:text-2xl font-black tracking-tight text-background truncate">
                      {profile?.full_name || "Profil"}
                    </h1>
                    <Badge className={cn(
                      "font-black uppercase text-[10px] tracking-wider border-2 shrink-0",
                      tier === "free" 
                        ? "bg-background/20 text-background border-background/30" 
                        : tier === "premium" 
                          ? "bg-blue-brand text-white border-blue-brand" 
                          : "bg-coral text-white border-coral"
                    )}>
                      <TierIcon className="w-3 h-3 mr-0.5" /> {tierLabel}
                    </Badge>
                  </div>
                  <p className="text-background/60 font-medium text-sm truncate">
                    {profile?.email || user?.email}
                  </p>
                  <div className="flex items-center gap-3 mt-2 flex-wrap">
                    {profile?.country && (
                      <span className="inline-flex items-center gap-1 text-xs text-background/50 font-bold">
                        <MapPin className="w-3 h-3" /> {profile.country}
                      </span>
                    )}
                    {profile?.grade && (
                      <span className="inline-flex items-center gap-1 text-xs text-background/50 font-bold">
                        <GraduationCap className="w-3 h-3" /> {profile.grade}
                      </span>
                    )}
                    {profile?.field_of_study && (
                      <span className="inline-flex items-center gap-1 text-xs text-background/50 font-bold">
                        <BookOpen className="w-3 h-3" /> {profile.field_of_study}
                      </span>
                    )}
                  </div>
                  {/* Quick links */}
                  <div className="flex items-center gap-2 mt-3">
                    <Link to="/learning/board">
                      <Button size="sm" variant="ghost" className="h-7 px-2.5 text-[11px] font-bold uppercase text-background/70 hover:text-background hover:bg-background/10 gap-1.5">
                        <Presentation className="h-3 w-3" /> Doska
                      </Button>
                    </Link>
                    <Link to="/learning/courses">
                      <Button size="sm" variant="ghost" className="h-7 px-2.5 text-[11px] font-bold uppercase text-background/70 hover:text-background hover:bg-background/10 gap-1.5">
                        <Play className="h-3 w-3" /> Kurslar
                      </Button>
                    </Link>
                    <Link to="/portfolio">
                      <Button size="sm" variant="ghost" className="h-7 px-2.5 text-[11px] font-bold uppercase text-background/70 hover:text-background hover:bg-background/10 gap-1.5">
                        <FileText className="h-3 w-3" /> Portfolio
                      </Button>
                    </Link>
                    <Link to="/pricing">
                      <Button size="sm" variant="ghost" className="h-7 px-2.5 text-[11px] font-bold uppercase text-background/70 hover:text-background hover:bg-background/10 gap-1.5">
                        <Crown className="h-3 w-3" /> Obuna
                      </Button>
                    </Link>
                  </div>
                </motion.div>
              </div>

              <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
                <SheetTrigger asChild>
                  <motion.div {...fadeIn} transition={{ delay: 0.1 }}>
                    <Button 
                      size="sm" 
                      className="font-bold uppercase text-xs bg-background text-foreground hover:bg-background/90 shrink-0"
                    >
                      <Pencil className="h-3.5 w-3.5 mr-1.5" />
                      <span className="hidden sm:inline">Tahrirlash</span>
                    </Button>
                  </motion.div>
                </SheetTrigger>
                <SheetContent className="w-full sm:max-w-lg border-l-4 border-foreground p-0 overflow-hidden">
                  <SheetHeader className="px-5 py-4 border-b-2 border-foreground bg-blue-brand/5">
                    <SheetTitle className="font-black uppercase tracking-tight flex items-center gap-2">
                      <Pencil className="h-4 w-4" /> Profilni tahrirlash
                    </SheetTitle>
                  </SheetHeader>
                  <ScrollArea className="h-[calc(100vh-80px)]">
                    <div className="px-5 py-5 space-y-6">
                      {/* Avatar Picker */}
                      <div>
                        <div className="flex items-center gap-2 mb-3">
                          <div className="w-6 h-6 bg-blue-brand border border-foreground flex items-center justify-center rounded-full"><User className="h-3 w-3 text-white" /></div>
                          <h3 className="font-black uppercase text-sm tracking-tight">Profil rasmi</h3>
                        </div>
                        <AvatarPicker
                          value={formData.avatar_url}
                          onChange={(url) => setFormData(p => ({ ...p, avatar_url: url || "" }))}
                        />
                      </div>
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

        {/* ═══ Main Content ═══ */}
        <div className="container px-4 sm:px-6 max-w-5xl mx-auto py-6 sm:py-8 space-y-6">
          
          {/* Row 1: Readiness Score + Test Scores */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 sm:gap-5">
            
            {/* Readiness Score — large */}
            <motion.div {...fadeIn} transition={{ delay: 0.1 }} className="md:col-span-2">
              <div className="border-2 border-foreground bg-card hover:shadow-brutal transition-all duration-300 h-full">
                <div className={cn("h-2", getScoreBg())} />
                <div className="p-5 sm:p-6 flex flex-col items-center text-center">
                  <div className="relative mb-4">
                    <svg className="w-32 h-32 -rotate-90" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="42" stroke="currentColor" strokeWidth="7" fill="none" className="text-secondary" />
                      <motion.circle cx="50" cy="50" r="42" stroke="currentColor" strokeWidth="7" fill="none" className={getScoreColor()}
                        initial={{ strokeDashoffset: circumference }}
                        animate={{ strokeDashoffset: readiness > 0 ? circumference - (readiness / 10) * circumference : circumference }}
                        transition={{ duration: 1.2, ease: "easeOut", delay: 0.3 }}
                        style={{ strokeDasharray: circumference }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <motion.span 
                        className={cn("text-4xl font-black", getScoreColor())}
                        initial={{ scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: 0.5 }}
                      >
                        {readiness > 0 ? readiness : "?"}
                      </motion.span>
                      <span className="text-xs text-muted-foreground font-bold">/10</span>
                    </div>
                  </div>
                  <h3 className="font-black text-base uppercase tracking-tight mb-1">TAYYORLIK DARAJASI</h3>
                  <p className="text-xs text-muted-foreground font-medium mb-4">
                    {readiness >= 7 ? "Ajoyib natija!" : readiness >= 4 ? "Yaxshi yo'ldasiz" : "Profilni to'ldiring"}
                  </p>
                  <Link to="/learning/mock-tests" className="w-full">
                    <Button size="sm" className="w-full h-9 text-xs font-bold uppercase bg-foreground text-background border-2 border-foreground">
                      <TrendingUp className="h-3 w-3 mr-1.5" /> Test topshirish
                    </Button>
                  </Link>
                </div>
              </div>
            </motion.div>

            {/* Test Scores + Target Countries */}
            <motion.div {...fadeIn} transition={{ delay: 0.15 }} className="md:col-span-3">
              <div className="border-2 border-foreground bg-card hover:shadow-brutal transition-all duration-300 h-full">
                <div className="h-2 bg-accent" />
                <div className="p-5 sm:p-6">
                  <h3 className="font-black text-sm uppercase tracking-tight mb-4 flex items-center gap-2">
                    <div className="w-7 h-7 bg-accent border border-foreground flex items-center justify-center">
                      <FileText className="h-3.5 w-3.5 text-white" />
                    </div>
                    Akademik ma'lumotlar
                  </h3>
                  
                  {/* Score cards */}
                  <div className="grid grid-cols-3 gap-3 mb-5">
                    {[
                      { label: "SAT", value: profile?.sat_score, max: 1600, color: "bg-coral" },
                      { label: "IELTS", value: profile?.ielts_score, max: 9, color: "bg-green-brand" },
                      { label: "TOEFL", value: profile?.toefl_score, max: 120, color: "bg-blue-brand" },
                    ].map(item => (
                      <div key={item.label} className="border-2 border-foreground p-3 text-center">
                        <span className="text-[10px] font-black uppercase text-muted-foreground tracking-wider">{item.label}</span>
                        <div className="text-2xl font-black mt-1">{item.value || "—"}</div>
                        {item.value && (
                          <div className="mt-1.5">
                            <Progress value={(Number(item.value) / item.max) * 100} className="h-1" />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Target countries */}
                  {(profile?.target_countries?.length || 0) > 0 && (
                    <div>
                      <span className="text-[10px] font-black uppercase text-muted-foreground tracking-wider flex items-center gap-1.5 mb-2">
                        <Globe className="w-3 h-3" /> Maqsadli mamlakatlar
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {profile?.target_countries?.map(c => (
                          <span key={c} className="px-2.5 py-1 text-xs font-bold border-2 border-foreground bg-secondary">
                            {c}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>

          {/* Row 2: Subscription + Learning Progress */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            
            {/* Subscription */}
            <motion.div {...fadeIn} transition={{ delay: 0.2 }}>
              <Link to="/pricing" className="block h-full">
                <div className="border-2 border-foreground bg-card hover:shadow-brutal transition-all duration-300 h-full cursor-pointer">
                  <div className="h-2 bg-coral" />
                  <div className="p-5 sm:p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-black text-sm uppercase tracking-tight flex items-center gap-2">
                        <div className={cn("w-7 h-7 flex items-center justify-center border border-foreground", tierColor)}>
                          <Crown className={cn("h-3.5 w-3.5", tier === "free" ? "text-foreground" : "text-white")} />
                        </div>
                        Obuna
                      </h3>
                      <Badge className={cn(
                        "font-black uppercase text-[10px] border-2 border-foreground",
                        tier === "free" ? "bg-secondary" : tier === "premium" ? "bg-blue-brand text-white" : "bg-coral text-white"
                      )}>
                        {tierLabel}
                      </Badge>
                    </div>
                    
                    <div className="space-y-3">
                      {[
                        { label: "AI So'rovlar", used: limits.ai_requests.used, max: limits.ai_requests.max, color: "bg-coral", icon: Sparkles },
                        { label: "Eslatmalar", used: limits.notes_created.used, max: limits.notes_created.max, color: "bg-blue-brand", icon: FileText },
                      ].map(item => (
                        <div key={item.label}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs text-muted-foreground font-bold uppercase flex items-center gap-1.5">
                              <item.icon className="w-3 h-3" /> {item.label}
                            </span>
                            <span className="text-xs font-black">{item.used}/{item.max}</span>
                          </div>
                          <Progress value={(item.used / item.max) * 100} className="h-2" />
                        </div>
                      ))}
                    </div>
                    
                    <div className="mt-4 flex items-center justify-center gap-1.5 text-xs font-bold uppercase text-muted-foreground group-hover:text-foreground transition-colors">
                      <Crown className="h-3 w-3" /> Batafsil ko'rish
                      <ChevronRight className="h-3 w-3" />
                    </div>
                  </div>
                </div>
              </Link>
            </motion.div>

            {/* Learning Progress */}
            <motion.div {...fadeIn} transition={{ delay: 0.25 }}>
              <div className="border-2 border-foreground bg-card hover:shadow-brutal transition-all duration-300 h-full">
                <div className="h-2 bg-accent" />
                <div className="p-5 sm:p-6">
                  <h3 className="font-black text-sm uppercase tracking-tight mb-4 flex items-center gap-2">
                    <div className="w-7 h-7 bg-accent border border-foreground flex items-center justify-center">
                      <BookOpen className="h-3.5 w-3.5 text-white" />
                    </div>
                    O'rganish jarayoni
                  </h3>
                  <div className="text-center py-4">
                    <Link to="/learning">
                      <Button size="sm" className="h-9 text-xs font-bold uppercase bg-accent text-white border border-foreground">
                        <PlayCircle className="h-3 w-3 mr-1.5" /> O'rganishni boshlash
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Row 3: Referral */}
          <motion.div {...fadeIn} transition={{ delay: 0.3 }}>
            <ReferralSection />
          </motion.div>

          {/* Row 4: Achievements */}
          <motion.div {...fadeIn} transition={{ delay: 0.35 }}>
            <AchievementsBoard />
          </motion.div>
        </div>
      </div>
    </SidebarLayout>
  );
}
