import { useState } from "react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useUniversities } from "@/hooks/useUniversities";
import { useMajors } from "@/hooks/useMajors";
import { useScholarships } from "@/hooks/useScholarships";
import { useInternships } from "@/hooks/useInternships";
import { useCourses } from "@/hooks/useCourses";
import { useLearningCourses } from "@/hooks/useLearningCourses";
import { usePodcastSeries } from "@/hooks/usePodcastSeries";
import { useBooks } from "@/hooks/useBooks";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Building2, GraduationCap, Award, Briefcase, BookOpen, ArrowRight, Headphones, Book, PlayCircle } from "lucide-react";
import { Link } from "react-router-dom";

type ResultType = "university" | "major" | "scholarship" | "internship" | "course" | "studyhub" | "podcast" | "book";

interface SearchResult {
  id: string;
  type: ResultType;
  title: string;
  subtitle: string;
  link: string;
}

export default function SearchPage() {
  const [query, setQuery] = useState("");

  const { data: universities } = useUniversities();
  const { data: majors } = useMajors();
  const { data: scholarships } = useScholarships();
  const { data: internships } = useInternships();
  const { data: courses } = useCourses();
  const { data: learningCourses } = useLearningCourses();
  const { data: podcasts } = usePodcastSeries();
  const { data: books } = useBooks();

  const getResults = (): SearchResult[] => {
    if (!query.trim()) return [];

    const q = query.toLowerCase();
    const results: SearchResult[] = [];

    universities?.forEach((u) => {
      if (u.name.toLowerCase().includes(q) || u.city?.toLowerCase().includes(q)) {
        results.push({
          id: u.id,
          type: "university",
          title: u.name,
          subtitle: `${u.city}, ${u.country}`,
          link: "/explore/universities",
        });
      }
    });

    majors?.forEach((m) => {
      if (m.name.toLowerCase().includes(q)) {
        results.push({
          id: m.id,
          type: "major",
          title: m.name,
          subtitle: m.category,
          link: "/explore/majors",
        });
      }
    });

    scholarships?.forEach((s) => {
      if (s.name.toLowerCase().includes(q) || s.provider.toLowerCase().includes(q)) {
        results.push({
          id: s.id,
          type: "scholarship",
          title: s.name,
          subtitle: s.provider,
          link: "/explore/scholarships",
        });
      }
    });

    internships?.forEach((i) => {
      if (i.title.toLowerCase().includes(q) || i.company.toLowerCase().includes(q)) {
        results.push({
          id: i.id,
          type: "internship",
          title: i.title,
          subtitle: i.company,
          link: "/explore/internships",
        });
      }
    });

    // External courses (hidden from nav but searchable)
    courses?.forEach((c) => {
      if (c.title.toLowerCase().includes(q) || c.provider.toLowerCase().includes(q)) {
        results.push({
          id: c.id,
          type: "course",
          title: c.title,
          subtitle: c.provider,
          link: "/learning/courses",
        });
      }
    });

    // Study Hub courses
    learningCourses?.forEach((c) => {
      if (c.title.toLowerCase().includes(q) || (c.description || "").toLowerCase().includes(q)) {
        results.push({
          id: c.id,
          type: "studyhub",
          title: c.title,
          subtitle: c.instructor || c.category,
          link: `/learning/study/${c.id}`,
        });
      }
    });

    // Podcasts
    podcasts?.forEach((p) => {
      if (p.title.toLowerCase().includes(q) || (p.description || "").toLowerCase().includes(q)) {
        results.push({
          id: p.id,
          type: "podcast",
          title: p.title,
          subtitle: p.channel_title || p.category,
          link: `/podcasts/${p.id}`,
        });
      }
    });

    // Books (hidden from nav but searchable)
    books?.forEach((b) => {
      if (b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)) {
        results.push({
          id: b.id,
          type: "book",
          title: b.title,
          subtitle: b.author,
          link: "/books",
        });
      }
    });

    return results.slice(0, 20);
  };

  const results = getResults();

  const getIcon = (type: ResultType) => {
    switch (type) {
      case "university":
        return Building2;
      case "major":
        return GraduationCap;
      case "scholarship":
        return Award;
      case "internship":
        return Briefcase;
      case "course":
        return BookOpen;
      case "studyhub":
        return PlayCircle;
      case "podcast":
        return Headphones;
      case "book":
        return Book;
    }
  };

  const getTypeLabel = (type: ResultType) => {
    switch (type) {
      case "university":
        return "University";
      case "major":
        return "Major";
      case "scholarship":
        return "Scholarship";
      case "internship":
        return "Internship";
      case "course":
        return "External Course";
      case "studyhub":
        return "Study Hub";
      case "podcast":
        return "Podcast";
      case "book":
        return "Book";
    }
  };

  return (
    <SidebarLayout>
      <div className="p-6 max-w-3xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Search</h1>
          <p className="text-muted-foreground">
            Find universities, majors, scholarships, internships, courses, podcasts, and more
          </p>
        </div>

        <div className="relative mb-8">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search anything..."
            className="pl-12 h-12 text-lg"
            autoFocus
          />
        </div>

        <AnimatePresence mode="wait">
          {query.trim() ? (
            <motion.div
              key="results"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-2"
            >
              {results.length > 0 ? (
                <>
                  <p className="text-sm text-muted-foreground mb-4">
                    {results.length} results found
                  </p>
                  {results.map((result, i) => {
                    const Icon = getIcon(result.type);
                    return (
                      <motion.div
                        key={`${result.type}-${result.id}`}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.02 }}
                      >
                        <Link to={result.link}>
                          <Card className="hover:shadow-md transition-all hover:border-primary/50 cursor-pointer">
                            <CardContent className="p-4 flex items-center gap-4">
                              <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center shrink-0">
                                <Icon className="h-5 w-5 text-primary" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-medium truncate">{result.title}</p>
                                <p className="text-sm text-muted-foreground truncate">
                                  {result.subtitle}
                                </p>
                              </div>
                              <Badge variant="outline">{getTypeLabel(result.type)}</Badge>
                              <ArrowRight className="h-4 w-4 text-muted-foreground" />
                            </CardContent>
                          </Card>
                        </Link>
                      </motion.div>
                    );
                  })}
                </>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <Search className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No results found for "{query}"</p>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="suggestions"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid sm:grid-cols-2 gap-4"
            >
              <Link to="/explore/universities">
                <Card className="hover:shadow-md transition-all hover:border-primary/50 cursor-pointer">
                  <CardContent className="p-4 flex items-center gap-3">
                    <Building2 className="h-5 w-5 text-primary" />
                    <span>Browse Universities</span>
                  </CardContent>
                </Card>
              </Link>
              <Link to="/explore/majors">
                <Card className="hover:shadow-md transition-all hover:border-primary/50 cursor-pointer">
                  <CardContent className="p-4 flex items-center gap-3">
                    <GraduationCap className="h-5 w-5 text-primary" />
                    <span>Explore Majors</span>
                  </CardContent>
                </Card>
              </Link>
              <Link to="/explore/scholarships">
                <Card className="hover:shadow-md transition-all hover:border-primary/50 cursor-pointer">
                  <CardContent className="p-4 flex items-center gap-3">
                    <Award className="h-5 w-5 text-primary" />
                    <span>Find Scholarships</span>
                  </CardContent>
                </Card>
              </Link>
              <Link to="/learning/study">
                <Card className="hover:shadow-md transition-all hover:border-primary/50 cursor-pointer">
                  <CardContent className="p-4 flex items-center gap-3">
                    <PlayCircle className="h-5 w-5 text-primary" />
                    <span>Study Hub Courses</span>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </SidebarLayout>
  );
}
