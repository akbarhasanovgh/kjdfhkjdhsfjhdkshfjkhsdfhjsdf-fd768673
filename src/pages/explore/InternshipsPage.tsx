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
      <div className="p-6 max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
            <Briefcase className="h-8 w-8" />
            {t("internships.title")}
          </h1>
          <p className="text-muted-foreground">
            {t("internships.subtitle")}
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-4 mb-6 items-center">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t("internships.searchPlaceholder")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex items-center gap-2">
            <Switch
              id="remote"
              checked={remoteOnly}
              onCheckedChange={setRemoteOnly}
            />
            <Label htmlFor="remote">{t("internships.remote")}</Label>
          </div>
        </div>

        <p className="text-sm text-muted-foreground mb-4">
          {internships?.length || 0} {t("internships.title").toLowerCase()}
        </p>

        {isLoading ? (
          <div className="text-center py-12">{t("common.loading")}</div>
        ) : internships && internships.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {internships.map((internship, i) => {
              const isSaved = savedIds?.includes(internship.id);
              return (
                <motion.div
                  key={internship.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.02 }}
                >
                  <Card className="h-full hover:shadow-lg transition-all group">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <CardTitle className="text-lg leading-tight">
                            {internship.title}
                          </CardTitle>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
                            <Building2 className="h-3 w-3" />
                            {internship.company}
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleSave(internship.id)}
                          className={isSaved ? "text-red-500" : ""}
                        >
                          <Heart className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`} />
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex flex-wrap gap-2">
                        {internship.is_remote && (
                          <Badge variant="secondary">{t("internships.remote")}</Badge>
                        )}
                        {internship.is_paid && (
                          <Badge variant="secondary" className="gap-1">
                            <DollarSign className="h-3 w-3" />
                            {t("internships.paid")}
                          </Badge>
                        )}
                        {internship.location && (
                          <Badge variant="outline" className="gap-1">
                            <MapPin className="h-3 w-3" />
                            {internship.location}
                          </Badge>
                        )}
                      </div>

                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {internship.description}
                      </p>

                      <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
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
                          <Badge key={m} variant="outline" className="text-xs">
                            {m}
                          </Badge>
                        ))}
                      </div>

                      {internship.link && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full"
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
          <div className="text-center py-16 text-muted-foreground">
            <Briefcase className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>{t("internships.noInternships")}</p>
          </div>
        )}
      </div>
    </SidebarLayout>
  );
}
