import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { motion } from "framer-motion";
import { 
  Play, Search, Clock, BookOpen, GraduationCap, 
  Star, ChevronRight, Sparkles, ExternalLink, Loader2,
  Headphones, Languages, PlayCircle
} from "lucide-react";
import { useLearningCourses, useLearningCategories } from "@/hooks/useLearningCourses";
import { useCourses } from "@/hooks/useCourses";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "react-router-dom";

// Fetch video counts for all courses - ensure fresh data
function useCourseVideoCounts() {
  return useQuery({
    queryKey: ["learning-video-counts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("learning_videos")
        .select("course_id, id");

      if (error) throw error;

      // Count videos per course
      const counts: Record<string, number> = {};
      if (data && data.length > 0) {
        data.forEach((video) => {
          counts[video.course_id] = (counts[video.course_id] || 0) + 1;
        });
      }
      return counts;
    },
    staleTime: 0, // Always refetch to get fresh counts
    refetchOnMount: true,
  });
}

// Quick navigation cards for sub-sections
const QuickNavCard = ({ title, description, icon: Icon, to, color }: {
  title: string;
  description: string;
  icon: React.ElementType;
  to: string;
  color: string;
}) => (
  <Link to={to}>
    <Card className={`hover:shadow-lg transition-all group cursor-pointer h-full border-l-4 ${color}`}>
      <CardContent className="p-4 flex items-center gap-4">
        <div className={`p-3 rounded-lg bg-primary/10`}>
          <Icon className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h3 className="font-semibold group-hover:text-primary transition-colors">{title}</h3>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        <ChevronRight className="h-5 w-5 ml-auto text-muted-foreground group-hover:text-primary transition-colors" />
      </CardContent>
    </Card>
  </Link>
);

export default function StudyHubPage() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [activeSection, setActiveSection] = useState<"study" | "external" | null>(null);
  
  const { data: dbCourses, isLoading: isLoadingCourses } = useLearningCourses();
  const { data: categories } = useLearningCategories();
  const { data: videoCounts } = useCourseVideoCounts();
  const { data: externalCourses } = useCourses();

  const getLevelColor = (level: string | null) => {
    switch (level) {
      case "beginner": return "bg-green-500/10 text-green-600";
      case "intermediate": return "bg-amber-500/10 text-amber-600";
      case "advanced": return "bg-red-500/10 text-red-600";
      default: return "bg-muted";
    }
  };

  // Build dynamic category list
  const allCategories = ["All", ...(categories || [])];

  // Filter courses from database
  const filteredCourses = (dbCourses || []).filter((course) => {
    const matchesSearch = course.title.toLowerCase().includes(search.toLowerCase()) ||
      (course.description || "").toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === "All" || course.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const featuredCourses = filteredCourses.filter((c) => c.is_featured);
  const regularCourses = filteredCourses.filter((c) => !c.is_featured);

  const getVideoCount = (courseId: string) => videoCounts?.[courseId] || 0;

  // Quick navigation view
  if (!activeSection) {
    return (
      <SidebarLayout>
        <div className="p-6 max-w-7xl mx-auto">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-primary/10 rounded-lg">
                <GraduationCap className="h-8 w-8 text-primary" />
              </div>
              <div>
                <h1 className="text-3xl font-bold">Study Hub</h1>
                <p className="text-muted-foreground">
                  Your one-stop learning center
                </p>
              </div>
            </div>
          </motion.div>

          {/* Quick Navigation Cards */}
          <div className="grid md:grid-cols-2 gap-4 mb-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <div onClick={() => setActiveSection("study")} className="cursor-pointer">
                <Card className="hover:shadow-lg transition-all group h-full border-l-4 border-l-blue-500">
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className="p-3 rounded-lg bg-blue-500/10">
                      <PlayCircle className="h-6 w-6 text-blue-500" />
                    </div>
                    <div>
                      <h3 className="font-semibold group-hover:text-primary transition-colors">Study Here</h3>
                      <p className="text-sm text-muted-foreground">Watch video courses with integrated notes</p>
                    </div>
                    <ChevronRight className="h-5 w-5 ml-auto text-muted-foreground group-hover:text-primary transition-colors" />
                  </CardContent>
                </Card>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
            >
              <div onClick={() => setActiveSection("external")} className="cursor-pointer">
                <Card className="hover:shadow-lg transition-all group h-full border-l-4 border-l-green-500">
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className="p-3 rounded-lg bg-green-500/10">
                      <ExternalLink className="h-6 w-6 text-green-500" />
                    </div>
                    <div>
                      <h3 className="font-semibold group-hover:text-primary transition-colors">External Courses</h3>
                      <p className="text-sm text-muted-foreground">Curated courses from top platforms</p>
                    </div>
                    <ChevronRight className="h-5 w-5 ml-auto text-muted-foreground group-hover:text-primary transition-colors" />
                  </CardContent>
                </Card>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <QuickNavCard 
                title="Podcasts"
                description="Educational podcasts for learning on the go"
                icon={Headphones}
                to="/podcasts"
                color="border-l-purple-500"
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
            >
              <QuickNavCard 
                title="Dictionary"
                description="Look up terms and definitions"
                icon={Languages}
                to="/learning/dictionary"
                color="border-l-orange-500"
              />
            </motion.div>
          </div>

          {/* Featured Courses Preview */}
          {featuredCourses.length > 0 && (
            <section>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  <h2 className="text-xl font-semibold">Featured Courses</h2>
                </div>
                <Button variant="ghost" onClick={() => setActiveSection("study")}>
                  View All <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {featuredCourses.slice(0, 3).map((course, i) => (
                  <motion.div
                    key={course.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 + i * 0.1 }}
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
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">{course.instructor || "Unknown"}</span>
                            <Badge variant="secondary">
                              {getVideoCount(course.id)} videos
                            </Badge>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  </motion.div>
                ))}
              </div>
            </section>
          )}
        </div>
      </SidebarLayout>
    );
  }

  // Study Here Section
  if (activeSection === "study") {
    return (
      <SidebarLayout>
        <div className="p-6 max-w-7xl mx-auto">
          {/* Header with Back Button */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <Button variant="ghost" onClick={() => setActiveSection(null)} className="mb-4">
              ← Back to Study Hub
            </Button>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-blue-500/10 rounded-lg">
                <PlayCircle className="h-8 w-8 text-blue-500" />
              </div>
              <div>
                <h1 className="text-3xl font-bold">Study Here</h1>
                <p className="text-muted-foreground">
                  Watch video courses with integrated note-taking
                </p>
              </div>
            </div>
          </motion.div>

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

          {/* Loading State */}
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
        </div>
      </SidebarLayout>
    );
  }

  // External Courses Section
  return (
    <SidebarLayout>
      <div className="p-6 max-w-7xl mx-auto">
        {/* Header with Back Button */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <Button variant="ghost" onClick={() => setActiveSection(null)} className="mb-4">
            ← Back to Study Hub
          </Button>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-green-500/10 rounded-lg">
              <ExternalLink className="h-8 w-8 text-green-500" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">External Courses</h1>
              <p className="text-muted-foreground">
                Curated courses from top learning platforms
              </p>
            </div>
          </div>
        </motion.div>

        {/* External courses grid */}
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
      </div>
    </SidebarLayout>
  );
}
