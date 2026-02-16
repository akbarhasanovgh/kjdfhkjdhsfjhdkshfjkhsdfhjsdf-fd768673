import { Layout } from "@/components/Layout";
import { useProfile } from "@/hooks/useProfile";
import { useUserBadges } from "@/hooks/useBadges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useState, useEffect } from "react";
import { Loader2, Check, Award, User, MapPin, GraduationCap, Target, FileText, Save, Globe } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { motion } from "framer-motion";
import * as Icons from "lucide-react";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import { usePT } from "@/hooks/usePlatformTexts";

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
  const { t, i18n } = useTranslation();
  const pt = usePT("profile");
  const { profile, isLoading, updateProfile } = useProfile();
  const { data: userBadges } = useUserBadges();
  const [formData, setFormData] = useState({
    country: "", grade: "", field_of_study: "", target_countries: [] as string[],
    sat_score: "", ielts_score: "", toefl_score: "", extracurriculars: "",
  });

  const changeLanguage = (lang: string) => {
    i18n.changeLanguage(lang);
    localStorage.setItem("app-language", lang);
  };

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
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="min-h-screen">
        {/* Bauhaus Header */}
        <div className="bg-pink-brand border-b-4 border-foreground">
          <div className="container py-10 sm:py-12 md:py-16 px-4 max-w-3xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="flex items-center gap-4 md:gap-6"
            >
              <div className="w-16 h-16 md:w-20 md:h-20 bg-foreground border-2 border-foreground flex items-center justify-center shrink-0">
                <User className="h-8 w-8 md:h-10 md:w-10 text-pink-brand" />
              </div>
              <div>
                <h1 className="text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight text-foreground">
                  {pt("title", "Your Profile")}
                </h1>
                <p className="text-foreground/80 font-medium mt-1">
                  {pt("subtitle", "Tell us about yourself for personalized recommendations")}
                </p>
              </div>
            </motion.div>
          </div>
        </div>

        <div className="container max-w-3xl py-8 sm:py-12 px-4">
          {/* Badges Section */}
          {userBadges && userBadges.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.3 }}
            >
              <Card className="mb-8 border-2 border-foreground hover:shadow-brutal transition-all duration-300">
                <div className="h-2 bg-yellow-brand" />
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-3 font-black uppercase tracking-tight">
                    <div className="w-10 h-10 bg-yellow-brand border-2 border-foreground flex items-center justify-center">
                      <Award className="h-5 w-5 text-foreground" />
                    </div>
                    Your Badges
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {userBadges.map((ub) => {
                      const Icon = getIcon(ub.badge.icon);
                      return (
                        <Badge 
                          key={ub.id} 
                          className="gap-1.5 py-1.5 px-3 text-sm bg-foreground text-background font-bold border-2 border-foreground"
                        >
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

          {/* Main Form */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.3 }}
          >
            <Card className="border-2 border-foreground">
              <div className="h-2 bg-blue-brand" />
              <CardContent className="pt-8 pb-8 px-6">
                <div className="space-y-8">
                  {/* Location Section */}
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-8 h-8 bg-coral border-2 border-foreground flex items-center justify-center">
                        <MapPin className="h-4 w-4 text-white" />
                      </div>
                      <h3 className="font-black uppercase tracking-tight">Location & Grade</h3>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-sm font-bold uppercase">Your Country</Label>
                        <Select value={formData.country} onValueChange={v => setFormData(p => ({ ...p, country: v }))}>
                          <SelectTrigger className="h-12 border-2 border-foreground font-medium">
                            <SelectValue placeholder="Select country" />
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
                        <Label className="text-sm font-bold uppercase">Grade Level</Label>
                        <Select value={formData.grade} onValueChange={v => setFormData(p => ({ ...p, grade: v }))}>
                          <SelectTrigger className="h-12 border-2 border-foreground font-medium">
                            <SelectValue placeholder="Select grade" />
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
                      <h3 className="font-black uppercase tracking-tight">Field of Interest</h3>
                    </div>
                    <Select value={formData.field_of_study} onValueChange={v => setFormData(p => ({ ...p, field_of_study: v }))}>
                      <SelectTrigger className="h-12 border-2 border-foreground font-medium">
                        <SelectValue placeholder="Select your field of interest" />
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
                        Target Countries 
                        <span className="text-muted-foreground font-medium ml-2">
                          ({formData.target_countries.length} selected)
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
                      <h3 className="font-black uppercase tracking-tight">Test Scores</h3>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label className="text-sm font-bold uppercase">SAT Score</Label>
                        <Input 
                          type="number" 
                          placeholder="1600" 
                          value={formData.sat_score} 
                          onChange={e => setFormData(p => ({ ...p, sat_score: e.target.value }))} 
                          className="h-12 border-2 border-foreground font-medium" 
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-bold uppercase">IELTS Score</Label>
                        <Input 
                          type="number" 
                          step="0.5" 
                          placeholder="7.0" 
                          value={formData.ielts_score} 
                          onChange={e => setFormData(p => ({ ...p, ielts_score: e.target.value }))} 
                          className="h-12 border-2 border-foreground font-medium" 
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-bold uppercase">TOEFL Score</Label>
                        <Input 
                          type="number" 
                          placeholder="100" 
                          value={formData.toefl_score} 
                          onChange={e => setFormData(p => ({ ...p, toefl_score: e.target.value }))} 
                          className="h-12 border-2 border-foreground font-medium" 
                        />
                      </div>
                    </div>
                  </div>

                  {/* Extracurriculars */}
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-8 h-8 bg-pink-brand border-2 border-foreground flex items-center justify-center">
                        <Award className="h-4 w-4 text-foreground" />
                      </div>
                      <h3 className="font-black uppercase tracking-tight">Extracurricular Activities</h3>
                    </div>
                    <Textarea 
                      placeholder="Enter your extracurricular activities (one per line)&#10;&#10;Example:&#10;President of Debate Club&#10;Volunteer at local food bank&#10;Personal tech blog"
                      value={formData.extracurriculars}
                      onChange={e => setFormData(p => ({ ...p, extracurriculars: e.target.value }))}
                      className="min-h-[140px] resize-none border-2 border-foreground font-medium"
                    />
                    <p className="text-xs text-muted-foreground mt-2 font-medium">
                      Add each activity on a new line. This helps AI Coach provide better recommendations.
                    </p>
                  </div>

                  {/* Language Switcher */}
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-8 h-8 bg-blue-brand border-2 border-foreground flex items-center justify-center">
                        <Globe className="h-4 w-4 text-white" />
                      </div>
                      <h3 className="font-black uppercase tracking-tight">{t("profile.language")}</h3>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3 font-medium">{t("profile.languageDescription")}</p>
                    <div className="flex gap-3">
                      <Button
                        variant="outline"
                        onClick={() => changeLanguage("en")}
                        className={cn(
                          "flex-1 h-12 text-sm font-bold border-2 transition-all",
                          i18n.language === "en"
                            ? "bg-foreground text-background border-foreground"
                            : "border-foreground hover:bg-secondary"
                        )}
                      >
                        🇬🇧 English
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => changeLanguage("uz")}
                        className={cn(
                          "flex-1 h-12 text-sm font-bold border-2 transition-all",
                          i18n.language === "uz"
                            ? "bg-foreground text-background border-foreground"
                            : "border-foreground hover:bg-secondary"
                        )}
                      >
                        🇺🇿 O'zbekcha
                      </Button>
                    </div>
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
                    Save Profile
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
