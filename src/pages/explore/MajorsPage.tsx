import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useMajorsByCategory } from "@/hooks/useMajors";
import { useUniversities } from "@/hooks/useUniversities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { motion, AnimatePresence } from "framer-motion";
import { Search, ChevronRight, Building2, GraduationCap } from "lucide-react";
import * as Icons from "lucide-react";
import { LucideIcon } from "lucide-react";

export default function MajorsPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [selectedMajor, setSelectedMajor] = useState<string | null>(null);
  const { data: categorizedMajors, isLoading } = useMajorsByCategory();
  const { data: universities } = useUniversities();

  const getIcon = (iconName: string | null): LucideIcon => {
    if (!iconName) return Icons.GraduationCap;
    const IconComponent = (Icons as unknown as Record<string, LucideIcon>)[iconName];
    return IconComponent || Icons.GraduationCap;
  };

  const filteredCategories = categorizedMajors
    ? Object.entries(categorizedMajors).reduce((acc, [category, majors]) => {
        const filtered = majors.filter((m) =>
          m.name.toLowerCase().includes(search.toLowerCase())
        );
        if (filtered.length > 0) {
          acc[category] = filtered;
        }
        return acc;
      }, {} as Record<string, typeof categorizedMajors[string]>)
    : {};

  const universitiesForMajor = selectedMajor
    ? universities?.filter((u) => u.popular_fields?.includes(selectedMajor))
    : [];

  const categories = Object.keys(filteredCategories);

  return (
    <SidebarLayout>
      <div className="p-6 max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
            <GraduationCap className="h-8 w-8" />
            {t("majors.title")}
          </h1>
          <p className="text-muted-foreground">
            {t("majors.subtitle")}
          </p>
        </div>

        {/* Search */}
        <div className="relative mb-6 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t("majors.searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>

        {isLoading ? (
          <div className="text-center py-12">{t("common.loading")}</div>
        ) : categories.length > 0 ? (
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Majors List */}
            <div className="lg:col-span-2">
              <Tabs defaultValue={categories[0]} className="w-full">
                <TabsList className="flex flex-wrap h-auto gap-1 bg-transparent p-0 mb-4">
                  {categories.map((category) => (
                    <TabsTrigger
                      key={category}
                      value={category}
                      className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-full px-4 py-1.5 text-sm"
                    >
                      {category}
                    </TabsTrigger>
                  ))}
                </TabsList>

                {categories.map((category) => (
                  <TabsContent key={category} value={category}>
                    <div className="grid sm:grid-cols-2 gap-3">
                      {filteredCategories[category]?.map((major, i) => {
                        const Icon = getIcon(major.icon);
                        return (
                          <motion.div
                            key={major.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.02 }}
                          >
                            <Card
                              className={`cursor-pointer transition-all hover:shadow-md ${
                                selectedMajor === major.name
                                  ? "border-primary bg-primary/5"
                                  : "hover:border-primary/50"
                              }`}
                              onClick={() => setSelectedMajor(major.name)}
                            >
                              <CardContent className="p-4 flex items-center gap-3">
                                <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center shrink-0">
                                  <Icon className="h-5 w-5 text-primary" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <h3 className="font-medium truncate">{major.name}</h3>
                                  <p className="text-xs text-muted-foreground truncate">
                                    {major.description}
                                  </p>
                                </div>
                                <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                              </CardContent>
                            </Card>
                          </motion.div>
                        );
                      })}
                    </div>
                  </TabsContent>
                ))}
              </Tabs>
            </div>

            {/* University sidebar */}
            <div className="lg:col-span-1">
              <Card className="sticky top-20">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Building2 className="h-5 w-5" />
                    {selectedMajor ? selectedMajor : t("majors.title")}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <AnimatePresence mode="wait">
                    {selectedMajor ? (
                      <motion.div
                        key={selectedMajor}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="space-y-3"
                      >
                        {universitiesForMajor?.length ? (
                          universitiesForMajor.slice(0, 8).map((uni, i) => (
                            <div
                              key={uni.id}
                              className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted transition-colors"
                            >
                              <span className="text-sm font-medium text-muted-foreground w-6">
                                #{uni.ranking || i + 1}
                              </span>
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-sm truncate">{uni.name}</p>
                                <p className="text-xs text-muted-foreground">
                                  {uni.city}, {uni.country}
                                </p>
                              </div>
                            </div>
                          ))
                        ) : (
                          <p className="text-sm text-muted-foreground text-center py-4">
                            {t("universities.noUniversities")}
                          </p>
                        )}
                      </motion.div>
                    ) : (
                      <p className="text-sm text-muted-foreground text-center py-8">
                        {t("majors.overview")}
                      </p>
                    )}
                  </AnimatePresence>
                </CardContent>
              </Card>
            </div>
          </div>
        ) : (
          <div className="text-center py-16 text-muted-foreground">
            <GraduationCap className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>{t("majors.noMajors")}</p>
          </div>
        )}
      </div>
    </SidebarLayout>
  );
}
