import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useInternships, useSavedInternships, useSaveInternship } from "@/hooks/useInternships";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { motion } from "framer-motion";
import { Search, ExternalLink, Heart, Calendar, MapPin, Building2, Clock, DollarSign, Briefcase } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { format } from "date-fns";

export default function InternshipsPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [remoteOnly, setRemoteOnly] = useState(false);
  const { user } = useAuth();

  const { data: internships, isLoading } = useInternships({
    remote: remoteOnly || undefined,
    search: search || undefined,
  });
  const { data: savedIds } = useSavedInternships();
  const { mutate: toggleSave } = useSaveInternship();

  const handleSave = (internshipId: string) => {
    if (!user) {
      toast.error(t("auth.signIn"));
      return;
    }
    const isSaved = savedIds?.includes(internshipId);
    toggleSave({ internshipId, save: !isSaved });
    toast.success(isSaved ? t("internships.saved") : t("internships.save"));
  };

  return (
    <SidebarLayout>
      <div className="p-4 sm:p-6 max-w-7xl mx-auto">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold mb-2 flex items-center gap-2">
            <Briefcase className="h-6 w-6 sm:h-8 sm:w-8 shrink-0" />
            <span className="leading-tight">{t("internships.title")}</span>
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            {t("internships.subtitle")}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap gap-3 sm:gap-4 mb-4 sm:mb-6 items-stretch sm:items-center">
          <div className="relative flex-1 min-w-0 sm:min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t("internships.searchPlaceholder")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 h-11 sm:h-10"
            />
          </div>
          <div className="flex items-center gap-2">
            <Switch
              id="remote"
              checked={remoteOnly}
              onCheckedChange={setRemoteOnly}
            />
            <Label htmlFor="remote" className="text-sm">{t("internships.remote")}</Label>
          </div>
        </div>

        <p className="text-sm text-muted-foreground mb-4">
          {internships?.length || 0} {t("internships.title").toLowerCase()}
        </p>

        {isLoading ? (
          <div className="text-center py-12">{t("common.loading")}</div>
        ) : internships && internships.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {internships.map((internship, i) => {
              const isSaved = savedIds?.includes(internship.id);
              return (
                <motion.div
                  key={internship.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i * 0.02, 0.3) }}
                >
                  <Card className="h-full hover:shadow-lg transition-all group active:scale-[0.98]">
                    <CardHeader className="pb-2 sm:pb-3 p-4 sm:p-6">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <CardTitle className="text-base sm:text-lg leading-tight line-clamp-2">
                            {internship.title}
                          </CardTitle>
                          <div className="flex items-center gap-1 text-xs sm:text-sm text-muted-foreground mt-1">
                            <Building2 className="h-3 w-3 shrink-0" />
                            <span className="truncate">{internship.company}</span>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleSave(internship.id)}
                          className={`shrink-0 ${isSaved ? "text-red-500" : ""}`}
                        >
                          <Heart className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`} />
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3 sm:space-y-4 p-4 sm:p-6 pt-0">
                      <div className="flex flex-wrap gap-1.5 sm:gap-2">
                        {internship.is_remote && (
                          <Badge variant="secondary" className="text-xs">{t("internships.remote")}</Badge>
                        )}
                        {internship.is_paid && (
                          <Badge variant="secondary" className="gap-1 text-xs">
                            <DollarSign className="h-3 w-3" />
                            {t("internships.paid")}
                          </Badge>
                        )}
                        {internship.location && (
                          <Badge variant="outline" className="gap-1 text-xs">
                            <MapPin className="h-3 w-3" />
                            <span className="truncate max-w-[100px]">{internship.location}</span>
                          </Badge>
                        )}
                      </div>

                      <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2">
                        {internship.description}
                      </p>

                      <div className="flex flex-wrap gap-2 text-[10px] sm:text-xs text-muted-foreground">
                        {internship.duration && (
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {internship.duration}
                          </div>
                        )}
                        {internship.deadline && (
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {format(new Date(internship.deadline), "MMM d, yyyy")}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-1">
                        {internship.majors?.slice(0, 3).map((m) => (
                          <Badge key={m} variant="outline" className="text-[10px] sm:text-xs px-1.5">
                            {m}
                          </Badge>
                        ))}
                      </div>

                      {internship.link && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full min-h-[40px]"
                          asChild
                        >
                          <a href={internship.link} target="_blank" rel="noopener noreferrer">
                            {t("internships.apply")} <ExternalLink className="h-3 w-3 ml-1" />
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
            <Briefcase className="h-10 w-10 sm:h-12 sm:w-12 mx-auto mb-4 opacity-50" />
            <p className="text-sm sm:text-base">{t("internships.noInternships")}</p>
          </div>
        )}
      </div>
    </SidebarLayout>
  );
}
