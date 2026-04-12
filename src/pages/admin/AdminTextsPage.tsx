import { useState, useEffect, useMemo } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { 
  usePlatformTexts, 
  usePlatformTextPages, 
  useUpdatePlatformText,
  useBatchUpdatePlatformTexts,
  useAddPlatformText,
  useDeletePlatformText,
  PlatformText 
} from "@/hooks/usePlatformTexts";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { ArrowCounterClockwise, CheckCircle, FileText, FloppyDisk, List, MagnifyingGlass, Plus, SpinnerGap, Translate, Trash } from "@phosphor-icons/react";

export default function AdminTextsPage() {
  const { data: allTexts, isLoading } = usePlatformTexts();
  const { data: pages } = usePlatformTextPages();
  const updateText = useUpdatePlatformText();
  const batchUpdate = useBatchUpdatePlatformTexts();
  const addText = useAddPlatformText();
  const deleteText = useDeletePlatformText();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPage, setSelectedPage] = useState<string>("all");
  const [editedTexts, setEditedTexts] = useState<Record<string, string>>({});
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newText, setNewText] = useState({
    page: "",
    text_key: "",
    default_text: "",
    description: "",
  });

  // Filter texts based on search and page
  const filteredTexts = useMemo(() => {
    if (!allTexts) return [];
    
    return allTexts.filter(text => {
      const matchesPage = selectedPage === "all" || text.page === selectedPage;
      const matchesSearch = searchQuery === "" || 
        text.text_key.toLowerCase().includes(searchQuery.toLowerCase()) ||
        text.default_text.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (text.custom_text?.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (text.description?.toLowerCase().includes(searchQuery.toLowerCase()));
      
      return matchesPage && matchesSearch;
    });
  }, [allTexts, selectedPage, searchQuery]);

  // Group texts by page for display
  const textsByPage = useMemo(() => {
    const grouped: Record<string, PlatformText[]> = {};
    filteredTexts.forEach(text => {
      if (!grouped[text.page]) {
        grouped[text.page] = [];
      }
      grouped[text.page].push(text);
    });
    return grouped;
  }, [filteredTexts]);

  const handleTextChange = (id: string, value: string) => {
    setEditedTexts(prev => ({
      ...prev,
      [id]: value
    }));
  };

  const handleSaveText = async (id: string) => {
    const customText = editedTexts[id];
    if (customText === undefined) return;
    
    await updateText.mutateAsync({ 
      id, 
      custom_text: customText.trim() || null 
    });
    
    // Remove from edited texts after save
    setEditedTexts(prev => {
      const updated = { ...prev };
      delete updated[id];
      return updated;
    });
  };

  const handleResetText = async (id: string) => {
    await updateText.mutateAsync({ id, custom_text: null });
    setEditedTexts(prev => {
      const updated = { ...prev };
      delete updated[id];
      return updated;
    });
  };

  const handleSaveAll = async () => {
    const updates = Object.entries(editedTexts).map(([id, custom_text]) => ({
      id,
      custom_text: custom_text.trim() || null
    }));
    
    if (updates.length === 0) {
      toast.info("No changes to save");
      return;
    }
    
    await batchUpdate.mutateAsync(updates);
    setEditedTexts({});
  };

  const handleAddText = async () => {
    if (!newText.page || !newText.text_key || !newText.default_text) {
      toast.error("Please fill in all required fields");
      return;
    }

    await addText.mutateAsync({
      page: newText.page.toLowerCase().replace(/\s+/g, '_'),
      text_key: newText.text_key.toLowerCase().replace(/\s+/g, '_'),
      default_text: newText.default_text,
      custom_text: null,
      description: newText.description || null,
    });

    setNewText({ page: "", text_key: "", default_text: "", description: "" });
    setShowAddDialog(false);
  };

  const handleDeleteText = async (id: string) => {
    if (confirm("Are you sure you want to delete this text?")) {
      await deleteText.mutateAsync(id);
    }
  };

  const getPageLabel = (page: string) => {
    const labels: Record<string, string> = {
      dashboard: "📊 Dashboard",
      pricing: "💰 Pricing",
      profile: "👤 Profile",
      auth: "🔐 Authentication",
      nav: "🧭 Navigation",
      learn: "📚 Learn",
      tests: "📝 Tests",
      universities: "🎓 Universities",
      scholarships: "🏆 Scholarships",
      common: "🔧 Common",
    };
    return labels[page] || `📄 ${page.charAt(0).toUpperCase() + page.slice(1)}`;
  };

  const hasUnsavedChanges = Object.keys(editedTexts).length > 0;

  if (isLoading) {
    return (
      <AdminLayout title="Platform Texts">
        <div className="flex items-center justify-center min-h-[60vh]">
          <SpinnerGap className="w-8 h-8 animate-spin" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Platform Texts">
      <div className="space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-yellow-brand border-2 border-foreground flex items-center justify-center">
              <Translate className="w-7 h-7 text-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-black uppercase tracking-tight">Platform Texts</h1>
              <p className="text-muted-foreground text-sm">
                Edit all text on the platform. Translate to any language.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
              <DialogTrigger asChild>
                <Button variant="outline" className="border-2 border-foreground">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Text
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle className="font-black uppercase">Add New Text</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Label>Page *</Label>
                    <Input
                      value={newText.page}
                      onChange={(e) => setNewText(prev => ({ ...prev, page: e.target.value }))}
                      placeholder="e.g. dashboard, pricing, nav"
                      className="border-2"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Text Key *</Label>
                    <Input
                      value={newText.text_key}
                      onChange={(e) => setNewText(prev => ({ ...prev, text_key: e.target.value }))}
                      placeholder="e.g. welcome_message, button_text"
                      className="border-2"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Default Text (English) *</Label>
                    <Textarea
                      value={newText.default_text}
                      onChange={(e) => setNewText(prev => ({ ...prev, default_text: e.target.value }))}
                      placeholder="Enter the default English text"
                      className="border-2"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Description (optional)</Label>
                    <Input
                      value={newText.description}
                      onChange={(e) => setNewText(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="Where this text appears"
                      className="border-2"
                    />
                  </div>
                  <Button 
                    onClick={handleAddText} 
                    className="w-full bg-foreground text-background"
                    disabled={addText.isPending}
                  >
                    {addText.isPending ? <SpinnerGap className="w-4 h-4 animate-spin" /> : "Add Text"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            {hasUnsavedChanges && (
              <Button 
                onClick={handleSaveAll}
                className="bg-green-brand text-white border-2 border-foreground"
                disabled={batchUpdate.isPending}
              >
                {batchUpdate.isPending ? (
                  <SpinnerGap className="w-4 h-4 animate-spin mr-2" />
                ) : (
                  <FloppyDisk className="w-4 h-4 mr-2" />
                )}
                FloppyDisk All ({Object.keys(editedTexts).length})
              </Button>
            )}
          </div>
        </motion.div>

        {/* MagnifyingGlass & Filters */}
        <Card className="border-2 border-foreground">
          <CardContent className="p-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="MagnifyingGlass texts..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 border-2"
                />
              </div>
              <div className="flex gap-2 flex-wrap">
                <Badge
                  variant={selectedPage === "all" ? "default" : "outline"}
                  className={cn(
                    "cursor-pointer border-2 border-foreground",
                    selectedPage === "all" ? "bg-foreground text-background" : ""
                  )}
                  onClick={() => setSelectedPage("all")}
                >
                  All Pages
                </Badge>
                {pages?.map(page => (
                  <Badge
                    key={page}
                    variant={selectedPage === page ? "default" : "outline"}
                    className={cn(
                      "cursor-pointer border-2 border-foreground",
                      selectedPage === page ? "bg-foreground text-background" : ""
                    )}
                    onClick={() => setSelectedPage(page)}
                  >
                    {page}
                  </Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="border-2 border-foreground">
            <CardContent className="p-4">
              <div className="text-3xl font-black">{allTexts?.length || 0}</div>
              <div className="text-xs text-muted-foreground uppercase font-bold">Total Texts</div>
            </CardContent>
          </Card>
          <Card className="border-2 border-foreground">
            <CardContent className="p-4">
              <div className="text-3xl font-black">{pages?.length || 0}</div>
              <div className="text-xs text-muted-foreground uppercase font-bold">Pages</div>
            </CardContent>
          </Card>
          <Card className="border-2 border-foreground">
            <CardContent className="p-4">
              <div className="text-3xl font-black text-green-brand">
                {allTexts?.filter(t => t.custom_text).length || 0}
              </div>
              <div className="text-xs text-muted-foreground uppercase font-bold">Translated</div>
            </CardContent>
          </Card>
          <Card className="border-2 border-foreground">
            <CardContent className="p-4">
              <div className="text-3xl font-black text-coral">
                {allTexts?.filter(t => !t.custom_text).length || 0}
              </div>
              <div className="text-xs text-muted-foreground uppercase font-bold">Default</div>
            </CardContent>
          </Card>
        </div>

        {/* Texts List by Page */}
        <div className="space-y-6">
          {Object.entries(textsByPage).map(([page, texts]) => (
            <motion.div
              key={page}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card className="border-2 border-foreground overflow-hidden">
                <CardHeader className="bg-secondary border-b-2 border-foreground py-4">
                  <CardTitle className="flex items-center justify-between">
                    <span className="font-black uppercase tracking-tight">
                      {getPageLabel(page)}
                    </span>
                    <Badge variant="outline" className="border-2 border-foreground">
                      {texts.length} texts
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0 divide-y-2 divide-foreground/10">
                  {texts.map((text) => {
                    const currentValue = editedTexts[text.id] ?? text.custom_text ?? "";
                    const isEdited = editedTexts[text.id] !== undefined;
                    const isTranslated = !!text.custom_text;

                    return (
                      <div 
                        key={text.id} 
                        className={cn(
                          "p-4 transition-colors",
                          isEdited && "bg-yellow-brand/10"
                        )}
                      >
                        <div className="flex flex-col lg:flex-row gap-4">
                          {/* Key & Description */}
                          <div className="lg:w-1/4 space-y-1">
                            <div className="flex items-center gap-2">
                              <code className="text-sm font-mono bg-secondary px-2 py-1 rounded border">
                                {text.text_key}
                              </code>
                              {isTranslated && !isEdited && (
                                <CheckCircle className="w-4 h-4 text-green-brand" />
                              )}
                            </div>
                            {text.description && (
                              <p className="text-xs text-muted-foreground">{text.description}</p>
                            )}
                          </div>

                          {/* Default Text */}
                          <div className="lg:w-1/4">
                            <Label className="text-xs text-muted-foreground uppercase font-bold mb-1 block">
                              Default (English)
                            </Label>
                            <div className="text-sm bg-secondary/50 p-2 rounded border min-h-[40px]">
                              {text.default_text}
                            </div>
                          </div>

                          {/* Custom Text Input */}
                          <div className="lg:w-1/3 flex-1">
                            <Label className="text-xs text-muted-foreground uppercase font-bold mb-1 block">
                              Custom Translation
                            </Label>
                            <Textarea
                              value={currentValue}
                              onChange={(e) => handleTextChange(text.id, e.target.value)}
                              placeholder="Enter your translation..."
                              className={cn(
                                "border-2 min-h-[40px] resize-none",
                                isEdited && "border-yellow-brand",
                                isTranslated && !isEdited && "border-green-brand/50"
                              )}
                              rows={1}
                            />
                          </div>

                          {/* Actions */}
                          <div className="lg:w-auto flex items-end gap-2">
                            {isEdited && (
                              <Button
                                size="sm"
                                onClick={() => handleSaveText(text.id)}
                                disabled={updateText.isPending}
                                className="bg-green-brand text-white"
                              >
                                <FloppyDisk className="w-4 h-4" />
                              </Button>
                            )}
                            {(isTranslated || currentValue) && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleResetText(text.id)}
                                disabled={updateText.isPending}
                                className="border-2"
                              >
                                <ArrowCounterClockwise className="w-4 h-4" />
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDeleteText(text.id)}
                              disabled={deleteText.isPending}
                              className="text-destructive hover:text-destructive"
                            >
                              <Trash className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {filteredTexts.length === 0 && (
          <Card className="border-2 border-foreground">
            <CardContent className="py-12 text-center">
              <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="font-bold text-lg">No texts found</h3>
              <p className="text-muted-foreground">
                {searchQuery ? "Try a different search term" : "Add your first text to get started"}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}
