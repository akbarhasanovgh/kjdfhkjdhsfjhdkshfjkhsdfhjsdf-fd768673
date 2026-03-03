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
  Crown, Sparkles, Zap, PlayCircle, BookOpen, TrendingUp, Globe, ChevronRight, ArrowRight,
  Trophy, Flame, Star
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

const fadeIn = {
  initial: { opacity: 0, y: 12 },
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
  const circumference = 2 * Math.PI * 44;

  const days = ["Du", "Se", "Cho", "Pa", "Ju", "Sh", "Ya"];
  const today = new Date().getDay();
  // Convert Sunday=0 to Monday=0 format
  const todayIdx = today === 0 ? 6 : today - 1;

  return (
    <Layout showFooter={false}>
      <div className="min-h-[calc(100vh-64px)] bg-background">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 sm:pt-10">

          {/* ═══ Page Header — Brilliant style ═══ */}
          <motion.div {...fadeIn} transition={{ duration: 0.4 }} className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
                Salom, {profile?.full_name?.split(" ")[0] || "Foydalanuvchi"} 👋
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground mt-1">
                {[profile?.grade, profile?.field_of_study].filter(Boolean).join(" · ") || "Profilingizni to'ldiring"}
              </p>
            </div>

            <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
              <SheetTrigger asChild>
                <Button size="lg" variant="outline" className="rounded-full h-11 px-6 text-sm font-semibold border-border">
                  <Pencil className="h-4 w-4 mr-2" />
                  Tahrirlash
                </Button>
              </SheetTrigger>
              <SheetContent className="w-full sm:max-w-md border-l border-border p-0 overflow-hidden">
                <SheetHeader className="px-6 py-5 border-b border-border">
                  <SheetTitle className="text-lg font-bold">Profilni tahrirlash</SheetTitle>
                </SheetHeader>
                <ScrollArea className="h-[calc(100vh-80px)]">
                  <div className="px-6 py-6 space-y-6">
                    <div>
                      <h3 className="text-[13px] font-semibold text-muted-foreground mb-3">Joylashuv va sinf</h3>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-[13px] font-medium">Mamlakat</Label>
                          <Select value={formData.country} onValueChange={v => setFormData(p => ({ ...p, country: v }))}>
                            <SelectTrigger className="h-11 rounded-full"><SelectValue placeholder="Tanlang" /></SelectTrigger>
                            <SelectContent><ScrollArea className="h-[250px]">{ALL_COUNTRIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</ScrollArea></SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-[13px] font-medium">Sinf</Label>
                          <Select value={formData.grade} onValueChange={v => setFormData(p => ({ ...p, grade: v }))}>
                            <SelectTrigger className="h-11 rounded-full"><SelectValue placeholder="Tanlang" /></SelectTrigger>
                            <SelectContent>{GRADES.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                    <div>
                      <h3 className="text-[13px] font-semibold text-muted-foreground mb-3">Qiziqish sohasi</h3>
                      <Select value={formData.field_of_study} onValueChange={v => setFormData(p => ({ ...p, field_of_study: v }))}>
                        <SelectTrigger className="h-11 rounded-full"><SelectValue placeholder="Tanlang" /></SelectTrigger>
                        <SelectContent><ScrollArea className="h-[250px]">{ALL_MAJORS.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}</ScrollArea></SelectContent>
                      </Select>
                    </div>
                    <div>
                      <h3 className="text-[13px] font-semibold text-muted-foreground mb-3">Maqsadli mamlakatlar <span className="text-muted-foreground/60">({formData.target_countries.length})</span></h3>
                      <div className="flex flex-wrap gap-1.5">
                        {TARGET_COUNTRIES.map(c => (
                          <Button key={c} size="sm" variant="outline" onClick={() => toggleTargetCountry(c)}
                            className={cn("h-8 text-xs px-3 rounded-full transition-all",
                              formData.target_countries.includes(c) ? "bg-[hsl(var(--success))] text-[hsl(var(--success-foreground))] border-[hsl(var(--success))]" : "hover:bg-muted"
                            )}>
                            {formData.target_countries.includes(c) && <Check className="h-3 w-3 mr-1" />}{c}
                          </Button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h3 className="text-[13px] font-semibold text-muted-foreground mb-3">Test natijalari</h3>
                      <div className="grid grid-cols-3 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-[13px] font-medium">SAT</Label>
                          <Input type="number" placeholder="1600" value={formData.sat_score} onChange={e => setFormData(p => ({ ...p, sat_score: e.target.value }))} className="h-11 rounded-full" />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-[13px] font-medium">IELTS</Label>
                          <Input type="number" step="0.5" placeholder="7.0" value={formData.ielts_score} onChange={e => setFormData(p => ({ ...p, ielts_score: e.target.value }))} className="h-11 rounded-full" />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-[13px] font-medium">TOEFL</Label>
                          <Input type="number" placeholder="100" value={formData.toefl_score} onChange={e => setFormData(p => ({ ...p, toefl_score: e.target.value }))} className="h-11 rounded-full" />
                        </div>
                      </div>
                    </div>
                    <div>
                      <h3 className="text-[13px] font-semibold text-muted-foreground mb-3">Qo'shimcha faoliyat</h3>
                      <Textarea placeholder="Har bir faoliyatni yangi qatorda yozing" value={formData.extracurriculars} onChange={e => setFormData(p => ({ ...p, extracurriculars: e.target.value }))} className="min-h-[100px] resize-none rounded-2xl" />
                    </div>
                    <Button onClick={handleSave} disabled={updateProfile.isPending} className="w-full h-12 rounded-full font-semibold text-base bg-[hsl(var(--success))] hover:bg-[hsl(var(--success))]/90 text-[hsl(var(--success-foreground))]">
                      {updateProfile.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                      Saqlash
                    </Button>
                  </div>
                </ScrollArea>
              </SheetContent>
            </Sheet>
          </motion.div>

          {/* ═══ Two-Column Brilliant Layout ═══ */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

            {/* ═══ LEFT COLUMN ═══ */}
            <div className="space-y-5">

              {/* Streak / Activity Card */}
              <motion.div {...fadeIn} transition={{ duration: 0.4, delay: 0.05 }}>
                <div className="rounded-2xl border border-border/50 bg-card p-6">
                  <div className="flex items-center justify-between mb-5">
                    <div className="flex items-center gap-3">
                      <span className="text-4xl font-black text-foreground">{readiness > 0 ? readiness : "—"}</span>
                      <Zap className="h-6 w-6 text-[hsl(45,100%,55%)] fill-[hsl(45,100%,55%)]" />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Trophy className="h-4 w-4 text-muted-foreground" />
                      <span className="text-xs font-semibold text-muted-foreground">/10 ball</span>
                    </div>
                  </div>

                  {/* Weekly streak dots */}
                  <div className="flex items-center justify-between">
                    {days.map((day, i) => (
                      <div key={day} className="flex flex-col items-center gap-2">
                        <div className={cn(
                          "w-11 h-11 rounded-full flex items-center justify-center transition-all",
                          i === todayIdx
                            ? "bg-[hsl(var(--success))] text-[hsl(var(--success-foreground))] shadow-md"
                            : i < todayIdx
                              ? "bg-muted text-muted-foreground"
                              : "bg-muted/40 text-muted-foreground/40"
                        )}>
                          <Zap className="h-4 w-4" />
                        </div>
                        <span className={cn(
                          "text-xs font-semibold",
                          i === todayIdx ? "text-foreground" : "text-muted-foreground"
                        )}>{day}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>

              {/* Score Cards */}
              <motion.div {...fadeIn} transition={{ duration: 0.4, delay: 0.1 }}>
                <div className="rounded-2xl border border-border/50 bg-card p-6">
                  <h3 className="text-base font-bold text-foreground mb-4">Test natijalari</h3>
                  <div className="space-y-4">
                    {[
                      { label: "SAT", value: profile?.sat_score, max: 1600, color: "hsl(var(--success))" },
                      { label: "IELTS", value: profile?.ielts_score, max: 9, color: "hsl(215, 100%, 50%)" },
                      { label: "TOEFL", value: profile?.toefl_score, max: 120, color: "hsl(var(--accent))" },
                    ].map(item => (
                      <div key={item.label} className="flex items-center gap-4">
                        <span className="text-sm font-bold text-muted-foreground w-14">{item.label}</span>
                        <div className="flex-1">
                          <div className="h-3 rounded-full bg-muted/40 overflow-hidden">
                            <motion.div
                              className="h-full rounded-full"
                              style={{ backgroundColor: item.color }}
                              initial={{ width: 0 }}
                              animate={{ width: item.value ? `${(Number(item.value) / item.max) * 100}%` : "0%" }}
                              transition={{ duration: 0.8, ease: "easeOut", delay: 0.3 }}
                            />
                          </div>
                        </div>
                        <span className="text-lg font-bold text-foreground w-16 text-right">
                          {item.value || "—"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>

              {/* Target Countries */}
              <motion.div {...fadeIn} transition={{ duration: 0.4, delay: 0.15 }}>
                <div className="rounded-2xl border border-border/50 bg-card p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Globe className="w-5 h-5 text-muted-foreground" />
                    <h3 className="text-base font-bold text-foreground">Maqsadli mamlakatlar</h3>
                  </div>
                  {(profile?.target_countries?.length || 0) > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {profile?.target_countries?.map(c => (
                        <span key={c} className="px-3 py-1.5 text-sm font-semibold rounded-full bg-muted text-foreground">
                          {c}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">Hali tanlanmagan — profilni tahrirlang</p>
                  )}
                </div>
              </motion.div>

              {/* Subscription */}
              <motion.div {...fadeIn} transition={{ duration: 0.4, delay: 0.2 }}>
                <div className="rounded-2xl border border-border/50 bg-card p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Crown className="w-5 h-5 text-muted-foreground" />
                      <h3 className="text-base font-bold text-foreground">Obuna</h3>
                    </div>
                    <span className={cn(
                      "px-3 py-1 text-xs font-bold rounded-full",
                      tier === "elite" ? "bg-[hsl(var(--accent))]/10 text-accent" :
                      tier === "premium" ? "bg-[hsl(var(--success))]/10 text-[hsl(var(--success))]" :
                      "bg-muted text-muted-foreground"
                    )}>
                      {tierLabel}
                    </span>
                  </div>
                  <div className="space-y-3">
                    {[
                      { label: "AI Ustoz", used: limits.ai_requests.used, max: limits.ai_requests.max },
                      { label: "Qaydlar", used: limits.notes_created.used, max: limits.notes_created.max },
                    ].map(item => (
                      <div key={item.label}>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-sm text-muted-foreground font-medium">{item.label}</span>
                          <span className="text-sm font-bold text-foreground">{item.used}/{item.max}</span>
                        </div>
                        <div className="h-2 rounded-full bg-muted/40 overflow-hidden">
                          <div className="h-full rounded-full bg-[hsl(var(--success))] transition-all" style={{ width: `${Math.min((item.used / item.max) * 100, 100)}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                  {tier === "free" && (
                    <Link to="/pricing" className="block mt-4">
                      <Button className="w-full h-12 rounded-full font-semibold text-sm bg-[hsl(var(--success))] hover:bg-[hsl(var(--success))]/90 text-[hsl(var(--success-foreground))]">
                        Obunani yangilash
                        <ChevronRight className="h-4 w-4 ml-2" />
                      </Button>
                    </Link>
                  )}
                </div>
              </motion.div>
            </div>

            {/* ═══ RIGHT COLUMN ═══ */}
            <div className="space-y-5">

              {/* Readiness / Main CTA Card */}
              <motion.div {...fadeIn} transition={{ duration: 0.4, delay: 0.08 }}>
                <div className="rounded-2xl border border-border/50 bg-card p-6">
                  <h3 className="text-xl font-bold text-foreground text-center mb-1">Tayyorlik darajasi</h3>
                  <p className="text-sm font-semibold text-[hsl(var(--success))] text-center mb-6 uppercase tracking-wider">
                    {readiness >= 7 ? "YUQORI DARAJA" : readiness >= 4 ? "O'RTA DARAJA" : "BOSHLANG'ICH"}
                  </p>

                  {/* Big circle */}
                  <div className="flex justify-center mb-6">
                    <div className="relative">
                      <svg className="w-36 h-36 -rotate-90" viewBox="0 0 100 100">
                        <circle cx="50" cy="50" r="44" strokeWidth="6" fill="none" className="stroke-muted/20" />
                        <motion.circle
                          cx="50" cy="50" r="44" strokeWidth="6" fill="none"
                          stroke="hsl(var(--success))"
                          strokeLinecap="round"
                          initial={{ strokeDashoffset: circumference }}
                          animate={{ strokeDashoffset: readiness > 0 ? circumference - (readiness / 10) * circumference : circumference }}
                          transition={{ duration: 1, ease: "easeOut", delay: 0.3 }}
                          style={{ strokeDasharray: circumference }}
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <motion.span
                          className="text-4xl font-black text-foreground"
                          initial={{ scale: 0.8, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ delay: 0.5, duration: 0.3 }}
                        >
                          {readiness > 0 ? readiness : "—"}
                        </motion.span>
                        <span className="text-xs text-muted-foreground font-bold">/10</span>
                      </div>
                    </div>
                  </div>

                  <p className="text-center text-sm text-muted-foreground mb-6">
                    {readiness >= 7
                      ? "Siz universitetga topshirish uchun yaxshi tayyorsiz!"
                      : "Test natijalari va profilni to'ldiring — har bir qadam sizni maqsadga yaqinlashtiradi."
                    }
                  </p>

                  {/* Completion steps */}
                  <div className="space-y-2.5 mb-6">
                    {[
                      { label: "Mamlakat tanlash", done: !!profile?.country, icon: MapPin },
                      { label: "Qiziqish sohasi", done: !!profile?.field_of_study, icon: GraduationCap },
                      { label: "Maqsadli mamlakatlar", done: (profile?.target_countries?.length || 0) > 0, icon: Globe },
                      { label: "Test natijalari", done: !!profile?.sat_score || !!profile?.ielts_score, icon: FileText },
                    ].map(item => (
                      <div key={item.label} className="flex items-center gap-3 py-2">
                        <div className={cn(
                          "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
                          item.done ? "bg-[hsl(var(--success))]/15" : "bg-muted/60"
                        )}>
                          {item.done
                            ? <Check className="h-4 w-4 text-[hsl(var(--success))]" />
                            : <item.icon className="h-4 w-4 text-muted-foreground" />
                          }
                        </div>
                        <span className={cn(
                          "text-sm font-medium",
                          item.done ? "text-foreground" : "text-muted-foreground"
                        )}>{item.label}</span>
                        {item.done && (
                          <Check className="h-4 w-4 text-[hsl(var(--success))] ml-auto" />
                        )}
                      </div>
                    ))}
                  </div>

                  <Link to="/learning/mock-tests">
                    <Button className="w-full h-14 rounded-full font-bold text-base bg-[hsl(var(--success))] hover:bg-[hsl(var(--success))]/90 text-[hsl(var(--success-foreground))]">
                      Test topshirish
                      <ArrowRight className="h-5 w-5 ml-2" />
                    </Button>
                  </Link>
                </div>
              </motion.div>

              {/* Quick Actions — Big buttons */}
              <motion.div {...fadeIn} transition={{ duration: 0.4, delay: 0.15 }}>
                <h3 className="text-base font-bold text-foreground mb-3">Davom eting</h3>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { to: "/learning", icon: BookOpen, label: "O'rganish", desc: "Darsliklar va kurslar", color: "hsl(215, 100%, 50%)" },
                    { to: "/explore", icon: Globe, label: "Kashf qilish", desc: "Universitetlar va grantlar", color: "hsl(var(--accent))" },
                    { to: "/advisor", icon: Sparkles, label: "AI Maslahat", desc: "Shaxsiy yo'l xaritasi", color: "hsl(340, 80%, 75%)" },
                    { to: "/interactive", icon: Zap, label: "Battle", desc: "Bilimlar bellashuvi", color: "hsl(45, 100%, 55%)" },
                  ].map(item => (
                    <Link key={item.to} to={item.to}>
                      <div className="rounded-2xl border border-border/50 bg-card p-5 hover:shadow-md transition-shadow cursor-pointer h-full">
                        <div
                          className="w-12 h-12 rounded-xl flex items-center justify-center mb-3"
                          style={{ backgroundColor: `${item.color}15` }}
                        >
                          <item.icon className="h-5 w-5" style={{ color: item.color }} />
                        </div>
                        <p className="text-sm font-bold text-foreground">{item.label}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{item.desc}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </motion.div>
            </div>
          </div>

          {/* ═══ Achievements — Full Width ═══ */}
          <motion.div {...fadeIn} transition={{ duration: 0.4, delay: 0.25 }} className="mt-5">
            <AchievementsBoard />
          </motion.div>
        </div>
      </div>
    </Layout>
  );
}
