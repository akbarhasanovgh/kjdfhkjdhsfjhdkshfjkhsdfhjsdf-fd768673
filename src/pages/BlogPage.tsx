import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useBlogPosts } from "@/hooks/useBlogPosts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { motion } from "framer-motion";
import { BookOpen, GraduationCap, Globe, Calendar, User } from "lucide-react";
import { format } from "date-fns";

export default function BlogPage() {
  const { t } = useTranslation();
  const [category, setCategory] = useState<string | undefined>();
  const { data: posts, isLoading } = useBlogPosts(category);

  return (
    <SidebarLayout>
      <div className="p-6 max-w-5xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <BookOpen className="h-8 w-8" />
            {t("blog.title")}
          </h1>
          <p className="text-muted-foreground mt-1">
            {t("blog.subtitle")}
          </p>
        </div>

        <Tabs value={category || "all"} onValueChange={(v) => setCategory(v === "all" ? undefined : v)}>
          <TabsList className="mb-6">
            <TabsTrigger value="all" className="gap-2">
              <BookOpen className="h-4 w-4" />
              {t("common.all")}
            </TabsTrigger>
            <TabsTrigger value="university" className="gap-2">
              <GraduationCap className="h-4 w-4" />
              {t("nav.universities")}
            </TabsTrigger>
            <TabsTrigger value="world" className="gap-2">
              <Globe className="h-4 w-4" />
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
                    <Card className="hover:border-primary/50 transition-colors overflow-hidden">
                      <div className="md:flex">
                        {post.cover_image && (
                          <div className="md:w-64 h-48 md:h-auto shrink-0">
                            <img
                              src={post.cover_image}
                              alt={post.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        <div className="flex-1">
                          <CardHeader>
                            <div className="flex items-center gap-2 mb-2">
                              <Badge variant={post.category === "university" ? "default" : "secondary"}>
                                {post.category === "university" ? (
                                  <><GraduationCap className="h-3 w-3 mr-1" /> {t("nav.universities")}</>
                                ) : (
                                  <><Globe className="h-3 w-3 mr-1" /> {t("nav.explore")}</>
                                )}
                              </Badge>
                              {post.tags.slice(0, 2).map((tag) => (
                                <Badge key={tag} variant="outline" className="text-xs">
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                            <CardTitle className="text-xl hover:text-primary cursor-pointer">
                              {post.title}
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <p className="text-muted-foreground text-sm line-clamp-2 mb-4">
                              {post.excerpt || post.content.substring(0, 150)}...
                            </p>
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
