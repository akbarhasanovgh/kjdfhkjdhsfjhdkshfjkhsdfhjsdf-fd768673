import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useBlogPost } from "@/hooks/useBlogPosts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { motion } from "framer-motion";
import { ArrowLeft, BookOpen, Calendar, GraduationCap, Globe, User, Share2, Link2, Check } from "lucide-react";
import { format } from "date-fns";
import DOMPurify from "dompurify";
import { useState, useEffect } from "react";
import { toast } from "sonner";

// Update document meta tags for social sharing
const updateMetaTags = (title: string, description: string, image: string, url: string) => {
  // Update or create meta tags
  const setMetaTag = (property: string, content: string, isName = false) => {
    const attr = isName ? 'name' : 'property';
    let meta = document.querySelector(`meta[${attr}="${property}"]`);
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute(attr, property);
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', content);
  };

  // Update title
  document.title = `${title} | EduPath`;

  // Open Graph tags
  setMetaTag('og:title', title);
  setMetaTag('og:description', description);
  setMetaTag('og:image', image);
  setMetaTag('og:url', url);
  setMetaTag('og:type', 'article');
  setMetaTag('og:site_name', 'EduPath');

  // Twitter Card tags
  setMetaTag('twitter:card', 'summary_large_image', true);
  setMetaTag('twitter:title', title, true);
  setMetaTag('twitter:description', description, true);
  setMetaTag('twitter:image', image, true);

  // Standard meta description
  setMetaTag('description', description, true);
};

// Social share icons as inline SVGs for better performance
const TwitterIcon = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
  </svg>
);

const FacebookIcon = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
  </svg>
);

const LinkedInIcon = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
  </svg>
);

const TelegramIcon = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
    <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
  </svg>
);

export default function BlogPostPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { data: post, isLoading, error } = useBlogPost(id || "");
  const [copied, setCopied] = useState(false);

  const baseUrl = typeof window !== "undefined" ? window.location.origin : "";
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "";
  const shareUrl = typeof window !== "undefined" ? window.location.href : "";
  // Use edge function URL for social sharing to get proper OG meta tags
  const socialShareUrl = id ? `${supabaseUrl}/functions/v1/og-image?id=${id}` : shareUrl;
  const shareTitle = post?.title || "Check out this article";
  const shareDescription = post?.excerpt || post?.content?.substring(0, 160) || "Read this article on EduPath";
  const shareImage = post?.cover_image || `${baseUrl}/favicon.png`;

  // Update meta tags when post loads
  useEffect(() => {
    if (post) {
      updateMetaTags(
        post.title,
        post.excerpt || post.content.substring(0, 160),
        post.cover_image || `${baseUrl}/favicon.png`,
        shareUrl
      );
    }
    
    // Cleanup - restore default meta on unmount
    return () => {
      document.title = 'EduPath';
      updateMetaTags(
        'EduPath',
        'Your AI-powered guide to university admissions',
        `${baseUrl}/favicon.png`,
        baseUrl
      );
    };
  }, [post, shareUrl, baseUrl]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast.success("Link copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy link");
    }
  };

  const shareLinks = {
    twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareTitle)}&url=${encodeURIComponent(socialShareUrl)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(socialShareUrl)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(socialShareUrl)}`,
    telegram: `https://t.me/share/url?url=${encodeURIComponent(socialShareUrl)}&text=${encodeURIComponent(shareTitle)}`,
  };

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

        {/* Meta & Share */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8 pb-8 border-b">
          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <User className="h-4 w-4" />
              {post.author}
            </span>
            <span className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4" />
              {format(new Date(post.created_at), "MMMM d, yyyy")}
            </span>
          </div>
          
          {/* Share Buttons */}
          <div className="flex items-center gap-1">
            <span className="text-sm text-muted-foreground mr-2 flex items-center gap-1">
              <Share2 className="h-4 w-4" />
              Share
            </span>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-9 w-9"
                  onClick={() => window.open(shareLinks.twitter, "_blank", "noopener,noreferrer")}
                >
                  <TwitterIcon />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Share on X</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-9 w-9"
                  onClick={() => window.open(shareLinks.facebook, "_blank", "noopener,noreferrer")}
                >
                  <FacebookIcon />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Share on Facebook</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-9 w-9"
                  onClick={() => window.open(shareLinks.linkedin, "_blank", "noopener,noreferrer")}
                >
                  <LinkedInIcon />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Share on LinkedIn</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-9 w-9"
                  onClick={() => window.open(shareLinks.telegram, "_blank", "noopener,noreferrer")}
                >
                  <TelegramIcon />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Share on Telegram</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-9 w-9"
                  onClick={handleCopyLink}
                >
                  {copied ? <Check className="h-4 w-4 text-green-500" /> : <Link2 className="h-4 w-4" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent>{copied ? "Copied!" : "Copy link"}</TooltipContent>
            </Tooltip>
          </div>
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
