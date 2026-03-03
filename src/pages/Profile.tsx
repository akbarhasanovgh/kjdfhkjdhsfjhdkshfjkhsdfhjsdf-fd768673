import { Layout } from "@/components/Layout";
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
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useState, useEffect } from "react";
import {
  Loader2, Check, Award, User, MapPin, GraduationCap, Target, FileText, Save, Pencil,
  Crown, Sparkles, Zap, PlayCircle, BookOpen, TrendingUp, Globe, ChevronRight, ArrowRight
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

const stagger = {
  animate: { transition: { staggerChildren: 0.06 } }
};

const fadeUp = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] as [number, number, number, number] } },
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
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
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

  const tierLabel = tier === "elite" ? "Elite" : tier === "premium" ? "Premium" : "Free";
  const circumference = 2 * Math.PI * 40;

  const getScoreGradient = () => {
    if (readiness >= 8) return "from-emerald-400 to-teal-500";
    if (readiness >= 6) return "from-amber-400 to-orange-500";
    if (readiness >= 4) return "from-orange-400 to-red-500";
    return "from-rose-400 to-pink-500";
  };

  const getScoreStroke = () => {
    if (readiness >= 8) return "stroke-emerald-500";
    if (readiness >= 6) return "stroke-amber-500";
    if (readiness >= 4) return "stroke-orange-500";
    return "stroke-rose-500";
  };

  return (
    <Layout showFooter={false}>
      <div className="min-h-[calc(100vh-64px)] bg-background">
        <motion.div
          className="max-w-3xl mx-auto px-4 sm:px-6 pt-8 pb-20 sm:pt-12"
          variants={stagger}
          initial="initial"
          animate="animate"
        >
          {/* ═══ Profile Header ═══ */}
          <motion.div variants={fadeUp} className="flex items-center justify-between mb-10 sm:mb-14">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-muted to-muted/60 flex items-center justify-center">
                <User className="h-7 w-7 sm:h-8 sm:w-8 text-muted-foreground" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
                  {profile?.full_name || "Profil"}
                </h1>
                <p className="text-sm text-muted-foreground mt-0.5">
                  {[profile?.grade, profile?.field_of_study].filter(Boolean).join(" · ") || profile?.email || user?.email}
                </p>
              </div>
            </div>

            <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
              <SheetTrigger asChild>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-sm text-muted-foreground hover:text-foreground rounded-xl h-9 px-3"
                >
                  <Pencil className="h-3.5 w-3.5 mr-1.5" />
                  Tahrirlash
                </Button>
              </SheetTrigger>
              <SheetContent className="w-full sm:max-w-md border-l border-border p-0 overflow-hidden">
                <SheetHeader className="px-6 py-5 border-b border-border">
                  <SheetTitle className="text-lg font-semibold tracking-tight">Profilni tahrirlash</SheetTitle>
                </SheetHeader>
                <ScrollArea className="h-[calc(100vh-80px)]">
                  <div className="px-6 py-6 space-y-7">
                    {/* Location */}
                    <div>
                      <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Joylashuv va sinf</h3>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-sm font-medium">Mamlakat</Label>
                          <Select value={formData.country} onValueChange={v => setFormData(p => ({ ...p, country: v }))}>
                            <SelectTrigger className="h-10 rounded-xl"><SelectValue placeholder="Tanlang" /></SelectTrigger>
                            <SelectContent><ScrollArea className="h-[250px]">{ALL_COUNTRIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</ScrollArea></SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-sm font-medium">Sinf</Label>
                          <Select value={formData.grade} onValueChange={v => setFormData(p => ({ ...p, grade: v }))}>
                            <SelectTrigger className="h-10 rounded-xl"><SelectValue placeholder="Tanlang" /></SelectTrigger>
                            <SelectContent>{GRADES.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                    {/* Field */}
                    <div>
                      <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Qiziqish sohasi</h3>
                      <Select value={formData.field_of_study} onValueChange={v => setFormData(p => ({ ...p, field_of_study: v }))}>
                        <SelectTrigger className="h-10 rounded-xl"><SelectValue placeholder="Tanlang" /></SelectTrigger>
                        <SelectContent><ScrollArea className="h-[250px]">{ALL_MAJORS.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}</ScrollArea></SelectContent>
                      </Select>
                    </div>
                    {/* Target Countries */}
                    <div>
                      <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Maqsadli mamlakatlar <span className="text-muted-foreground/60">({formData.target_countries.length})</span></h3>
                      <div className="flex flex-wrap gap-1.5">
                        {TARGET_COUNTRIES.map(c => (
                          <Button key={c} size="sm" variant="outline" onClick={() => toggleTargetCountry(c)}
                            className={cn("h-7 text-xs px-2.5 rounded-lg transition-all",
                              formData.target_countries.includes(c) ? "bg-primary text-primary-foreground border-primary" : "hover:bg-muted"
                            )}>
                            {formData.target_countries.includes(c) && <Check className="h-2.5 w-2.5 mr-1" />}{c}
                          </Button>
                        ))}
                      </div>
                    </div>
                    {/* Scores */}
                    <div>
                      <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Test natijalari</h3>
                      <div className="grid grid-cols-3 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-sm font-medium">SAT</Label>
                          <Input type="number" placeholder="1600" value={formData.sat_score} onChange={e => setFormData(p => ({ ...p, sat_score: e.target.value }))} className="h-10 rounded-xl" />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-sm font-medium">IELTS</Label>
                          <Input type="number" step="0.5" placeholder="7.0" value={formData.ielts_score} onChange={e => setFormData(p => ({ ...p, ielts_score: e.target.value }))} className="h-10 rounded-xl" />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-sm font-medium">TOEFL</Label>
                          <Input type="number" placeholder="100" value={formData.toefl_score} onChange={e => setFormData(p => ({ ...p, toefl_score: e.target.value }))} className="h-10 rounded-xl" />
                        </div>
                      </div>
                    </div>
                    {/* EC */}
                    <div>
                      <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Qo'shimcha faoliyat</h3>
                      <Textarea placeholder="Har bir faoliyatni yangi qatorda yozing" value={formData.extracurriculars} onChange={e => setFormData(p => ({ ...p, extracurriculars: e.target.value }))} className="min-h-[100px] resize-none rounded-xl" />
                    </div>
                    {/* Save */}
                    <Button onClick={handleSave} disabled={updateProfile.isPending} className="w-full h-11 rounded-xl font-medium">
                      {updateProfile.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                      Saqlash
                    </Button>
                  </div>
                </ScrollArea>
              </SheetContent>
            </Sheet>
          </motion.div>

          {/* ═══ Readiness Score — Hero Card ═══ */}
          <motion.div variants={fadeUp} className="mb-6">
            <div className="rounded-2xl bg-card border border-border/60 p-6 sm:p-8 relative overflow-hidden">
              {/* Subtle gradient orb */}
              <div className={cn("absolute -top-20 -right-20 w-60 h-60 rounded-full opacity-[0.07] blur-3xl bg-gradient-to-br", getScoreGradient())} />

              <div className="flex items-center gap-6 sm:gap-8 relative">
                {/* Ring */}
                <div className="relative shrink-0">
                  <svg className="w-24 h-24 sm:w-28 sm:h-28 -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="40" strokeWidth="6" fill="none" className="stroke-muted/30" />
                    <motion.circle
                      cx="50" cy="50" r="40" strokeWidth="6" fill="none"
                      className={getScoreStroke()}
                      strokeLinecap="round"
                      initial={{ strokeDashoffset: circumference }}
                      animate={{ strokeDashoffset: readiness > 0 ? circumference - (readiness / 10) * circumference : circumference }}
                      transition={{ duration: 1.2, ease: [0.25, 0.46, 0.45, 0.94], delay: 0.3 }}
                      style={{ strokeDasharray: circumference }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <motion.span
                      className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground"
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: 0.5, duration: 0.4 }}
                    >
                      {readiness > 0 ? readiness : "—"}
                    </motion.span>
                    <span className="text-[11px] text-muted-foreground font-medium">/10</span>
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Tayyorlik darajasi</p>
                  <h2 className="text-lg sm:text-xl font-semibold text-foreground mb-2">
                    {readiness >= 7 ? "Ajoyib natija!" : readiness >= 4 ? "Yaxshi yo'ldasiz" : "Sayohatingizni boshlang"}
                  </h2>
                  <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                    {readiness >= 7
                      ? "Siz universitetga topshirish uchun yaxshi tayyorsiz."
                      : "Test natijalari va profilni to'ldiring — har bir qadam sizni maqsadga yaqinlashtiradi."
                    }
                  </p>
                  <Link to="/learning/mock-tests">
                    <Button size="sm" className="rounded-xl h-9 text-sm font-medium group">
                      Test topshirish
                      <ArrowRight className="h-3.5 w-3.5 ml-1.5 group-hover:translate-x-0.5 transition-transform" />
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>

          {/* ═══ Academic Scores ═══ */}
          <motion.div variants={fadeUp} className="mb-6">
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "SAT", value: profile?.sat_score, max: 1600 },
                { label: "IELTS", value: profile?.ielts_score, max: 9 },
                { label: "TOEFL", value: profile?.toefl_score, max: 120 },
              ].map(item => (
                <div key={item.label} className="rounded-2xl bg-card border border-border/60 p-4 sm:p-5 text-center">
                  <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mb-2">{item.label}</p>
                  <p className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
                    {item.value || "—"}
                  </p>
                  {item.value && (
                    <div className="mt-3 h-1 rounded-full bg-muted overflow-hidden">
                      <motion.div
                        className="h-full rounded-full bg-primary"
                        initial={{ width: 0 }}
                        animate={{ width: `${(Number(item.value) / item.max) * 100}%` }}
                        transition={{ duration: 0.8, ease: "easeOut", delay: 0.4 }}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </motion.div>

          {/* ═══ Info Cards Row ═══ */}
          <motion.div variants={fadeUp} className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
            {/* Target Countries */}
            <div className="rounded-2xl bg-card border border-border/60 p-5">
              <div className="flex items-center gap-2 mb-3">
                <Globe className="w-4 h-4 text-muted-foreground" />
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Maqsadli mamlakatlar</p>
              </div>
              {(profile?.target_countries?.length || 0) > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {profile?.target_countries?.map(c => (
                    <span key={c} className="px-2.5 py-1 text-xs font-medium rounded-lg bg-muted text-foreground">
                      {c}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Hali tanlanmagan</p>
              )}
            </div>

            {/* Subscription */}
            <div className="rounded-2xl bg-card border border-border/60 p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Crown className="w-4 h-4 text-muted-foreground" />
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Obuna</p>
                </div>
                <Badge variant="secondary" className="rounded-lg text-xs font-medium">
                  {tierLabel}
                </Badge>
              </div>
              <div className="space-y-2.5">
                {[
                  { label: "AI Ustoz", used: limits.ai_requests.used, max: limits.ai_requests.max },
                  { label: "Qaydlar", used: limits.notes_created.used, max: limits.notes_created.max },
                ].map(item => (
                  <div key={item.label}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-muted-foreground">{item.label}</span>
                      <span className="text-xs font-medium text-foreground">{item.used}/{item.max}</span>
                    </div>
                    <div className="h-1 rounded-full bg-muted overflow-hidden">
                      <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.min((item.used / item.max) * 100, 100)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
              {tier === "free" && (
                <Link to="/pricing" className="block mt-3">
                  <Button variant="ghost" size="sm" className="w-full h-8 text-xs rounded-lg text-muted-foreground hover:text-foreground group">
                    Obunani yangilash
                    <ChevronRight className="h-3 w-3 ml-auto group-hover:translate-x-0.5 transition-transform" />
                  </Button>
                </Link>
              )}
            </div>
          </motion.div>

          {/* ═══ Quick Actions ═══ */}
          <motion.div variants={fadeUp} className="mb-6">
            <div className="grid grid-cols-2 gap-3">
              <Link to="/learning" className="group">
                <div className="rounded-2xl bg-card border border-border/60 p-5 hover:border-primary/30 transition-all duration-300">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-3">
                    <BookOpen className="h-5 w-5 text-primary" />
                  </div>
                  <p className="text-sm font-medium text-foreground">O'rganish</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Darsliklar va kurslar</p>
                </div>
              </Link>
              <Link to="/explore" className="group">
                <div className="rounded-2xl bg-card border border-border/60 p-5 hover:border-primary/30 transition-all duration-300">
                  <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center mb-3">
                    <Globe className="h-5 w-5 text-accent-foreground" />
                  </div>
                  <p className="text-sm font-medium text-foreground">Kashf qilish</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Universitetlar va grantlar</p>
                </div>
              </Link>
            </div>
          </motion.div>

          {/* ═══ Achievements ═══ */}
          <motion.div variants={fadeUp}>
            <AchievementsBoard />
          </motion.div>
        </motion.div>
      </div>
    </Layout>
  );
}
