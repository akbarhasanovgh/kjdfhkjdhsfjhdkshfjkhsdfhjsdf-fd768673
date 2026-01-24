import { Layout } from "@/components/Layout";
import { useProfile } from "@/hooks/useProfile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";

const COUNTRIES = ["USA", "UK", "Canada", "Germany", "Australia", "Singapore", "Switzerland"];
const FIELDS = ["Computer Science", "Engineering", "Business", "Medicine", "Law", "Physics", "Mathematics"];
const GRADES = ["9th Grade", "10th Grade", "11th Grade", "12th Grade", "Gap Year"];

export default function Profile() {
  const { profile, isLoading, updateProfile } = useProfile();
  const [formData, setFormData] = useState({
    country: "", grade: "", field_of_study: "", target_countries: [] as string[],
    sat_score: "", ielts_score: "", toefl_score: "",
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
      onboarding_completed: true,
    });
  };

  if (isLoading) return <Layout><div className="flex items-center justify-center min-h-[60vh]">Loading...</div></Layout>;

  return (
    <Layout>
      <div className="container max-w-2xl py-12 px-4">
        <h1 className="text-3xl font-bold mb-8">Your Profile</h1>
        
        <div className="space-y-6">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Your Country</Label>
              <Select value={formData.country} onValueChange={v => setFormData(p => ({ ...p, country: v }))}>
                <SelectTrigger><SelectValue placeholder="Select country" /></SelectTrigger>
                <SelectContent>{COUNTRIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Grade Level</Label>
              <Select value={formData.grade} onValueChange={v => setFormData(p => ({ ...p, grade: v }))}>
                <SelectTrigger><SelectValue placeholder="Select grade" /></SelectTrigger>
                <SelectContent>{GRADES.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Field of Interest</Label>
            <Select value={formData.field_of_study} onValueChange={v => setFormData(p => ({ ...p, field_of_study: v }))}>
              <SelectTrigger><SelectValue placeholder="Select field" /></SelectTrigger>
              <SelectContent>{FIELDS.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Target Countries</Label>
            <div className="flex flex-wrap gap-2">
              {COUNTRIES.map(c => (
                <Button key={c} size="sm" variant={formData.target_countries.includes(c) ? "default" : "outline"}
                  onClick={() => setFormData(p => ({
                    ...p, target_countries: p.target_countries.includes(c) 
                      ? p.target_countries.filter(x => x !== c) 
                      : [...p.target_countries, c]
                  }))}>
                  {c}
                </Button>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>SAT Score</Label>
              <Input type="number" placeholder="1600" value={formData.sat_score} onChange={e => setFormData(p => ({ ...p, sat_score: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>IELTS Score</Label>
              <Input type="number" step="0.5" placeholder="7.0" value={formData.ielts_score} onChange={e => setFormData(p => ({ ...p, ielts_score: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>TOEFL Score</Label>
              <Input type="number" placeholder="100" value={formData.toefl_score} onChange={e => setFormData(p => ({ ...p, toefl_score: e.target.value }))} />
            </div>
          </div>

          <Button onClick={handleSave} disabled={updateProfile.isPending} className="w-full">
            {updateProfile.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Save Profile
          </Button>
        </div>
      </div>
    </Layout>
  );
}