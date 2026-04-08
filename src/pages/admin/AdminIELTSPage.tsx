import { useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { useIELTSTests, useGenerateIELTSTest } from "@/hooks/useIELTSTests";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  BookOpen, Headphones, PenLine, Mic, Loader2, Plus,
  Trash2, Eye, CheckCircle, XCircle, RefreshCw
} from "lucide-react";

const sectionIcons: Record<string, React.ElementType> = {
  reading: BookOpen,
  listening: Headphones,
  writing: PenLine,
  speaking: Mic,
};

export default function AdminIELTSPage() {
  const { data: tests, isLoading, refetch } = useIELTSTests();
  const generateTest = useGenerateIELTSTest();
  const [generatingSection, setGeneratingSection] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Also fetch non-ready tests for admin
  const [allTests, setAllTests] = useState<any[]>([]);
  const [loadingAll, setLoadingAll] = useState(false);

  const fetchAllTests = async () => {
    setLoadingAll(true);
    const { data } = await (supabase as any)
      .from("ielts_practice_tests")
      .select("*")
      .order("test_number", { ascending: false });
    setAllTests(data || []);
    setLoadingAll(false);
  };

  useState(() => { fetchAllTests(); });

  const handleGenerate = async (section: string) => {
    setGeneratingSection(section);
    try {
      await generateTest.mutateAsync({ section, test_type: "academic", difficulty: "medium" });
      fetchAllTests();
    } finally {
      setGeneratingSection(null);
    }
  };

  const handleDelete = async (testId: string) => {
    if (!confirm("Bu testni o'chirmoqchimisiz?")) return;
    setDeletingId(testId);
    try {
      const sb = supabase as any;
      // Delete related data first
      const { data: passages } = await sb.from("ielts_reading_passages").select("id").eq("test_id", testId);
      if (passages?.length) {
        for (const p of passages) {
          await sb.from("ielts_reading_questions").delete().eq("passage_id", p.id);
        }
      }
      const { data: sections } = await sb.from("ielts_listening_sections").select("id").eq("test_id", testId);
      if (sections?.length) {
        for (const s of sections) {
          await sb.from("ielts_listening_questions").delete().eq("section_id", s.id);
        }
      }
      await sb.from("ielts_reading_passages").delete().eq("test_id", testId);
      await sb.from("ielts_listening_sections").delete().eq("test_id", testId);
      await sb.from("ielts_writing_tasks").delete().eq("test_id", testId);
      await sb.from("ielts_speaking_parts").delete().eq("test_id", testId);
      await sb.from("ielts_test_attempts").delete().eq("test_id", testId);
      await sb.from("ielts_practice_tests").delete().eq("id", testId);
      toast.success("Test o'chirildi");
      fetchAllTests();
      refetch();
    } catch (e: any) {
      toast.error(e.message || "O'chirishda xatolik");
    } finally {
      setDeletingId(null);
    }
  };

  const toggleStatus = async (testId: string, currentStatus: string) => {
    const newStatus = currentStatus === "ready" ? "draft" : "ready";
    await (supabase as any)
      .from("ielts_practice_tests")
      .update({ status: newStatus })
      .eq("id", testId);
    toast.success(`Status: ${newStatus}`);
    fetchAllTests();
    refetch();
  };

  return (
    <AdminLayout title="IELTS Practice Tests">
      <div className="space-y-6">
        {/* Generate Section */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">AI bilan yangi test yaratish</CardTitle>
            <p className="text-sm text-muted-foreground">
              Gemini 2.5 Pro modeli bilan Cambridge uslubida test generatsiya qiladi. 
              Yaratilgan testlar "ready" statusida bo'lganda barcha foydalanuvchilarga ko'rinadi.
            </p>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
              {["reading", "listening", "writing", "speaking"].map((sec) => {
                const Icon = sectionIcons[sec];
                const isGen = generatingSection === sec;
                return (
                  <Button
                    key={sec}
                    variant="outline"
                    onClick={() => handleGenerate(sec)}
                    disabled={!!generatingSection}
                    className="flex flex-col items-center gap-2 h-auto py-4"
                  >
                    {isGen ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Icon className="w-5 h-5" />
                    )}
                    <span className="text-xs font-bold uppercase">{sec}</span>
                  </Button>
                );
              })}
            </div>
            <Button
              onClick={() => handleGenerate("full")}
              disabled={!!generatingSection}
              className="w-full"
            >
              {generatingSection === "full" ? (
                <><Loader2 className="w-4 h-4 animate-spin mr-2" /> Yaratilmoqda...</>
              ) : (
                <><Plus className="w-4 h-4 mr-2" /> To'liq IELTS Test (4 seksiya)</>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Tests List */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">Barcha testlar</CardTitle>
            <Button variant="ghost" size="sm" onClick={fetchAllTests}>
              <RefreshCw className={cn("w-4 h-4", loadingAll && "animate-spin")} />
            </Button>
          </CardHeader>
          <CardContent>
            {loadingAll ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16" />)}
              </div>
            ) : !allTests?.length ? (
              <p className="text-sm text-muted-foreground text-center py-8">Hali testlar yo'q</p>
            ) : (
              <div className="space-y-2">
                {allTests.map((test) => (
                  <div
                    key={test.id}
                    className="flex items-center gap-3 p-3 border rounded-lg"
                  >
                    <div className="w-10 h-10 bg-foreground text-background flex items-center justify-center font-bold rounded">
                      {test.test_number}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{test.title}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <Badge
                          variant={test.status === "ready" ? "default" : "secondary"}
                          className="text-[10px]"
                        >
                          {test.status === "ready" && <CheckCircle className="w-3 h-3 mr-1" />}
                          {test.status === "generating" && <Loader2 className="w-3 h-3 mr-1 animate-spin" />}
                          {test.status === "failed" && <XCircle className="w-3 h-3 mr-1" />}
                          {test.status}
                        </Badge>
                        <span className="text-[10px] text-muted-foreground">
                          {test.test_type} · {test.difficulty_level}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleStatus(test.id, test.status)}
                        title={test.status === "ready" ? "Yashirish" : "Faollashtirish"}
                      >
                        {test.status === "ready" ? (
                          <Eye className="w-4 h-4" />
                        ) : (
                          <CheckCircle className="w-4 h-4" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(test.id)}
                        disabled={deletingId === test.id}
                        className="text-destructive hover:text-destructive"
                      >
                        {deletingId === test.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
