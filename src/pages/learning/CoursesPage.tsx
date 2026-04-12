import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useSEO } from "@/hooks/useSEO";
import { useBoardStore } from "@/stores/boardStore";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { motion, AnimatePresence } from "framer-motion";

import { cn } from "@/lib/utils";
import { ArrowLeft, BookOpen, CaretRight, Clock, Layout, MagnifyingGlass, Play, Sparkle, User } from "@phosphor-icons/react";

interface LearningCourse {
  id: string;
  title: string;
  description: string | null;
  category: string;
  level: string | null;
  instructor: string | null;
  thumbnail_url: string | null;
  total_duration: string | null;
  is_featured: boolean | null;
}

interface LearningVideo {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  youtube_video_id: string;
  duration: string | null;
  order_index: number;
}

export default function CoursesPage() {
  const navigate = useNavigate();
  const createBoard = useBoardStore(s => s.createBoard);
  const setActiveBoard = useBoardStore(s => s.setActiveBoard);
  const addWidget = useBoardStore(s => s.addWidget);
  const [selectedCourse, setSelectedCourse] = useState<LearningCourse | null>(null);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");

  const handleOpenInDoska = (course: LearningCourse) => {
    const boardId = createBoard(course.title);
    setActiveBoard(boardId);
    addWidget('course', { courseId: course.id });
    navigate(`/learning/board/${boardId}`);
  };

  useSEO({
    title: "Video kurslar – bepul online ta'lim",
    description: "Bepul video kurslar orqali o'rganing. Dasturlash, matematika, ingliz tili va boshqa fanlar bo'yicha kurslar.",
    keywords: "bepul kurslar, online ta'lim, video darslar, dasturlash kursi, ingliz tili kursi",
  });

  const { data: courses, isLoading } = useQuery({
    queryKey: ["learning_courses"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("learning_courses")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as LearningCourse[];
    },
  });

  const { data: videos } = useQuery({
    queryKey: ["learning_videos", selectedCourse?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("learning_videos")
        .select("*")
        .eq("course_id", selectedCourse!.id)
        .order("order_index", { ascending: true });
      if (error) throw error;
      return data as LearningVideo[];
    },
    enabled: !!selectedCourse,
  });

  const categories = [
    { key: "all", label: "Barchasi" },
    { key: "IELTS Prep", label: "IELTS" },
    { key: "SAT Prep", label: "SAT" },
    { key: "AP Prep", label: "AP" },
    { key: "Math", label: "Matematika" },
  ];

  const filteredCourses = courses?.filter(c => {
    const matchesSearch = c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = activeCategory === "all" || c.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  const activeVideo = videos?.find(v => v.id === activeVideoId) || videos?.[0];

  // Course detail view
  if (selectedCourse) {
    return (
      <SidebarLayout>
        <div className="min-h-screen">
          {/* Header */}
           <div className="border-b-2 border-foreground bg-accent text-white">
            <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => { setSelectedCourse(null); setActiveVideoId(null); }}
                className="text-white/80 hover:text-white hover:bg-white/10 mb-3 -ml-2"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Barcha kurslar
              </Button>
              <h1 className="text-xl sm:text-2xl md:text-3xl font-black uppercase tracking-tight">
                {selectedCourse.title}
              </h1>
              <div className="flex items-center gap-3 mt-2">
                {selectedCourse.instructor && (
                  <p className="text-white/70 text-sm flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5" />
                    {selectedCourse.instructor}
                  </p>
                )}
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => handleOpenInDoska(selectedCourse)}
                  className="ml-auto text-xs font-bold"
                >
                  <Layout className="h-3.5 w-3.5 mr-1.5" />
                  Doskada ochish
                </Button>
              </div>
            </div>
          </div>

          {/* Video Player + Playlist */}
          <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Video Player */}
              <div className="lg:col-span-2">
                {activeVideo ? (
                  <div className="space-y-4">
                    <div className="aspect-video bg-foreground border-2 border-foreground overflow-hidden">
                      <iframe
                        src={`https://www.youtube.com/embed/${activeVideo.youtube_video_id}`}
                        title={activeVideo.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="w-full h-full"
                      />
                    </div>
                    <div>
                      <h2 className="text-lg font-black uppercase tracking-tight">
                        {activeVideo.title}
                      </h2>
                      {activeVideo.description && (
                        <p className="text-sm text-muted-foreground mt-2 line-clamp-3">
                          {activeVideo.description}
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="aspect-video bg-secondary border-2 border-foreground flex items-center justify-center">
                    <p className="text-muted-foreground">Videolar yuklanmoqda...</p>
                  </div>
                )}
              </div>

              {/* Playlist */}
              <div className="lg:col-span-1">
                <div className="border-2 border-foreground bg-card">
                  <div className="p-3 border-b-2 border-foreground bg-secondary">
                    <h3 className="text-sm font-black uppercase tracking-tight">
                      Darslar ({videos?.length || 0})
                    </h3>
                  </div>
                  <div className="max-h-[60vh] overflow-y-auto divide-y divide-border">
                    {videos?.map((video, i) => (
                      <button
                        key={video.id}
                        onClick={() => setActiveVideoId(video.id)}
                        className={cn(
                          "w-full text-left p-3 flex items-start gap-3 transition-colors",
                          "hover:bg-secondary",
                          activeVideo?.id === video.id && "bg-accent/10 border-l-4 border-accent"
                        )}
                      >
                        <span className={cn(
                          "w-6 h-6 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5",
                          activeVideo?.id === video.id
                            ? "bg-accent text-accent-foreground"
                            : "bg-secondary text-muted-foreground"
                        )}>
                          {activeVideo?.id === video.id ? (
                            <Play className="h-3 w-3" />
                          ) : (
                            i + 1
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className={cn(
                            "text-sm font-bold truncate",
                            activeVideo?.id === video.id && "text-accent"
                          )}>
                            {video.title}
                          </p>
                          {video.duration && (
                            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                              <Clock className="h-3 w-3" />
                              {video.duration}
                            </p>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </SidebarLayout>
    );
  }

  // Courses list view
  return (
    <SidebarLayout>
      <div className="min-h-screen">
        {/* Header */}
        <div className="border-b-2 border-foreground bg-accent text-white">
          <div className="p-4 sm:p-6 lg:p-10 max-w-7xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-11 h-11 sm:w-14 sm:h-14 bg-white flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5 sm:w-7 sm:h-7 text-accent" />
                </div>
              </div>
              <h1 className="text-2xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight mb-2">
                Kurslar
              </h1>
              <p className="text-white/80 max-w-xl text-sm sm:text-base">
                YouTube playlistlardan tuzilgan bepul video darslar
              </p>
            </motion.div>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 lg:p-10 max-w-6xl mx-auto">
          {/* MagnifyingGlass */}
          <div className="relative mb-4">
            <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Kurs qidirish..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 border-2 border-foreground h-11"
            />
          </div>

          {/* Category Filters */}
          <div className="flex flex-wrap gap-2 mb-6">
            {categories.map((cat) => (
              <button
                key={cat.key}
                onClick={() => setActiveCategory(cat.key)}
                className={cn(
                  "px-4 py-2 text-xs font-black uppercase tracking-wide border-2 transition-all",
                  activeCategory === cat.key
                    ? "bg-foreground text-background border-foreground"
                    : "border-foreground/20 hover:border-foreground hover:bg-secondary"
                )}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-64 bg-secondary animate-pulse border-2 border-foreground" />
              ))}
            </div>
          ) : !filteredCourses?.length ? (
            <div className="text-center py-20">
              <BookOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground font-bold">Hozircha kurslar mavjud emas</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {filteredCourses.map((course, i) => (
                <motion.div
                  key={course.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  whileHover={{ y: -4 }}
                >
                  <button
                    onClick={() => setSelectedCourse(course)}
                    className="w-full text-left"
                  >
                    <Card className="overflow-hidden border-2 border-foreground hover:shadow-brutal transition-all duration-300 group cursor-pointer h-full">
                      {/* Thumbnail */}
                      {course.thumbnail_url ? (
                        <div className="aspect-video overflow-hidden border-b-2 border-foreground">
                          <img
                            src={course.thumbnail_url}
                            alt={course.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                      ) : (
                        <div className="aspect-video bg-secondary border-b-2 border-foreground flex items-center justify-center">
                          <BookOpen className="h-10 w-10 text-muted-foreground" />
                        </div>
                      )}

                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="outline" className="text-[10px] uppercase font-black">
                            {course.category}
                          </Badge>
                          {course.level && (
                            <Badge variant="secondary" className="text-[10px] uppercase font-black capitalize">
                              {course.level}
                            </Badge>
                          )}
                        </div>
                        <h3 className="text-sm sm:text-base font-black uppercase tracking-tight mb-1 line-clamp-2 group-hover:text-blue-brand transition-colors">
                          {course.title}
                        </h3>
                        {course.instructor && (
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <User className="h-3 w-3" />
                            {course.instructor}
                          </p>
                        )}
                        <div className="flex items-center text-xs font-bold uppercase tracking-wide text-muted-foreground group-hover:text-foreground transition-colors mt-3">
                          Ko'rish
                          <CaretRight className="h-3.5 w-3.5 ml-1 group-hover:translate-x-1 transition-transform" />
                        </div>
                      </CardContent>
                    </Card>
                  </button>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </SidebarLayout>
  );
}
