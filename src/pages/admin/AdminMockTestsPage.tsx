import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { FileQuestion, Users, TrendingUp, Trophy, Sparkles, Trash2, Database, Loader2 } from "lucide-react";
import { allTests } from "@/data/mockTestQuestions";
import { useAllExamPassagesAdmin } from "@/hooks/useExamPassages";
import { useCBLookup, prefetchCBDomainToCache } from "@/hooks/useCollegeBoard";
import { toast } from "sonner";
import { useState } from "react";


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
  const queryClient = useQueryClient();
  const { data: examPassages, isLoading: passagesLoading } = useAllExamPassagesAdmin();
  const { data: cbLookup } = useCBLookup();

  // CB DB cache stats
  const { data: cbCacheStats, refetch: refetchCacheStats } = useQuery({
    queryKey: ["cb-cache-stats"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cb_cached_questions")
        .select("test, domain_cd");
      if (error) throw error;
      const total = data?.length || 0;
      const byDomain = new Map<string, number>();
      (data || []).forEach((r) => {
        const key = `${r.test}::${r.domain_cd}`;
        byDomain.set(key, (byDomain.get(key) || 0) + 1);
      });
      return { total, byDomain };
    },
  });

  // CB prefetch state
  const [prefetching, setPrefetching] = useState(false);
  const [prefetchProgress, setPrefetchProgress] = useState({
    domainIdx: 0,
    domainTotal: 0,
    domainName: "",
    qLoaded: 0,
    qTotal: 0,
    cachedSoFar: 0,
  });

  const handlePrefetchAllCB = async () => {
    if (!cbLookup?.lookupData?.domain) {
      toast.error("Lookup data not loaded yet");
      return;
    }
    const rwDomains = cbLookup.lookupData.domain["R&W"] || [];
    const mathDomains = cbLookup.lookupData.domain.Math || [];
    const all: { test: "rw" | "math"; cd: string; name: string }[] = [
      ...rwDomains.map((d) => ({ test: "rw" as const, cd: d.primaryClassCd, name: `R&W: ${d.text}` })),
      ...mathDomains.map((d) => ({ test: "math" as const, cd: d.primaryClassCd, name: `Math: ${d.text}` })),
    ];

    setPrefetching(true);
    let totalCached = 0;
    try {
      for (let i = 0; i < all.length; i++) {
        const d = all[i];
        setPrefetchProgress({
          domainIdx: i + 1,
          domainTotal: all.length,
          domainName: d.name,
          qLoaded: 0,
          qTotal: 0,
          cachedSoFar: totalCached,
        });
        try {
          const r = await prefetchCBDomainToCache(d.test, d.cd, 99, (loaded, total) => {
            setPrefetchProgress((p) => ({ ...p, qLoaded: loaded, qTotal: total }));
          });
          totalCached += r.cached || r.skipped;
          if (r.skipped > 0) {
            toast.message(`${d.name}: already cached (${r.skipped})`);
          } else {
            toast.success(`${d.name}: ${r.cached}/${r.fetched} cached`);
          }
        } catch (err) {
          console.error(`Failed for ${d.name}:`, err);
          toast.error(`${d.name} failed: ${String(err).substring(0, 80)}`);
        }
      }
      toast.success(`Done. ${totalCached} questions in cache.`);
    } finally {
      setPrefetching(false);
      refetchCacheStats();
    }
  };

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


  const handleDeletePassage = async (id: string) => {
    const { error } = await supabase.from("exam_passages").delete().eq("id", id);
    if (error) {
      toast.error("O'chirishda xatolik");
    } else {
      toast.success("O'chirildi");
      queryClient.invalidateQueries({ queryKey: ["exam-passages-admin"] });
    }
  };

  const handleToggleActive = async (id: string, currentActive: boolean) => {
    const { error } = await supabase.from("exam_passages").update({ is_active: !currentActive }).eq("id", id);
    if (error) {
      toast.error("Yangilashda xatolik");
    } else {
      queryClient.invalidateQueries({ queryKey: ["exam-passages-admin"] });
    }
  };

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

        {/* CB DB Cache */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Database className="h-5 w-5" />
                  College Board savollari keshi
                </CardTitle>
                <CardDescription>
                  Barcha SAT R&W va Math domenlari uchun savollarni bizning bazamizga yuklash. Bu API so'rovlarini kamaytiradi va sahifa yuklanishini tezlashtiradi.
                </CardDescription>
              </div>
              <Button
                onClick={handlePrefetchAllCB}
                disabled={prefetching || !cbLookup}
                size="lg"
              >
                {prefetching ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Yuklanmoqda...
                  </>
                ) : (
                  <>
                    <Database className="h-4 w-4 mr-2" />
                    Hammasini keshlash
                  </>
                )}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              <div className="rounded-lg border bg-muted/30 p-3">
                <div className="text-xs text-muted-foreground">Jami keshda</div>
                <div className="text-2xl font-bold">{cbCacheStats?.total ?? "-"}</div>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3">
                <div className="text-xs text-muted-foreground">Domenlar</div>
                <div className="text-2xl font-bold">{cbCacheStats?.byDomain?.size ?? "-"}</div>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3">
                <div className="text-xs text-muted-foreground">R&W domenlari</div>
                <div className="text-2xl font-bold">
                  {cbLookup?.lookupData?.domain?.["R&W"]?.length ?? "-"}
                </div>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3">
                <div className="text-xs text-muted-foreground">Math domenlari</div>
                <div className="text-2xl font-bold">
                  {cbLookup?.lookupData?.domain?.Math?.length ?? "-"}
                </div>
              </div>
            </div>

            {prefetching && (
              <div className="space-y-2 rounded-lg border bg-card p-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium truncate">{prefetchProgress.domainName}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {prefetchProgress.domainIdx} / {prefetchProgress.domainTotal}
                  </span>
                </div>
                <Progress
                  value={
                    prefetchProgress.qTotal > 0
                      ? (prefetchProgress.qLoaded / prefetchProgress.qTotal) * 100
                      : 0
                  }
                />
                <div className="text-xs text-muted-foreground tabular-nums">
                  {prefetchProgress.qLoaded} / {prefetchProgress.qTotal} savol
                </div>
              </div>
            )}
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
