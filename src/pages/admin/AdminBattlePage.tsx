import { useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Pencil, Trash2, Swords, Layers, HelpCircle, AlertCircle } from "lucide-react";
import { toast } from "sonner";

interface BattleCategory {
  id: string;
  name: string;
  icon: string;
  color: string;
  description: string | null;
  created_at: string;
}

interface BattleTheme {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  grade_level: string;
  difficulty: string;
  created_at: string;
  question_count?: number;
}

interface BattleQuestion {
  id: string;
  theme_id: string;
  question: string;
  options: string[];
  correct_answer: number;
  explanation: string | null;
  difficulty: string;
  created_at: string;
}

export default function AdminBattlePage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("categories");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedTheme, setSelectedTheme] = useState<string>("");
  
  // Dialog states
  const [categoryDialog, setCategoryDialog] = useState(false);
  const [themeDialog, setThemeDialog] = useState(false);
  const [questionDialog, setQuestionDialog] = useState(false);
  
  // Form states
  const [editingCategory, setEditingCategory] = useState<BattleCategory | null>(null);
  const [editingTheme, setEditingTheme] = useState<BattleTheme | null>(null);
  const [editingQuestion, setEditingQuestion] = useState<BattleQuestion | null>(null);

  // Queries
  const { data: categories } = useQuery({
    queryKey: ["admin-battle-categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("battle_categories")
        .select("*")
        .order("name");
      if (error) throw error;
      return data as BattleCategory[];
    },
  });

  const { data: themes } = useQuery({
    queryKey: ["admin-battle-themes", selectedCategory],
    queryFn: async () => {
      let query = supabase.from("battle_themes").select("*");
      if (selectedCategory) {
        query = query.eq("category_id", selectedCategory);
      }
      const { data, error } = await query.order("name");
      if (error) throw error;
      
      // Get question counts
      const { data: counts } = await supabase
        .from("battle_questions")
        .select("theme_id");
      
      const countMap = (counts || []).reduce((acc, q) => {
        acc[q.theme_id] = (acc[q.theme_id] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      
      return (data as BattleTheme[]).map(t => ({
        ...t,
        question_count: countMap[t.id] || 0
      }));
    },
  });

  const { data: questions } = useQuery({
    queryKey: ["admin-battle-questions", selectedTheme],
    queryFn: async () => {
      if (!selectedTheme) return [];
      const { data, error } = await supabase
        .from("battle_questions")
        .select("*")
        .eq("theme_id", selectedTheme)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as BattleQuestion[];
    },
    enabled: !!selectedTheme,
  });

  // Stats
  const { data: stats } = useQuery({
    queryKey: ["admin-battle-stats"],
    queryFn: async () => {
      const [catRes, themeRes, qRes, sessionRes] = await Promise.all([
        supabase.from("battle_categories").select("id", { count: "exact" }),
        supabase.from("battle_themes").select("id", { count: "exact" }),
        supabase.from("battle_questions").select("id", { count: "exact" }),
        supabase.from("battle_sessions").select("id", { count: "exact" }),
      ]);
      return {
        categories: catRes.count || 0,
        themes: themeRes.count || 0,
        questions: qRes.count || 0,
        sessions: sessionRes.count || 0,
      };
    },
  });

  // Mutations
  const saveCategory = useMutation({
    mutationFn: async (data: Partial<BattleCategory>) => {
      if (editingCategory?.id) {
        const { error } = await supabase
          .from("battle_categories")
          .update(data)
          .eq("id", editingCategory.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("battle_categories")
          .insert(data as any);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-battle-categories"] });
      setCategoryDialog(false);
      setEditingCategory(null);
      toast.success("Category saved");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteCategory = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("battle_categories")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-battle-categories"] });
      toast.success("Category deleted");
    },
    onError: (e) => toast.error(e.message),
  });

  const saveTheme = useMutation({
    mutationFn: async (data: Partial<BattleTheme>) => {
      if (editingTheme?.id) {
        const { error } = await supabase
          .from("battle_themes")
          .update(data)
          .eq("id", editingTheme.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("battle_themes")
          .insert(data as any);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-battle-themes"] });
      setThemeDialog(false);
      setEditingTheme(null);
      toast.success("Theme saved");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteTheme = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("battle_themes")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-battle-themes"] });
      toast.success("Theme deleted");
    },
    onError: (e) => toast.error(e.message),
  });

  const saveQuestion = useMutation({
    mutationFn: async (data: Partial<BattleQuestion>) => {
      if (editingQuestion?.id) {
        const { error } = await supabase
          .from("battle_questions")
          .update(data)
          .eq("id", editingQuestion.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("battle_questions")
          .insert(data as any);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-battle-questions"] });
      queryClient.invalidateQueries({ queryKey: ["admin-battle-themes"] });
      setQuestionDialog(false);
      setEditingQuestion(null);
      toast.success("Question saved");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteQuestion = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("battle_questions")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-battle-questions"] });
      queryClient.invalidateQueries({ queryKey: ["admin-battle-themes"] });
      toast.success("Question deleted");
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <AdminLayout title="Battle Management">
      <div className="space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Categories</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.categories || 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Themes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.themes || 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Questions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.questions || 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Sessions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.sessions || 0}</div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3 max-w-md">
            <TabsTrigger value="categories" className="gap-2">
              <Swords className="h-4 w-4" /> Categories
            </TabsTrigger>
            <TabsTrigger value="themes" className="gap-2">
              <Layers className="h-4 w-4" /> Themes
            </TabsTrigger>
            <TabsTrigger value="questions" className="gap-2">
              <HelpCircle className="h-4 w-4" /> Questions
            </TabsTrigger>
          </TabsList>

          {/* Categories Tab */}
          <TabsContent value="categories">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Categories</CardTitle>
                  <CardDescription>Manage battle categories (e.g., Math, Science)</CardDescription>
                </div>
                <Button onClick={() => { setEditingCategory(null); setCategoryDialog(true); }}>
                  <Plus className="h-4 w-4 mr-2" /> Add Category
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Icon</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Color</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {categories?.map((cat) => (
                      <TableRow key={cat.id}>
                        <TableCell className="text-2xl">{cat.icon}</TableCell>
                        <TableCell className="font-medium">{cat.name}</TableCell>
                        <TableCell className="max-w-xs truncate text-muted-foreground">
                          {cat.description || "-"}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="w-4 h-4 rounded" style={{ background: cat.color }} />
                            <span className="text-xs text-muted-foreground">{cat.color}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => { setEditingCategory(cat); setCategoryDialog(true); }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => deleteCategory.mutate(cat.id)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Themes Tab */}
          <TabsContent value="themes">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Themes</CardTitle>
                  <CardDescription>Manage battle themes within categories</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                    <SelectTrigger className="w-48">
                      <SelectValue placeholder="Filter by category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">All Categories</SelectItem>
                      {categories?.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>
                          {cat.icon} {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button onClick={() => { setEditingTheme(null); setThemeDialog(true); }}>
                    <Plus className="h-4 w-4 mr-2" /> Add Theme
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Grade</TableHead>
                      <TableHead>Difficulty</TableHead>
                      <TableHead>Questions</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {themes?.map((theme) => {
                      const category = categories?.find(c => c.id === theme.category_id);
                      return (
                        <TableRow key={theme.id}>
                          <TableCell className="font-medium">{theme.name}</TableCell>
                          <TableCell>
                            <span className="text-lg mr-1">{category?.icon}</span>
                            {category?.name}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{theme.grade_level}</Badge>
                          </TableCell>
                          <TableCell>
                            <Badge className={
                              theme.difficulty === 'easy' ? 'bg-green-500/20 text-green-700 hover:bg-green-500/30' :
                              theme.difficulty === 'medium' ? 'bg-yellow-500/20 text-yellow-700 hover:bg-yellow-500/30' :
                              'bg-red-500/20 text-red-700 hover:bg-red-500/30'
                            }>
                              {theme.difficulty}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {theme.question_count === 0 ? (
                              <span className="flex items-center gap-1 text-destructive">
                                <AlertCircle className="h-3 w-3" /> 0
                              </span>
                            ) : (
                              <span className="text-green-600">{theme.question_count}</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => { setEditingTheme(theme); setThemeDialog(true); }}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => deleteTheme.mutate(theme.id)}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Questions Tab */}
          <TabsContent value="questions">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Questions</CardTitle>
                  <CardDescription>Manage questions for battle themes</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Select value={selectedTheme} onValueChange={setSelectedTheme}>
                    <SelectTrigger className="w-64">
                      <SelectValue placeholder="Select a theme" />
                    </SelectTrigger>
                    <SelectContent>
                      {themes?.map((theme) => (
                        <SelectItem key={theme.id} value={theme.id}>
                          {theme.name} ({theme.question_count} Qs)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button 
                    onClick={() => { setEditingQuestion(null); setQuestionDialog(true); }}
                    disabled={!selectedTheme}
                  >
                    <Plus className="h-4 w-4 mr-2" /> Add Question
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {!selectedTheme ? (
                  <div className="text-center py-12 text-muted-foreground">
                    Select a theme to view questions
                  </div>
                ) : questions?.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    No questions yet. Add your first question!
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-1/2">Question</TableHead>
                        <TableHead>Options</TableHead>
                        <TableHead>Answer</TableHead>
                        <TableHead>Difficulty</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {questions?.map((q) => (
                        <TableRow key={q.id}>
                          <TableCell className="font-medium max-w-md">
                            <p className="line-clamp-2">{q.question}</p>
                          </TableCell>
                          <TableCell>
                            <span className="text-muted-foreground text-sm">
                              {(q.options as string[]).length} options
                            </span>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary">
                              {String.fromCharCode(65 + q.correct_answer)}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge className={
                              q.difficulty === 'easy' ? 'bg-green-500/20 text-green-700' :
                              q.difficulty === 'medium' ? 'bg-yellow-500/20 text-yellow-700' :
                              'bg-red-500/20 text-red-700'
                            }>
                              {q.difficulty}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => { setEditingQuestion(q); setQuestionDialog(true); }}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => deleteQuestion.mutate(q.id)}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Category Dialog */}
        <CategoryDialog
          open={categoryDialog}
          onOpenChange={setCategoryDialog}
          category={editingCategory}
          onSave={(data) => saveCategory.mutate(data)}
          isLoading={saveCategory.isPending}
        />

        {/* Theme Dialog */}
        <ThemeDialog
          open={themeDialog}
          onOpenChange={setThemeDialog}
          theme={editingTheme}
          categories={categories || []}
          onSave={(data) => saveTheme.mutate(data)}
          isLoading={saveTheme.isPending}
        />

        {/* Question Dialog */}
        <QuestionDialog
          open={questionDialog}
          onOpenChange={setQuestionDialog}
          question={editingQuestion}
          themeId={selectedTheme}
          onSave={(data) => saveQuestion.mutate(data)}
          isLoading={saveQuestion.isPending}
        />
      </div>
    </AdminLayout>
  );
}

// Category Dialog Component
function CategoryDialog({ 
  open, 
  onOpenChange, 
  category, 
  onSave, 
  isLoading 
}: { 
  open: boolean; 
  onOpenChange: (open: boolean) => void; 
  category: BattleCategory | null;
  onSave: (data: Partial<BattleCategory>) => void;
  isLoading: boolean;
}) {
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("📚");
  const [color, setColor] = useState("#3B82F6");
  const [description, setDescription] = useState("");

  useState(() => {
    if (category) {
      setName(category.name);
      setIcon(category.icon);
      setColor(category.color);
      setDescription(category.description || "");
    } else {
      setName("");
      setIcon("📚");
      setColor("#3B82F6");
      setDescription("");
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({ name, icon, color, description });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{category ? "Edit Category" : "Add Category"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div>
              <Label>Icon (emoji)</Label>
              <Input value={icon} onChange={(e) => setIcon(e.target.value)} required />
            </div>
          </div>
          <div>
            <Label>Color</Label>
            <div className="flex gap-2">
              <Input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-16 h-10 p-1" />
              <Input value={color} onChange={(e) => setColor(e.target.value)} className="flex-1" />
            </div>
          </div>
          <div>
            <Label>Description</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? "Saving..." : "Save Category"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// Theme Dialog Component
function ThemeDialog({ 
  open, 
  onOpenChange, 
  theme, 
  categories,
  onSave, 
  isLoading 
}: { 
  open: boolean; 
  onOpenChange: (open: boolean) => void; 
  theme: BattleTheme | null;
  categories: BattleCategory[];
  onSave: (data: Partial<BattleTheme>) => void;
  isLoading: boolean;
}) {
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [gradeLevel, setGradeLevel] = useState("11");
  const [difficulty, setDifficulty] = useState("medium");
  const [description, setDescription] = useState("");

  useState(() => {
    if (theme) {
      setName(theme.name);
      setCategoryId(theme.category_id);
      setGradeLevel(theme.grade_level);
      setDifficulty(theme.difficulty);
      setDescription(theme.description || "");
    } else {
      setName("");
      setCategoryId(categories[0]?.id || "");
      setGradeLevel("11");
      setDifficulty("medium");
      setDescription("");
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({ name, category_id: categoryId, grade_level: gradeLevel, difficulty, description });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{theme ? "Edit Theme" : "Add Theme"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div>
            <Label>Category</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.icon} {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Grade Level</Label>
              <Select value={gradeLevel} onValueChange={setGradeLevel}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="9">Grade 9</SelectItem>
                  <SelectItem value="10">Grade 10</SelectItem>
                  <SelectItem value="11">Grade 11</SelectItem>
                  <SelectItem value="12">Grade 12</SelectItem>
                  <SelectItem value="all">All Levels</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Difficulty</Label>
              <Select value={difficulty} onValueChange={setDifficulty}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="easy">Easy</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="hard">Hard</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label>Description</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? "Saving..." : "Save Theme"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// Question Dialog Component
function QuestionDialog({ 
  open, 
  onOpenChange, 
  question, 
  themeId,
  onSave, 
  isLoading 
}: { 
  open: boolean; 
  onOpenChange: (open: boolean) => void; 
  question: BattleQuestion | null;
  themeId: string;
  onSave: (data: Partial<BattleQuestion>) => void;
  isLoading: boolean;
}) {
  const [questionText, setQuestionText] = useState("");
  const [options, setOptions] = useState(["", "", "", ""]);
  const [correctAnswer, setCorrectAnswer] = useState(0);
  const [difficulty, setDifficulty] = useState("medium");
  const [explanation, setExplanation] = useState("");

  useState(() => {
    if (question) {
      setQuestionText(question.question);
      setOptions(question.options as string[]);
      setCorrectAnswer(question.correct_answer);
      setDifficulty(question.difficulty);
      setExplanation(question.explanation || "");
    } else {
      setQuestionText("");
      setOptions(["", "", "", ""]);
      setCorrectAnswer(0);
      setDifficulty("medium");
      setExplanation("");
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({ 
      theme_id: themeId,
      question: questionText, 
      options, 
      correct_answer: correctAnswer, 
      difficulty, 
      explanation 
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{question ? "Edit Question" : "Add Question"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Question</Label>
            <Textarea 
              value={questionText} 
              onChange={(e) => setQuestionText(e.target.value)} 
              required 
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label>Options (select correct answer)</Label>
            {options.map((opt, idx) => (
              <div key={idx} className="flex gap-2 items-center">
                <input
                  type="radio"
                  name="correct"
                  checked={correctAnswer === idx}
                  onChange={() => setCorrectAnswer(idx)}
                  className="w-4 h-4"
                />
                <span className="w-6 text-center font-bold">{String.fromCharCode(65 + idx)}</span>
                <Input
                  value={opt}
                  onChange={(e) => {
                    const newOpts = [...options];
                    newOpts[idx] = e.target.value;
                    setOptions(newOpts);
                  }}
                  placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                  required
                />
              </div>
            ))}
          </div>
          <div>
            <Label>Difficulty</Label>
            <Select value={difficulty} onValueChange={setDifficulty}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="easy">Easy</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="hard">Hard</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Explanation (optional)</Label>
            <Textarea 
              value={explanation} 
              onChange={(e) => setExplanation(e.target.value)} 
              placeholder="Explain why this is the correct answer"
            />
          </div>
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? "Saving..." : "Save Question"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
