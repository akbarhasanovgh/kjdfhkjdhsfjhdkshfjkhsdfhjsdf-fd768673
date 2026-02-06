import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Loader2,
  ExternalLink,
  ArrowLeft,
  FileText,
  Globe,
  ChevronRight,
  Sparkles,
  BookmarkPlus,
  Check,
  Brain,
  Youtube,
  BookOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useCreateNotebook } from "@/hooks/useNotebooks";
import { toast } from "sonner";
import ResearchCitationGenerator from "./ResearchCitationGenerator";
import ResearchAIDeepDive from "./ResearchAIDeepDive";
import ResearchYouTubeVideos from "./ResearchYouTubeVideos";
import ResearchCollections from "./ResearchCollections";

// Wikipedia API types
interface WikiSearchResult {
  pageid: number;
  title: string;
  snippet: string;
  wordcount: number;
  timestamp: string;
}

interface WikiArticle {
  pageid: number;
  title: string;
  extract: string;
  fullurl: string;
  thumbnail?: {
    source: string;
    width: number;
    height: number;
  };
  categories?: string[];
  links?: { title: string }[];
}

interface WikiSection {
  title: string;
  content: string;
}

function parseArticleIntoSections(extract: string): WikiSection[] {
  // Split by lines that look like section headers (== Title ==)
  // Wikipedia's plaintext extract uses \n\n for section breaks
  const lines = extract.split("\n");
  const sections: WikiSection[] = [];
  let currentTitle = "Overview";
  let currentContent: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    // Detect section headers - they're typically standalone lines followed by content
    if (
      trimmed.length > 0 &&
      trimmed.length < 100 &&
      !trimmed.includes(".") &&
      trimmed === trimmed.replace(/[a-z]/g, (c) => c) && // mostly uppercase or title-like
      currentContent.length > 0
    ) {
      // Check if this might be a header
      const nextContentCheck = trimmed;
      if (
        nextContentCheck.length > 2 &&
        nextContentCheck.length < 80 &&
        !nextContentCheck.endsWith(".")
      ) {
        sections.push({
          title: currentTitle,
          content: currentContent.join("\n").trim(),
        });
        currentTitle = trimmed;
        currentContent = [];
        continue;
      }
    }
    if (trimmed.length > 0) {
      currentContent.push(trimmed);
    }
  }

  if (currentContent.length > 0) {
    sections.push({
      title: currentTitle,
      content: currentContent.join("\n").trim(),
    });
  }

  // If only one section, split by paragraphs for better display
  if (sections.length <= 1 && extract.length > 500) {
    const paragraphs = extract.split("\n\n").filter((p) => p.trim().length > 0);
    if (paragraphs.length > 1) {
      return [
        {
          title: "Overview",
          content: paragraphs.slice(0, 2).join("\n\n").trim(),
        },
        ...paragraphs.slice(2).map((p, i) => ({
          title: `Section ${i + 1}`,
          content: p.trim(),
        })),
      ];
    }
  }

  return sections.length > 0
    ? sections
    : [{ title: "Overview", content: extract }];
}

function stripHtmlTags(html: string): string {
  return html
    .replace(/<span class="searchmatch">/g, "**")
    .replace(/<\/span>/g, "**")
    .replace(/<[^>]*>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#039;/g, "'");
}

function cleanWikipediaText(text: string): string {
  return text
    // Remove {\displaystyle ...} blocks
    .replace(/\{\\displaystyle[^}]*\}/g, "")
    // Remove remaining LaTeX commands like \langle, \rangle, \text{...}
    .replace(/\\[a-zA-Z]+\{[^}]*\}/g, "")
    .replace(/\\[a-zA-Z]+/g, "")
    // Remove orphaned curly braces
    .replace(/\{|\}/g, "")
    // Remove pipe characters used in wiki markup
    .replace(/\|/g, "")
    // Clean up multiple spaces
    .replace(/  +/g, " ")
    // Clean up multiple newlines
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export type ArticleTab = "content" | "ai" | "videos";

export default function ResearchTool() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<WikiSearchResult[] | null>(
    null
  );
  const [selectedArticle, setSelectedArticle] = useState<WikiArticle | null>(
    null
  );
  const [relatedTopics, setRelatedTopics] = useState<string[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingArticle, setIsLoadingArticle] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [savedArticleIds, setSavedArticleIds] = useState<Set<number>>(new Set());
  const [articleTab, setArticleTab] = useState<ArticleTab>("content");

  const { mutate: createNotebook, isPending: isSaving } = useCreateNotebook();

  const handleSaveToNotebook = useCallback(() => {
    if (!selectedArticle) return;

    const cleanedExtract = cleanWikipediaText(selectedArticle.extract);
    const sections = parseArticleIntoSections(cleanedExtract);
    
    const formattedContent = sections
      .map((s) => {
        const cleanContent = s.content
          .split("\n")
          .filter((line) => line.trim().length > 0)
          .map((line) => `<p>${line.trim()}</p>`)
          .join("");
        
        if (s.title === "Overview") {
          return cleanContent;
        }
        if (s.title.startsWith("Section ")) {
          return `<br/>${cleanContent}`;
        }
        return `<h2>${s.title}</h2>${cleanContent}`;
      })
      .join("");

    const fullContent = `<h1>${selectedArticle.title}</h1><p><em>Source: <a href="${selectedArticle.fullurl}" target="_blank">Wikipedia</a></em></p><hr/>${formattedContent}`;

    createNotebook(
      {
        title: `Research: ${selectedArticle.title}`,
        content: fullContent,
        folder: "Research",
      },
      {
        onSuccess: (notebook) => {
          setSavedArticleIds((prev) => new Set([...prev, selectedArticle.pageid]));
          toast.success("Saved to Notebook!", {
            description: "Open in Research folder",
            action: {
              label: "Open",
              onClick: () => navigate(`/learning/notebook/${notebook.id}`),
            },
          });
        },
        onError: () => {
          toast.error("Failed to save. Please try again.");
        },
      }
    );
  }, [selectedArticle, createNotebook, navigate]);
  const searchWikipedia = useCallback(
    async (searchQuery: string) => {
      if (!searchQuery.trim()) return;

      setIsSearching(true);
      setSearchError(null);
      setSearchResults(null);
      setSelectedArticle(null);

      try {
        const response = await fetch(
          `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
            searchQuery.trim()
          )}&srlimit=12&format=json&origin=*`
        );

        if (!response.ok) {
          throw new Error("Failed to search Wikipedia");
        }

        const data = await response.json();
        const results: WikiSearchResult[] = data.query?.search || [];

        if (results.length === 0) {
          setSearchError(
            `No results found for "${searchQuery}". Try different keywords.`
          );
        } else {
          setSearchResults(results);
        }

        setRecentSearches((prev) => {
          const filtered = prev.filter(
            (w) => w.toLowerCase() !== searchQuery.toLowerCase()
          );
          return [searchQuery, ...filtered].slice(0, 10);
        });
      } catch {
        setSearchError(
          "Failed to search. Please check your connection and try again."
        );
      } finally {
        setIsSearching(false);
      }
    },
    []
  );

  const loadArticle = useCallback(async (title: string) => {
    setIsLoadingArticle(true);
    setSearchError(null);

    try {
      // Fetch full article content with sections
      const response = await fetch(
        `https://en.wikipedia.org/w/api.php?action=query&prop=extracts|pageimages|info|links&exlimit=1&explaintext=true&titles=${encodeURIComponent(
          title
        )}&format=json&origin=*&inprop=url&pithumbsize=400&pllimit=20`
      );

      if (!response.ok) throw new Error("Failed to load article");

      const data = await response.json();
      const pages = data.query?.pages;
      const page = pages ? Object.values(pages)[0] as any : null;

      if (!page || page.missing) {
        setSearchError(`Article "${title}" not found.`);
        return;
      }

      const article: WikiArticle = {
        pageid: page.pageid,
        title: page.title,
        extract: page.extract || "No content available.",
        fullurl: page.fullurl || `https://en.wikipedia.org/wiki/${encodeURIComponent(title)}`,
        thumbnail: page.thumbnail
          ? {
              source: page.thumbnail.source,
              width: page.thumbnail.width,
              height: page.thumbnail.height,
            }
          : undefined,
        links: page.links || [],
      };

      setSelectedArticle(article);

      // Extract related topics from links
      const related = (page.links || [])
        .map((l: any) => l.title)
        .filter(
          (t: string) =>
            !t.startsWith("Wikipedia:") &&
            !t.startsWith("Help:") &&
            !t.startsWith("Template:") &&
            !t.startsWith("Category:") &&
            !t.startsWith("Portal:") &&
            !t.startsWith("File:")
        )
        .slice(0, 12);

      setRelatedTopics(related);
    } catch {
      setSearchError(
        "Failed to load article. Please try again."
      );
    } finally {
      setIsLoadingArticle(false);
    }
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    searchWikipedia(query);
  };

  const handleBack = () => {
    setSelectedArticle(null);
    setRelatedTopics([]);
    setArticleTab("content");
  };

  const handleRelatedClick = (topic: string) => {
    setQuery(topic);
    loadArticle(topic);
  };

  const sections = selectedArticle
    ? parseArticleIntoSections(selectedArticle.extract)
    : [];

  return (
    <motion.div
      key="research"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-5xl"
    >
      {/* Back button when viewing article */}
      {selectedArticle && (
        <Button
          variant="outline"
          onClick={handleBack}
          className="mb-4 gap-2 font-bold uppercase text-xs"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Results
        </Button>
      )}

      {/* Search Form */}
      <form onSubmit={handleSearch} className="mb-6">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Research any topic in depth..."
              className="pl-12 h-12"
            />
          </div>
          <Button
            type="submit"
            disabled={isSearching || !query.trim()}
            className="h-12 px-6"
          >
            {isSearching ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              "Research"
            )}
          </Button>
        </div>
      </form>

      {/* Recent Searches */}
      {recentSearches.length > 0 &&
        !selectedArticle &&
        !searchResults &&
        !searchError && (
          <Card className="mb-6 border-2 border-foreground/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
                Recent Research
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {recentSearches.map((word) => (
                  <Button
                    key={word}
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setQuery(word);
                      searchWikipedia(word);
                    }}
                  >
                    {word}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

      {/* Loading State */}
      {(isSearching || isLoadingArticle) && (
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="w-16 h-16 bg-secondary flex items-center justify-center animate-pulse mx-auto mb-4">
              <Globe className="h-8 w-8 opacity-50" />
            </div>
            <p className="text-sm text-muted-foreground font-bold uppercase tracking-wide">
              {isSearching ? "Searching..." : "Loading article..."}
            </p>
          </div>
        </div>
      )}

      {/* Error State */}
      <AnimatePresence>
        {searchError && !isSearching && !isLoadingArticle && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <Card className="border-2 border-yellow-brand bg-yellow-brand/10">
              <CardContent className="p-8 text-center">
                <div className="w-16 h-16 bg-yellow-brand flex items-center justify-center mx-auto mb-4">
                  <Search className="h-8 w-8 text-foreground" />
                </div>
                <p className="font-bold uppercase tracking-tight mb-1">
                  {searchError}
                </p>
                <p className="text-sm text-muted-foreground">
                  Try rephrasing your query or use different keywords
                </p>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search Results Grid */}
      {searchResults && !selectedArticle && !isSearching && (
        <div>
          <p className="text-sm text-muted-foreground font-bold uppercase tracking-wide mb-4">
            {searchResults.length} results found
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {searchResults.map((result, i) => (
              <motion.div
                key={result.pageid}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.05, 0.3) }}
                whileHover={{ y: -4 }}
              >
                <Card
                  className="h-full hover:shadow-brutal transition-all duration-300 cursor-pointer group"
                  onClick={() => loadArticle(result.title)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 bg-blue-brand flex items-center justify-center shrink-0">
                        <FileText className="h-5 w-5 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-sm uppercase tracking-tight mb-1 group-hover:text-blue-brand transition-colors line-clamp-2">
                          {result.title}
                        </h3>
                        <p
                          className="text-xs text-muted-foreground line-clamp-3 mb-2"
                          dangerouslySetInnerHTML={{
                            __html: stripHtmlTags(result.snippet) + "...",
                          }}
                        />
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Badge
                            variant="outline"
                            className="text-[10px] gap-1"
                          >
                            <FileText className="h-2.5 w-2.5" />
                            {result.wordcount.toLocaleString()} words
                          </Badge>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0 mt-1 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Article View */}
      {selectedArticle && !isLoadingArticle && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card className="border-2 border-foreground mb-6">
            {/* Article Header */}
            <CardHeader className="border-b-2 border-foreground/20">
              <div className="flex items-start gap-4">
                {selectedArticle.thumbnail && (
                  <img
                    src={selectedArticle.thumbnail.source}
                    alt={selectedArticle.title}
                    className="w-24 h-24 sm:w-32 sm:h-32 object-cover border-2 border-foreground shrink-0"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <CardTitle className="text-xl sm:text-2xl md:text-3xl font-black uppercase tracking-tight mb-2">
                    {selectedArticle.title}
                  </CardTitle>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className="bg-blue-brand text-white gap-1">
                      <Globe className="h-3 w-3" />
                      Wikipedia
                    </Badge>
                    <a
                      href={selectedArticle.fullurl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-blue-brand hover:underline flex items-center gap-1 font-medium"
                    >
                      View full article <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  {/* Action buttons */}
                  <div className="flex flex-wrap items-center gap-2 mt-3">
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-xs gap-1.5 border-2 border-foreground font-bold uppercase"
                      onClick={handleSaveToNotebook}
                      disabled={isSaving || savedArticleIds.has(selectedArticle.pageid)}
                    >
                      {savedArticleIds.has(selectedArticle.pageid) ? (
                        <><Check className="h-3.5 w-3.5" /> Saved</>
                      ) : isSaving ? (
                        <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Saving...</>
                      ) : (
                        <><BookmarkPlus className="h-3.5 w-3.5" /> Save to Notebook</>
                      )}
                    </Button>
                    <ResearchCitationGenerator
                      articleTitle={selectedArticle.title}
                      articleUrl={selectedArticle.fullurl}
                    />
                    <ResearchCollections
                      article={{
                        title: selectedArticle.title,
                        url: selectedArticle.fullurl,
                        snippet: selectedArticle.extract.slice(0, 500),
                        thumbnail: selectedArticle.thumbnail?.source,
                        pageid: selectedArticle.pageid,
                      }}
                    />
                  </div>
                </div>
              </div>
            </CardHeader>

            {/* Tab Navigation */}
            <div className="flex border-b-2 border-foreground/10">
              {([
                { key: "content" as ArticleTab, label: "Content", icon: BookOpen },
                { key: "ai" as ArticleTab, label: "AI Deep Dive", icon: Brain },
                { key: "videos" as ArticleTab, label: "Videos", icon: Youtube },
              ]).map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  onClick={() => setArticleTab(key)}
                  className={cn(
                    "flex-1 flex items-center justify-center gap-2 py-3 text-xs font-bold uppercase tracking-wide transition-colors",
                    articleTab === key
                      ? "bg-blue-brand/10 text-blue-brand border-b-2 border-blue-brand -mb-[2px]"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <CardContent className="p-4 sm:p-6">
              {articleTab === "content" && (
                <div className="space-y-6">
                  {sections.map((section, i) => (
                    <div key={i}>
                      {section.title !== "Overview" &&
                        !section.title.startsWith("Section ") && (
                          <h3 className="font-bold uppercase tracking-tight text-base mb-3 flex items-center gap-2">
                            <div className="w-1.5 h-5 bg-blue-brand" />
                            {section.title}
                          </h3>
                        )}
                      <div className="text-sm sm:text-base leading-relaxed text-foreground/90 whitespace-pre-line">
                        {section.content}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {articleTab === "ai" && (
                <ResearchAIDeepDive
                  articleTitle={selectedArticle.title}
                  articleExtract={selectedArticle.extract}
                />
              )}

              {articleTab === "videos" && (
                <ResearchYouTubeVideos articleTitle={selectedArticle.title} />
              )}
            </CardContent>
          </Card>

          {/* Related Topics */}
          {relatedTopics.length > 0 && (
            <Card className="border-2 border-foreground/20">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold uppercase tracking-wide flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-yellow-brand" />
                  Related Topics
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {relatedTopics.map((topic) => (
                    <Button
                      key={topic}
                      variant="outline"
                      size="sm"
                      className="text-xs gap-1"
                      onClick={() => handleRelatedClick(topic)}
                    >
                      <ChevronRight className="h-3 w-3" />
                      {topic}
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </motion.div>
      )}

      {/* Empty State */}
      {!searchResults &&
        !selectedArticle &&
        !searchError &&
        !isSearching &&
        !isLoadingArticle && (
          <Card className="border-2 border-foreground">
            <CardContent className="p-12 text-center">
              <div className="w-20 h-20 bg-secondary flex items-center justify-center mx-auto mb-6">
                <Globe className="h-10 w-10 opacity-50" />
              </div>
              <h3 className="text-lg font-bold uppercase tracking-tight mb-2">
                Deep Research Tool
              </h3>
              <p className="text-muted-foreground text-sm max-w-md mx-auto mb-6">
                Search any topic and get comprehensive, verified information from
                Wikipedia's vast knowledge base. Perfect for research papers,
                projects, and in-depth learning.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {[
                  "Quantum Computing",
                  "Machine Learning",
                  "Climate Change",
                  "Renaissance Art",
                  "DNA Structure",
                ].map((topic) => (
                  <Button
                    key={topic}
                    variant="outline"
                    size="sm"
                    className="text-xs"
                    onClick={() => {
                      setQuery(topic);
                      searchWikipedia(topic);
                    }}
                  >
                    {topic}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
    </motion.div>
  );
}
