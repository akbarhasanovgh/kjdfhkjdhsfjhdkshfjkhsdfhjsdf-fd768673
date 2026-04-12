import { useState } from "react";
import { useTranslation } from "react-i18next";
import { usePT } from "@/hooks/usePlatformTexts";
import { useSEO } from "@/hooks/useSEO";
import { useNavigate } from "react-router-dom";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useBlogPosts } from "@/hooks/useBlogPosts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { motion } from "framer-motion";

import { format } from "date-fns";
import { ArrowRight, BookOpen, Calendar, Globe, GraduationCap, User } from "@phosphor-icons/react";

export default function BlogPage() {
  const { t } = useTranslation();
  const pt = usePT("blog");
  const navigate = useNavigate();
  const [category, setCategory] = useState<string | undefined>();
  const { data: posts, isLoading } = useBlogPosts(category);

  useSEO({
    title: "Blog – ta'lim yangiliklari va maslahatlar",
    description: "Universitetga topshirish, stipendiyalar, SAT/IELTS tayyorgarlik bo'yicha eng so'nggi maqolalar va maslahatlar.",
    keywords: "ta'lim blog, universitetga topshirish maslahat, SAT tips, IELTS tips, scholarship guide",
  });

  return (
    <SidebarLayout>
      <div className="p-4 sm:p-6 max-w-5xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
            <BookOpen className="h-7 w-7 sm:h-8 sm:w-8" />
            {pt("title", t("blog.title"))}
          </h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">
            {pt("subtitle", t("blog.subtitle"))}
          </p>
        </div>

        <Tabs value={category || "all"} onValueChange={(v) => setCategory(v === "all" ? undefined : v)}>
          <TabsList className="mb-6 w-full sm:w-auto flex">
            <TabsTrigger value="all" className="gap-1.5 flex-1 sm:flex-none text-xs sm:text-sm">
              <BookOpen className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              {t("common.all")}
            </TabsTrigger>
            <TabsTrigger value="university" className="gap-1.5 flex-1 sm:flex-none text-xs sm:text-sm">
              <GraduationCap className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              {t("nav.universities")}
            </TabsTrigger>
            <TabsTrigger value="world" className="gap-1.5 flex-1 sm:flex-none text-xs sm:text-sm">
              <Globe className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              {t("nav.explore")}
            </TabsTrigger>
          </TabsList>

          <TabsContent value={category || "all"} className="mt-0">
            {isLoading ? (
              <div className="grid gap-4">
                {[...Array(3)].map((_, i) => (
                  <Card key={i} className="h-40 animate-pulse bg-muted" />
                ))}
              </div>
            ) : posts && posts.length > 0 ? (
              <div className="grid gap-6">
                {posts.map((post, i) => (
                  <motion.div
                    key={post.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <Card 
                      className="hover:border-primary/50 transition-all cursor-pointer overflow-hidden group"
                      onClick={() => navigate(`/blog/${post.id}`)}
                    >
                      <div className="md:flex">
                        {post.cover_image && (
                          <div className="md:w-64 h-48 md:h-auto shrink-0 overflow-hidden">
                            <img
                              src={post.cover_image}
                              alt={post.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          </div>
                        )}
                        <div className="flex-1">
                          <CardHeader className="pb-2">
                            <div className="flex flex-wrap items-center gap-2 mb-2">
                              <Badge variant={post.category === "university" ? "default" : "secondary"}>
                                {post.category === "university" ? (
                                  <><GraduationCap className="h-3 w-3 mr-1" /> {t("nav.universities")}</>
                                ) : (
                                  <><Globe className="h-3 w-3 mr-1" /> {t("nav.explore")}</>
                                )}
                              </Badge>
                              {post.tags?.slice(0, 2).map((tag) => (
                                <Badge key={tag} variant="outline" className="text-xs">
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                            <CardTitle className="text-lg sm:text-xl group-hover:text-primary transition-colors">
                              {post.title}
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <p className="text-muted-foreground text-sm line-clamp-2 mb-4">
                              {post.excerpt || post.content.substring(0, 150)}...
                            </p>
                            <div className="flex items-center justify-between gap-4">
                              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1">
                                  <User className="h-3 w-3" />
                                  {post.author}
                                </span>
                                <span className="flex items-center gap-1">
                                  <Calendar className="h-3 w-3" />
                                  {format(new Date(post.created_at), "MMM d, yyyy")}
                                </span>
                              </div>
                              <Button variant="ghost" size="sm" className="text-primary gap-1 hidden sm:flex">
                                Read More
                                <ArrowRight className="h-4 w-4" />
                              </Button>
                            </div>
                          </CardContent>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-16 text-muted-foreground">
                <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>{t("blog.noArticles")}</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </SidebarLayout>
  );
}
