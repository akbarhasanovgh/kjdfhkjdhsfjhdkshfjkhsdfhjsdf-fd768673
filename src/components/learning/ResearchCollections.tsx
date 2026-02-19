import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  FolderPlus,
  Plus,
  Loader2,
  Check,
  Trash2,
  FolderOpen,
  GitCompareArrows,
  FileText,
  Bot,
} from "lucide-react";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import {
  useResearchCollections,
  useResearchCollectionItems,
  useCreateCollection,
  useAddToCollection,
  useDeleteCollectionItem,
  useDeleteCollection,
} from "@/hooks/useResearchCollections";

interface ArticleData {
  title: string;
  url: string;
  snippet: string;
  thumbnail?: string;
  pageid: number;
}

interface Props {
  article?: ArticleData;
}

const RESEARCH_AI_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/research-ai`;

export default function ResearchCollections({ article }: Props) {
  const [open, setOpen] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState("");
  const [showNewForm, setShowNewForm] = useState(false);
  const [activeCollectionId, setActiveCollectionId] = useState<string | null>(null);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [comparisonResult, setComparisonResult] = useState<string | null>(null);
  const [isComparing, setIsComparing] = useState(false);

  const { data: collections, isLoading } = useResearchCollections();
  const { data: collectionItems } = useResearchCollectionItems(activeCollectionId || "");
  const { mutate: createCollection, isPending: creating } = useCreateCollection();
  const { mutate: addToCollection, isPending: adding } = useAddToCollection();
  const { mutate: deleteItem } = useDeleteCollectionItem();
  const { mutate: deleteCollection } = useDeleteCollection();

  const handleCreateAndAdd = () => {
    if (!newCollectionName.trim()) return;
    createCollection(
      { name: newCollectionName.trim() },
      {
        onSuccess: (collection) => {
          if (article) {
            addToCollection({
              collection_id: collection.id,
              title: article.title,
              wikipedia_url: article.url,
              snippet: article.snippet.slice(0, 500),
              thumbnail_url: article.thumbnail,
              pageid: article.pageid,
            });
          }
          toast.success(`Collection "${collection.name}" created!`);
          setNewCollectionName("");
          setShowNewForm(false);
        },
      }
    );
  };

  const handleAddToExisting = (collectionId: string) => {
    if (!article) return;
    addToCollection(
      {
        collection_id: collectionId,
        title: article.title,
        wikipedia_url: article.url,
        snippet: article.snippet.slice(0, 500),
        thumbnail_url: article.thumbnail,
        pageid: article.pageid,
      },
      {
        onSuccess: () => toast.success("Added to collection!"),
        onError: () => toast.error("Failed to add. It may already exist."),
      }
    );
  };

  const toggleItemSelection = (itemId: string) => {
    setSelectedItems((prev) => {
      const next = new Set(prev);
      if (next.has(itemId)) next.delete(itemId);
      else next.add(itemId);
      return next;
    });
  };

  const handleCompare = useCallback(async () => {
    if (!collectionItems || selectedItems.size < 2) {
      toast.error("Select at least 2 articles to compare");
      return;
    }

    const selected = collectionItems.filter((item) => selectedItems.has(item.id));
    setIsComparing(true);
    setComparisonResult("");

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        toast.error("Please log in to use AI comparison.");
        setIsComparing(false);
        return;
      }

      const response = await fetch(RESEARCH_AI_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        },
        body: JSON.stringify({
          action: "compare",
          articles: selected.map((item) => ({
            title: item.title,
            snippet: item.snippet || "",
          })),
        }),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        if (response.status === 403) {
          toast.error(err.error || "Monthly limit reached. Upgrade your plan.");
        } else {
          toast.error(err.error || "Comparison failed");
        }
        setIsComparing(false);
        return;
      }

      if (!response.body) throw new Error("No body");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let fullText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let idx: number;
        while ((idx = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, idx);
          buffer = buffer.slice(idx + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") break;
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              fullText += content;
              setComparisonResult(fullText);
            }
          } catch {}
        }
      }
    } catch (e) {
      console.error("Comparison error:", e);
      toast.error("Failed to compare articles");
    } finally {
      setIsComparing(false);
    }
  }, [collectionItems, selectedItems]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="text-xs gap-1.5 border-2 border-foreground font-bold uppercase"
        >
          <FolderPlus className="h-3.5 w-3.5" />
          Collections
        </Button>
      </DialogTrigger>
      <DialogContent className="border-2 border-foreground sm:max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="font-black uppercase tracking-tight">
            Research Collections
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="flex-1 min-h-0">
          <div className="space-y-4 pr-2">
            {/* Add to collection (when article is provided) */}
            {article && (
              <Card className="border-2 border-blue-brand/30 bg-blue-brand/5">
                <CardHeader className="pb-2 pt-3 px-4">
                  <CardTitle className="text-xs font-bold uppercase text-blue-brand">
                    Save "{article.title}" to collection
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-3 space-y-2">
                  {collections?.map((col) => (
                    <Button
                      key={col.id}
                      variant="outline"
                      size="sm"
                      className="w-full justify-start text-xs gap-2"
                      onClick={() => handleAddToExisting(col.id)}
                      disabled={adding}
                    >
                      <FolderOpen className="h-3 w-3" />
                      {col.name}
                    </Button>
                  ))}

                  {showNewForm ? (
                    <div className="flex gap-2">
                      <Input
                        value={newCollectionName}
                        onChange={(e) => setNewCollectionName(e.target.value)}
                        placeholder="Collection name..."
                        className="h-8 text-xs"
                        autoFocus
                      />
                      <Button
                        size="sm"
                        className="h-8 text-xs"
                        onClick={handleCreateAndAdd}
                        disabled={creating || !newCollectionName.trim()}
                      >
                        {creating ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Check className="h-3 w-3" />
                        )}
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full text-xs gap-1 text-muted-foreground"
                      onClick={() => setShowNewForm(true)}
                    >
                      <Plus className="h-3 w-3" />
                      New Collection
                    </Button>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Collections list */}
            {isLoading ? (
              <div className="text-center py-8">
                <Loader2 className="h-6 w-6 animate-spin mx-auto" />
              </div>
            ) : !collections?.length ? (
              <div className="text-center py-8 text-muted-foreground">
                <FolderOpen className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No collections yet</p>
                <p className="text-xs">Add articles from your research to start organizing</p>
              </div>
            ) : (
              collections.map((col) => (
                <Card key={col.id} className="border-2 border-foreground/10">
                  <CardHeader className="pb-2 pt-3 px-4">
                    <div className="flex items-center justify-between">
                      <CardTitle
                        className="text-sm font-bold cursor-pointer hover:text-blue-brand transition-colors"
                        onClick={() =>
                          setActiveCollectionId(
                            activeCollectionId === col.id ? null : col.id
                          )
                        }
                      >
                        <span className="flex items-center gap-2">
                          <FolderOpen className="h-4 w-4" />
                          {col.name}
                        </span>
                      </CardTitle>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-muted-foreground hover:text-coral-brand"
                        onClick={() => {
                          if (confirm(`Delete "${col.name}" and all its articles?`)) {
                            deleteCollection(col.id);
                            if (activeCollectionId === col.id)
                              setActiveCollectionId(null);
                          }
                        }}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </CardHeader>

                  {activeCollectionId === col.id && (
                    <CardContent className="px-4 pb-3 space-y-2">
                      {collectionItems?.length ? (
                        <>
                          {collectionItems.map((item) => (
                            <div
                              key={item.id}
                              className={`flex items-start gap-2 p-2 border rounded transition-colors cursor-pointer ${
                                selectedItems.has(item.id)
                                  ? "border-blue-brand bg-blue-brand/10"
                                  : "border-foreground/10 hover:border-foreground/30"
                              }`}
                              onClick={() => toggleItemSelection(item.id)}
                            >
                              <FileText className="h-3.5 w-3.5 shrink-0 mt-0.5 text-muted-foreground" />
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-bold truncate">
                                  {item.title}
                                </p>
                                {item.snippet && (
                                  <p className="text-[10px] text-muted-foreground line-clamp-1">
                                    {item.snippet}
                                  </p>
                                )}
                              </div>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-5 w-5 shrink-0"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deleteItem(item.id);
                                }}
                              >
                                <Trash2 className="h-2.5 w-2.5" />
                              </Button>
                            </div>
                          ))}

                          {/* Compare button */}
                          {selectedItems.size >= 2 && (
                            <Button
                              size="sm"
                              className="w-full text-xs gap-1.5 mt-2"
                              onClick={handleCompare}
                              disabled={isComparing}
                            >
                              {isComparing ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <GitCompareArrows className="h-3 w-3" />
                              )}
                              Compare {selectedItems.size} Articles
                            </Button>
                          )}
                        </>
                      ) : (
                        <p className="text-xs text-muted-foreground text-center py-2">
                          No articles in this collection
                        </p>
                      )}
                    </CardContent>
                  )}
                </Card>
              ))
            )}

            {/* Comparison result */}
            {comparisonResult && (
              <Card className="border-2 border-yellow-brand">
                <CardHeader className="pb-2 pt-3 px-4">
                  <CardTitle className="text-xs font-bold uppercase flex items-center gap-2 text-yellow-brand">
                    <Bot className="h-4 w-4" />
                    AI Comparison
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-3">
                  <div className="prose prose-sm max-w-none text-foreground">
                    <ReactMarkdown>{comparisonResult}</ReactMarkdown>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Create new collection (when no article context) */}
            {!article && (
              <div className="pt-2">
                {showNewForm ? (
                  <div className="flex gap-2">
                    <Input
                      value={newCollectionName}
                      onChange={(e) => setNewCollectionName(e.target.value)}
                      placeholder="New collection name..."
                      className="h-9 text-sm"
                      autoFocus
                    />
                    <Button
                      size="sm"
                      onClick={() => {
                        if (!newCollectionName.trim()) return;
                        createCollection(
                          { name: newCollectionName.trim() },
                          {
                            onSuccess: () => {
                              toast.success("Collection created!");
                              setNewCollectionName("");
                              setShowNewForm(false);
                            },
                          }
                        );
                      }}
                      disabled={creating}
                    >
                      Create
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="outline"
                    className="w-full gap-2 border-dashed"
                    onClick={() => setShowNewForm(true)}
                  >
                    <Plus className="h-4 w-4" />
                    New Collection
                  </Button>
                )}
              </div>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
