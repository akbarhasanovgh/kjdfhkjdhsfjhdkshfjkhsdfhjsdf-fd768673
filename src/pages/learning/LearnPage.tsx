import { useState } from "react";
import { useTranslation } from "react-i18next";
import { usePT } from "@/hooks/usePlatformTexts";
import { useQuery } from "@tanstack/react-query";
import { SidebarLayout } from "@/components/SidebarLayout";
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

type ActiveTab = "learn" | "dictionary" | "research";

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
  
  const { data: dbCourses, isLoading: isLoadingCourses } = useLearningCourses();
  const { data: categories } = useLearningCategories();
  const { data: videoCounts } = useCourseVideoCounts();
  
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
      case "beginner": return "bg-primary/10 text-primary border-0";
      case "intermediate": return "bg-accent/60 text-foreground border-0";
      case "advanced": return "bg-destructive/10 text-destructive border-0";
      default: return "bg-secondary border-0";
    }
  };

  const allCategories = ["All", ...(categories || [])];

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
    { id: "learn" as const, label: "O'rganish", icon: PlayCircle },
    { id: "dictionary" as const, label: "Lug'at", icon: Languages },
    { id: "research" as const, label: "Tadqiqot", icon: Search },
  ];

  const handleTabChange = (tab: ActiveTab) => {
    setActiveTab(tab);
    setSearch("");
    setSelectedCategory("All");
  };

  return (
    <SidebarLayout>
      <div className="min-h-screen">
        {/* Header */}
        <div className="border-b border-border/40">
          <div className="p-4 sm:p-6 lg:p-10 max-w-7xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
            >
              <p className="text-xs font-medium tracking-widest uppercase text-muted-foreground mb-2">
                Learning Hub
              </p>
              <h1 className="text-2xl xs:text-3xl sm:text-4xl font-bold tracking-tight mb-1.5">
                {pt("title", t("nav.learning"))}
              </h1>
              <p className="text-muted-foreground text-sm sm:text-base max-w-xl">
                {pt("subtitle", "Test tayyorgarligi va ko'nikmalar uchun o'quv markazingiz")}
              </p>
            </motion.div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="border-b border-border/40">
          <div className="px-4 sm:px-6 lg:px-10 max-w-7xl mx-auto">
            <div className="flex gap-1 overflow-x-auto scrollbar-hide -mx-1 px-1">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => handleTabChange(tab.id)}
                  className={cn(
                    "flex items-center gap-2 px-4 py-3 text-sm font-medium transition-all duration-300 border-b-2 whitespace-nowrap",
                    activeTab === tab.id
                      ? "border-foreground text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  )}
                >
                  <tab.icon className="h-4 w-4" strokeWidth={1.5} />
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 lg:p-10 max-w-7xl mx-auto">
          {/* Learn Here Section */}
          {activeTab === "learn" && (
            <motion.div
              key="learn"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
            >
              {/* Search and Filters */}
              <div className="flex flex-col gap-3 sm:gap-4 mb-6 sm:mb-8">
                <div className="relative w-full">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
                  <Input
                    placeholder="Kurslarni qidirish..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-11 h-11 sm:h-12 text-sm sm:text-base rounded-xl bg-secondary/40 border-border/40"
                  />
                </div>
                <div className="relative">
                  <div className="flex gap-2 flex-wrap sm:flex-wrap overflow-x-auto sm:overflow-x-visible scrollbar-hide -mx-1 px-1 pb-1">
                    {allCategories.map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setSelectedCategory(cat)}
                        className={cn(
                          "shrink-0 sm:shrink px-4 py-2 text-xs font-medium rounded-full transition-all duration-300 whitespace-nowrap",
                          selectedCategory === cat
                            ? "bg-foreground text-background"
                            : "bg-secondary/60 text-muted-foreground hover:bg-secondary hover:text-foreground"
                        )}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {isLoadingCourses && (
                <div className="flex items-center justify-center py-20">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" strokeWidth={1.5} />
                </div>
              )}

              {/* Featured Courses */}
              {!isLoadingCourses && featuredCourses.length > 0 && (
                <section className="mb-8 sm:mb-12">
                  <div className="flex items-center gap-2 mb-5 sm:mb-6">
                    <Sparkles className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
                    <h2 className="text-sm font-medium tracking-widest uppercase text-muted-foreground">Tanlangan kurslar</h2>
                  </div>
                  <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-3 gap-4">
                    {featuredCourses.map((course, i) => (
                      <motion.div
                        key={course.id}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.08, duration: 0.5 }}
                      >
                        <Link to={`/learning/study/${course.id}`}>
                          <div className="rounded-2xl border border-border/60 bg-card overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all duration-500 group cursor-pointer h-full">
                            <div className="aspect-video relative overflow-hidden bg-muted">
                              {course.thumbnail_url ? (
                                <img
                                  src={course.thumbnail_url}
                                  alt={course.title}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center bg-secondary/40">
                                  <GraduationCap className="h-10 w-10 text-muted-foreground/30" strokeWidth={1.5} />
                                </div>
                              )}
                              <div className="absolute inset-0 bg-foreground/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                                <div className="w-14 h-14 rounded-full bg-white/90 flex items-center justify-center backdrop-blur-sm">
                                  <Play className="h-6 w-6 text-foreground fill-current ml-0.5" />
                                </div>
                              </div>
                              <div className="absolute top-3 left-3">
                                <span className="px-2.5 py-1 rounded-full bg-primary/90 text-primary-foreground text-[10px] font-medium backdrop-blur-sm flex items-center gap-1">
                                  <Star className="h-3 w-3 fill-current" />
                                  Tanlangan
                                </span>
                              </div>
                            </div>
                            <div className="p-4 sm:p-5">
                              <h3 className="font-semibold tracking-tight mb-1.5 group-hover:text-primary transition-colors line-clamp-2">
                                {course.title}
                              </h3>
                              <p className="text-xs text-muted-foreground mb-3 line-clamp-2 leading-relaxed">
                                {course.description || "Tavsif mavjud emas"}
                              </p>
                              <div className="flex flex-wrap gap-1.5 mb-3">
                                {course.level && (
                                  <Badge className={cn("text-[10px] font-medium rounded-full", getLevelStyles(course.level))}>
                                    {course.level}
                                  </Badge>
                                )}
                                {course.total_duration && (
                                  <Badge variant="outline" className="gap-1 text-[10px] rounded-full border-border/60">
                                    <Clock className="h-3 w-3" strokeWidth={1.5} />
                                    {course.total_duration}
                                  </Badge>
                                )}
                              </div>
                              <CourseProgressBadge courseId={course.id} />
                              <div className="flex items-center justify-between text-xs mt-3 pt-3 border-t border-border/40">
                                <span className="text-muted-foreground">
                                  {course.instructor || "Noma'lum"}
                                </span>
                                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.5} />
                              </div>
                            </div>
                          </div>
                        </Link>
                      </motion.div>
                    ))}
                  </div>
                </section>
              )}

              {/* All Courses */}
              {!isLoadingCourses && (
                <section>
                  <h2 className="text-sm font-medium tracking-widest uppercase text-muted-foreground mb-5 sm:mb-6">Barcha kurslar</h2>
                  {regularCourses.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                      {regularCourses.map((course, i) => (
                        <motion.div
                          key={course.id}
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: Math.min(i * 0.03, 0.3), duration: 0.4 }}
                        >
                          <Link to={`/learning/study/${course.id}`}>
                            <div className="rounded-2xl border border-border/60 bg-card overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all duration-500 group cursor-pointer h-full">
                              <div className="aspect-video relative overflow-hidden bg-muted">
                                {course.thumbnail_url ? (
                                  <img
                                    src={course.thumbnail_url}
                                    alt={course.title}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center bg-secondary/40">
                                    <GraduationCap className="h-8 w-8 text-muted-foreground/30" strokeWidth={1.5} />
                                  </div>
                                )}
                                <div className="absolute inset-0 bg-foreground/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                                  <Play className="h-8 w-8 text-white" strokeWidth={1.5} />
                                </div>
                              </div>
                              <div className="p-3">
                                <h3 className="font-medium text-sm tracking-tight mb-1 line-clamp-2 group-hover:text-primary transition-colors">
                                  {course.title}
                                </h3>
                                <div className="text-xs text-muted-foreground mb-2">
                                  <span>{course.instructor || "Noma'lum"}</span>
                                </div>
                                <CourseProgressBadge courseId={course.id} variant="compact" />
                              </div>
                            </div>
                          </Link>
                        </motion.div>
                      ))}
                    </div>
                  ) : filteredCourses.length === 0 && !featuredCourses.length ? (
                    <div className="rounded-2xl border border-border/60 bg-card p-12 text-center">
                      <div className="w-14 h-14 rounded-2xl bg-secondary/60 flex items-center justify-center mx-auto mb-4">
                        <BookOpen className="h-6 w-6 text-muted-foreground/50" strokeWidth={1.5} />
                      </div>
                      <p className="font-medium mb-1">Kurslar topilmadi</p>
                      <p className="text-muted-foreground text-sm">
                        {dbCourses?.length === 0 
                          ? "Hali kurslar qo'shilmagan."
                          : "Qidiruvni o'zgartirib ko'ring."
                        }
                      </p>
                    </div>
                  ) : null}
                </section>
              )}
            </motion.div>
          )}

          {/* Research Section */}
          {activeTab === "research" && <ResearchTool />}

          {/* Dictionary Section */}
          {activeTab === "dictionary" && (
            <motion.div
              key="dictionary"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="max-w-3xl"
            >
              <div className="flex items-center gap-2 mb-6">
                {user && tier === "free" && (
                  <UsageBadge usageType="dictionary_lookups" />
                )}
              </div>

              {/* Search Form */}
              <form onSubmit={handleDictSearch} className="mb-6">
                <div className="flex gap-2.5">
                  <div className="relative flex-1">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
                    <Input
                      value={searchWord}
                      onChange={(e) => setSearchWord(e.target.value)}
                      placeholder="So'zni kiriting..."
                      className="pl-11 h-12 rounded-xl bg-secondary/40 border-border/40"
                    />
                  </div>
                  <Button type="submit" disabled={isDictLoading || !searchWord.trim()} className="h-12 px-6 rounded-xl">
                    {isDictLoading ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} /> : "Qidirish"}
                  </Button>
                </div>
              </form>

              {/* Recent Searches */}
              {recentSearches.length > 0 && !dictResults && !dictError && (
                <div className="mb-6">
                  <p className="text-xs font-medium tracking-widest uppercase text-muted-foreground mb-3">
                    So'nggi qidiruvlar
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {recentSearches.map((word) => (
                      <button
                        key={word}
                        onClick={() => {
                          setSearchWord(word);
                          searchDictionary(word);
                        }}
                        className="px-3.5 py-1.5 rounded-full bg-secondary/60 hover:bg-secondary text-sm font-medium transition-all duration-300"
                      >
                        {word}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Error State */}
              <AnimatePresence>
                {dictError && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                  >
                    <div className="rounded-2xl border border-border/60 bg-secondary/30 p-8 text-center">
                      <div className="w-14 h-14 rounded-2xl bg-secondary/60 flex items-center justify-center mx-auto mb-4">
                        <BookOpen className="h-6 w-6 text-muted-foreground/50" strokeWidth={1.5} />
                      </div>
                      <p className="font-medium mb-1">{dictError}</p>
                      <p className="text-sm text-muted-foreground">
                        Yozilishni tekshiring yoki boshqa so'z qidiring
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Dictionary Results */}
              <AnimatePresence>
                {dictResults && dictResults.map((entry, entryIndex) => (
                  <motion.div
                    key={entryIndex}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: entryIndex * 0.1, duration: 0.5 }}
                  >
                    <div className="mb-6 rounded-2xl border border-border/60 bg-card overflow-hidden">
                      <div className="p-6 border-b border-border/40">
                        <div className="flex items-start justify-between">
                          <div>
                            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight">
                              {entry.word}
                            </h3>
                            {entry.phonetic && (
                              <p className="text-base text-muted-foreground mt-1">{entry.phonetic}</p>
                            )}
                          </div>
                          {getAudioUrl(entry.phonetics) && (
                            <button
                              className="w-11 h-11 rounded-xl bg-secondary/60 hover:bg-secondary flex items-center justify-center transition-colors"
                              onClick={() => playAudio(getAudioUrl(entry.phonetics))}
                            >
                              <Volume2 className="h-5 w-5" strokeWidth={1.5} />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="p-6 space-y-6">
                        {entry.meanings.map((meaning, meaningIndex) => (
                          <div key={meaningIndex}>
                            <span className="px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium capitalize">
                              {meaning.partOfSpeech}
                            </span>
                            
                            <ol className="list-decimal list-inside space-y-2.5 mt-3">
                              {meaning.definitions.slice(0, 5).map((def, defIndex) => (
                                <li key={defIndex} className="text-sm leading-relaxed">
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
                              <div className="mt-4 p-4 rounded-xl bg-secondary/30">
                                <p className="text-xs font-medium tracking-widest uppercase text-muted-foreground mb-2.5">
                                  Sinonimlar
                                </p>
                                <div className="flex flex-wrap gap-2">
                                  {meaning.synonyms.slice(0, 8).map((syn) => (
                                    <button
                                      key={syn}
                                      className="px-3 py-1 rounded-full bg-background border border-border/60 text-xs font-medium hover:bg-secondary transition-colors"
                                      onClick={() => {
                                        setSearchWord(syn);
                                        searchDictionary(syn);
                                      }}
                                    >
                                      {syn}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}

                            {meaning.antonyms && meaning.antonyms.length > 0 && (
                              <div className="mt-3 p-4 rounded-xl bg-secondary/30">
                                <p className="text-xs font-medium tracking-widest uppercase text-muted-foreground mb-2.5">
                                  Antonimlar
                                </p>
                                <div className="flex flex-wrap gap-2">
                                  {meaning.antonyms.slice(0, 8).map((ant) => (
                                    <button
                                      key={ant}
                                      className="px-3 py-1 rounded-full bg-background border border-border/60 text-xs font-medium hover:bg-secondary transition-colors"
                                      onClick={() => {
                                        setSearchWord(ant);
                                        searchDictionary(ant);
                                      }}
                                    >
                                      {ant}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        ))}

                        {entry.origin && (
                          <div className="pt-4 border-t border-border/40">
                            <p className="text-xs font-medium tracking-widest uppercase text-muted-foreground mb-1.5">
                              Kelib chiqishi
                            </p>
                            <p className="text-sm leading-relaxed">{entry.origin}</p>
                          </div>
                        )}

                        {entry.sourceUrls && entry.sourceUrls.length > 0 && (
                          <div className="pt-4 border-t border-border/40">
                            <a
                              href={entry.sourceUrls[0]}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm text-primary hover:underline flex items-center gap-1 font-medium"
                            >
                              Manbani ko'rish <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>

              {/* Empty State */}
              {!dictResults && !dictError && !isDictLoading && (
                <div className="rounded-2xl border border-border/60 bg-card p-12 text-center">
                  <div className="w-16 h-16 rounded-3xl bg-secondary/60 flex items-center justify-center mx-auto mb-5">
                    <BookOpen className="h-7 w-7 text-muted-foreground/50" strokeWidth={1.5} />
                  </div>
                  <h3 className="text-lg font-semibold tracking-tight mb-1.5">
                    Istalgan so'zni qidiring
                  </h3>
                  <p className="text-muted-foreground text-sm max-w-md mx-auto leading-relaxed">
                    Ta'riflar, talaffuz, misollar, sinonimlar va antonimlarni oling — standart testlar uchun lug'atingizni boyiting
                  </p>
                </div>
              )}
            </motion.div>
          )}
        </div>
      </div>
    </SidebarLayout>
  );
}
