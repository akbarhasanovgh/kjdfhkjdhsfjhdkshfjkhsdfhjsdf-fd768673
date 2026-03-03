import { Layout } from "@/components/Layout";
import { useProfile } from "@/hooks/useProfile";
import { useUserBadges, useBadges } from "@/hooks/useBadges";
import { useSubscription } from "@/hooks/useSubscription";
import { useAutoAwardBadges } from "@/hooks/useAutoAwardBadges";
import { useAuth } from "@/lib/auth";
import { useMockTestResults } from "@/hooks/useMockTests";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useState, useEffect, useMemo } from "react";
import {
  Loader2, Check, Award, User, MapPin, GraduationCap, Target, FileText, Save, Pencil,
  Crown, Sparkles, Zap, PlayCircle, BookOpen, TrendingUp, Globe, ChevronRight, ArrowRight, Trophy, Lock
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { motion } from "framer-motion";
import * as Icons from "lucide-react";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import { usePT } from "@/hooks/usePlatformTexts";
import { Link } from "react-router-dom";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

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

const MONTHS_UZ = ["Yan", "Fev", "Mar", "Apr", "May", "Iyn", "Iyl", "Avg", "Sen", "Okt", "Noy", "Dek"];

// GitHub-style contribution heatmap — last 20 weeks
function ContributionGraph({ results }: { results: { created_at: string }[] }) {
  const { grid, totalTests, maxCount, monthLabels } = useMemo(() => {
    const now = new Date();
    const WEEKS = 20;
    const startDate = new Date(now);
    startDate.setDate(startDate.getDate() - WEEKS * 7 + (7 - now.getDay()));
    startDate.setHours(0, 0, 0, 0);

    // Count tests per day
    const countMap: Record<string, number> = {};
    let total = 0;
    for (const r of results) {
      const d = new Date(r.created_at);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      countMap[key] = (countMap[key] || 0) + 1;
      total++;
    }

    // Build grid: columns = weeks, rows = days (Sun-Sat)
    const weeks: { date: Date; count: number }[][] = [];
    let max = 0;
    const current = new Date(startDate);
    // Align to Sunday
    current.setDate(current.getDate() - current.getDay());

    for (let w = 0; w < WEEKS; w++) {
      const week: { date: Date; count: number }[] = [];
      for (let d = 0; d < 7; d++) {
        const day = new Date(current);
        const key = `${day.getFullYear()}-${day.getMonth()}-${day.getDate()}`;
        const c = countMap[key] || 0;
        if (c > max) max = c;
        week.push({ date: day, count: c });
        current.setDate(current.getDate() + 1);
      }
      weeks.push(week);
    }

    // Month labels
    const labels: { text: string; col: number }[] = [];
    let lastMonth = -1;
    weeks.forEach((week, i) => {
      const m = week[0]?.date.getMonth();
      if (m !== lastMonth) {
        labels.push({ text: MONTHS_UZ[m], col: i });
        lastMonth = m;
      }
    });

    return { grid: weeks, totalTests: total, maxCount: max, monthLabels: labels };
  }, [results]);

  const getColor = (count: number) => {
    if (count === 0) return "bg-muted/30";
    if (maxCount <= 1) return "bg-[hsl(var(--success))]";
    const ratio = count / maxCount;
    if (ratio <= 0.25) return "bg-[hsl(var(--success))]/30";
    if (ratio <= 0.5) return "bg-[hsl(var(--success))]/50";
    if (ratio <= 0.75) return "bg-[hsl(var(--success))]/75";
    return "bg-[hsl(var(--success))]";
  };

  return (
    <div className="rounded-2xl border border-border/50 bg-card p-4 sm:p-5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-[hsl(var(--success))]" />
          <h3 className="text-sm font-bold text-foreground">Test faoliyati</h3>
        </div>
        <span className="text-xs font-semibold text-muted-foreground">
          {totalTests} ta test · oxirgi {grid.length} hafta
        </span>
      </div>

      {/* Month labels */}
      <div className="relative ml-7 mb-1">
        <div className="flex">
          {monthLabels.map((m, i) => (
            <span
              key={i}
              className="text-[10px] text-muted-foreground font-medium absolute"
              style={{ left: `${(m.col / grid.length) * 100}%` }}
            >
              {m.text}
            </span>
          ))}
        </div>
      </div>

      {/* Grid */}
      <div className="flex gap-[3px] mt-4">
        {/* Day labels */}
        <div className="flex flex-col gap-[3px] mr-1 shrink-0">
          {["", "Du", "", "Ch", "", "Ju", ""].map((d, i) => (
            <span key={i} className="text-[9px] text-muted-foreground leading-none h-[12px] sm:h-[14px] flex items-center">{d}</span>
          ))}
        </div>

        {/* Cells */}
        <div className="flex gap-[3px] flex-1 overflow-hidden">
          {grid.map((week, wi) => (
            <div key={wi} className="flex flex-col gap-[3px] flex-1">
              {week.map((day, di) => (
                <Tooltip key={di}>
                  <TooltipTrigger asChild>
                    <div
                      className={cn(
                        "w-full aspect-square rounded-[3px] sm:rounded-[4px] transition-colors cursor-default min-h-[12px] sm:min-h-[14px]",
                        getColor(day.count),
                        day.date > new Date() && "opacity-20"
                      )}
                    />
                  </TooltipTrigger>
                  <TooltipContent side="top" className="text-xs rounded-lg">
                    <p className="font-semibold">{day.count} ta test</p>
                    <p className="text-muted-foreground">{day.date.toLocaleDateString("uz-UZ", { day: "numeric", month: "short", year: "numeric" })}</p>
                  </TooltipContent>
                </Tooltip>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-end gap-1.5 mt-2">
        <span className="text-[10px] text-muted-foreground">Kam</span>
        {["bg-muted/30", "bg-[hsl(var(--success))]/30", "bg-[hsl(var(--success))]/50", "bg-[hsl(var(--success))]/75", "bg-[hsl(var(--success))]"].map((c, i) => (
          <div key={i} className={cn("w-[10px] h-[10px] rounded-[2px]", c)} />
        ))}
        <span className="text-[10px] text-muted-foreground">Ko'p</span>
      </div>
    </div>
  );
}

export default function Profile() {
  const { t } = useTranslation();
  const pt = usePT("profile");
  const { user } = useAuth();
  const { profile, isLoading, updateProfile } = useProfile();
  const { data: userBadges } = useUserBadges();
  const { data: allBadges } = useBadges();
  const { tier, getLimits } = useSubscription();
  const limits = getLimits();
  const { data: testResults } = useMockTestResults();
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

  // Badge data
  const earnedBadges = (userBadges || []).map((ub) => {
    const badge = allBadges?.find((b) => b.id === ub.badge_id);
    return badge ? { ...badge, earned_at: ub.earned_at } : null;
  }).filter(Boolean) as any[];
  const earnedCount = earnedBadges.length;
  const totalBadges = allBadges?.length || 0;

  return (
    <Layout showFooter={false}>
      <div className="h-[calc(100vh-64px)] bg-background overflow-hidden">
        <div className="max-w-[1400px] mx-auto px-3 sm:px-5 lg:px-8 pt-4 sm:pt-5 h-full flex flex-col">

          {/* ═══ Header Row ═══ */}
          <div className="flex items-center justify-between mb-4 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[hsl(var(--success))]/15 flex items-center justify-center">
                <User className="w-5 h-5 text-[hsl(var(--success))]" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-foreground leading-tight">
                  {profile?.full_name?.split(" ")[0] || "Foydalanuvchi"}
                </h1>
                <p className="text-xs text-muted-foreground">
                  {[profile?.grade, profile?.field_of_study, profile?.country].filter(Boolean).join(" · ") || "Profilni to'ldiring"}
                </p>
              </div>
            </div>

            <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
              <SheetTrigger asChild>
                <Button size="sm" variant="outline" className="rounded-full h-9 px-4 text-xs font-semibold border-border">
                  <Pencil className="h-3.5 w-3.5 mr-1.5" />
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
          </div>

          {/* ═══ Main Grid — 3 columns, no scroll ═══ */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 flex-1 min-h-0 pb-3 sm:pb-4">

            {/* ═══ COL 1: Readiness + Scores (3 cols) ═══ */}
            <div className="lg:col-span-3 flex flex-col gap-3 min-h-0">

              {/* Readiness Score — compact */}
              <div className="rounded-2xl border border-border/50 bg-card p-4 flex-1 flex flex-col items-center justify-center">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Tayyorlik</p>
                <div className="relative">
                  <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="40" strokeWidth="7" fill="none" className="stroke-muted/20" />
                    <motion.circle
                      cx="50" cy="50" r="40" strokeWidth="7" fill="none"
                      stroke="hsl(var(--success))"
                      strokeLinecap="round"
                      initial={{ strokeDashoffset: circumference }}
                      animate={{ strokeDashoffset: readiness > 0 ? circumference - (readiness / 10) * circumference : circumference }}
                      transition={{ duration: 1, ease: "easeOut", delay: 0.2 }}
                      style={{ strokeDasharray: circumference }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-3xl font-black text-foreground">{readiness > 0 ? readiness : "—"}</span>
                    <span className="text-[10px] text-muted-foreground font-bold">/10</span>
                  </div>
                </div>
                <p className="text-[11px] font-semibold text-[hsl(var(--success))] mt-2 uppercase tracking-wider">
                  {readiness >= 7 ? "Yuqori" : readiness >= 4 ? "O'rta" : "Boshlang'ich"}
                </p>
              </div>

              {/* Test Scores — compact */}
              <div className="rounded-2xl border border-border/50 bg-card p-4">
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">Natijalar</h3>
                <div className="space-y-3">
                  {[
                    { label: "SAT", value: profile?.sat_score, max: 1600, color: "hsl(var(--success))" },
                    { label: "IELTS", value: profile?.ielts_score, max: 9, color: "hsl(215, 100%, 50%)" },
                    { label: "TOEFL", value: profile?.toefl_score, max: 120, color: "hsl(var(--accent))" },
                  ].map(item => (
                    <div key={item.label}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold text-muted-foreground">{item.label}</span>
                        <span className="text-sm font-black text-foreground">{item.value || "—"}</span>
                      </div>
                      <div className="h-2 rounded-full bg-muted/30 overflow-hidden">
                        <motion.div
                          className="h-full rounded-full"
                          style={{ backgroundColor: item.color }}
                          initial={{ width: 0 }}
                          animate={{ width: item.value ? `${(Number(item.value) / item.max) * 100}%` : "0%" }}
                          transition={{ duration: 0.8, ease: "easeOut", delay: 0.3 }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Subscription badge */}
              <div className="rounded-2xl border border-border/50 bg-card p-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Crown className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm font-bold text-foreground">{tierLabel}</span>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-muted-foreground">AI: {limits.ai_requests.used}/{limits.ai_requests.max}</p>
                </div>
              </div>
            </div>

            {/* ═══ COL 2: Contribution Graph + Quick Actions (6 cols) ═══ */}
            <div className="lg:col-span-6 flex flex-col gap-3 min-h-0">

              {/* GitHub-style contribution heatmap */}
              <ContributionGraph results={testResults || []} />

              {/* Quick actions — 2x2 grid of big cards */}
              <div className="grid grid-cols-2 gap-3 flex-1">
                {[
                  { to: "/learning", icon: BookOpen, label: "O'rganish", desc: "Kurslar va darslar", color: "hsl(215, 100%, 50%)", bg: "hsl(215, 100%, 96%)" },
                  { to: "/explore", icon: Globe, label: "Kashf qilish", desc: "Universitetlar va grantlar", color: "hsl(var(--accent))", bg: "hsl(15, 95%, 96%)" },
                  { to: "/advisor", icon: Sparkles, label: "AI Maslahat", desc: "Shaxsiy yo'l xaritasi", color: "hsl(280, 70%, 55%)", bg: "hsl(280, 70%, 96%)" },
                  { to: "/interactive", icon: Zap, label: "Battle", desc: "Bilimlar bellashuvi", color: "hsl(45, 100%, 45%)", bg: "hsl(45, 100%, 96%)" },
                ].map(item => (
                  <Link key={item.to} to={item.to} className="block group">
                    <div className="rounded-2xl border border-border/50 bg-card p-4 sm:p-5 hover:shadow-lg transition-all duration-300 cursor-pointer group-hover:border-border h-full flex flex-col justify-center">
                      <div
                        className="w-11 h-11 rounded-xl flex items-center justify-center mb-3 transition-transform duration-300 group-hover:scale-110"
                        style={{ backgroundColor: item.bg }}
                      >
                        <item.icon className="h-5 w-5" style={{ color: item.color }} />
                      </div>
                      <p className="text-sm font-bold text-foreground">{item.label}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{item.desc}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {/* ═══ COL 3: Countries + Achievements + CTA (3 cols) ═══ */}
            <div className="lg:col-span-3 flex flex-col gap-3 min-h-0">

              {/* Target Countries */}
              <div className="rounded-2xl border border-border/50 bg-card p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Globe className="w-4 h-4 text-muted-foreground" />
                  <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Mamlakatlar</h3>
                </div>
                {(profile?.target_countries?.length || 0) > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {profile?.target_countries?.slice(0, 6).map(c => (
                      <span key={c} className="px-2.5 py-1 text-[11px] font-semibold rounded-full bg-muted text-foreground">
                        {c}
                      </span>
                    ))}
                    {(profile?.target_countries?.length || 0) > 6 && (
                      <span className="px-2.5 py-1 text-[11px] font-semibold rounded-full bg-muted text-muted-foreground">
                        +{(profile?.target_countries?.length || 0) - 6}
                      </span>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">Hali tanlanmagan</p>
                )}
              </div>

              {/* Achievements — compact inline */}
              <div className="rounded-2xl border border-border/50 bg-card p-4 flex-1 flex flex-col">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-[hsl(45,100%,55%)]" />
                    <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Yutuqlar</h3>
                  </div>
                  <span className="text-[10px] font-semibold text-muted-foreground">{earnedCount}/{totalBadges}</span>
                </div>

                {earnedCount === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center">
                    <div className="w-12 h-12 rounded-xl bg-muted/30 flex items-center justify-center mb-2">
                      <Trophy className="w-5 h-5 text-muted-foreground/40" />
                    </div>
                    <p className="text-xs text-muted-foreground text-center">Platformani o'rganing va badge'lar oching</p>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2 content-start">
                    {earnedBadges.slice(0, 8).map((badge: any, i: number) => (
                      <Tooltip key={badge.id}>
                        <TooltipTrigger asChild>
                          <motion.div
                            initial={{ opacity: 0, scale: 0.85 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: i * 0.03, duration: 0.25 }}
                            className="cursor-pointer"
                          >
                            <div className="w-11 h-11 rounded-xl flex items-center justify-center border border-border/40 bg-card hover:shadow-md transition-all hover:scale-110">
                              {badge.icon?.startsWith("http") ? (
                                <img src={badge.icon} alt={badge.name} className="w-7 h-7 rounded-lg object-cover" />
                              ) : (
                                <span className="text-lg select-none">{badge.icon?.length <= 2 ? badge.icon : "🏅"}</span>
                              )}
                            </div>
                          </motion.div>
                        </TooltipTrigger>
                        <TooltipContent side="left" className="rounded-xl border border-border/50 bg-card shadow-lg">
                          <p className="font-bold text-sm">{badge.name}</p>
                          <p className="text-xs text-muted-foreground">{badge.description || "Olingan!"}</p>
                        </TooltipContent>
                      </Tooltip>
                    ))}
                    {/* Locked placeholders */}
                    {Array.from({ length: Math.min(3, totalBadges - earnedCount) }).map((_, i) => (
                      <div key={`locked-${i}`} className="w-11 h-11 rounded-xl flex items-center justify-center border border-dashed border-border/30 bg-muted/10">
                        <Lock className="w-3 h-3 text-muted-foreground/25" />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Big CTA */}
              <Link to="/learning/mock-tests" className="block">
                <Button className="w-full h-14 rounded-2xl font-bold text-base bg-[hsl(var(--success))] hover:bg-[hsl(var(--success))]/90 text-[hsl(var(--success-foreground))] shadow-lg shadow-[hsl(var(--success))]/20">
                  Test topshirish
                  <ArrowRight className="h-5 w-5 ml-2" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
