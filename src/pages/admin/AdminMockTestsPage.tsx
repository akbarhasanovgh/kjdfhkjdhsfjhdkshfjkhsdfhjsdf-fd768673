import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { FileQuestion, Users, TrendingUp, Clock, Trophy } from "lucide-react";
import { allTests } from "@/data/mockTestQuestions";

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

  // Calculate stats
  const totalAttempts = results?.length || 0;
  const uniqueUsers = new Set(results?.map(r => r.user_id)).size;
  const avgScore = results?.length 
    ? Math.round(results.reduce((acc, r) => acc + (r.score / r.max_score * 100), 0) / results.length)
    : 0;
  const testTypeStats = results?.reduce((acc, r) => {
    acc[r.test_type] = (acc[r.test_type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>) || {};

  // Question bank stats
  const questionBankStats = {
    SAT: allTests.sat.sections.reduce((acc, s) => acc + s.questions.length, 0),
    TOEFL: allTests.toefl.sections.reduce((acc, s) => acc + s.questions.length, 0),
    IELTS: allTests.ielts.sections.reduce((acc, s) => acc + s.questions.length, 0),
  };
  const totalQuestions = Object.values(questionBankStats).reduce((a, b) => a + b, 0);

  return (
    <AdminLayout title="Mock Tests Management">
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Attempts</CardTitle>
              <FileQuestion className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalAttempts}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Unique Users</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{uniqueUsers}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Avg. Score</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{avgScore}%</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Question Bank</CardTitle>
              <Trophy className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalQuestions}</div>
            </CardContent>
          </Card>
        </div>

        {/* Question Bank Overview */}
        <Card>
          <CardHeader>
            <CardTitle>Question Bank Overview</CardTitle>
            <CardDescription>Current questions available in the mock test system</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4">
              {Object.entries(questionBankStats).map(([test, count]) => (
                <div key={test} className="p-4 border rounded-lg text-center">
                  <div className="text-2xl font-bold text-primary">{count}</div>
                  <div className="text-sm text-muted-foreground">{test} Questions</div>
                  <Badge variant="outline" className="mt-2">
                    {allTests[test.toLowerCase() as keyof typeof allTests]?.sections.length || 0} sections
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Test Type Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Test Attempts by Type</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4 flex-wrap">
              {Object.entries(testTypeStats).map(([type, count]) => (
                <div key={type} className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-lg px-3 py-1">
                    {type.toUpperCase()}
                  </Badge>
                  <span className="text-muted-foreground">{count} attempts</span>
                </div>
              ))}
              {Object.keys(testTypeStats).length === 0 && (
                <p className="text-muted-foreground">No test attempts yet</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Recent Results Table */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Test Results</CardTitle>
            <CardDescription>Last 100 test attempts</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-pulse text-muted-foreground">Loading...</div>
              </div>
            ) : results && results.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Test</TableHead>
                    <TableHead>Section</TableHead>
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
                      <TableCell>
                        <Badge variant="outline">{result.test_type.toUpperCase()}</Badge>
                      </TableCell>
                      <TableCell>{result.section || "Full Test"}</TableCell>
                      <TableCell>
                        <span className={`font-semibold ${
                          (result.score / result.max_score) >= 0.8 ? "text-green-600" :
                          (result.score / result.max_score) >= 0.6 ? "text-yellow-600" :
                          "text-red-600"
                        }`}>
                          {Math.round(result.score / result.max_score * 100)}%
                        </span>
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
              <div className="text-center py-12 text-muted-foreground">
                No test results yet. Users need to complete mock tests first.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
