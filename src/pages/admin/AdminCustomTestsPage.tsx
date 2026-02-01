import { useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAdminCustomTests, useAdminTestQuestions, useBattleThemesForLinking, CustomTest, CustomTestQuestion } from "@/hooks/useCustomTests";
import { Plus, Pencil, Trash2, ChevronRight, Image, FileText, ArrowLeft, Swords } from "lucide-react";
import { format } from "date-fns";
import { ImageUpload } from "@/components/admin/ImageUpload";

function TestForm({ 
  test, 
  onSubmit, 
  onCancel 
}: { 
  test?: CustomTest; 
  onSubmit: (data: Partial<CustomTest>) => void; 
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(test?.title || "");
  const [description, setDescription] = useState(test?.description || "");
  const [category, setCategory] = useState(test?.category || "");
  const [isActive, setIsActive] = useState(test?.is_active ?? true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      title,
      description: description || null,
      category: category || null,
      is_active: isActive,
      test_type: "custom",
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="title">Test Title</Label>
        <Input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </div>
      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
        />
      </div>
      <div>
        <Label htmlFor="category">Category</Label>
        <Input
          id="category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          placeholder="e.g., SAT, TOEFL, Custom"
        />
      </div>
      <div className="flex items-center gap-2">
        <Switch id="active" checked={isActive} onCheckedChange={setIsActive} />
        <Label htmlFor="active">Active</Label>
      </div>
      <div className="flex gap-2 justify-end">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit">{test ? "Update" : "Create"} Test</Button>
      </div>
    </form>
  );
}

function QuestionForm({ 
  question,
  testId,
  orderIndex,
  onSubmit, 
  onCancel 
}: { 
  question?: CustomTestQuestion;
  testId: string;
  orderIndex: number;
  onSubmit: (data: Omit<CustomTestQuestion, "id" | "created_at">) => void; 
  onCancel: () => void;
}) {
  const [questionText, setQuestionText] = useState(question?.question || "");
  const [imageUrl, setImageUrl] = useState(question?.question_image_url || "");
  const [options, setOptions] = useState<string[]>(question?.options || ["", "", "", ""]);
  const [correctAnswer, setCorrectAnswer] = useState(question?.correct_answer || 0);
  const [explanation, setExplanation] = useState(question?.explanation || "");
  const [useInBattle, setUseInBattle] = useState(question?.use_in_battle || false);
  const [battleThemeId, setBattleThemeId] = useState(question?.battle_theme_id || "");

  const { categories, themes } = useBattleThemesForLinking();

  const handleOptionChange = (index: number, value: string) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
  };

  const addOption = () => {
    setOptions([...options, ""]);
  };

  const removeOption = (index: number) => {
    if (options.length <= 2) return;
    const newOptions = options.filter((_, i) => i !== index);
    setOptions(newOptions);
    if (correctAnswer >= newOptions.length) {
      setCorrectAnswer(newOptions.length - 1);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      test_id: testId,
      question: questionText,
      question_image_url: imageUrl || null,
      options: options.filter(o => o.trim()),
      correct_answer: correctAnswer,
      explanation: explanation || null,
      order_index: question?.order_index ?? orderIndex,
      use_in_battle: useInBattle,
      battle_theme_id: useInBattle && battleThemeId ? battleThemeId : null,
    });
  };

  // Group themes by category
  const themesByCategory = themes.data?.reduce((acc, theme) => {
    if (!acc[theme.category_id]) {
      acc[theme.category_id] = [];
    }
    acc[theme.category_id].push(theme);
    return acc;
  }, {} as Record<string, typeof themes.data>) || {};

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto">
      <div>
        <Label htmlFor="question">Question Text</Label>
        <Textarea
          id="question"
          value={questionText}
          onChange={(e) => setQuestionText(e.target.value)}
          required
          rows={3}
        />
      </div>
      <ImageUpload
        label="Question Image (optional)"
        value={imageUrl}
        onChange={setImageUrl}
        placeholder="Upload an image for the question"
      />
      <div>
        <Label>Answer Options</Label>
        <div className="space-y-2 mt-2">
          {options.map((option, index) => (
            <div key={index} className="flex gap-2 items-center">
              <input
                type="radio"
                name="correct"
                checked={correctAnswer === index}
                onChange={() => setCorrectAnswer(index)}
                className="w-4 h-4"
              />
              <Input
                value={option}
                onChange={(e) => handleOptionChange(index, e.target.value)}
                placeholder={`Option ${index + 1}`}
                className="flex-1"
              />
              {options.length > 2 && (
                <Button type="button" variant="ghost" size="icon" onClick={() => removeOption(index)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          ))}
        </div>
        <Button type="button" variant="outline" size="sm" onClick={addOption} className="mt-2">
          <Plus className="h-4 w-4 mr-1" /> Add Option
        </Button>
        <p className="text-xs text-muted-foreground mt-1">Select the correct answer using the radio button</p>
      </div>
      <div>
        <Label htmlFor="explanation">Explanation (shown after answer)</Label>
        <Textarea
          id="explanation"
          value={explanation}
          onChange={(e) => setExplanation(e.target.value)}
          rows={2}
        />
      </div>
      
      {/* Battle Integration Section */}
      <div className="border-t pt-4 mt-4">
        <div className="flex items-center gap-3 mb-3">
          <Swords className="h-5 w-5 text-orange-500" />
          <Label className="text-base font-medium">Battle Integration</Label>
        </div>
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Switch 
              id="useInBattle" 
              checked={useInBattle} 
              onCheckedChange={setUseInBattle} 
            />
            <Label htmlFor="useInBattle" className="cursor-pointer">
              Also use this question in Battles
            </Label>
          </div>
          
          {useInBattle && (
            <div className="pl-6 space-y-2">
              <Label htmlFor="battleTheme">Select Battle Theme</Label>
              <Select value={battleThemeId} onValueChange={setBattleThemeId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a battle theme..." />
                </SelectTrigger>
                <SelectContent>
                  {categories.data?.map((category) => (
                    <div key={category.id}>
                      <div className="px-2 py-1.5 text-sm font-semibold text-muted-foreground flex items-center gap-2">
                        <span>{category.icon}</span>
                        {category.name}
                      </div>
                      {themesByCategory[category.id]?.map((theme) => (
                        <SelectItem key={theme.id} value={theme.id}>
                          <span className="pl-4">{theme.name}</span>
                          <Badge variant="outline" className="ml-2 text-xs">
                            {theme.difficulty}
                          </Badge>
                        </SelectItem>
                      ))}
                    </div>
                  ))}
                </SelectContent>
              </Select>
              {useInBattle && !battleThemeId && (
                <p className="text-xs text-destructive">Please select a battle theme to sync this question</p>
              )}
            </div>
          )}
        </div>
      </div>
      
      <div className="flex gap-2 justify-end">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={useInBattle && !battleThemeId}>
          {question ? "Update" : "Add"} Question
        </Button>
      </div>
    </form>
  );
}

function TestQuestions({ test, onBack }: { test: CustomTest; onBack: () => void }) {
  const { questions, createQuestion, updateQuestion, deleteQuestion } = useAdminTestQuestions(test.id);
  const [editingQuestion, setEditingQuestion] = useState<CustomTestQuestion | null>(null);
  const [isAddingQuestion, setIsAddingQuestion] = useState(false);

  const handleAddQuestion = (data: Omit<CustomTestQuestion, "id" | "created_at">) => {
    createQuestion.mutate(data, {
      onSuccess: () => setIsAddingQuestion(false),
    });
  };

  const handleUpdateQuestion = (data: Omit<CustomTestQuestion, "id" | "created_at">) => {
    if (editingQuestion) {
      updateQuestion.mutate({ id: editingQuestion.id, ...data }, {
        onSuccess: () => setEditingQuestion(null),
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={onBack}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h2 className="text-xl font-semibold">{test.title}</h2>
            <p className="text-sm text-muted-foreground">{questions.data?.length || 0} questions</p>
          </div>
        </div>
        <Dialog open={isAddingQuestion} onOpenChange={setIsAddingQuestion}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" /> Add Question</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Add Question</DialogTitle>
            </DialogHeader>
            <QuestionForm
              testId={test.id}
              orderIndex={questions.data?.length || 0}
              onSubmit={handleAddQuestion}
              onCancel={() => setIsAddingQuestion(false)}
            />
          </DialogContent>
        </Dialog>
      </div>

      {questions.isLoading ? (
        <div className="text-center py-8 text-muted-foreground">Loading questions...</div>
      ) : questions.data && questions.data.length > 0 ? (
        <div className="space-y-4">
          {questions.data.map((q, index) => (
            <Card key={q.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant="outline">Q{index + 1}</Badge>
                      {q.question_image_url && <Image className="h-4 w-4 text-muted-foreground" />}
                      {q.use_in_battle && (
                        <Badge className="bg-orange-500/20 text-orange-700 hover:bg-orange-500/30 gap-1">
                          <Swords className="h-3 w-3" />
                          Battle
                        </Badge>
                      )}
                    </div>
                    <p className="font-medium mb-2">{q.question}</p>
                    {q.question_image_url && (
                      <img src={q.question_image_url} alt="" className="max-h-24 rounded mb-2" />
                    )}
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      {q.options.map((opt, i) => (
                        <div 
                          key={i} 
                          className={`p-2 rounded ${i === q.correct_answer ? 'bg-green-100 dark:bg-green-900/30 border border-green-500' : 'bg-muted'}`}
                        >
                          {String.fromCharCode(65 + i)}. {opt}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => setEditingQuestion(q)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => deleteQuestion.mutate(q.id)}
                      className="text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No questions yet. Add your first question.</p>
          </CardContent>
        </Card>
      )}

      <Dialog open={!!editingQuestion} onOpenChange={() => setEditingQuestion(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Question</DialogTitle>
          </DialogHeader>
          {editingQuestion && (
            <QuestionForm
              question={editingQuestion}
              testId={test.id}
              orderIndex={editingQuestion.order_index}
              onSubmit={handleUpdateQuestion}
              onCancel={() => setEditingQuestion(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function AdminCustomTestsPage() {
  const { tests, createTest, updateTest, deleteTest } = useAdminCustomTests();
  const [isCreating, setIsCreating] = useState(false);
  const [editingTest, setEditingTest] = useState<CustomTest | null>(null);
  const [selectedTest, setSelectedTest] = useState<CustomTest | null>(null);

  const handleCreate = (data: Partial<CustomTest>) => {
    createTest.mutate(data as Omit<CustomTest, "id" | "created_at" | "updated_at">, {
      onSuccess: () => setIsCreating(false),
    });
  };

  const handleUpdate = (data: Partial<CustomTest>) => {
    if (editingTest) {
      updateTest.mutate({ id: editingTest.id, ...data }, {
        onSuccess: () => setEditingTest(null),
      });
    }
  };

  if (selectedTest) {
    return (
      <AdminLayout title="Manage Questions">
        <TestQuestions test={selectedTest} onBack={() => setSelectedTest(null)} />
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Custom Tests Management">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-muted-foreground">Create and manage custom tests with text or image questions</p>
          </div>
          <Dialog open={isCreating} onOpenChange={setIsCreating}>
            <DialogTrigger asChild>
              <Button><Plus className="h-4 w-4 mr-2" /> New Test</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Test</DialogTitle>
              </DialogHeader>
              <TestForm onSubmit={handleCreate} onCancel={() => setIsCreating(false)} />
            </DialogContent>
          </Dialog>
        </div>

        {tests.isLoading ? (
          <div className="text-center py-12 text-muted-foreground">Loading tests...</div>
        ) : tests.data && tests.data.length > 0 ? (
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="w-[150px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tests.data.map((test) => (
                  <TableRow key={test.id}>
                    <TableCell className="font-medium">{test.title}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{test.category || "Uncategorized"}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={test.is_active ? "default" : "secondary"}>
                        {test.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {format(new Date(test.created_at), "MMM d, yyyy")}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => setSelectedTest(test)}>
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setEditingTest(test)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => deleteTest.mutate(test.id)}
                          className="text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        ) : (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No custom tests yet. Create your first test to get started.</p>
            </CardContent>
          </Card>
        )}

        <Dialog open={!!editingTest} onOpenChange={() => setEditingTest(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Test</DialogTitle>
            </DialogHeader>
            {editingTest && (
              <TestForm test={editingTest} onSubmit={handleUpdate} onCancel={() => setEditingTest(null)} />
            )}
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}
