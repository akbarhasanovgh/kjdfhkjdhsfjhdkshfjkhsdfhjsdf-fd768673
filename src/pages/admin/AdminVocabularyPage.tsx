// AdminVocabularyPage — manage admin-curated vocabulary "to'plamlar" and the
// words inside them. Only rows created here are eligible for AI image
// generation in the flashcard pipeline (server-verified via vocab_words.id
// → vocab_sets.is_active in the flashcard-image edge function).

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, BookOpen, FileText, Loader2 } from "lucide-react";

import { AdminLayout } from "@/components/admin/AdminLayout";
import { PreGenerateImagesButton } from "@/components/admin/PreGenerateImagesButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface VocabSet {
  id: string;
  name: string;
  description: string | null;
  category: string;
  exam_type: string;
  is_active: boolean;
  order_index: number;
  word_count: number;
  created_at: string;
}

interface VocabWord {
  id: string;
  set_id: string;
  word: string;
  definition: string;
  uzbek_translation: string | null;
  example_sentence: string | null;
  part_of_speech: string | null;
  pronunciation: string | null;
  difficulty: string;
  order_index: number;
}

const EXAM_TYPES = ["sat", "ielts", "general"] as const;
const DIFFICULTIES = ["easy", "medium", "hard"] as const;
const PARTS_OF_SPEECH = [
  "noun",
  "verb",
  "adjective",
  "adverb",
  "preposition",
  "conjunction",
  "pronoun",
  "interjection",
] as const;

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------
export default function AdminVocabularyPage() {
  const qc = useQueryClient();
  const [selectedSetId, setSelectedSetId] = useState<string | null>(null);
  const [setDialogOpen, setSetDialogOpen] = useState(false);
  const [editingSet, setEditingSet] = useState<VocabSet | null>(null);
  const [wordDialogOpen, setWordDialogOpen] = useState(false);
  const [editingWord, setEditingWord] = useState<VocabWord | null>(null);

  // --- Sets query ----------------------------------------------------------
  const setsQuery = useQuery({
    queryKey: ["admin-vocab-sets"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vocab_sets")
        .select("*")
        .order("order_index", { ascending: true })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as VocabSet[];
    },
  });

  // --- Words query (for selected set) --------------------------------------
  const wordsQuery = useQuery({
    queryKey: ["admin-vocab-words", selectedSetId],
    enabled: !!selectedSetId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vocab_words")
        .select("*")
        .eq("set_id", selectedSetId!)
        .order("order_index", { ascending: true })
        .order("word", { ascending: true });
      if (error) throw error;
      return data as VocabWord[];
    },
  });

  // --- Set mutations -------------------------------------------------------
  const upsertSet = useMutation({
    mutationFn: async (input: Partial<VocabSet> & { name: string }) => {
      if (input.id) {
        const { error } = await supabase
          .from("vocab_sets")
          .update({
            name: input.name,
            description: input.description ?? null,
            category: input.category ?? "general",
            exam_type: input.exam_type ?? "general",
            is_active: input.is_active ?? true,
            order_index: input.order_index ?? 0,
          })
          .eq("id", input.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("vocab_sets").insert({
          name: input.name,
          description: input.description ?? null,
          category: input.category ?? "general",
          exam_type: input.exam_type ?? "general",
          is_active: input.is_active ?? true,
          order_index: input.order_index ?? 0,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-vocab-sets"] });
      toast.success("To'plam saqlandi");
      setSetDialogOpen(false);
      setEditingSet(null);
    },
    onError: (e: Error) => toast.error("Xatolik: " + e.message),
  });

  const deleteSet = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("vocab_sets").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_d, id) => {
      qc.invalidateQueries({ queryKey: ["admin-vocab-sets"] });
      qc.invalidateQueries({ queryKey: ["admin-vocab-words", id] });
      if (selectedSetId === id) setSelectedSetId(null);
      toast.success("To'plam o'chirildi");
    },
    onError: (e: Error) => toast.error("Xatolik: " + e.message),
  });

  // --- Word mutations ------------------------------------------------------
  const upsertWord = useMutation({
    mutationFn: async (input: Partial<VocabWord> & { word: string; definition: string }) => {
      if (!selectedSetId) throw new Error("To'plam tanlanmagan");
      const payload = {
        set_id: selectedSetId,
        word: input.word.trim(),
        definition: input.definition.trim(),
        uzbek_translation: input.uzbek_translation?.trim() || null,
        example_sentence: input.example_sentence?.trim() || null,
        part_of_speech: input.part_of_speech || null,
        pronunciation: input.pronunciation?.trim() || null,
        difficulty: input.difficulty || "medium",
        order_index: input.order_index ?? 0,
      };
      if (input.id) {
        const { error } = await supabase
          .from("vocab_words")
          .update(payload)
          .eq("id", input.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("vocab_words").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-vocab-words", selectedSetId] });
      qc.invalidateQueries({ queryKey: ["admin-vocab-sets"] });
      toast.success("So'z saqlandi");
      setWordDialogOpen(false);
      setEditingWord(null);
    },
    onError: (e: Error) => toast.error("Xatolik: " + e.message),
  });

  const deleteWord = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("vocab_words").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-vocab-words", selectedSetId] });
      qc.invalidateQueries({ queryKey: ["admin-vocab-sets"] });
      toast.success("So'z o'chirildi");
    },
    onError: (e: Error) => toast.error("Xatolik: " + e.message),
  });

  const selectedSet = useMemo(
    () => setsQuery.data?.find((s) => s.id === selectedSetId) ?? null,
    [setsQuery.data, selectedSetId],
  );

  // ----------------------------------------------------------------------
  // Render
  // ----------------------------------------------------------------------
  return (
    <AdminLayout title="Vocabulary Management">
      <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-4 h-[calc(100vh-160px)]">
        {/* ---------------- Sets pane ---------------- */}
        <Card className="flex flex-col overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-primary" />
              <h3 className="font-semibold">To'plamlar</h3>
              <Badge variant="secondary">{setsQuery.data?.length ?? 0}</Badge>
            </div>
            <Button
              size="sm"
              onClick={() => {
                setEditingSet(null);
                setSetDialogOpen(true);
              }}
            >
              <Plus className="h-4 w-4 mr-1" />
              Yangi
            </Button>
          </div>
          <ScrollArea className="flex-1">
            <div className="p-2 space-y-1">
              {setsQuery.isLoading && (
                <div className="flex items-center justify-center py-8 text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
              )}
              {setsQuery.data?.map((set) => (
                <button
                  key={set.id}
                  onClick={() => setSelectedSetId(set.id)}
                  className={cn(
                    "w-full text-left p-3 rounded-lg transition-colors group",
                    selectedSetId === set.id
                      ? "bg-primary/10 border border-primary/30"
                      : "hover:bg-muted border border-transparent",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="font-medium truncate">{set.name}</div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <Badge variant="outline" className="text-xs uppercase">
                          {set.exam_type}
                        </Badge>
                        <Badge variant="secondary" className="text-xs">
                          {set.word_count} ta
                        </Badge>
                        {!set.is_active && (
                          <Badge variant="destructive" className="text-xs">
                            Yashirin
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingSet(set);
                          setSetDialogOpen(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-destructive"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (
                            confirm(
                              `"${set.name}" to'plamini va undagi barcha so'zlarni o'chirish?`,
                            )
                          ) {
                            deleteSet.mutate(set.id);
                          }
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </button>
              ))}
              {setsQuery.data?.length === 0 && !setsQuery.isLoading && (
                <div className="text-center py-8 text-sm text-muted-foreground">
                  Hozircha to'plam yo'q
                </div>
              )}
            </div>
          </ScrollArea>
        </Card>

        {/* ---------------- Words pane ---------------- */}
        <Card className="flex flex-col overflow-hidden">
          <div className="flex flex-col gap-3 p-4 border-b">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="h-4 w-4 text-primary shrink-0" />
                <h3 className="font-semibold truncate">
                  {selectedSet ? selectedSet.name : "So'zlar"}
                </h3>
                {selectedSet && (
                  <Badge variant="secondary">{wordsQuery.data?.length ?? 0}</Badge>
                )}
              </div>
              {selectedSet && (
                <Button
                  size="sm"
                  onClick={() => {
                    setEditingWord(null);
                    setWordDialogOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4 mr-1" />
                  So'z qo'shish
                </Button>
              )}
            </div>
            {selectedSet && (
              <PreGenerateImagesButton
                setId={selectedSet.id}
                setName={selectedSet.name}
              />
            )}
          </div>
          <ScrollArea className="flex-1">
            {!selectedSet ? (
              <div className="flex items-center justify-center h-full text-sm text-muted-foreground py-16">
                Chapdan to'plam tanlang
              </div>
            ) : wordsQuery.isLoading ? (
              <div className="flex items-center justify-center py-8 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
              </div>
            ) : (
              <div className="p-2 space-y-1">
                {wordsQuery.data?.map((w) => (
                  <div
                    key={w.id}
                    className="flex items-start justify-between gap-2 p-3 rounded-lg hover:bg-muted/50 group border border-transparent hover:border-border"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold">{w.word}</span>
                        {w.part_of_speech && (
                          <Badge variant="outline" className="text-xs italic">
                            {w.part_of_speech}
                          </Badge>
                        )}
                        {w.pronunciation && (
                          <span className="text-xs text-muted-foreground">
                            /{w.pronunciation}/
                          </span>
                        )}
                        <Badge variant="secondary" className="text-xs">
                          {w.difficulty}
                        </Badge>
                      </div>
                      <div className="text-sm text-muted-foreground mt-1 line-clamp-2">
                        {w.definition}
                      </div>
                      {w.uzbek_translation && (
                        <div className="text-sm mt-0.5">
                          <span className="text-muted-foreground">UZ: </span>
                          {w.uzbek_translation}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7"
                        onClick={() => {
                          setEditingWord(w);
                          setWordDialogOpen(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-destructive"
                        onClick={() => {
                          if (confirm(`"${w.word}" so'zini o'chirish?`)) {
                            deleteWord.mutate(w.id);
                          }
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
                {wordsQuery.data?.length === 0 && (
                  <div className="text-center py-8 text-sm text-muted-foreground">
                    Bu to'plamda hali so'z yo'q
                  </div>
                )}
              </div>
            )}
          </ScrollArea>
        </Card>
      </div>

      {/* ---------------- Set dialog ---------------- */}
      <SetDialog
        open={setDialogOpen}
        onOpenChange={setSetDialogOpen}
        initial={editingSet}
        onSubmit={(data) => upsertSet.mutate({ ...data, id: editingSet?.id })}
        submitting={upsertSet.isPending}
      />

      {/* ---------------- Word dialog ---------------- */}
      <WordDialog
        open={wordDialogOpen}
        onOpenChange={setWordDialogOpen}
        initial={editingWord}
        onSubmit={(data) => upsertWord.mutate({ ...data, id: editingWord?.id })}
        submitting={upsertWord.isPending}
      />
    </AdminLayout>
  );
}

// ---------------------------------------------------------------------------
// Set dialog
// ---------------------------------------------------------------------------
interface SetFormData {
  name: string;
  description: string | null;
  category: string;
  exam_type: string;
  is_active: boolean;
  order_index: number;
}

function SetDialog({
  open,
  onOpenChange,
  initial,
  onSubmit,
  submitting,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  initial: VocabSet | null;
  onSubmit: (data: SetFormData) => void;
  submitting: boolean;
}) {
  const [form, setForm] = useState<SetFormData>(() => ({
    name: initial?.name ?? "",
    description: initial?.description ?? "",
    category: initial?.category ?? "general",
    exam_type: initial?.exam_type ?? "general",
    is_active: initial?.is_active ?? true,
    order_index: initial?.order_index ?? 0,
  }));

  // Reset form when the dialog opens or the row being edited changes.
  useEffect(() => {
    if (!open) return;
    setForm({
      name: initial?.name ?? "",
      description: initial?.description ?? "",
      category: initial?.category ?? "general",
      exam_type: initial?.exam_type ?? "general",
      is_active: initial?.is_active ?? true,
      order_index: initial?.order_index ?? 0,
    });
  }, [open, initial]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {initial ? "To'plamni tahrirlash" : "Yangi to'plam"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div>
            <Label>Nomi *</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="SAT High-Frequency Words"
            />
          </div>
          <div>
            <Label>Tavsif</Label>
            <Textarea
              value={form.description ?? ""}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Qisqacha tavsif..."
              rows={2}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Imtihon turi</Label>
              <Select
                value={form.exam_type}
                onValueChange={(v) => setForm({ ...form, exam_type: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EXAM_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t.toUpperCase()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Kategoriya</Label>
              <Input
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="general"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 items-end">
            <div>
              <Label>Tartib raqami</Label>
              <Input
                type="number"
                value={form.order_index}
                onChange={(e) =>
                  setForm({ ...form, order_index: parseInt(e.target.value) || 0 })
                }
              />
            </div>
            <div className="flex items-center justify-between border rounded-md px-3 py-2">
              <Label className="cursor-pointer">Faol</Label>
              <Switch
                checked={form.is_active}
                onCheckedChange={(v) => setForm({ ...form, is_active: v })}
              />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Bekor qilish
          </Button>
          <Button
            onClick={() => onSubmit(form)}
            disabled={!form.name.trim() || submitting}
          >
            {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Saqlash
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------------------------------------------------------------------------
// Word dialog
// ---------------------------------------------------------------------------
interface WordFormData {
  word: string;
  definition: string;
  uzbek_translation: string | null;
  example_sentence: string | null;
  part_of_speech: string | null;
  pronunciation: string | null;
  difficulty: string;
  order_index: number;
}

function WordDialog({
  open,
  onOpenChange,
  initial,
  onSubmit,
  submitting,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  initial: VocabWord | null;
  onSubmit: (data: WordFormData) => void;
  submitting: boolean;
}) {
  const [form, setForm] = useState<WordFormData>(() => ({
    word: initial?.word ?? "",
    definition: initial?.definition ?? "",
    uzbek_translation: initial?.uzbek_translation ?? "",
    example_sentence: initial?.example_sentence ?? "",
    part_of_speech: initial?.part_of_speech ?? "",
    pronunciation: initial?.pronunciation ?? "",
    difficulty: initial?.difficulty ?? "medium",
    order_index: initial?.order_index ?? 0,
  }));

  useEffect(() => {
    if (!open) return;
    setForm({
      word: initial?.word ?? "",
      definition: initial?.definition ?? "",
      uzbek_translation: initial?.uzbek_translation ?? "",
      example_sentence: initial?.example_sentence ?? "",
      part_of_speech: initial?.part_of_speech ?? "",
      pronunciation: initial?.pronunciation ?? "",
      difficulty: initial?.difficulty ?? "medium",
      order_index: initial?.order_index ?? 0,
    });
  }, [open, initial]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {initial ? "So'zni tahrirlash" : "Yangi so'z"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div className="grid grid-cols-[1fr_140px] gap-3">
            <div>
              <Label>So'z *</Label>
              <Input
                value={form.word}
                onChange={(e) => setForm({ ...form, word: e.target.value })}
                placeholder="ephemeral"
              />
            </div>
            <div>
              <Label>Talaffuz</Label>
              <Input
                value={form.pronunciation ?? ""}
                onChange={(e) =>
                  setForm({ ...form, pronunciation: e.target.value })
                }
                placeholder="ɪˈfem(ə)rəl"
              />
            </div>
          </div>
          <div>
            <Label>Ta'rif (English) *</Label>
            <Textarea
              value={form.definition}
              onChange={(e) => setForm({ ...form, definition: e.target.value })}
              placeholder="lasting for a very short time"
              rows={2}
            />
          </div>
          <div>
            <Label>O'zbekcha tarjima</Label>
            <Input
              value={form.uzbek_translation ?? ""}
              onChange={(e) =>
                setForm({ ...form, uzbek_translation: e.target.value })
              }
              placeholder="qisqa muddatli, o'tkinchi"
            />
          </div>
          <div>
            <Label>Misol gap</Label>
            <Textarea
              value={form.example_sentence ?? ""}
              onChange={(e) =>
                setForm({ ...form, example_sentence: e.target.value })
              }
              placeholder="Fame can be ephemeral."
              rows={2}
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label>So'z turkumi</Label>
              <Select
                value={form.part_of_speech ?? ""}
                onValueChange={(v) =>
                  setForm({ ...form, part_of_speech: v || null })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="—" />
                </SelectTrigger>
                <SelectContent>
                  {PARTS_OF_SPEECH.map((p) => (
                    <SelectItem key={p} value={p}>
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Daraja</Label>
              <Select
                value={form.difficulty}
                onValueChange={(v) => setForm({ ...form, difficulty: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DIFFICULTIES.map((d) => (
                    <SelectItem key={d} value={d}>
                      {d}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Tartib</Label>
              <Input
                type="number"
                value={form.order_index}
                onChange={(e) =>
                  setForm({ ...form, order_index: parseInt(e.target.value) || 0 })
                }
              />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Bekor qilish
          </Button>
          <Button
            onClick={() => onSubmit(form)}
            disabled={!form.word.trim() || !form.definition.trim() || submitting}
          >
            {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Saqlash
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
