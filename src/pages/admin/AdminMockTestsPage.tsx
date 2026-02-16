import { useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { FileQuestion, Users, TrendingUp, Trophy, Sparkles, Loader2, Trash2 } from "lucide-react";
import { allTests } from "@/data/mockTestQuestions";
import { useAllExamPassagesAdmin, useGenerateExamContent } from "@/hooks/useExamPassages";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface MockTestResult {
  id: string;
  user_id: string;
  test_type: string;
  section: string | null;
  score: number;
  max_score: number;
  correct_answers: number;
  total_questions: number;
  time_taken_seconds: number | null;
  created_at: string;
}

export default function AdminMockTestsPage() {
  const [genType, setGenType] = useState<string>("ielts_reading");
  const [genDifficulty, setGenDifficulty] = useState<string>("6.5");
  const [genTopic, setGenTopic] = useState("");
  const [genCount, setGenCount] = useState(1);

  const queryClient = useQueryClient();
  const { mutate: generate, isPending: isGenerating } = useGenerateExamContent();
  const { data: examPassages, isLoading: passagesLoading } = useAllExamPassagesAdmin();

  const { data: results, isLoading } = useQuery({
    queryKey: ["admin-mock-test-results"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("mock_test_results")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data as MockTestResult[];
    },
  });

  const { data: profiles } = useQuery({
    queryKey: ["admin-profiles-for-tests"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("user_id, full_name, email");
      if (error) throw error;
      return data;
    },
  });

  const getUserName = (userId: string) => {
    const profile = profiles?.find(p => p.user_id === userId);
    return profile?.full_name || profile?.email || "Unknown User";
  };

  const formatTime = (seconds: number | null) => {
    if (!seconds) return "-";
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  const handleGenerate = () => {
    generate(
      {
        exam_type: genType as any,
        difficulty: genDifficulty,
        topic: genTopic || undefined,
        count: genCount,
      },
      {
        onSuccess: (data) => {
          toast.success(`Generated ${data.generated?.length || 0} passage(s) successfully!`);
          queryClient.invalidateQueries({ queryKey: ["exam-passages-admin"] });
        },
        onError: (err) => {
          toast.error(err.message || "Generation failed");
        },
      }
    );
  };

  const handleDeletePassage = async (id: string) => {
    const { error } = await supabase.from("exam_passages").delete().eq("id", id);
    if (error) {
      toast.error("Failed to delete");
    } else {
      toast.success("Deleted");
      queryClient.invalidateQueries({ queryKey: ["exam-passages-admin"] });
    }
  };

  const handleToggleActive = async (id: string, currentActive: boolean) => {
    const { error } = await supabase.from("exam_passages").update({ is_active: !currentActive }).eq("id", id);
    if (error) {
      toast.error("Failed to update");
    } else {
      queryClient.invalidateQueries({ queryKey: ["exam-passages-admin"] });
    }
  };

  const getDifficultyOptions = () => {
    if (genType.startsWith("ielts")) {
      return [
        { value: "5.5", label: "Band 5.5" },
        { value: "6.5", label: "Band 6.5" },
        { value: "7.5", label: "Band 7.5" },
        { value: "8.5", label: "Band 8.5" },
      ];
    }
    return [
      { value: "1", label: "Level 1" },
      { value: "2", label: "Level 2" },
      { value: "3", label: "Level 3" },
      { value: "4", label: "Level 4" },
      { value: "5", label: "Level 5" },
    ];
  };

  // Stats
  const totalAttempts = results?.length || 0;
  const uniqueUsers = new Set(results?.map(r => r.user_id)).size;
  const avgScore = results?.length 
    ? Math.round(results.reduce((acc, r) => acc + (r.score / r.max_score * 100), 0) / results.length)
    : 0;

  const questionBankStats = {
    SAT: allTests.sat.sections.reduce((acc, s) => acc + s.questions.length, 0),
    TOEFL: allTests.toefl.sections.reduce((acc, s) => acc + s.questions.length, 0),
    IELTS: allTests.ielts.sections.reduce((acc, s) => acc + s.questions.length, 0),
  };
  const totalQuestions = Object.values(questionBankStats).reduce((a, b) => a + b, 0);
  const examPassageCount = examPassages?.length || 0;

  return (
    <AdminLayout title="Mock Tests Management">
      <div className="space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Attempts</CardTitle>
              <FileQuestion className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent><div className="text-2xl font-bold">{totalAttempts}</div></CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Users</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent><div className="text-2xl font-bold">{uniqueUsers}</div></CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Avg Score</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent><div className="text-2xl font-bold">{avgScore}%</div></CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Static Q's</CardTitle>
              <Trophy className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent><div className="text-2xl font-bold">{totalQuestions}</div></CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">AI Passages</CardTitle>
              <Sparkles className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent><div className="text-2xl font-bold">{examPassageCount}</div></CardContent>
          </Card>
        </div>

        {/* AI Content Generator */}
        <Card className="border-2 border-primary/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Exam-Grade Content Engine
            </CardTitle>
            <CardDescription>
              Generate AI-powered exam passages with quality validation. Each passage goes through a quality gate.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <label className="text-sm font-medium mb-1 block">Exam Type</label>
                <Select value={genType} onValueChange={(v) => {
                  setGenType(v);
                  setGenDifficulty(v.startsWith("ielts") ? "6.5" : "3");
                }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ielts_reading">IELTS Reading</SelectItem>
                    <SelectItem value="ielts_writing">IELTS Writing</SelectItem>
                    <SelectItem value="sat_reading">SAT Reading</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Difficulty</label>
                <Select value={genDifficulty} onValueChange={setGenDifficulty}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {getDifficultyOptions().map(o => (
                      <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Topic (optional)</label>
                <Input
                  placeholder="e.g. Climate change"
                  value={genTopic}
                  onChange={e => setGenTopic(e.target.value)}
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Count</label>
                <Select value={String(genCount)} onValueChange={v => setGenCount(Number(v))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 5].map(n => (
                      <SelectItem key={n} value={String(n)}>{n} passage(s)</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-end">
                <Button
                  onClick={handleGenerate}
                  disabled={isGenerating}
                  className="w-full"
                >
                  {isGenerating ? (
                    <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Generating...</>
                  ) : (
                    <><Sparkles className="h-4 w-4 mr-2" />Generate</>
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Generated Passages */}
        <Card>
          <CardHeader>
            <CardTitle>Generated Exam Passages</CardTitle>
            <CardDescription>{examPassageCount} passages in the database</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {passagesLoading ? (
              <div className="p-8 text-center text-muted-foreground">Loading...</div>
            ) : examPassages && examPassages.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Difficulty</TableHead>
                    <TableHead>Words</TableHead>
                    <TableHead>Topic</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {examPassages.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium max-w-[200px] truncate">{p.title}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{p.exam_type.replace("_", " ").toUpperCase()}</Badge>
                      </TableCell>
                      <TableCell>{p.difficulty_level}</TableCell>
                      <TableCell>{p.word_count}</TableCell>
                      <TableCell className="max-w-[120px] truncate">{p.topic_category}</TableCell>
                      <TableCell>
                        <Badge
                          variant={p.is_active ? "default" : "secondary"}
                          className="cursor-pointer"
                          onClick={() => handleToggleActive(p.id, p.is_active)}
                        >
                          {p.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeletePassage(p.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="p-8 text-center text-muted-foreground">
                No generated passages yet. Use the generator above to create exam content.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Results */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Test Results</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-8 text-center text-muted-foreground">Loading...</div>
            ) : results && results.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Test</TableHead>
                    <TableHead>Score</TableHead>
                    <TableHead>Correct</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {results.map((result) => (
                    <TableRow key={result.id}>
                      <TableCell className="font-medium">{getUserName(result.user_id)}</TableCell>
                      <TableCell><Badge variant="outline">{result.test_type.toUpperCase()}</Badge></TableCell>
                      <TableCell className="font-semibold">
                        {Math.round(result.score / result.max_score * 100)}%
                      </TableCell>
                      <TableCell>{result.correct_answers}/{result.total_questions}</TableCell>
                      <TableCell>{formatTime(result.time_taken_seconds)}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {format(new Date(result.created_at), "MMM d, yyyy")}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="p-8 text-center text-muted-foreground">No results yet.</div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
