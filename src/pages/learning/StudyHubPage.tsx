import { useState } from "react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { motion } from "framer-motion";
import { 
  Play, Search, Clock, BookOpen, GraduationCap, 
  Star, Users, ChevronRight, Sparkles, ExternalLink 
} from "lucide-react";
import { useLearningCourses, useLearningCategories } from "@/hooks/useLearningCourses";
import { useCourses } from "@/hooks/useCourses";
import { Link } from "react-router-dom";

// Sample courses data (will be replaced by database)
const SAMPLE_COURSES = [
  {
    id: "math-foundations",
    title: "Mathematics for College Admissions",
    description: "Master SAT/ACT math concepts with comprehensive video lessons",
    thumbnail_url: "https://img.youtube.com/vi/OmJ-4B-mS-Y/maxresdefault.jpg",
    category: "Mathematics",
    level: "intermediate",
    instructor: "Professor Leonard",
    total_duration: "12 hours",
    is_featured: true,
    videoCount: 24,
  },
  {
    id: "english-writing",
    title: "Academic Writing Masterclass",
    description: "Improve your essay writing skills for college applications",
    thumbnail_url: "https://img.youtube.com/vi/vtIzMaLkCaM/maxresdefault.jpg",
    category: "English",
    level: "beginner",
    instructor: "Writing Academy",
    total_duration: "8 hours",
    is_featured: true,
    videoCount: 16,
  },
  {
    id: "sat-prep",
    title: "Complete SAT Preparation",
    description: "Full SAT prep course covering all sections with practice tests",
    thumbnail_url: "https://img.youtube.com/vi/ePvTMCpxj34/maxresdefault.jpg",
    category: "Test Prep",
    level: "intermediate",
    instructor: "Khan Academy",
    total_duration: "20 hours",
    is_featured: true,
    videoCount: 45,
  },
  {
    id: "physics-101",
    title: "Physics Fundamentals",
    description: "Essential physics concepts for science majors",
    thumbnail_url: "https://img.youtube.com/vi/ZM8ECpBuQYE/maxresdefault.jpg",
    category: "Science",
    level: "beginner",
    instructor: "Physics Girl",
    total_duration: "15 hours",
    is_featured: false,
    videoCount: 30,
  },
  {
    id: "toefl-speaking",
    title: "TOEFL Speaking Practice",
    description: "Improve your TOEFL speaking score with proven strategies",
    thumbnail_url: "https://img.youtube.com/vi/hJKNl0epRtY/maxresdefault.jpg",
    category: "Test Prep",
    level: "intermediate",
    instructor: "TST Prep",
    total_duration: "6 hours",
    is_featured: false,
    videoCount: 12,
  },
  {
    id: "college-essays",
    title: "College Application Essays",
    description: "Write compelling personal statements that stand out",
    thumbnail_url: "https://img.youtube.com/vi/TUoJc0NPajQ/maxresdefault.jpg",
    category: "Admissions",
    level: "beginner",
    instructor: "Admissions Expert",
    total_duration: "4 hours",
    is_featured: false,
    videoCount: 8,
  },
];

const CATEGORIES = ["All", "Test Prep", "Mathematics", "English", "Science", "Admissions"];

export default function StudyHubPage() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const { data: dbCourses } = useLearningCourses();
  const { data: externalCourses } = useCourses();

  const getLevelColor = (level: string | null) => {
    switch (level) {
      case "beginner": return "bg-green-500/10 text-green-600";
      case "intermediate": return "bg-amber-500/10 text-amber-600";
      case "advanced": return "bg-red-500/10 text-red-600";
      default: return "bg-muted";
    }
  };

  // Use sample courses for now, will be replaced by DB courses
  const courses = SAMPLE_COURSES;

  const filteredCourses = courses.filter((course) => {
    const matchesSearch = course.title.toLowerCase().includes(search.toLowerCase()) ||
      course.description.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === "All" || course.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const featuredCourses = filteredCourses.filter((c) => c.is_featured);
  const regularCourses = filteredCourses.filter((c) => !c.is_featured);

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
                Learn directly on our platform with embedded video courses and integrated note-taking
              </p>
            </div>
          </div>
        </motion.div>

        {/* Tabs */}
        <Tabs defaultValue="study" className="space-y-6">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="study" className="gap-2">
              <Play className="h-4 w-4" />
              Study Here
            </TabsTrigger>
            <TabsTrigger value="external" className="gap-2">
              <ExternalLink className="h-4 w-4" />
              External Courses
            </TabsTrigger>
          </TabsList>

          <TabsContent value="study" className="space-y-6">
            {/* Search and Filters */}
            <div className="flex flex-wrap gap-4 items-center">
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
                {CATEGORIES.map((cat) => (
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

            {/* Featured Courses */}
            {featuredCourses.length > 0 && (
              <section>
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
                            <img
                              src={course.thumbnail_url}
                              alt={course.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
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
                              {course.description}
                            </p>
                            <div className="flex flex-wrap gap-2 mb-3">
                              <Badge variant="outline" className={getLevelColor(course.level)}>
                                {course.level}
                              </Badge>
                              <Badge variant="outline" className="gap-1">
                                <Clock className="h-3 w-3" />
                                {course.total_duration}
                              </Badge>
                              <Badge variant="secondary">
                                {course.videoCount} videos
                              </Badge>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-muted-foreground">{course.instructor}</span>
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
                            <img
                              src={course.thumbnail_url}
                              alt={course.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                              <Play className="h-10 w-10 text-white" />
                            </div>
                          </div>
                          <CardContent className="p-3">
                            <h3 className="font-medium text-sm mb-1 line-clamp-2 group-hover:text-primary transition-colors">
                              {course.title}
                            </h3>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <span>{course.instructor}</span>
                              <span>•</span>
                              <span>{course.videoCount} videos</span>
                            </div>
                          </CardContent>
                        </Card>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <Card>
                  <CardContent className="p-12 text-center">
                    <BookOpen className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                    <p className="text-muted-foreground">No courses found</p>
                  </CardContent>
                </Card>
              )}
            </section>

            {/* Coming Soon Notice */}
            <Card className="bg-gradient-to-r from-primary/5 to-primary/10 border-primary/20">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-primary/10 rounded-lg">
                    <Sparkles className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold mb-1">More Courses Coming Soon!</h3>
                    <p className="text-sm text-muted-foreground">
                      We're adding new embedded courses regularly. Check back soon for more learning content directly on our platform.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="external">
            {/* External courses - existing course links */}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {externalCourses?.slice(0, 12).map((course, i) => (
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
          </TabsContent>
        </Tabs>
      </div>
    </SidebarLayout>
  );
}
