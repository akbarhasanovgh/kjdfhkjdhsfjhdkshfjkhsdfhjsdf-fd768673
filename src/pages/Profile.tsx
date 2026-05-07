import { SidebarLayout } from "@/components/SidebarLayout";
import { SeasonalBackdrop } from "@/components/SeasonalBackdrop";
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
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import { useState, useEffect } from "react";
import {
  Loader2, Check, Award, User, MapPin, GraduationCap, Target, FileText, Save, Pencil,
  Crown, Sparkles, BookOpen, Globe, ChevronRight, Presentation, Play, Mail, LogOut
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { AchievementsBoard } from "@/components/dashboard/AchievementsBoard";
import { Link, useNavigate } from "react-router-dom";
import { AvatarPicker } from "@/components/profile/AvatarPicker";
import { ReferralSection } from "@/components/profile/ReferralSection";
import {
  sanitizeSatInput, normalizeSatScore,
  sanitizeIeltsInput, normalizeIeltsScore,
  sanitizeToeflInput, normalizeToeflScore,
} from "@/lib/testScoreFormat";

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

const fadeIn = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
};

export default function Profile() {
  const { user, signOut } = useAuth();
  const { profile, isLoading, updateProfile } = useProfile();
  useUserBadges();
  const { tier } = useSubscription();
  const [sheetOpen, setSheetOpen] = useState(false);
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate("/auth");
  };

  useAutoAwardBadges();

  const [formData, setFormData] = useState({
    country: "", grade: "", field_of_study: "", target_countries: [] as string[],
    sat_score: "", ielts_score: "", toefl_score: "", extracurriculars: "",
    avatar_url: "",
  });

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
      sat_score: normalizeSatScore(formData.sat_score),
      ielts_score: normalizeIeltsScore(formData.ielts_score),
      toefl_score: normalizeToeflScore(formData.toefl_score),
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
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      </SidebarLayout>
    );
  }

  const tierLabel = tier === "elite" ? "Ivy" : tier === "premium" ? "Scholar" : "Bepul";

  const quickLinks = [
    { to: "/learning/board", icon: Presentation, label: "Doska" },
    { to: "/learning/courses", icon: Play, label: "Kurslar" },
    { to: "/portfolio", icon: FileText, label: "Portfolio" },
    { to: "/pricing", icon: Crown, label: "Obuna" },
  ];

  const SCORES = [
    { label: "SAT", value: profile?.sat_score, max: 1600, tone: "from-primary/15 to-primary/0 text-primary ring-primary/20" },
    { label: "IELTS", value: profile?.ielts_score, max: 9, tone: "from-primary/15 to-primary/0 text-primary ring-primary/20" },
    { label: "TOEFL", value: profile?.toefl_score, max: 120, tone: "from-primary/15 to-primary/0 text-primary ring-primary/20" },
  ];

  return (
    <SidebarLayout>
      <div className="relative min-h-[calc(100vh-3.5rem)] overflow-hidden">
        {/* Seasonal ambient layer — petals/leaves/snow per device season */}
        <SeasonalBackdrop />
        {/* Ambient background glows */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-[520px] w-[760px] rounded-full bg-gradient-to-br from-primary/20 via-primary/10 to-transparent blur-3xl" />
          <div className="absolute top-60 -right-32 h-[360px] w-[360px] rounded-full bg-gradient-to-br from-primary/15 to-transparent blur-3xl" />
          <div className="absolute top-[480px] -left-24 h-[280px] w-[280px] rounded-full bg-gradient-to-br from-amber-500/10 to-transparent blur-3xl" />
        </div>

        {/* Subtle dot grid */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage: "radial-gradient(circle, hsl(var(--foreground)) 1px, transparent 1px)",
            backgroundSize: "22px 22px",
          }}
        />

        <div className="container-app relative max-w-4xl pt-[clamp(1.5rem,3vw,3rem)] pb-[clamp(2.5rem,5vw,4rem)]">

          {/* ═══ Hero Identity Card ═══ */}
          <motion.div {...fadeIn} className="mb-6">
            <div className="relative rounded-[2rem] bg-card/70 backdrop-blur-xl border border-border/60 shadow-[0_20px_70px_-20px_hsl(var(--foreground)/0.18)] overflow-hidden">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 opacity-70"
                style={{ background: "radial-gradient(ellipse 80% 60% at 50% 0%, hsl(var(--primary) / 0.08), transparent 70%)" }}
              />

              <div className="relative p-6 sm:p-8">
                <div className="flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-6">
                  {/* Avatar */}
                  <div className="relative shrink-0">
                    <div className="absolute -inset-1 rounded-full bg-gradient-to-br from-primary/30 via-primary/20 to-primary/20 blur-md" />
                    <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-card border border-border/60 overflow-hidden flex items-center justify-center">
                      {profile?.avatar_url ? (
                        <img src={profile.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                      ) : (
                        <User className="h-9 w-9 sm:h-11 sm:w-11 text-muted-foreground" />
                      )}
                    </div>
                  </div>

                  {/* Identity */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                      <h1 className="text-title truncate">
                        {profile?.full_name || "Profil"}
                      </h1>
                      <span className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ring-inset",
                        tier === "elite"
                          ? "bg-gradient-to-r from-amber-500/15 to-primary/10 text-amber-600 dark:text-amber-400 ring-amber-500/20"
                          : tier === "premium"
                            ? "bg-primary/10 text-primary ring-primary/20"
                            : "bg-muted text-muted-foreground ring-border/60"
                      )}>
                        {tier === "elite" ? <Sparkles className="h-3 w-3" /> : <Crown className="h-3 w-3" />}
                        {tierLabel}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-sm text-muted-foreground mb-3">
                      <Mail className="h-3.5 w-3.5" />
                      <span className="truncate">{profile?.email || user?.email}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {profile?.country && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-muted/60 backdrop-blur px-2.5 py-1 text-xs font-medium text-foreground/80 ring-1 ring-inset ring-border/40">
                          <MapPin className="h-3 w-3" /> {profile.country}
                        </span>
                      )}
                      {profile?.grade && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-muted/60 backdrop-blur px-2.5 py-1 text-xs font-medium text-foreground/80 ring-1 ring-inset ring-border/40">
                          <GraduationCap className="h-3 w-3" /> {profile.grade}
                        </span>
                      )}
                      {profile?.field_of_study && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-muted/60 backdrop-blur px-2.5 py-1 text-xs font-medium text-foreground/80 ring-1 ring-inset ring-border/40">
                          <BookOpen className="h-3 w-3" /> {profile.field_of_study}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2 shrink-0">
                    <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
                      <SheetTrigger asChild>
                        <Button
                          size="sm"
                          className="rounded-full h-10 px-5 text-sm font-medium bg-foreground text-background hover:bg-foreground/90"
                        >
                          <Pencil className="h-3.5 w-3.5 mr-1.5" />
                          Tahrirlash
                        </Button>
                      </SheetTrigger>
                    <SheetContent
                      side="right"
                      className="w-full sm:max-w-lg md:max-w-xl p-0 overflow-hidden border-l border-border/60"
                    >
                      <SheetHeader className="px-4 sm:px-6 py-4 sm:py-5 border-b border-border/60">
                        <SheetTitle className="text-base sm:text-lg font-semibold tracking-tight flex items-center gap-2">
                          <Pencil className="h-4 w-4 text-muted-foreground" /> Profilni tahrirlash
                        </SheetTitle>
                      </SheetHeader>
                      <ScrollArea className="h-[calc(100dvh-64px)] sm:h-[calc(100dvh-80px)]">
                        <div className="px-4 sm:px-6 py-5 sm:py-6 space-y-6 sm:space-y-7 pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
                          <div>
                            <h3 className="text-[11px] sm:text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">Profil rasmi</h3>
                            <AvatarPicker
                              value={formData.avatar_url}
                              onChange={(url) => setFormData(p => ({ ...p, avatar_url: url || "" }))}
                            />
                          </div>

                          <div>
                            <h3 className="text-[11px] sm:text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">Joylashuv va sinf</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div className="space-y-1.5">
                                <Label className="text-xs">Mamlakat</Label>
                                <Select value={formData.country} onValueChange={v => setFormData(p => ({ ...p, country: v }))}>
                                  <SelectTrigger className="h-11 sm:h-10 rounded-xl"><SelectValue placeholder="Tanlang" /></SelectTrigger>
                                  <SelectContent><ScrollArea className="h-[250px]">{ALL_COUNTRIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</ScrollArea></SelectContent>
                                </Select>
                              </div>
                              <div className="space-y-1.5">
                                <Label className="text-xs">Sinf</Label>
                                <Select value={formData.grade} onValueChange={v => setFormData(p => ({ ...p, grade: v }))}>
                                  <SelectTrigger className="h-11 sm:h-10 rounded-xl"><SelectValue placeholder="Tanlang" /></SelectTrigger>
                                  <SelectContent>{GRADES.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
                                </Select>
                              </div>
                            </div>
                          </div>

                          <div>
                            <h3 className="text-[11px] sm:text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">Qiziqish sohasi</h3>
                            <Select value={formData.field_of_study} onValueChange={v => setFormData(p => ({ ...p, field_of_study: v }))}>
                              <SelectTrigger className="h-11 sm:h-10 rounded-xl"><SelectValue placeholder="Tanlang" /></SelectTrigger>
                              <SelectContent><ScrollArea className="h-[250px]">{ALL_MAJORS.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}</ScrollArea></SelectContent>
                            </Select>
                          </div>

                          <div>
                            <h3 className="text-[11px] sm:text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">
                              Maqsadli mamlakatlar <span className="normal-case text-foreground/50">({formData.target_countries.length})</span>
                            </h3>
                            <div className="flex flex-wrap gap-1.5">
                              {TARGET_COUNTRIES.map(c => (
                                <button
                                  key={c}
                                  type="button"
                                  onClick={() => toggleTargetCountry(c)}
                                  className={cn(
                                    "inline-flex items-center gap-1 rounded-full px-3 py-2 sm:py-1.5 text-xs font-medium ring-1 ring-inset transition-all",
                                    formData.target_countries.includes(c)
                                      ? "bg-foreground text-background ring-foreground"
                                      : "bg-muted/60 text-foreground/80 ring-border/60 hover:bg-muted"
                                  )}
                                >
                                  {formData.target_countries.includes(c) && <Check className="h-3 w-3" />}{c}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <h3 className="text-[11px] sm:text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">Test natijalari</h3>
                            <div className="grid grid-cols-3 gap-2 sm:gap-3">
                              <div className="space-y-1.5">
                                <Label className="text-xs">SAT</Label>
                                <Input
                                  type="text"
                                  inputMode="numeric"
                                  placeholder="1600"
                                  value={formData.sat_score}
                                  onChange={e => setFormData(p => ({ ...p, sat_score: sanitizeSatInput(e.target.value) }))}
                                  onBlur={() => setFormData(p => {
                                    const n = normalizeSatScore(p.sat_score);
                                    return { ...p, sat_score: n === null ? "" : String(n) };
                                  })}
                                  className="h-11 sm:h-10 rounded-xl"
                                />
                              </div>
                              <div className="space-y-1.5">
                                <Label className="text-xs">IELTS</Label>
                                <Input
                                  type="text"
                                  inputMode="decimal"
                                  placeholder="7.0"
                                  value={formData.ielts_score}
                                  onChange={e => setFormData(p => ({ ...p, ielts_score: sanitizeIeltsInput(e.target.value) }))}
                                  onBlur={() => setFormData(p => {
                                    const n = normalizeIeltsScore(p.ielts_score);
                                    return { ...p, ielts_score: n === null ? "" : String(n) };
                                  })}
                                  className="h-11 sm:h-10 rounded-xl"
                                />
                              </div>
                              <div className="space-y-1.5">
                                <Label className="text-xs">TOEFL</Label>
                                <Input
                                  type="text"
                                  inputMode="numeric"
                                  placeholder="100"
                                  value={formData.toefl_score}
                                  onChange={e => setFormData(p => ({ ...p, toefl_score: sanitizeToeflInput(e.target.value) }))}
                                  onBlur={() => setFormData(p => {
                                    const n = normalizeToeflScore(p.toefl_score);
                                    return { ...p, toefl_score: n === null ? "" : String(n) };
                                  })}
                                  className="h-11 sm:h-10 rounded-xl"
                                />
                              </div>
                            </div>
                          </div>

                          <div>
                            <h3 className="text-[11px] sm:text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">Qo'shimcha faoliyat</h3>
                            <Textarea
                              placeholder="Har bir faoliyatni yangi qatorda yozing"
                              value={formData.extracurriculars}
                              onChange={e => setFormData(p => ({ ...p, extracurriculars: e.target.value }))}
                              className="min-h-[110px] resize-none rounded-xl text-sm"
                            />
                          </div>

                          <Button
                            onClick={handleSave}
                            disabled={updateProfile.isPending}
                            className="w-full h-12 rounded-full text-sm font-medium bg-foreground text-background hover:bg-foreground/90"
                          >
                            {updateProfile.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                            Saqlash
                          </Button>
                        </div>
                      </ScrollArea>
                    </SheetContent>
                  </Sheet>

                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          size="icon"
                          variant="outline"
                          title="Chiqish"
                          aria-label="Chiqish"
                          className="rounded-full h-9 w-9 border-border/60 text-foreground/80 transition-colors hover:!bg-destructive hover:!text-destructive-foreground hover:!border-destructive"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent className="sm:max-w-md rounded-3xl border-border/60 bg-card/95 backdrop-blur-xl shadow-[0_30px_80px_-20px_hsl(var(--foreground)/0.25)] p-0 overflow-hidden gap-0">
                        <div className="px-7 pt-7 pb-2 text-center sm:text-left">
                          <div className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-destructive/10 text-destructive mb-4 ring-1 ring-inset ring-destructive/20">
                            <LogOut className="h-5 w-5" />
                          </div>
                          <AlertDialogHeader className="space-y-1.5">
                            <AlertDialogTitle className="text-xl font-semibold tracking-tight">
                              Hisobdan chiqasizmi?
                            </AlertDialogTitle>
                            <AlertDialogDescription className="text-sm text-muted-foreground leading-relaxed">
                              Siz hisobingizdan chiqmoqchisiz. Keyin yana kirish uchun email va parolingiz kerak bo'ladi.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                        </div>
                        <AlertDialogFooter className="px-5 pb-5 pt-4 gap-2 sm:gap-2 flex-col-reverse sm:flex-row">
                          <AlertDialogCancel className="mt-0 rounded-full h-10 px-5 text-sm font-medium border-border/60 bg-transparent hover:!bg-muted hover:!text-foreground">
                            Bekor qilish
                          </AlertDialogCancel>
                          <AlertDialogAction
                            onClick={handleSignOut}
                            className="rounded-full h-10 px-5 text-sm font-medium bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-[0_2px_12px_-4px_hsl(var(--destructive)/0.5)]"
                          >
                            Chiqish
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>

                {/* Quick links */}
                <div className="mt-6 pt-5 border-t border-border/40 flex flex-wrap gap-2">
                  {quickLinks.map((link) => (
                    <Link key={link.to} to={link.to}>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 rounded-full px-3 text-xs font-medium text-foreground/70 hover:text-foreground hover:bg-muted/60 gap-1.5"
                      >
                        <link.icon className="h-3.5 w-3.5" /> {link.label}
                      </Button>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>

          {/* ═══ Academic Scores ═══ */}
          <motion.div {...fadeIn} transition={{ delay: 0.05 }} className="mb-6">
            <div className="rounded-[2rem] bg-card/70 backdrop-blur-xl border border-border/60 shadow-[0_10px_40px_-20px_hsl(var(--foreground)/0.12)] p-6 sm:p-7">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-lg font-semibold tracking-tight">Akademik ma'lumotlar</h2>
                  <p className="text-sm text-muted-foreground">Test natijalari va maqsadli yo'nalishlar</p>
                </div>
                <FileText className="h-4 w-4 text-muted-foreground" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
                {SCORES.map(item => (
                  <div
                    key={item.label}
                    className={cn(
                      "relative rounded-2xl bg-gradient-to-br p-4 ring-1 ring-inset overflow-hidden",
                      item.tone
                    )}
                  >
                    <div className="text-[11px] font-medium uppercase tracking-wider opacity-80">{item.label}</div>
                    <div className="mt-1 flex items-baseline gap-1">
                      <span className="text-3xl font-semibold tracking-tight text-foreground">
                        {item.value ?? "—"}
                      </span>
                      <span className="text-xs text-muted-foreground">/ {item.max}</span>
                    </div>
                    {item.value != null && (
                      <div className="mt-3 h-1 rounded-full bg-foreground/10 overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${(Number(item.value) / item.max) * 100}%` }}
                          transition={{ duration: 0.9, ease: "easeOut" }}
                          className="h-full bg-current opacity-70"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {(profile?.target_countries?.length || 0) > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">
                    <Globe className="w-3.5 h-3.5" /> Maqsadli mamlakatlar
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {profile?.target_countries?.map(c => (
                      <span
                        key={c}
                        className="inline-flex items-center rounded-full bg-muted/70 backdrop-blur px-3 py-1 text-xs font-medium text-foreground/80 ring-1 ring-inset ring-border/50"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {(profile?.extracurriculars?.length || 0) > 0 && (
                <div className="mt-6 pt-6 border-t border-border/40">
                  <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">
                    <Award className="w-3.5 h-3.5" /> Qo'shimcha faoliyat
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {profile?.extracurriculars?.map((e, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center rounded-full bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-600 dark:text-amber-400 dark:text-amber-600 dark:text-amber-400 ring-1 ring-inset ring-amber-500/20"
                      >
                        {e}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>

          {/* ═══ Subscription (compact, no usage limits) ═══ */}
          <motion.div {...fadeIn} transition={{ delay: 0.1 }} className="mb-6">
            <Link to="/pricing" className="block group">
              <div className="relative rounded-[2rem] bg-card/70 backdrop-blur-xl border border-border/60 shadow-[0_10px_40px_-20px_hsl(var(--foreground)/0.12)] p-6 overflow-hidden transition-all hover:shadow-[0_20px_60px_-20px_hsl(var(--primary)/0.25)]">
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 opacity-60"
                  style={{ background: "radial-gradient(ellipse 60% 80% at 100% 50%, hsl(var(--primary) / 0.10), transparent 70%)" }}
                />
                <div className="relative flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className={cn(
                      "h-12 w-12 rounded-2xl flex items-center justify-center ring-1 ring-inset shrink-0",
                      tier === "elite"
                        ? "bg-gradient-to-br from-amber-500/20 to-primary/10 ring-amber-500/20 text-amber-600 dark:text-amber-400"
                        : tier === "premium"
                          ? "bg-primary/10 ring-primary/20 text-primary"
                          : "bg-muted ring-border/60 text-muted-foreground"
                    )}>
                      {tier === "elite" ? <Sparkles className="h-5 w-5" /> : <Crown className="h-5 w-5" />}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Joriy obuna</div>
                      <div className="text-lg font-semibold tracking-tight truncate">
                        {tierLabel}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-sm font-medium text-foreground/70 group-hover:text-foreground transition-colors shrink-0">
                    <span className="hidden sm:inline">Rejani boshqarish</span>
                    <ChevronRight className="h-4 w-4" />
                  </div>
                </div>
              </div>
            </Link>
          </motion.div>

          {/* ═══ Referral ═══ */}
          <motion.div {...fadeIn} transition={{ delay: 0.15 }} className="mb-6">
            <ReferralSection />
          </motion.div>

          {/* ═══ Achievements ═══ */}
          <motion.div {...fadeIn} transition={{ delay: 0.2 }}>
            <AchievementsBoard />
          </motion.div>
        </div>
      </div>
    </SidebarLayout>
  );
}
