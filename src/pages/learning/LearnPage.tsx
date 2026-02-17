import { useState } from "react";
import { useTranslation } from "react-i18next";
import { usePT } from "@/hooks/usePlatformTexts";
import { useQuery } from "@tanstack/react-query";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Play, Search, Clock, BookOpen, GraduationCap, 
  Star, ChevronRight, Sparkles, ExternalLink, Loader2,
  Languages, PlayCircle, Volume2
} from "lucide-react";
import { useLearningCourses, useLearningCategories } from "@/hooks/useLearningCourses";
import { useCourses } from "@/hooks/useCourses";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { useSubscription, useIncrementUsage } from "@/hooks/useSubscription";
import { UsageBadge } from "@/components/subscription/SubscriptionGuard";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { CourseProgressBadge } from "@/components/learning/CourseProgressBadge";
import ResearchTool from "@/components/learning/ResearchTool";

// Types for Dictionary
interface Phonetic {
  text?: string;
  audio?: string;
}

interface Definition {
  definition: string;
  example?: string;
  synonyms?: string[];
  antonyms?: string[];
}

interface Meaning {
  partOfSpeech: string;
  definitions: Definition[];
  synonyms?: string[];
  antonyms?: string[];
}

interface DictionaryEntry {
  word: string;
  phonetic?: string;
  phonetics: Phonetic[];
  origin?: string;
  meanings: Meaning[];
  sourceUrls?: string[];
}

type ActiveTab = "learn" | "dictionary" | "research" | "external";

function useCourseVideoCounts() {
  return useQuery({
    queryKey: ["learning-video-counts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("learning_videos")
        .select("course_id, id");

      if (error) throw error;

      const counts: Record<string, number> = {};
      if (data && data.length > 0) {
        data.forEach((video) => {
          counts[video.course_id] = (counts[video.course_id] || 0) + 1;
        });
      }
      return counts;
    },
    staleTime: 0,
    refetchOnMount: true,
  });
}


export default function LearnPage() {
  const { t } = useTranslation();
  const pt = usePT("learn");
  const [activeTab, setActiveTab] = useState<ActiveTab>("learn");
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  
  // Learn Here data
  const { data: dbCourses, isLoading: isLoadingCourses } = useLearningCourses();
  const { data: categories } = useLearningCategories();
  const { data: videoCounts } = useCourseVideoCounts();
  
  // External courses data
  const { data: externalCourses } = useCourses();
  

  // Dictionary state
  const [searchWord, setSearchWord] = useState("");
  const [dictResults, setDictResults] = useState<DictionaryEntry[] | null>(null);
  const [isDictLoading, setIsDictLoading] = useState(false);
  const [dictError, setDictError] = useState<string | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  
  const { user } = useAuth();
  const { canPerformAction, tier } = useSubscription();
  const incrementUsage = useIncrementUsage();

  const getLevelStyles = (level: string | null) => {
    switch (level) {
      case "beginner": return "bg-green-brand text-white";
      case "intermediate": return "bg-yellow-brand text-foreground";
      case "advanced": return "bg-coral text-white";
      default: return "bg-secondary";
    }
  };

  const allCategories = ["All", ...(categories || [])];

  // Filter courses
  const filteredCourses = (dbCourses || []).filter((course) => {
    const matchesSearch = course.title.toLowerCase().includes(search.toLowerCase()) ||
      (course.description || "").toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === "All" || course.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const featuredCourses = filteredCourses.filter((c) => c.is_featured);
  const regularCourses = filteredCourses.filter((c) => !c.is_featured);

  const getVideoCount = (courseId: string) => videoCounts?.[courseId] || 0;
  
  // Dictionary functions
  const searchDictionary = async (word: string) => {
    if (!word.trim()) return;
    
    if (user && tier === "free" && !canPerformAction("dictionary_lookups")) {
      toast.error("Oylik lug'at qidirish chekloviga yetdingiz. Cheksiz foydalanish uchun yangilang.");
      return;
    }
    
    setIsDictLoading(true);
    setDictError(null);
    setDictResults(null);

    try {
      if (user) {
        incrementUsage.mutate("dictionary_lookups");
      }
      const response = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word.trim())}`);
      
      if (!response.ok) {
        if (response.status === 404) {
          setDictError(`"${word}" uchun ta'rif topilmadi`);
        } else {
          setDictError("Ta'rifni olishda xatolik. Qayta urinib ko'ring.");
        }
        return;
      }

      const data: DictionaryEntry[] = await response.json();
      setDictResults(data);
      
      setRecentSearches(prev => {
        const filtered = prev.filter(w => w.toLowerCase() !== word.toLowerCase());
        return [word, ...filtered].slice(0, 10);
      });
    } catch (err) {
      setDictError("Tarmoq xatosi. Internetga ulanishni tekshiring.");
    } finally {
      setIsDictLoading(false);
    }
  };

  const playAudio = (audioUrl: string) => {
    if (!audioUrl) {
      toast.error("Audio mavjud emas");
      return;
    }
    const audio = new Audio(audioUrl);
    audio.play().catch(() => toast.error("Audio ijro etilmadi"));
  };

  const handleDictSearch = (e: React.FormEvent) => {
    e.preventDefault();
    searchDictionary(searchWord);
  };

  const getAudioUrl = (phonetics: Phonetic[]) => {
    return phonetics.find(p => p.audio)?.audio || "";
  };

  const tabs = [
    { id: "learn" as const, label: "O'rganish", icon: PlayCircle, color: "bg-blue-brand" },
    { id: "dictionary" as const, label: "Lug'at", icon: Languages, color: "bg-coral" },
    { id: "research" as const, label: "Tadqiqot", icon: Search, color: "bg-purple-600" },
    { id: "external" as const, label: "Tashqi kurslar", icon: ExternalLink, color: "bg-green-brand" },
  ];

  const handleTabChange = (tab: ActiveTab) => {
    setActiveTab(tab);
    setSearch("");
    setSelectedCategory("All");
  };

  return (
    <SidebarLayout>
      <div className="min-h-screen">
        {/* Header - Responsive */}
        <div className="border-b-2 border-foreground bg-green-brand text-white">
          <div className="p-4 sm:p-6 lg:p-10 max-w-7xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="flex items-center gap-3 sm:gap-4 mb-3 sm:mb-4">
                <div className="w-11 h-11 sm:w-14 sm:h-14 bg-white flex items-center justify-center shrink-0">
                  <GraduationCap className="w-5 h-5 sm:w-7 sm:h-7 text-green-brand" />
                </div>
              </div>
              <h1 className="text-2xl xs:text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight mb-2 sm:mb-3">
                {pt("title", t("nav.learning"))}
              </h1>
              <p className="text-white/80 max-w-xl text-sm sm:text-base lg:text-lg">
                {pt("subtitle", "Test tayyorgarligi va ko'nikmalar uchun o'quv markazingiz")}
              </p>
            </motion.div>
          </div>
        </div>

        {/* Tab Navigation - Scrollable on mobile */}
        <div className="border-b-2 border-foreground bg-secondary">
          <div className="p-3 sm:p-4 lg:p-6 max-w-7xl mx-auto">
            <div className="flex gap-2 overflow-x-auto scrollbar-hide -mx-1 px-1">
              {tabs.map((tab) => (
                <Button
                  key={tab.id}
                  variant={activeTab === tab.id ? "default" : "outline"}
                  onClick={() => handleTabChange(tab.id)}
                  className={cn(
                    "gap-1.5 sm:gap-2 font-bold uppercase tracking-tight shrink-0 h-10 sm:h-11",
                    activeTab === tab.id && "shadow-brutal-sm"
                  )}
                >
                  <div className={cn(
                    "w-5 h-5 flex items-center justify-center shrink-0",
                    activeTab !== tab.id && tab.color
                  )}>
                    <tab.icon className={cn(
                      "h-3.5 w-3.5 sm:h-4 sm:w-4",
                      activeTab !== tab.id ? "text-white" : ""
                    )} />
                  </div>
                  <span className="text-xs sm:text-sm">{tab.label}</span>
                </Button>
              ))}
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-3 sm:p-4 lg:p-6 xl:p-10 max-w-7xl mx-auto">
          {/* Learn Here Section */}
          {activeTab === "learn" && (
            <motion.div
              key="learn"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              {/* Search and Filters - Stack on mobile */}
              <div className="flex flex-col gap-3 sm:gap-4 mb-4 sm:mb-6">
                <div className="relative w-full">
                  <Search className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground" />
                  <Input
                    placeholder="Kurslarni qidirish..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-10 sm:pl-12 h-10 sm:h-12 text-sm sm:text-base"
                  />
                </div>
                {/* Categories - Scrollable chips */}
                <div className="relative">
                  <div className="flex gap-2 overflow-x-auto scrollbar-hide -mx-1 px-1 pb-2 snap-x snap-mandatory">
                    {allCategories.map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setSelectedCategory(cat)}
                        className={cn(
                          "shrink-0 snap-start px-4 py-2 text-xs font-bold uppercase tracking-wide border-2 border-foreground transition-all duration-200 whitespace-nowrap",
                          selectedCategory === cat
                            ? "bg-foreground text-background shadow-brutal-sm"
                            : "bg-background text-foreground hover:bg-secondary active:scale-95"
                        )}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                  {/* Scroll fade indicators */}
                  <div className="absolute right-0 top-0 bottom-2 w-8 bg-gradient-to-l from-background to-transparent pointer-events-none sm:hidden" />
                </div>
              </div>

              {isLoadingCourses && (
                <div className="flex items-center justify-center py-20">
                  <div className="w-16 h-16 bg-secondary flex items-center justify-center animate-pulse">
                    <GraduationCap className="h-8 w-8 opacity-50" />
                  </div>
                </div>
              )}

              {/* Featured Courses */}
              {!isLoadingCourses && featuredCourses.length > 0 && (
                <section className="mb-6 sm:mb-10">
                  <div className="flex items-center gap-2 sm:gap-3 mb-4 sm:mb-6">
                    <div className="w-7 h-7 sm:w-8 sm:h-8 bg-yellow-brand flex items-center justify-center shrink-0">
                      <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-foreground" />
                    </div>
                    <h2 className="text-base sm:text-xl font-black uppercase tracking-tight">Tanlangan kurslar</h2>
                  </div>
                  <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                    {featuredCourses.map((course, i) => (
                      <motion.div
                        key={course.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                        whileHover={{ y: -6 }}
                      >
                        <Link to={`/learning/study/${course.id}`}>
                          <Card className="overflow-hidden hover:shadow-brutal transition-all duration-300 group cursor-pointer h-full">
                            <div className="aspect-video relative overflow-hidden bg-muted border-b-2 border-foreground">
                              {course.thumbnail_url ? (
                                <img
                                  src={course.thumbnail_url}
                                  alt={course.title}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center bg-secondary">
                                  <GraduationCap className="h-12 w-12 opacity-30" />
                                </div>
                              )}
                              <div className="absolute inset-0 bg-foreground/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                <div className="w-16 h-16 bg-white flex items-center justify-center">
                                  <Play className="h-8 w-8 text-foreground fill-current" />
                                </div>
                              </div>
                              <Badge className="absolute top-3 left-3 bg-yellow-brand text-foreground font-bold">
                                <Star className="h-3 w-3 mr-1 fill-current" />
                                Tanlangan
                              </Badge>
                            </div>
                            <CardContent className="p-4">
                              <h3 className="font-bold uppercase tracking-tight mb-2 group-hover:text-blue-brand transition-colors line-clamp-2">
                                {course.title}
                              </h3>
                              <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                                {course.description || "Tavsif mavjud emas"}
                              </p>
                              <div className="flex flex-wrap gap-2 mb-3">
                                {course.level && (
                                  <Badge className={getLevelStyles(course.level)}>
                                    {course.level}
                                  </Badge>
                                )}
                                {course.total_duration && (
                                  <Badge variant="outline" className="gap-1">
                                    <Clock className="h-3 w-3" />
                                    {course.total_duration}
                                  </Badge>
                                )}
                              </div>
                              <CourseProgressBadge courseId={course.id} />
                              <div className="flex items-center justify-between text-sm mt-3 pt-3 border-t-2 border-foreground/10">
                                <span className="text-muted-foreground text-xs uppercase tracking-wide">
                                  {course.instructor || "Noma'lum"}
                                </span>
                                <ChevronRight className="h-4 w-4" />
                              </div>
                            </CardContent>
                          </Card>
                        </Link>
                      </motion.div>
                    ))}
                  </div>
                </section>
              )}

              {/* All Courses */}
              {!isLoadingCourses && (
                <section>
                  <h2 className="text-base sm:text-xl font-black uppercase tracking-tight mb-4 sm:mb-6">Barcha kurslar</h2>
                  {regularCourses.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3 md:gap-4">
                      {regularCourses.map((course, i) => (
                        <motion.div
                          key={course.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: Math.min(i * 0.03, 0.3) }}
                          whileHover={{ y: -4 }}
                        >
                          <Link to={`/learning/study/${course.id}`}>
                            <Card className="overflow-hidden hover:shadow-brutal transition-all duration-300 group cursor-pointer h-full">
                              <div className="aspect-video relative overflow-hidden bg-muted border-b-2 border-foreground/20">
                                {course.thumbnail_url ? (
                                  <img
                                    src={course.thumbnail_url}
                                    alt={course.title}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center bg-secondary">
                                    <GraduationCap className="h-8 w-8 opacity-30" />
                                  </div>
                                )}
                                <div className="absolute inset-0 bg-foreground/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Play className="h-10 w-10 text-white" />
                                </div>
                              </div>
                              <CardContent className="p-3">
                                <h3 className="font-bold text-sm uppercase tracking-tight mb-1 line-clamp-2 group-hover:text-blue-brand transition-colors">
                                  {course.title}
                                </h3>
                                <div className="text-xs text-muted-foreground mb-2">
                                  <span>{course.instructor || "Noma'lum"}</span>
                                </div>
                                <CourseProgressBadge courseId={course.id} variant="compact" />
                              </CardContent>
                            </Card>
                          </Link>
                        </motion.div>
                      ))}
                    </div>
                  ) : filteredCourses.length === 0 && !featuredCourses.length ? (
                    <Card className="border-2 border-foreground">
                      <CardContent className="p-12 text-center">
                        <div className="w-16 h-16 bg-secondary flex items-center justify-center mx-auto mb-4">
                          <BookOpen className="h-8 w-8 opacity-50" />
                        </div>
                        <p className="font-bold uppercase tracking-tight mb-1">Kurslar topilmadi</p>
                        <p className="text-muted-foreground text-sm">
                          {dbCourses?.length === 0 
                            ? "Hali kurslar qo'shilmagan."
                            : "Qidiruvni o'zgartirib ko'ring."
                          }
                        </p>
                      </CardContent>
                    </Card>
                  ) : null}
                </section>
              )}
            </motion.div>
          )}

          {/* External Courses Section */}
          {activeTab === "external" && (
            <motion.div
              key="external"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <p className="text-sm text-muted-foreground font-bold uppercase tracking-wide mb-6">
                {externalCourses?.length || 0} ta tashqi kurs
              </p>
              
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {externalCourses?.map((course, i) => (
                  <motion.div
                    key={course.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i * 0.03, 0.3) }}
                    whileHover={{ y: -4 }}
                  >
                    <Card className="h-full hover:shadow-brutal transition-all duration-300">
                      <CardHeader className="pb-3 border-b-2 border-foreground/10">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <CardTitle className="text-base font-bold uppercase tracking-tight leading-tight">
                              {course.title}
                            </CardTitle>
                            <p className="text-sm text-muted-foreground mt-1">{course.provider}</p>
                          </div>
                          {course.rating && (
                            <Badge className="bg-yellow-brand text-foreground shrink-0 gap-1">
                              <Star className="h-3 w-3 fill-current" />
                              {course.rating}
                            </Badge>
                          )}
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4 p-4">
                        <div className="flex flex-wrap gap-2">
                          {course.level && (
                            <Badge className={getLevelStyles(course.level)}>{course.level}</Badge>
                          )}
                          {course.is_free && (
                            <Badge className="bg-green-brand text-white">Bepul</Badge>
                          )}
                          {course.duration && (
                            <Badge variant="outline" className="gap-1">
                              <Clock className="h-3 w-3" />
                              {course.duration}
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {course.description}
                        </p>
                        {course.link && (
                          <Button variant="outline" size="sm" className="w-full group" asChild>
                             <a href={course.link} target="_blank" rel="noopener noreferrer">
                               Kursga o'tish
                              <ExternalLink className="h-3 w-3 ml-auto transition-transform group-hover:translate-x-0.5" />
                            </a>
                          </Button>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>

              {(!externalCourses || externalCourses.length === 0) && (
                <Card className="border-2 border-foreground">
                  <CardContent className="p-12 text-center">
                    <div className="w-16 h-16 bg-secondary flex items-center justify-center mx-auto mb-4">
                      <BookOpen className="h-8 w-8 opacity-50" />
                    </div>
                     <p className="font-bold uppercase tracking-tight mb-1">Tashqi kurslar yo'q</p>
                     <p className="text-muted-foreground text-sm">
                       Tashqi kurslar mavjud bo'lganda shu yerda ko'rinadi.
                    </p>
                  </CardContent>
                </Card>
              )}
            </motion.div>
          )}


          {/* Research Section */}
          {activeTab === "research" && <ResearchTool />}

          {/* Dictionary Section */}
          {activeTab === "dictionary" && (
            <motion.div
              key="dictionary"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-4xl"
            >
              <div className="flex items-center gap-2 mb-6">
                {user && tier === "free" && (
                  <UsageBadge usageType="dictionary_lookups" />
                )}
              </div>

              {/* Search Form */}
              <form onSubmit={handleDictSearch} className="mb-6">
                <div className="flex gap-3">
                  <div className="relative flex-1">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                      value={searchWord}
                      onChange={(e) => setSearchWord(e.target.value)}
                      placeholder="So'zni kiriting..."
                      className="pl-12 h-12"
                    />
                  </div>
                  <Button type="submit" disabled={isDictLoading || !searchWord.trim()} className="h-12 px-6">
                    {isDictLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Qidirish"}
                  </Button>
                </div>
              </form>

              {/* Recent Searches */}
              {recentSearches.length > 0 && !dictResults && !dictError && (
                <Card className="mb-6 border-2 border-foreground/20">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
                       So'nggi qidiruvlar
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {recentSearches.map((word) => (
                        <Button
                          key={word}
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSearchWord(word);
                            searchDictionary(word);
                          }}
                        >
                          {word}
                        </Button>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Error State */}
              <AnimatePresence>
                {dictError && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                  >
                    <Card className="border-2 border-yellow-brand bg-yellow-brand/10">
                      <CardContent className="p-8 text-center">
                        <div className="w-16 h-16 bg-yellow-brand flex items-center justify-center mx-auto mb-4">
                          <BookOpen className="h-8 w-8 text-foreground" />
                        </div>
                        <p className="font-bold uppercase tracking-tight mb-1">{dictError}</p>
                        <p className="text-sm text-muted-foreground">
                          Yozilishni tekshiring yoki boshqa so'z qidiring
                        </p>
                      </CardContent>
                    </Card>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Dictionary Results */}
              <AnimatePresence>
                {dictResults && dictResults.map((entry, entryIndex) => (
                  <motion.div
                    key={entryIndex}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: entryIndex * 0.1 }}
                  >
                    <Card className="mb-6 border-2 border-foreground">
                      <CardHeader className="border-b-2 border-foreground/20">
                        <div className="flex items-start justify-between">
                          <div>
                            <CardTitle className="text-3xl font-black uppercase tracking-tight">
                              {entry.word}
                            </CardTitle>
                            {entry.phonetic && (
                              <p className="text-lg text-muted-foreground mt-1">{entry.phonetic}</p>
                            )}
                          </div>
                          {getAudioUrl(entry.phonetics) && (
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-12 w-12"
                              onClick={() => playAudio(getAudioUrl(entry.phonetics))}
                            >
                              <Volume2 className="h-5 w-5" />
                            </Button>
                          )}
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-6 p-6">
                        {entry.meanings.map((meaning, meaningIndex) => (
                          <div key={meaningIndex}>
                            <Badge className="mb-3 capitalize bg-blue-brand text-white">
                              {meaning.partOfSpeech}
                            </Badge>
                            
                            <ol className="list-decimal list-inside space-y-3">
                              {meaning.definitions.slice(0, 5).map((def, defIndex) => (
                                <li key={defIndex} className="text-foreground">
                                  <span>{def.definition}</span>
                                  {def.example && (
                                    <p className="ml-5 mt-1 text-muted-foreground italic text-sm">
                                      "{def.example}"
                                    </p>
                                  )}
                                </li>
                              ))}
                            </ol>

                            {meaning.synonyms && meaning.synonyms.length > 0 && (
                              <div className="mt-4 p-4 bg-secondary border-2 border-foreground/10">
                                <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground mb-2">
                                  Sinonimlar
                                </p>
                                <div className="flex flex-wrap gap-2">
                                  {meaning.synonyms.slice(0, 8).map((syn) => (
                                    <Button
                                      key={syn}
                                      variant="outline"
                                      size="sm"
                                      className="text-xs"
                                      onClick={() => {
                                        setSearchWord(syn);
                                        searchDictionary(syn);
                                      }}
                                    >
                                      {syn}
                                    </Button>
                                  ))}
                                </div>
                              </div>
                            )}

                            {meaning.antonyms && meaning.antonyms.length > 0 && (
                              <div className="mt-4 p-4 bg-secondary border-2 border-foreground/10">
                                <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground mb-2">
                                  Antonimlar
                                </p>
                                <div className="flex flex-wrap gap-2">
                                  {meaning.antonyms.slice(0, 8).map((ant) => (
                                    <Button
                                      key={ant}
                                      variant="outline"
                                      size="sm"
                                      className="text-xs"
                                      onClick={() => {
                                        setSearchWord(ant);
                                        searchDictionary(ant);
                                      }}
                                    >
                                      {ant}
                                    </Button>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        ))}

                        {entry.origin && (
                          <div className="pt-4 border-t-2 border-foreground/10">
                            <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground mb-1">
                              Kelib chiqishi
                            </p>
                            <p className="text-sm">{entry.origin}</p>
                          </div>
                        )}

                        {entry.sourceUrls && entry.sourceUrls.length > 0 && (
                          <div className="pt-4 border-t-2 border-foreground/10">
                            <a
                              href={entry.sourceUrls[0]}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm text-blue-brand hover:underline flex items-center gap-1 font-medium"
                            >
                              Manbani ko'rish <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>

              {/* Empty State */}
              {!dictResults && !dictError && !isDictLoading && (
                <Card className="border-2 border-foreground">
                  <CardContent className="p-12 text-center">
                    <div className="w-20 h-20 bg-secondary flex items-center justify-center mx-auto mb-6">
                      <BookOpen className="h-10 w-10 opacity-50" />
                    </div>
                    <h3 className="text-lg font-bold uppercase tracking-tight mb-2">
                       Istalgan so'zni qidiring
                     </h3>
                     <p className="text-muted-foreground text-sm max-w-md mx-auto">
                       Ta'riflar, talaffuz, misollar, sinonimlar va antonimlarni oling — standart testlar uchun lug'atingizni boyiting
                    </p>
                  </CardContent>
                </Card>
              )}
            </motion.div>
          )}
        </div>
      </div>
    </SidebarLayout>
  );
}
