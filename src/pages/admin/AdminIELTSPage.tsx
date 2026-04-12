import { useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { useAllIELTSTests, useGenerateIELTSTest } from "@/hooks/useIELTSTests";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowsClockwise, BookOpen, CheckCircle, FloppyDisk, Headphones, List, Microphone, PenNib, PencilSimple, Plus, Sparkle, SpinnerGap, Trash, X, XCircle } from "@phosphor-icons/react";

const sectionIcons: Record<string, React.ElementType> = {
  reading: BookOpen,
  listening: Headphones,
  writing: PenNib,
  speaking: Microphone,
};

const sectionLabels: Record<string, string> = {
  reading: "Reading",
  listening: "Listening",
  writing: "Writing",
  speaking: "Speaking",
};

export default function AdminIELTSPage() {
  const { data: allTests, isLoading: loadingAll, refetch } = useAllIELTSTests();
  const generateTest = useGenerateIELTSTest();
  const queryClient = useQueryClient();
  const [generatingSection, setGeneratingSection] = useState<string | null>(null);
  const [generationLog, setGenerationLog] = useState<string[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");

  const handleGenerate = async (section: string) => {
    setGeneratingSection(section);
    setGenerationLog([
      `🚀 ${section === "full" ? "To'liq test" : sectionLabels[section] || section} generatsiya boshlanmoqda...`,
      `📡 Model: Gemini 2.5 Pro`,
      `📝 Tur: Academic | Qiyinlik: Medium`,
    ]);

    if (section === "full") {
      setGenerationLog((prev) => [
        ...prev,
        "📖 Reading (3 passage, 39 savol)...",
        "🎧 Listening (4 section, 40 savol)...",
        "✍️ Writing (Task 1 + Task 2)...",
        "🎤 Speaking (Part 1-3)...",
      ]);
    } else {
      const details: Record<string, string> = {
        reading: "📖 3 ta passage (700-900 so'z), 39 savol (T/F/NG, MCQ, Matching...)",
        listening: "🎧 4 ta section, 40 savol, transkript bilan",
        writing: "✍️ Task 1 (grafik/jadval) + Task 2 (essay), sample answer bilan",
        speaking: "🎤 Part 1 (tanishuv), Part 2 (cue card), Part 3 (muhokama)",
      };
      setGenerationLog((prev) => [...prev, details[section] || ""]);
    }

    try {
      await generateTest.mutateAsync({ section, test_type: "academic", difficulty: "medium" });
      setGenerationLog((prev) => [...prev, "✅ Muvaffaqiyatli yaratildi!"]);
      refetch();
    } catch (e: any) {
      setGenerationLog((prev) => [...prev, `❌ Xatolik: ${e.message}`]);
    } finally {
      setGeneratingSection(null);
    }
  };

  const handleDelete = async (testId: string) => {
    if (!confirm("Bu testni butunlay o'chirmoqchimisiz? Bu qaytarib bo'lmaydi.")) return;
    setDeletingId(testId);
    try {
      const sb = supabase as any;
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
      queryClient.invalidateQueries({ queryKey: ["ielts-tests"] });
      refetch();
    } catch (e: any) {
      toast.error(e.message || "O'chirishda xatolik");
    } finally {
      setDeletingId(null);
    }
  };

  const handleRename = async (testId: string) => {
    if (!editTitle.trim()) return;
    await (supabase as any)
      .from("ielts_practice_tests")
      .update({ title: editTitle.trim() })
      .eq("id", testId);
    toast.success("Nom o'zgartirildi");
    setEditingId(null);
    queryClient.invalidateQueries({ queryKey: ["ielts-tests"] });
    refetch();
  };

  const toggleStatus = async (testId: string, currentStatus: string) => {
    const newStatus = currentStatus === "ready" ? "draft" : "ready";
    await (supabase as any)
      .from("ielts_practice_tests")
      .update({ status: newStatus })
      .eq("id", testId);
    toast.success(`Status: ${newStatus}`);
    queryClient.invalidateQueries({ queryKey: ["ielts-tests"] });
    refetch();
  };

  return (
    <AdminLayout title="IELTS Practice Tests">
      <div className="space-y-6">
        {/* Generate Section */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Sparkle className="w-5 h-5" />
              AI bilan yangi test yaratish
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Gemini 2.5 Pro modeli bilan Cambridge uslubida test generatsiya qiladi.
            </p>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
              {["reading", "listening", "writing", "speaking"].map((sec) => {
                const Icon = sectionicons[sec];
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
                      <SpinnerGap className="w-5 h-5 animate-spin" />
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
                <><SpinnerGap className="w-4 h-4 animate-spin mr-2" /> Yaratilmoqda...</>
              ) : (
                <><Plus className="w-4 h-4 mr-2" /> To'liq IELTS Test (4 seksiya)</>
              )}
            </Button>

            {/* Generation Log */}
            {generationLog.length > 0 && (
              <div className="mt-4 border rounded-lg bg-secondary/30 p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold uppercase tracking-wide">Generatsiya logi</h4>
                  {!generatingSection && (
                    <Button variant="ghost" size="sm" onClick={() => setGenerationLog([])}>
                      <X className="w-3 h-3" />
                    </Button>
                  )}
                </div>
                <div className="space-y-1 font-mono text-xs">
                  {generationLog.map((log, i) => (
                    <div key={i} className="text-muted-foreground">{log}</div>
                  ))}
                  {generatingSection && (
                    <div className="flex items-center gap-2 text-primary">
                      <SpinnerGap className="w-3 h-3 animate-spin" />
                      <span>Generatsiya davom etmoqda... (30-60 soniya)</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Tests List */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-lg">Barcha testlar</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                {allTests?.length || 0} ta test
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => refetch()}>
              <ArrowsClockwise className={cn("w-4 h-4", loadingAll && "animate-spin")} />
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
                {allTests.map((test: any) => (
                  <div
                    key={test.id}
                    className="flex items-center gap-3 p-3 border rounded-lg"
                  >
                    <div className="w-10 h-10 bg-foreground text-background flex items-center justify-center font-bold rounded shrink-0">
                      {test.test_number}
                    </div>
                    <div className="flex-1 min-w-0">
                      {editingId === test.id ? (
                        <div className="flex items-center gap-2">
                          <Input
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            className="h-8 text-sm"
                            onKeyDown={(e) => e.key === "Enter" && handleRename(test.id)}
                          />
                          <Button size="sm" variant="ghost" onClick={() => handleRename(test.id)}>
                            <FloppyDisk className="w-3.5 h-3.5" />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                            <X className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      ) : (
                        <>
                          <p className="text-sm font-medium truncate">{test.title}</p>
                          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                            <Badge
                              variant={test.status === "ready" ? "default" : "secondary"}
                              className="text-[10px]"
                            >
                              {test.status === "ready" && <CheckCircle className="w-3 h-3 mr-1" />}
                              {test.status === "generating" && <SpinnerGap className="w-3 h-3 mr-1 animate-spin" />}
                              {test.status === "failed" && <XCircle className="w-3 h-3 mr-1" />}
                              {test.status}
                            </Badge>
                            {test.sections?.map((s: string) => {
                              const SIcon = sectionicons[s];
                              return (
                                <Badge key={s} variant="outline" className="text-[10px] gap-1">
                                  {SIcon && <SIcon className="w-3 h-3" />}
                                  {sectionLabels[s]}
                                </Badge>
                              );
                            })}
                            <span className="text-[10px] text-muted-foreground">
                              {test.test_type} · {test.difficulty_level}
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditingId(test.id);
                          setEditTitle(test.title);
                        }}
                        title="Nomini o'zgartirish"
                      >
                        <PencilSimple className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleStatus(test.id, test.status)}
                        title={test.status === "ready" ? "Yashirish" : "Faollashtirish"}
                      >
                        {test.status === "ready" ? (
                          <CheckCircle className="w-4 h-4 text-accent" />
                        ) : (
                          <CheckCircle className="w-4 h-4 text-muted-foreground" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(test.id)}
                        disabled={deletingId === test.id}
                        className="text-destructive hover:text-destructive"
                        title="O'chirish"
                      >
                        {deletingId === test.id ? (
                          <SpinnerGap className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash className="w-4 h-4" />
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
