import { useState } from "react";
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
  Headphones, Languages, PlayCircle, Volume2
} from "lucide-react";
import { useLearningCourses, useLearningCategories } from "@/hooks/useLearningCourses";
import { useCourses } from "@/hooks/useCourses";
import { usePodcastSeries, usePodcastCategories } from "@/hooks/usePodcastSeries";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { useSubscription, useIncrementUsage } from "@/hooks/useSubscription";
import { UsageBadge } from "@/components/subscription/SubscriptionGuard";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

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

type ActiveTab = "learn" | "external" | "podcasts" | "dictionary";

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

function useSeriesEpisodeCounts() {
  return useQuery({
    queryKey: ["podcast-episode-counts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("podcast_episodes")
        .select("series_id");

      if (error) throw error;

      const counts: Record<string, number> = {};
      data.forEach((episode) => {
        counts[episode.series_id] = (counts[episode.series_id] || 0) + 1;
      });
      return counts;
    },
  });
}

export default function LearnPage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("learn");
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  
  // Learn Here data
  const { data: dbCourses, isLoading: isLoadingCourses } = useLearningCourses();
  const { data: categories } = useLearningCategories();
  const { data: videoCounts } = useCourseVideoCounts();
  
  // External courses data
  const { data: externalCourses } = useCourses();
  
  // Podcasts data
  const { data: podcastSeries, isLoading: isLoadingPodcasts } = usePodcastSeries(
    activeTab === "podcasts" && selectedCategory !== "All" ? selectedCategory : undefined
  );
  const { data: podcastCategories } = usePodcastCategories();
  const { data: episodeCounts } = useSeriesEpisodeCounts();

  // Dictionary state
  const [searchWord, setSearchWord] = useState("");
  const [dictResults, setDictResults] = useState<DictionaryEntry[] | null>(null);
  const [isDictLoading, setIsDictLoading] = useState(false);
  const [dictError, setDictError] = useState<string | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  
  const { user } = useAuth();
  const { canPerformAction, tier } = useSubscription();
  const incrementUsage = useIncrementUsage();

  const getLevelColor = (level: string | null) => {
    switch (level) {
      case "beginner": return "bg-green-500/10 text-green-600";
      case "intermediate": return "bg-amber-500/10 text-amber-600";
      case "advanced": return "bg-red-500/10 text-red-600";
      default: return "bg-muted";
    }
  };

  const allCategories = ["All", ...(categories || [])];
  const allPodcastCategories = ["All", ...(podcastCategories || [])];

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
  const getEpisodeCount = (seriesId: string) => episodeCounts?.[seriesId] || 0;

  // Filter podcasts
  const filteredPodcasts = (podcastSeries || []).filter((s) => {
    const matchesSearch = s.title.toLowerCase().includes(search.toLowerCase()) ||
      (s.description || "").toLowerCase().includes(search.toLowerCase());
    return matchesSearch;
  });

  // Dictionary functions
  const searchDictionary = async (word: string) => {
    if (!word.trim()) return;
    
    if (user && tier === "free" && !canPerformAction("dictionary_lookups")) {
      toast.error("You've reached your monthly dictionary lookup limit. Upgrade for unlimited access.");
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
          setDictError(`No definitions found for "${word}"`);
        } else {
          setDictError("Failed to fetch definition. Please try again.");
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
      setDictError("Network error. Please check your connection.");
    } finally {
      setIsDictLoading(false);
    }
  };

  const playAudio = (audioUrl: string) => {
    if (!audioUrl) {
      toast.error("No audio available for this word");
      return;
    }
    const audio = new Audio(audioUrl);
    audio.play().catch(() => toast.error("Could not play audio"));
  };

  const handleDictSearch = (e: React.FormEvent) => {
    e.preventDefault();
    searchDictionary(searchWord);
  };

  const getAudioUrl = (phonetics: Phonetic[]) => {
    return phonetics.find(p => p.audio)?.audio || "";
  };

  const tabs = [
    { id: "learn" as const, label: "Learn Here", icon: PlayCircle, color: "text-blue-500" },
    { id: "external" as const, label: "External Courses", icon: ExternalLink, color: "text-green-500" },
    { id: "podcasts" as const, label: "Podcasts", icon: Headphones, color: "text-purple-500" },
    { id: "dictionary" as const, label: "Dictionary", icon: Languages, color: "text-orange-500" },
  ];

  const handleTabChange = (tab: ActiveTab) => {
    setActiveTab(tab);
    setSearch("");
    setSelectedCategory("All");
  };

  return (
    <SidebarLayout>
      <div className="p-4 sm:p-6 max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-primary/10 rounded-lg">
              <GraduationCap className="h-8 w-8 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold">Learn</h1>
              <p className="text-muted-foreground text-sm sm:text-base">
                Your comprehensive learning center
              </p>
            </div>
          </div>

          {/* Tab Buttons */}
          <div className="flex flex-wrap gap-2">
            {tabs.map((tab) => (
              <Button
                key={tab.id}
                variant={activeTab === tab.id ? "default" : "outline"}
                onClick={() => handleTabChange(tab.id)}
                className={cn(
                  "gap-2 transition-all",
                  activeTab === tab.id && "shadow-md"
                )}
              >
                <tab.icon className={cn("h-4 w-4", activeTab !== tab.id && tab.color)} />
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.label.split(" ")[0]}</span>
              </Button>
            ))}
          </div>
        </motion.div>

        {/* Learn Here Section */}
        {activeTab === "learn" && (
          <motion.div
            key="learn"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
          >
            {/* Search and Filters */}
            <div className="flex flex-wrap gap-4 items-center mb-6">
              <div className="relative flex-1 min-w-[250px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search courses..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="flex gap-2 flex-wrap">
                {allCategories.map((cat) => (
                  <Button
                    key={cat}
                    variant={selectedCategory === cat ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedCategory(cat)}
                  >
                    {cat}
                  </Button>
                ))}
              </div>
            </div>

            {isLoadingCourses && (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            )}

            {/* Featured Courses */}
            {!isLoadingCourses && featuredCourses.length > 0 && (
              <section className="mb-8">
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles className="h-5 w-5 text-primary" />
                  <h2 className="text-xl font-semibold">Featured Courses</h2>
                </div>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {featuredCourses.map((course, i) => (
                    <motion.div
                      key={course.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.1 }}
                    >
                      <Link to={`/learning/study/${course.id}`}>
                        <Card className="overflow-hidden hover:shadow-xl transition-all group cursor-pointer h-full">
                          <div className="aspect-video relative overflow-hidden bg-muted">
                            {course.thumbnail_url ? (
                              <img
                                src={course.thumbnail_url}
                                alt={course.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-primary/5">
                                <GraduationCap className="h-12 w-12 text-primary/50" />
                              </div>
                            )}
                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                              <div className="bg-white rounded-full p-4">
                                <Play className="h-8 w-8 text-primary fill-current" />
                              </div>
                            </div>
                            <Badge className="absolute top-3 left-3 bg-primary">
                              <Star className="h-3 w-3 mr-1 fill-current" />
                              Featured
                            </Badge>
                          </div>
                          <CardContent className="p-4">
                            <h3 className="font-semibold text-lg mb-1 group-hover:text-primary transition-colors">
                              {course.title}
                            </h3>
                            <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                              {course.description || "No description available"}
                            </p>
                            <div className="flex flex-wrap gap-2 mb-3">
                              {course.level && (
                                <Badge variant="outline" className={getLevelColor(course.level)}>
                                  {course.level}
                                </Badge>
                              )}
                              {course.total_duration && (
                                <Badge variant="outline" className="gap-1">
                                  <Clock className="h-3 w-3" />
                                  {course.total_duration}
                                </Badge>
                              )}
                              <Badge variant="secondary">
                                {getVideoCount(course.id)} videos
                              </Badge>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-muted-foreground">{course.instructor || "Unknown"}</span>
                              <ChevronRight className="h-4 w-4 text-primary" />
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
                <h2 className="text-xl font-semibold mb-4">All Courses</h2>
                {regularCourses.length > 0 ? (
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {regularCourses.map((course, i) => (
                      <motion.div
                        key={course.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05 }}
                      >
                        <Link to={`/learning/study/${course.id}`}>
                          <Card className="overflow-hidden hover:shadow-lg transition-all group cursor-pointer h-full">
                            <div className="aspect-video relative overflow-hidden bg-muted">
                              {course.thumbnail_url ? (
                                <img
                                  src={course.thumbnail_url}
                                  alt={course.title}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-primary/5">
                                  <GraduationCap className="h-8 w-8 text-primary/50" />
                                </div>
                              )}
                              <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                <Play className="h-10 w-10 text-white" />
                              </div>
                            </div>
                            <CardContent className="p-3">
                              <h3 className="font-medium text-sm mb-1 line-clamp-2 group-hover:text-primary transition-colors">
                                {course.title}
                              </h3>
                              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <span>{course.instructor || "Unknown"}</span>
                                <span>•</span>
                                <span>{getVideoCount(course.id)} videos</span>
                              </div>
                            </CardContent>
                          </Card>
                        </Link>
                      </motion.div>
                    ))}
                  </div>
                ) : filteredCourses.length === 0 && !featuredCourses.length ? (
                  <Card>
                    <CardContent className="p-12 text-center">
                      <BookOpen className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                      <p className="text-muted-foreground">
                        {dbCourses?.length === 0 
                          ? "No courses added yet. Add courses from the admin panel."
                          : "No courses found matching your search."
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
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
          >
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {externalCourses?.map((course, i) => (
                <motion.div
                  key={course.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.02 }}
                >
                  <Card className="h-full hover:shadow-lg transition-all">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <CardTitle className="text-base leading-tight">{course.title}</CardTitle>
                          <p className="text-sm text-muted-foreground mt-1">{course.provider}</p>
                        </div>
                        {course.rating && (
                          <Badge variant="secondary" className="gap-1 shrink-0">
                            <Star className="h-3 w-3 fill-current" />
                            {course.rating}
                          </Badge>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex flex-wrap gap-2">
                        {course.level && (
                          <Badge className={getLevelColor(course.level)}>{course.level}</Badge>
                        )}
                        {course.is_free && <Badge variant="secondary">Free</Badge>}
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
                        <Button variant="outline" size="sm" className="w-full" asChild>
                          <a href={course.link} target="_blank" rel="noopener noreferrer">
                            Visit Course <ExternalLink className="h-3 w-3 ml-1" />
                          </a>
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>

            {(!externalCourses || externalCourses.length === 0) && (
              <Card>
                <CardContent className="p-12 text-center">
                  <BookOpen className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                  <p className="text-muted-foreground">
                    No external courses available yet.
                  </p>
                </CardContent>
              </Card>
            )}
          </motion.div>
        )}

        {/* Podcasts Section */}
        {activeTab === "podcasts" && (
          <motion.div
            key="podcasts"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
          >
            <div className="flex flex-col sm:flex-row flex-wrap gap-3 sm:gap-4 items-stretch sm:items-center mb-4 sm:mb-6">
              <div className="relative flex-1 min-w-0 sm:min-w-[250px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search podcasts..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10 h-11 sm:h-10"
                />
              </div>
              <div className="flex gap-2 flex-wrap overflow-x-auto pb-1 sm:pb-0">
                {allPodcastCategories.map((cat) => (
                  <Button
                    key={cat}
                    variant={selectedCategory === cat ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedCategory(cat)}
                    className="shrink-0"
                  >
                    {cat}
                  </Button>
                ))}
              </div>
            </div>

            {isLoadingPodcasts && (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            )}

            {!isLoadingPodcasts && filteredPodcasts.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
                {filteredPodcasts.map((podcast, i) => (
                  <motion.div
                    key={podcast.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i * 0.05, 0.3) }}
                  >
                    <Link to={`/podcasts/${podcast.id}`}>
                      <Card className="overflow-hidden hover:shadow-lg transition-all group cursor-pointer h-full active:scale-[0.98]">
                        <div className="aspect-video relative overflow-hidden bg-muted">
                          {podcast.thumbnail_url ? (
                            <img
                              src={podcast.thumbnail_url}
                              alt={podcast.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-primary/5">
                              <Headphones className="h-10 w-10 sm:h-12 sm:w-12 text-primary/50" />
                            </div>
                          )}
                          <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <div className="bg-white rounded-full p-3 sm:p-4">
                              <Play className="h-6 w-6 sm:h-8 sm:w-8 text-primary fill-current" />
                            </div>
                          </div>
                        </div>
                        <CardContent className="p-3 sm:p-4">
                          <h3 className="font-semibold text-sm sm:text-lg mb-1 line-clamp-2 group-hover:text-primary transition-colors">
                            {podcast.title}
                          </h3>
                          <p className="text-xs sm:text-sm text-muted-foreground mb-2 sm:mb-3 line-clamp-2">
                            {podcast.description || "No description available"}
                          </p>
                          <div className="flex flex-wrap gap-1.5 sm:gap-2 mb-2 sm:mb-3">
                            <Badge variant="outline" className="text-xs">{podcast.category}</Badge>
                            <Badge variant="secondary" className="text-xs">
                              {getEpisodeCount(podcast.id)} episodes
                            </Badge>
                          </div>
                          <div className="flex items-center justify-between text-xs sm:text-sm">
                            <span className="text-muted-foreground truncate">{podcast.channel_title || "Unknown"}</span>
                            <ChevronRight className="h-4 w-4 text-primary shrink-0" />
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  </motion.div>
                ))}
              </div>
            )}

            {!isLoadingPodcasts && filteredPodcasts.length === 0 && (
              <Card>
                <CardContent className="p-8 sm:p-12 text-center">
                  <Headphones className="h-10 w-10 sm:h-12 sm:w-12 mx-auto mb-4 text-muted-foreground/50" />
                  <p className="text-sm sm:text-base text-muted-foreground">
                    {podcastSeries?.length === 0 
                      ? "No podcasts added yet. Add podcasts from the admin panel."
                      : "No podcasts found matching your search."
                    }
                  </p>
                </CardContent>
              </Card>
            )}
          </motion.div>
        )}

        {/* Dictionary Section */}
        {activeTab === "dictionary" && (
          <motion.div
            key="dictionary"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="max-w-4xl"
          >
            <div className="flex items-center gap-2 mb-4">
              {user && tier === "free" && (
                <UsageBadge usageType="dictionary_lookups" />
              )}
            </div>

            {/* Search Form */}
            <form onSubmit={handleDictSearch} className="mb-6">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={searchWord}
                    onChange={(e) => setSearchWord(e.target.value)}
                    placeholder="Enter a word to look up..."
                    className="pl-10"
                  />
                </div>
                <Button type="submit" disabled={isDictLoading || !searchWord.trim()}>
                  {isDictLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Search"}
                </Button>
              </div>
            </form>

            {/* Recent Searches */}
            {recentSearches.length > 0 && !dictResults && !dictError && (
              <Card className="mb-6">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Recent Searches</CardTitle>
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
                  <Card className="border-amber-200 bg-amber-50 dark:bg-amber-950/20">
                    <CardContent className="p-6 text-center">
                      <BookOpen className="h-12 w-12 mx-auto mb-4 text-amber-500" />
                      <p className="text-amber-700 dark:text-amber-400">{dictError}</p>
                      <p className="text-sm text-muted-foreground mt-2">
                        Try checking your spelling or search for a different word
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
                  <Card className="mb-6">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="text-3xl font-bold">{entry.word}</CardTitle>
                          {entry.phonetic && (
                            <p className="text-lg text-muted-foreground mt-1">{entry.phonetic}</p>
                          )}
                        </div>
                        {getAudioUrl(entry.phonetics) && (
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => playAudio(getAudioUrl(entry.phonetics))}
                          >
                            <Volume2 className="h-5 w-5" />
                          </Button>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      {entry.meanings.map((meaning, meaningIndex) => (
                        <div key={meaningIndex}>
                          <Badge variant="secondary" className="mb-3 capitalize">
                            {meaning.partOfSpeech}
                          </Badge>
                          
                          <ol className="list-decimal list-inside space-y-3">
                            {meaning.definitions.slice(0, 5).map((def, defIndex) => (
                              <li key={defIndex} className="text-foreground">
                                <span>{def.definition}</span>
                                {def.example && (
                                  <p className="ml-5 mt-1 text-muted-foreground italic">
                                    "{def.example}"
                                  </p>
                                )}
                              </li>
                            ))}
                          </ol>

                          {meaning.synonyms && meaning.synonyms.length > 0 && (
                            <div className="mt-4">
                              <p className="text-sm font-medium text-muted-foreground mb-2">Synonyms</p>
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
                            <div className="mt-4">
                              <p className="text-sm font-medium text-muted-foreground mb-2">Antonyms</p>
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
                        <div className="pt-4 border-t">
                          <p className="text-sm font-medium text-muted-foreground mb-1">Origin</p>
                          <p className="text-sm">{entry.origin}</p>
                        </div>
                      )}

                      {entry.sourceUrls && entry.sourceUrls.length > 0 && (
                        <div className="pt-4 border-t">
                          <a
                            href={entry.sourceUrls[0]}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm text-primary hover:underline flex items-center gap-1"
                          >
                            View source <ExternalLink className="h-3 w-3" />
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
              <Card>
                <CardContent className="p-12 text-center">
                  <BookOpen className="h-16 w-16 mx-auto mb-4 text-muted-foreground/50" />
                  <h3 className="text-lg font-medium mb-2">Look up any English word</h3>
                  <p className="text-muted-foreground text-sm max-w-md mx-auto">
                    Get definitions, pronunciation, examples, synonyms, and antonyms to build your vocabulary for standardized tests
                  </p>
                </CardContent>
              </Card>
            )}
          </motion.div>
        )}
      </div>
    </SidebarLayout>
  );
}
