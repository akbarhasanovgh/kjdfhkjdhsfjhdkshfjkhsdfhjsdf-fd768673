import { Layout } from "@/components/Layout";
import { useProfile } from "@/hooks/useProfile";
import { useUserBadges } from "@/hooks/useBadges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useState, useEffect } from "react";
import { Loader2, Check, Award, Send } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import * as Icons from "lucide-react";
import { LucideIcon } from "lucide-react";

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
  const { profile, isLoading, updateProfile } = useProfile();
  const { data: userBadges } = useUserBadges();
  const [formData, setFormData] = useState({
    country: "", grade: "", field_of_study: "", target_countries: [] as string[],
    sat_score: "", ielts_score: "", toefl_score: "",
    telegram_username: "", is_visible_in_mates: false,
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
        telegram_username: profile.telegram_username || "",
        is_visible_in_mates: profile.is_visible_in_mates || false,
      });
    }
  }, [profile]);

  const handleSave = () => {
    updateProfile.mutate({
      country: formData.country || null,
      grade: formData.grade || null,
      field_of_study: formData.field_of_study || null,
      target_countries: formData.target_countries,
      sat_score: formData.sat_score ? parseInt(formData.sat_score) : null,
      ielts_score: formData.ielts_score ? parseFloat(formData.ielts_score) : null,
      toefl_score: formData.toefl_score ? parseInt(formData.toefl_score) : null,
      telegram_username: formData.telegram_username || null,
      is_visible_in_mates: formData.is_visible_in_mates,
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

  if (isLoading) return <Layout><div className="flex items-center justify-center min-h-[60vh]">Loading...</div></Layout>;

  return (
    <Layout>
      <div className="container max-w-2xl py-6 sm:py-12 px-4">
        <h1 className="text-2xl sm:text-3xl font-bold mb-6 sm:mb-8">Your Profile</h1>
        
        {userBadges && userBadges.length > 0 && (
          <Card className="mb-6 sm:mb-8">
            <CardHeader className="pb-3">
              <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                <Award className="h-4 w-4 sm:h-5 sm:w-5" />
                Your Badges
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {userBadges.map((ub) => {
                  const Icon = getIcon(ub.badge.icon);
                  return (
                    <Badge key={ub.id} variant="secondary" className="gap-1 py-1 sm:py-1.5 px-2 sm:px-3 text-xs sm:text-sm">
                      <Icon className="h-3 w-3 sm:h-4 sm:w-4" />
                      {ub.badge.name}
                    </Badge>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}
        
        <div className="space-y-5 sm:space-y-6">
          <Card className="border-primary/20 bg-primary/5">
            <CardContent className="p-3 sm:p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Send className="h-4 w-4 sm:h-5 sm:w-5 text-primary shrink-0" />
                <div className="min-w-0">
                  <p className="font-medium text-sm sm:text-base">Visible in Mates</p>
                  <p className="text-xs sm:text-sm text-muted-foreground truncate">Let other students find and connect with you</p>
                </div>
              </div>
              <Switch
                checked={formData.is_visible_in_mates}
                onCheckedChange={(checked) => setFormData(p => ({ ...p, is_visible_in_mates: checked }))}
              />
            </CardContent>
          </Card>

          <div className="space-y-2">
            <Label className="text-sm">Telegram Username</Label>
            <div className="relative">
              <Send className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input 
                placeholder="@username" 
                value={formData.telegram_username} 
                onChange={(e) => setFormData(p => ({ ...p, telegram_username: e.target.value }))}
                className="pl-10 h-11"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-sm">Your Country</Label>
              <Select value={formData.country} onValueChange={v => setFormData(p => ({ ...p, country: v }))}>
                <SelectTrigger className="h-11"><SelectValue placeholder="Select country" /></SelectTrigger>
                <SelectContent>
                  <ScrollArea className="h-[300px]">
                    {ALL_COUNTRIES.map(c => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </ScrollArea>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-sm">Grade Level</Label>
              <Select value={formData.grade} onValueChange={v => setFormData(p => ({ ...p, grade: v }))}>
                <SelectTrigger className="h-11"><SelectValue placeholder="Select grade" /></SelectTrigger>
                <SelectContent>{GRADES.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-sm">Field of Interest</Label>
            <Select value={formData.field_of_study} onValueChange={v => setFormData(p => ({ ...p, field_of_study: v }))}>
              <SelectTrigger className="h-11"><SelectValue placeholder="Select field" /></SelectTrigger>
              <SelectContent>
                <ScrollArea className="h-[300px]">
                  {ALL_MAJORS.map(f => (
                    <SelectItem key={f} value={f}>{f}</SelectItem>
                  ))}
                </ScrollArea>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-sm">Target Countries ({formData.target_countries.length} selected)</Label>
            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              {TARGET_COUNTRIES.map(c => (
                <Button 
                  key={c} 
                  size="sm" 
                  variant={formData.target_countries.includes(c) ? "default" : "outline"}
                  onClick={() => toggleTargetCountry(c)}
                  className="gap-1 h-8 text-xs sm:text-sm px-2 sm:px-3"
                >
                  {formData.target_countries.includes(c) && <Check className="h-3 w-3" />}
                  {c}
                </Button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label className="text-sm">SAT Score</Label>
              <Input type="number" placeholder="1600" value={formData.sat_score} onChange={e => setFormData(p => ({ ...p, sat_score: e.target.value }))} className="h-11" />
            </div>
            <div className="space-y-2">
              <Label className="text-sm">IELTS Score</Label>
              <Input type="number" step="0.5" placeholder="7.0" value={formData.ielts_score} onChange={e => setFormData(p => ({ ...p, ielts_score: e.target.value }))} className="h-11" />
            </div>
            <div className="space-y-2">
              <Label className="text-sm">TOEFL Score</Label>
              <Input type="number" placeholder="100" value={formData.toefl_score} onChange={e => setFormData(p => ({ ...p, toefl_score: e.target.value }))} className="h-11" />
            </div>
          </div>

          <Button onClick={handleSave} disabled={updateProfile.isPending} className="w-full h-11">
            {updateProfile.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Save Profile
          </Button>
        </div>
      </div>
    </Layout>
  );
}
