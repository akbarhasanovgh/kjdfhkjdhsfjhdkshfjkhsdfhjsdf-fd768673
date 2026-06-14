import { SidebarLayout } from "@/components/SidebarLayout";
import { useProfile } from "@/hooks/useProfile";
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
  Loader2, Check, User, Save, Pencil, ChevronRight, LogOut,
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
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

export default function Profile() {
  const { user, signOut } = useAuth();
  const { profile, isLoading, updateProfile } = useProfile();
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

  const allScores = [
    { label: "SAT", value: profile?.sat_score, max: 1600 },
    { label: "IELTS", value: profile?.ielts_score, max: 9 },
    { label: "TOEFL", value: profile?.toefl_score, max: 120 },
  ];
  const filledScores = allScores.filter((s) => s.value != null);

  const tierDesc =
    tier === "free"
      ? "SAT mock testlar, Must-Know to'plamlari, 20 ta so'z / oy"
      : tier === "premium"
      ? "Doska va 30 ta doska / oy, 150 ta so'z, 50 ta tarjima"
      : "Doska va 70 ta doska / oy, 300 ta so'z, 100 ta tarjima";

  return (
    <SidebarLayout>
      <div className="min-h-[calc(100vh-3.5rem)] bg-background">
        <div className="container-app max-w-3xl pt-12 sm:pt-20 pb-20">

          {/* ═══ Hero — name dominates, supporting details whisper ═══ */}
          <div className="flex flex-col items-center text-center mb-16 sm:mb-20">
            <div className="relative shrink-0 mb-6">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-secondary border border-border overflow-hidden flex items-center justify-center">
                {profile?.avatar_url ? (
                  <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <User className="h-10 w-10 sm:h-12 sm:w-12 text-muted-foreground" strokeWidth={1.5} />
                )}
              </div>
            </div>

            <h1 className="text-[clamp(2rem,5vw,3.25rem)] font-semibold tracking-[-0.04em] leading-[1.05] text-foreground max-w-full break-words">
              {profile?.full_name || "Profil"}
            </h1>

            {(profile?.country || profile?.grade) && (
              <p className="text-sm text-muted-foreground mt-3">
                {[profile?.grade, profile?.country].filter(Boolean).join(" · ")}
              </p>
            )}

            <div className="flex items-center gap-2 mt-6">
              <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
                <SheetTrigger asChild>
                  <Button
                    size="sm"
                    variant="outline"
                    className="rounded-full h-9 px-4 text-sm font-medium border-border"
                  >
                    <Pencil className="h-3.5 w-3.5 mr-1.5" />
                    Tahrirlash
                  </Button>
                </SheetTrigger>
                <SheetContent
                  side="right"
                  className="w-full sm:max-w-lg md:max-w-xl p-0 overflow-hidden border-l border-border"
                >
                  <SheetHeader className="px-4 sm:px-6 py-4 sm:py-5 border-b border-border">
                    <SheetTitle className="text-base sm:text-lg font-semibold tracking-tight">
                      Profilni tahrirlash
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
                                "inline-flex items-center gap-1 rounded-full px-3 py-2 sm:py-1.5 text-xs font-medium ring-1 ring-inset transition-colors",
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
                              type="text" inputMode="numeric" placeholder="1600"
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
                              type="text" inputMode="decimal" placeholder="7.0"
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
                              type="text" inputMode="numeric" placeholder="100"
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
                    className="rounded-full h-9 w-9 border-border text-muted-foreground hover:!bg-destructive hover:!text-destructive-foreground hover:!border-destructive"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="sm:max-w-md rounded-2xl border border-border bg-card p-0 overflow-hidden gap-0">
                  <div className="px-6 pt-6 pb-2">
                    <AlertDialogHeader className="space-y-1.5">
                      <AlertDialogTitle className="text-lg font-semibold tracking-tight">
                        Hisobdan chiqasizmi?
                      </AlertDialogTitle>
                      <AlertDialogDescription className="text-sm text-muted-foreground leading-relaxed">
                        Keyin yana kirish uchun email va parolingiz kerak bo'ladi.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                  </div>
                  <AlertDialogFooter className="px-5 pb-5 pt-4 gap-2 sm:gap-2 flex-col-reverse sm:flex-row">
                    <AlertDialogCancel className="mt-0 rounded-full h-10 px-5 text-sm font-medium border-border bg-transparent hover:!bg-muted">
                      Bekor qilish
                    </AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleSignOut}
                      className="rounded-full h-10 px-5 text-sm font-medium bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      Chiqish
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>

          {/* ═══ Test scores — bold, only filled ═══ */}
          {filledScores.length > 0 && (
            <section className="mb-14 sm:mb-16">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground mb-5 text-center">
                Test natijalari
              </h2>
              <div
                className={cn(
                  "grid gap-6 sm:gap-10",
                  filledScores.length === 1 && "grid-cols-1 max-w-xs mx-auto",
                  filledScores.length === 2 && "grid-cols-2 max-w-md mx-auto",
                  filledScores.length === 3 && "grid-cols-3"
                )}
              >
                {filledScores.map((s) => (
                  <div key={s.label} className="text-center">
                    <div className="flex items-baseline justify-center gap-1.5">
                      <span className="text-4xl sm:text-5xl font-semibold tracking-[-0.04em] text-foreground tabular-nums">
                        {s.value}
                      </span>
                      <span className="text-sm text-muted-foreground/70 tabular-nums">/{s.max}</span>
                    </div>
                    <div className="mt-2 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                      {s.label}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ═══ Target countries — only if present ═══ */}
          {(profile?.target_countries?.length || 0) > 0 && (
            <section className="mb-14 sm:mb-16">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground mb-4 text-center">
                Maqsadli mamlakatlar
              </h2>
              <div className="flex flex-wrap gap-1.5 justify-center">
                {profile?.target_countries?.map((c) => (
                  <span
                    key={c}
                    className="inline-flex items-center rounded-full bg-secondary px-3 py-1 text-xs font-medium text-foreground/80 border border-border"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* ═══ Extracurriculars — only if present ═══ */}
          {(profile?.extracurriculars?.length || 0) > 0 && (
            <section className="mb-14 sm:mb-16 max-w-xl mx-auto">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground mb-4 text-center">
                Qo'shimcha faoliyat
              </h2>
              <ul className="space-y-2">
                {profile?.extracurriculars?.map((e, i) => (
                  <li key={i} className="text-sm text-foreground/85 flex items-start gap-2.5">
                    <span className="mt-1.5 h-1 w-1 rounded-full bg-muted-foreground shrink-0" />
                    {e}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* ═══ Subscription — single quiet line item ═══ */}
          <section className="mb-14 sm:mb-16">
            <Link
              to="/pricing"
              className="group flex items-center justify-between gap-4 rounded-2xl border border-border bg-card px-5 py-4 hover:border-primary transition-colors"
            >
              <div className="min-w-0">
                <div className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Obuna
                </div>
                <div className="text-base font-semibold tracking-tight text-foreground mt-1">
                  {tierLabel}
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
            </Link>
          </section>

          {/* ═══ Referral ═══ */}
          <section>
            <ReferralSection />
          </section>
        </div>
      </div>
    </SidebarLayout>
  );
}
