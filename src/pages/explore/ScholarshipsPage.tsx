import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useScholarships, useSavedScholarships, useSaveScholarship } from "@/hooks/useScholarships";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion } from "framer-motion";
import { Search, ExternalLink, Heart, Calendar, DollarSign, MapPin, Award } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { format } from "date-fns";

export default function ScholarshipsPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [country, setCountry] = useState<string>("");
  const { user } = useAuth();

  const { data: scholarships, isLoading } = useScholarships({ 
    country: country || undefined,
    search: search || undefined 
  });
  const { data: savedIds } = useSavedScholarships();
  const { mutate: toggleSave } = useSaveScholarship();

  const handleSave = (scholarshipId: string) => {
    if (!user) {
      toast.error(t("auth.signIn"));
      return;
    }
    const isSaved = savedIds?.includes(scholarshipId);
    toggleSave({ scholarshipId, save: !isSaved });
    toast.success(isSaved ? t("scholarships.saved") : t("scholarships.save"));
  };

  const countries = [...new Set(scholarships?.flatMap((s) => s.countries || []))].sort();

  return (
    <SidebarLayout>
      <div className="p-4 sm:p-6 max-w-7xl mx-auto">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold mb-2 flex items-center gap-2">
            <Award className="h-6 w-6 sm:h-8 sm:w-8 shrink-0" />
            <span className="leading-tight">{t("scholarships.title")}</span>
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            {t("scholarships.subtitle")}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap gap-3 sm:gap-4 mb-4 sm:mb-6">
          <div className="relative flex-1 min-w-0 sm:min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t("scholarships.searchPlaceholder")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 h-11 sm:h-10"
            />
          </div>
          <Select value={country} onValueChange={(v) => setCountry(v === "all" ? "" : v)}>
            <SelectTrigger className="w-full sm:w-[180px] h-11 sm:h-10">
              <SelectValue placeholder={t("universities.allCountries")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("universities.allCountries")}</SelectItem>
              {countries.filter(Boolean).map((c) => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <p className="text-sm text-muted-foreground mb-4">
          {scholarships?.length || 0} {t("scholarships.title").toLowerCase()}
        </p>

        {isLoading ? (
          <div className="text-center py-12">{t("common.loading")}</div>
        ) : scholarships && scholarships.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            {scholarships.map((scholarship, i) => {
              const isSaved = savedIds?.includes(scholarship.id);
              return (
                <motion.div
                  key={scholarship.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i * 0.02, 0.3) }}
                >
                  <Card className="h-full hover:shadow-lg transition-all group active:scale-[0.98]">
                    <CardHeader className="pb-2 sm:pb-3 p-4 sm:p-6">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <CardTitle className="text-base sm:text-lg leading-tight line-clamp-2">
                            {scholarship.name}
                          </CardTitle>
                          <p className="text-xs sm:text-sm text-muted-foreground mt-1 truncate">
                            {scholarship.provider}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleSave(scholarship.id)}
                          className={`shrink-0 ${isSaved ? "text-red-500" : ""}`}
                        >
                          <Heart className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`} />
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3 sm:space-y-4 p-4 sm:p-6 pt-0">
                      <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2">
                        {scholarship.description}
                      </p>

                      <div className="flex flex-wrap gap-1.5 sm:gap-2">
                        {scholarship.amount_text && (
                          <Badge variant="secondary" className="gap-1 text-xs">
                            <DollarSign className="h-3 w-3" />
                            {scholarship.amount_text}
                          </Badge>
                        )}
                        {scholarship.deadline && (
                          <Badge variant="outline" className="gap-1 text-xs">
                            <Calendar className="h-3 w-3" />
                            {format(new Date(scholarship.deadline), "MMM d, yyyy")}
                          </Badge>
                        )}
                        {scholarship.is_recurring && (
                          <Badge variant="outline" className="text-xs">{t("scholarships.fullFunding")}</Badge>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-1">
                        {scholarship.countries?.slice(0, 3).map((c) => (
                          <Badge key={c} variant="outline" className="text-[10px] sm:text-xs gap-1 px-1.5">
                            <MapPin className="h-2 w-2" />
                            {c}
                          </Badge>
                        ))}
                      </div>

                      {scholarship.eligibility && (
                        <div className="text-[10px] sm:text-xs text-muted-foreground">
                          <span className="font-medium">{t("scholarships.eligibility")}: </span>
                          {scholarship.eligibility.slice(0, 2).join(", ")}
                        </div>
                      )}

                      {scholarship.link && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full min-h-[40px]"
                          asChild
                        >
                          <a href={scholarship.link} target="_blank" rel="noopener noreferrer">
                            {t("scholarships.apply")} <ExternalLink className="h-3 w-3 ml-1" />
                          </a>
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12 sm:py-16 text-muted-foreground">
            <Award className="h-10 w-10 sm:h-12 sm:w-12 mx-auto mb-4 opacity-50" />
            <p className="text-sm sm:text-base">{t("scholarships.noScholarships")}</p>
          </div>
        )}
      </div>
    </SidebarLayout>
  );
}
