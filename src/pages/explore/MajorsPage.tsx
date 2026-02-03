import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useMajorsByCategory } from "@/hooks/useMajors";
import { useUniversities } from "@/hooks/useUniversities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";
import { Search, ChevronRight, Building2, GraduationCap, MapPin } from "lucide-react";
import * as Icons from "lucide-react";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5 }
};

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

  const categoryColors: Record<string, string> = {
    "STEM": "bg-blue-brand",
    "Business": "bg-coral",
    "Arts & Humanities": "bg-pink-brand",
    "Social Sciences": "bg-yellow-brand",
    "Health & Medicine": "bg-green-brand",
  };

  const getCategoryColor = (category: string) => {
    return categoryColors[category] || "bg-foreground";
  };

  return (
    <SidebarLayout>
      <div className="min-h-screen">
        {/* Header Section */}
        <div className="border-b-2 border-foreground bg-pink-brand text-white">
          <div className="p-6 sm:p-10 max-w-7xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="flex items-center gap-4 mb-4">
                <div className="w-14 h-14 bg-white flex items-center justify-center">
                  <GraduationCap className="w-7 h-7 text-pink-brand" />
                </div>
              </div>
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight mb-3">
                {t("majors.title")}
              </h1>
              <p className="text-white/80 max-w-xl text-base sm:text-lg">
                {t("majors.subtitle")}
              </p>
            </motion.div>
          </div>
        </div>

        {/* Search Section */}
        <div className="border-b-2 border-foreground bg-secondary">
          <div className="p-4 sm:p-6 max-w-7xl mx-auto">
            <div className="relative max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                placeholder={t("majors.searchPlaceholder")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-12 h-12 text-base"
              />
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 lg:p-10 max-w-7xl mx-auto">
          {isLoading ? (
            <div className="text-center py-20">
              <div className="w-16 h-16 bg-secondary flex items-center justify-center mx-auto mb-4 animate-pulse">
                <GraduationCap className="h-8 w-8 opacity-50" />
              </div>
              <p className="text-muted-foreground">{t("common.loading")}</p>
            </div>
          ) : categories.length > 0 ? (
            <div className="grid lg:grid-cols-3 gap-6">
              {/* Majors List */}
              <div className="lg:col-span-2">
                <Tabs defaultValue={categories[0]} className="w-full">
                  <TabsList className="flex flex-wrap h-auto gap-2 bg-transparent p-0 mb-6">
                    {categories.map((category) => (
                      <TabsTrigger
                        key={category}
                        value={category}
                        className={cn(
                          "px-4 py-2 text-sm font-bold uppercase tracking-tight border-2 border-foreground",
                          "data-[state=active]:bg-foreground data-[state=active]:text-background",
                          "data-[state=inactive]:bg-transparent data-[state=inactive]:hover:bg-secondary"
                        )}
                      >
                        {category}
                      </TabsTrigger>
                    ))}
                  </TabsList>

                  {categories.map((category) => (
                    <TabsContent key={category} value={category}>
                      <motion.div 
                        className="grid sm:grid-cols-2 gap-4"
                        initial="initial"
                        animate="animate"
                        variants={{
                          animate: {
                            transition: { staggerChildren: 0.05 }
                          }
                        }}
                      >
                        {filteredCategories[category]?.map((major) => {
                          const Icon = getIcon(major.icon);
                          const isSelected = selectedMajor === major.name;
                          return (
                            <motion.div
                              key={major.id}
                              variants={fadeInUp}
                              whileHover={{ y: -4 }}
                            >
                              <Card
                                className={cn(
                                  "cursor-pointer transition-all duration-300",
                                  "hover:shadow-brutal",
                                  isSelected && "border-2 border-foreground shadow-brutal bg-secondary"
                                )}
                                onClick={() => setSelectedMajor(major.name)}
                              >
                                <CardContent className="p-4 flex items-center gap-4">
                                  <div className={cn(
                                    "w-12 h-12 flex items-center justify-center shrink-0",
                                    getCategoryColor(category)
                                  )}>
                                    <Icon className="h-6 w-6 text-white" />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <h3 className="font-bold uppercase tracking-tight truncate">
                                      {major.name}
                                    </h3>
                                    <p className="text-xs text-muted-foreground truncate">
                                      {major.description}
                                    </p>
                                  </div>
                                  <ChevronRight className={cn(
                                    "h-5 w-5 shrink-0 transition-transform",
                                    isSelected && "rotate-90"
                                  )} />
                                </CardContent>
                              </Card>
                            </motion.div>
                          );
                        })}
                      </motion.div>
                    </TabsContent>
                  ))}
                </Tabs>
              </div>

              {/* University Sidebar */}
              <div className="lg:col-span-1">
                <Card className="sticky top-24 border-2 border-foreground">
                  <CardHeader className="border-b-2 border-foreground bg-secondary">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-coral flex items-center justify-center">
                        <Building2 className="h-5 w-5 text-white" />
                      </div>
                      <CardTitle className="text-lg font-bold uppercase tracking-tight truncate">
                        {selectedMajor || t("majors.title")}
                      </CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4">
                    <AnimatePresence mode="wait">
                      {selectedMajor ? (
                        <motion.div
                          key={selectedMajor}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          className="space-y-3"
                        >
                          {universitiesForMajor?.length ? (
                            <>
                              <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium mb-4">
                                Top Universities for {selectedMajor}
                              </p>
                              {universitiesForMajor.slice(0, 8).map((uni, i) => (
                                <motion.div
                                  key={uni.id}
                                  initial={{ opacity: 0, x: -10 }}
                                  animate={{ opacity: 1, x: 0 }}
                                  transition={{ delay: i * 0.05 }}
                                  className={cn(
                                    "flex items-start gap-3 p-3 border-2 border-transparent",
                                    "hover:border-foreground hover:bg-secondary transition-all duration-200"
                                  )}
                                >
                                  <Badge variant="outline" className="shrink-0 font-bold">
                                    #{uni.ranking || i + 1}
                                  </Badge>
                                  <div className="flex-1 min-w-0">
                                    <p className="font-bold text-sm truncate">{uni.name}</p>
                                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                                      <MapPin className="h-3 w-3" />
                                      {uni.city}, {uni.country}
                                    </p>
                                  </div>
                                </motion.div>
                              ))}
                            </>
                          ) : (
                            <div className="text-center py-8">
                              <div className="w-12 h-12 bg-secondary flex items-center justify-center mx-auto mb-3">
                                <Building2 className="h-6 w-6 opacity-50" />
                              </div>
                              <p className="text-sm text-muted-foreground">
                                {t("universities.noUniversities")}
                              </p>
                            </div>
                          )}
                        </motion.div>
                      ) : (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="text-center py-12"
                        >
                          <div className="w-16 h-16 bg-secondary flex items-center justify-center mx-auto mb-4">
                            <GraduationCap className="h-8 w-8 opacity-50" />
                          </div>
                          <p className="font-bold uppercase tracking-tight mb-1">
                            Select a Major
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {t("majors.overview")}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </CardContent>
                </Card>
              </div>
            </div>
          ) : (
            <div className="text-center py-20">
              <div className="w-20 h-20 bg-secondary flex items-center justify-center mx-auto mb-6">
                <GraduationCap className="h-10 w-10 opacity-50" />
              </div>
              <p className="font-bold uppercase tracking-tight text-lg mb-2">
                No Majors Found
              </p>
              <p className="text-muted-foreground">{t("majors.noMajors")}</p>
            </div>
          )}
        </div>
      </div>
    </SidebarLayout>
  );
}
