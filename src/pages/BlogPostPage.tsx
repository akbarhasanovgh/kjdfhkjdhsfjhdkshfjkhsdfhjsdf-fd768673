import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useBlogPost } from "@/hooks/useBlogPosts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { ArrowLeft, BookOpen, Calendar, GraduationCap, Globe, User } from "lucide-react";
import { format } from "date-fns";
import DOMPurify from "dompurify";

export default function BlogPostPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { data: post, isLoading, error } = useBlogPost(id || "");

  // Convert markdown-like content to HTML
  const renderContent = (content: string) => {
    // Basic markdown-to-HTML conversion
    let html = content
      // Headers
      .replace(/^### (.*$)/gm, '<h3 class="text-xl font-semibold mt-6 mb-3">$1</h3>')
      .replace(/^## (.*$)/gm, '<h2 class="text-2xl font-semibold mt-8 mb-4">$1</h2>')
      .replace(/^# (.*$)/gm, '<h1 class="text-3xl font-bold mt-8 mb-4">$1</h1>')
      // Bold and italic
      .replace(/\*\*\*(.*?)\*\*\*/g, '<strong><em>$1</em></strong>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      // Links
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="text-primary hover:underline" target="_blank" rel="noopener noreferrer">$1</a>')
      // Lists
      .replace(/^\- (.*$)/gm, '<li class="ml-4">$1</li>')
      .replace(/^\d+\. (.*$)/gm, '<li class="ml-4 list-decimal">$1</li>')
      // Paragraphs
      .replace(/\n\n/g, '</p><p class="mb-4">')
      // Line breaks
      .replace(/\n/g, '<br />');
    
    // Wrap in paragraph if not already
    if (!html.startsWith('<')) {
      html = `<p class="mb-4">${html}</p>`;
    }

    return DOMPurify.sanitize(html);
  };

  if (isLoading) {
    return (
      <SidebarLayout>
        <div className="p-6 max-w-4xl mx-auto">
          <Skeleton className="h-8 w-32 mb-6" />
          <Skeleton className="h-64 w-full mb-6 rounded-xl" />
          <Skeleton className="h-10 w-3/4 mb-4" />
          <Skeleton className="h-4 w-48 mb-8" />
          <div className="space-y-3">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        </div>
      </SidebarLayout>
    );
  }

  if (error || !post) {
    return (
      <SidebarLayout>
        <div className="p-6 max-w-4xl mx-auto text-center py-16">
          <BookOpen className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
          <h2 className="text-2xl font-semibold mb-2">Article Not Found</h2>
          <p className="text-muted-foreground mb-6">
            The article you're looking for doesn't exist or has been removed.
          </p>
          <Button onClick={() => navigate("/blog")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Blog
          </Button>
        </div>
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout>
      <motion.article
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-6 max-w-4xl mx-auto"
      >
        {/* Back Button */}
        <Button 
          variant="ghost" 
          onClick={() => navigate("/blog")}
          className="mb-6 -ml-2"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          {t("common.back")}
        </Button>

        {/* Cover Image */}
        {post.cover_image && (
          <div className="relative h-64 sm:h-80 md:h-96 rounded-xl overflow-hidden mb-8">
            <img
              src={post.cover_image}
              alt={post.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
          </div>
        )}

        {/* Category & Tags */}
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <Badge variant={post.category === "university" ? "default" : "secondary"} className="text-sm">
            {post.category === "university" ? (
              <><GraduationCap className="h-3.5 w-3.5 mr-1" /> {t("nav.universities")}</>
            ) : (
              <><Globe className="h-3.5 w-3.5 mr-1" /> {t("nav.explore")}</>
            )}
          </Badge>
          {post.tags?.map((tag) => (
            <Badge key={tag} variant="outline" className="text-sm">
              {tag}
            </Badge>
          ))}
        </div>

        {/* Title */}
        <h1 className="text-3xl sm:text-4xl font-bold mb-4 leading-tight">
          {post.title}
        </h1>

        {/* Meta */}
        <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground mb-8 pb-8 border-b">
          <span className="flex items-center gap-1.5">
            <User className="h-4 w-4" />
            {post.author}
          </span>
          <span className="flex items-center gap-1.5">
            <Calendar className="h-4 w-4" />
            {format(new Date(post.created_at), "MMMM d, yyyy")}
          </span>
        </div>

        {/* Excerpt */}
        {post.excerpt && (
          <p className="text-lg text-muted-foreground mb-8 font-medium leading-relaxed">
            {post.excerpt}
          </p>
        )}

        {/* Content */}
        <div 
          className="prose prose-lg max-w-none text-foreground leading-relaxed
            [&>p]:mb-4 [&>p]:text-base [&>p]:leading-7
            [&>h1]:text-3xl [&>h1]:font-bold [&>h1]:mt-8 [&>h1]:mb-4
            [&>h2]:text-2xl [&>h2]:font-semibold [&>h2]:mt-8 [&>h2]:mb-4
            [&>h3]:text-xl [&>h3]:font-semibold [&>h3]:mt-6 [&>h3]:mb-3
            [&>ul]:list-disc [&>ul]:pl-6 [&>ul]:mb-4
            [&>ol]:list-decimal [&>ol]:pl-6 [&>ol]:mb-4
            [&>li]:mb-2
            [&>blockquote]:border-l-4 [&>blockquote]:border-primary [&>blockquote]:pl-4 [&>blockquote]:italic [&>blockquote]:text-muted-foreground
            [&>a]:text-primary [&>a]:underline [&>a]:underline-offset-2"
          dangerouslySetInnerHTML={{ __html: renderContent(post.content) }}
        />

        {/* Footer */}
        <div className="mt-12 pt-8 border-t">
          <Button variant="outline" onClick={() => navigate("/blog")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            More Articles
          </Button>
        </div>
      </motion.article>
    </SidebarLayout>
  );
}
