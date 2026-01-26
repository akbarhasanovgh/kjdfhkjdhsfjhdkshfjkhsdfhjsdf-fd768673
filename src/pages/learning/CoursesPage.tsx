import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useCourses } from "@/hooks/useCourses";
import { useProfile } from "@/hooks/useProfile";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { motion } from "framer-motion";
import { Search, ExternalLink, Star, Clock, GraduationCap, BookOpen } from "lucide-react";

export default function CoursesPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState<string>("");
  const [freeOnly, setFreeOnly] = useState(false);
  const { profile } = useProfile();

  const { data: courses, isLoading } = useCourses({
    level: level || undefined,
    free: freeOnly || undefined,
    search: search || undefined,
  });

  const recommendedCourses = profile?.field_of_study
    ? courses?.filter((c) => c.majors?.includes(profile.field_of_study!))
    : [];

  const otherCourses = profile?.field_of_study
    ? courses?.filter((c) => !c.majors?.includes(profile.field_of_study!))
    : courses;

  const getLevelColor = (courseLevel: string | null) => {
    switch (courseLevel) {
      case "beginner":
        return "bg-green-500/10 text-green-600";
      case "intermediate":
        return "bg-yellow-500/10 text-yellow-600";
      case "advanced":
        return "bg-red-500/10 text-red-600";
      default:
        return "";
    }
  };

  const getLevelLabel = (courseLevel: string | null) => {
    switch (courseLevel) {
      case "beginner":
        return t("courses.beginner");
      case "intermediate":
        return t("courses.intermediate");
      case "advanced":
        return t("courses.advanced");
      default:
        return courseLevel;
    }
  };

  const CourseCard = ({ course, i }: { course: (typeof courses)[0]; i: number }) => (
    <motion.div
      key={course.id}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(i * 0.02, 0.3) }}
    >
      <Card className="h-full hover:shadow-lg transition-all group active:scale-[0.98]">
        <CardHeader className="pb-2 sm:pb-3 p-4 sm:p-6">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <CardTitle className="text-sm sm:text-base leading-tight line-clamp-2">{course.title}</CardTitle>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1 truncate">{course.provider}</p>
            </div>
            {course.rating && (
              <Badge variant="secondary" className="gap-1 shrink-0 text-xs">
                <Star className="h-3 w-3 fill-current" />
                {course.rating}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-3 sm:space-y-4 p-4 sm:p-6 pt-0">
          <div className="flex flex-wrap gap-1.5 sm:gap-2">
            {course.level && (
              <Badge className={`${getLevelColor(course.level)} text-xs`}>{getLevelLabel(course.level)}</Badge>
            )}
            {course.is_free && <Badge variant="secondary" className="text-xs">Free</Badge>}
            {course.duration && (
              <Badge variant="outline" className="gap-1 text-xs">
                <Clock className="h-3 w-3" />
                {course.duration}
              </Badge>
            )}
          </div>

          <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2">
            {course.description}
          </p>

          <div className="flex flex-wrap gap-1">
            {course.majors?.slice(0, 3).map((m) => (
              <Badge key={m} variant="outline" className="text-[10px] sm:text-xs px-1.5">
                {m}
              </Badge>
            ))}
          </div>

          {course.link && (
            <Button variant="outline" size="sm" className="w-full min-h-[40px]" asChild>
              <a href={course.link} target="_blank" rel="noopener noreferrer">
                {t("courses.enroll")} <ExternalLink className="h-3 w-3 ml-1" />
              </a>
            </Button>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );

  return (
    <SidebarLayout>
      <div className="p-4 sm:p-6 max-w-7xl mx-auto">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold mb-2 flex items-center gap-2">
            <BookOpen className="h-6 w-6 sm:h-8 sm:w-8 shrink-0" />
            <span className="leading-tight">{t("courses.title")}</span>
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            {t("courses.subtitle")}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap gap-3 sm:gap-4 mb-4 sm:mb-6 items-stretch sm:items-center">
          <div className="relative flex-1 min-w-0 sm:min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t("courses.searchPlaceholder")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 h-11 sm:h-10"
            />
          </div>
          <Select value={level} onValueChange={(v) => setLevel(v === "all" ? "" : v)}>
            <SelectTrigger className="w-full sm:w-[150px] h-11 sm:h-10">
              <SelectValue placeholder={t("courses.level")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("common.all")}</SelectItem>
              <SelectItem value="beginner">{t("courses.beginner")}</SelectItem>
              <SelectItem value="intermediate">{t("courses.intermediate")}</SelectItem>
              <SelectItem value="advanced">{t("courses.advanced")}</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex items-center gap-2">
            <Switch id="free" checked={freeOnly} onCheckedChange={setFreeOnly} />
            <Label htmlFor="free" className="text-sm">Free</Label>
          </div>
        </div>

        {isLoading ? (
          <div className="text-center py-12">{t("common.loading")}</div>
        ) : (
          <div className="space-y-6 sm:space-y-8">
            {recommendedCourses && recommendedCourses.length > 0 && (
              <section>
                <h2 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4 flex items-center gap-2">
                  <GraduationCap className="h-5 w-5 text-primary" />
                  {profile?.field_of_study}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                  {recommendedCourses.map((course, i) => (
                    <CourseCard key={course.id} course={course} i={i} />
                  ))}
                </div>
              </section>
            )}

            <section>
              <h2 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4">
                {recommendedCourses?.length ? t("courses.title") : t("courses.title")}
              </h2>
              {otherCourses && otherCourses.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                  {otherCourses.map((course, i) => (
                    <CourseCard key={course.id} course={course} i={i} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 sm:py-16 text-muted-foreground">
                  <BookOpen className="h-10 w-10 sm:h-12 sm:w-12 mx-auto mb-4 opacity-50" />
                  <p className="text-sm sm:text-base">{t("courses.noCourses")}</p>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </SidebarLayout>
  );
}
