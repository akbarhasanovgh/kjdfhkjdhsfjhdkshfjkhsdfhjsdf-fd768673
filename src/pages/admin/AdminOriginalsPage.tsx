import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { ImageUpload } from "@/components/admin/ImageUpload";
import { Plus, Trash2, ArrowLeft, GripVertical, Pencil, Save, X } from "lucide-react";
import { toast } from "sonner";

interface Original {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  cover_image_url: string | null;
  category: string | null;
  is_published: boolean;
  order_index: number;
}

interface Course {
  id: string;
  title: string;
  category: string;
}

interface Unit {
  id: string;
  original_id: string;
  course_id: string;
  unit_label: string | null;
  unit_title: string | null;
  order_index: number;
  course: { id: string; title: string } | null;
}

const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

export default function AdminOriginalsPage() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Original | null>(null);

  const { data: originals } = useQuery({
    queryKey: ["admin_originals"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("originals")
        .select("*")
        .order("order_index")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Original[];
    },
  });

  const createMut = useMutation({
    mutationFn: async (payload: Partial<Original>) => {
      const { data, error } = await supabase.from("originals").insert(payload as any).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin_originals"] });
      toast.success("Original yaratildi");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const updateMut = useMutation({
    mutationFn: async ({ id, ...rest }: Partial<Original> & { id: string }) => {
      const { error } = await supabase.from("originals").update(rest as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin_originals"] });
      toast.success("Yangilandi");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("originals").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin_originals"] });
      toast.success("O'chirildi");
    },
    onError: (e: any) => toast.error(e.message),
  });

  if (editing) {
    return (
      <AdminLayout title={`Original: ${editing.title}`}>
        <OriginalEditor
          original={editing}
          onClose={() => setEditing(null)}
          onUpdate={(patch) => updateMut.mutate({ id: editing.id, ...patch })}
        />
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Originals (Programs)">
      <div className="space-y-6">
        <CreateForm onCreate={(p) => createMut.mutate(p)} />

        <Card>
          <CardHeader>
            <CardTitle>Mavjud originallar ({originals?.length ?? 0})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {originals?.map((o) => (
              <div key={o.id} className="flex items-center gap-3 p-3 border rounded-lg hover:bg-muted/40 transition">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium truncate">{o.title}</p>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${o.is_published ? "bg-emerald-500/15 text-emerald-600" : "bg-muted text-muted-foreground"}`}>
                      {o.is_published ? "Published" : "Draft"}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">/{o.slug} · {o.category ?? "—"}</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => setEditing(o)}>
                  <Pencil className="h-3.5 w-3.5 mr-1" /> Boshqarish
                </Button>
                <Button size="sm" variant="ghost" onClick={() => {
                  if (confirm(`"${o.title}" o'chirilsinmi?`)) deleteMut.mutate(o.id);
                }}>
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                </Button>
              </div>
            ))}
            {!originals?.length && (
              <p className="text-sm text-muted-foreground text-center py-6">Hali originallar yo'q</p>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}

function CreateForm({ onCreate }: { onCreate: (p: Partial<Original>) => void }) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [coverUrl, setCoverUrl] = useState("");

  const submit = () => {
    if (!title.trim()) {
      toast.error("Sarlavha kerak");
      return;
    }
    onCreate({
      title: title.trim(),
      slug: slugify(title) || `original-${Date.now()}`,
      description: description.trim() || null,
      cover_image_url: coverUrl.trim() || null,
      category: category.trim() || null,
      is_published: false,
    });
    setTitle(""); setCategory(""); setDescription(""); setCoverUrl("");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Yangi original yaratish</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <Label>Sarlavha</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="AP World History" />
          </div>
          <div>
            <Label>Kategoriya</Label>
            <Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="AP Prep" />
          </div>
        </div>
        <div>
          <Label>Tavsif (ixtiyoriy)</Label>
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
        </div>
        <div>
          <Label>Cover URL (ixtiyoriy)</Label>
          <Input value={coverUrl} onChange={(e) => setCoverUrl(e.target.value)} placeholder="https://..." />
        </div>
        <Button onClick={submit}><Plus className="h-4 w-4 mr-1" /> Yaratish</Button>
      </CardContent>
    </Card>
  );
}

function OriginalEditor({
  original,
  onClose,
  onUpdate,
}: {
  original: Original;
  onClose: () => void;
  onUpdate: (patch: Partial<Original>) => void;
}) {
  const qc = useQueryClient();
  const [title, setTitle] = useState(original.title);
  const [slug, setSlug] = useState(original.slug);
  const [category, setCategory] = useState(original.category ?? "");
  const [description, setDescription] = useState(original.description ?? "");
  const [coverUrl, setCoverUrl] = useState(original.cover_image_url ?? "");
  const [isPublished, setIsPublished] = useState(original.is_published);

  // Add unit form
  const [pickedCourseId, setPickedCourseId] = useState<string>("");
  const [unitLabel, setUnitLabel] = useState("");
  const [unitTitle, setUnitTitle] = useState("");

  const { data: units } = useQuery({
    queryKey: ["original_units_admin", original.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("originals_courses")
        .select("id,original_id,course_id,unit_label,unit_title,order_index,course:learning_courses(id,title)")
        .eq("original_id", original.id)
        .order("order_index");
      if (error) throw error;
      return data as unknown as Unit[];
    },
  });

  const { data: courses } = useQuery({
    queryKey: ["all_learning_courses"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("learning_courses")
        .select("id,title,category")
        .order("title");
      if (error) throw error;
      return data as Course[];
    },
  });

  const addUnit = useMutation({
    mutationFn: async () => {
      if (!pickedCourseId) throw new Error("Kursni tanlang");
      const nextIdx = (units?.length ?? 0);
      const { error } = await supabase.from("originals_courses").insert({
        original_id: original.id,
        course_id: pickedCourseId,
        unit_label: unitLabel.trim() || `Unit ${nextIdx + 1}`,
        unit_title: unitTitle.trim() || null,
        order_index: nextIdx,
      } as any);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["original_units_admin", original.id] });
      setPickedCourseId(""); setUnitLabel(""); setUnitTitle("");
      toast.success("Unit qo'shildi");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const removeUnit = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("originals_courses").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["original_units_admin", original.id] });
      toast.success("O'chirildi");
    },
  });

  const moveUnit = useMutation({
    mutationFn: async ({ id, dir }: { id: string; dir: -1 | 1 }) => {
      if (!units) return;
      const i = units.findIndex((u) => u.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= units.length) return;
      const a = units[i], b = units[j];
      await supabase.from("originals_courses").update({ order_index: b.order_index }).eq("id", a.id);
      await supabase.from("originals_courses").update({ order_index: a.order_index }).eq("id", b.id);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["original_units_admin", original.id] }),
  });

  const usedCourseIds = new Set(units?.map((u) => u.course_id) ?? []);
  const availableCourses = courses?.filter((c) => !usedCourseIds.has(c.id)) ?? [];

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" onClick={onClose}>
        <ArrowLeft className="h-4 w-4 mr-1" /> Originallar ro'yxati
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>Sozlamalar</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div><Label>Sarlavha</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} /></div>
            <div><Label>Slug</Label><Input value={slug} onChange={(e) => setSlug(slugify(e.target.value))} /></div>
            <div><Label>Kategoriya</Label><Input value={category} onChange={(e) => setCategory(e.target.value)} /></div>
          </div>
          <ImageUpload label="Kurs muqovasi (Cover)" value={coverUrl} onChange={setCoverUrl} placeholder="16:9 nisbat tavsiya etiladi" />
          <div><Label>Tavsif</Label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} /></div>
          <div className="flex items-center gap-3">
            <Switch checked={isPublished} onCheckedChange={setIsPublished} />
            <Label>Nashr qilingan</Label>
          </div>
          <Button onClick={() => onUpdate({
            title, slug, category: category || null, description: description || null,
            cover_image_url: coverUrl || null, is_published: isPublished,
          })}>
            <Save className="h-4 w-4 mr-1" /> Saqlash
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Dastur tarkibi (Units)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            {units?.map((u, i) => (
              <div key={u.id} className="flex items-center gap-3 p-3 border rounded-lg">
                <GripVertical className="h-4 w-4 text-muted-foreground" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                    {u.unit_label ?? `Unit ${i + 1}`}
                  </p>
                  <p className="text-sm font-medium truncate">
                    {u.unit_title ?? u.course?.title ?? "—"}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">Course: {u.course?.title}</p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => moveUnit.mutate({ id: u.id, dir: -1 })} disabled={i === 0}>↑</Button>
                <Button size="sm" variant="ghost" onClick={() => moveUnit.mutate({ id: u.id, dir: 1 })} disabled={i === (units.length - 1)}>↓</Button>
                <Button size="sm" variant="ghost" onClick={() => removeUnit.mutate(u.id)}>
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                </Button>
              </div>
            ))}
            {!units?.length && (
              <p className="text-sm text-muted-foreground text-center py-4">Units hali qo'shilmagan</p>
            )}
          </div>

          <div className="border-t pt-4 space-y-3">
            <p className="text-sm font-semibold">Yangi unit qo'shish</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-3">
                <Label>Kurs</Label>
                <Select value={pickedCourseId} onValueChange={setPickedCourseId}>
                  <SelectTrigger><SelectValue placeholder="Kurs tanlang..." /></SelectTrigger>
                  <SelectContent>
                    {availableCourses.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.title} <span className="text-muted-foreground">· {c.category}</span></SelectItem>
                    ))}
                    {availableCourses.length === 0 && (
                      <div className="px-3 py-2 text-xs text-muted-foreground">Barcha kurslar qo'shilgan</div>
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Unit label</Label>
                <Input value={unitLabel} onChange={(e) => setUnitLabel(e.target.value)} placeholder="Unit 1" />
              </div>
              <div className="md:col-span-2">
                <Label>Unit nomi (ixtiyoriy)</Label>
                <Input value={unitTitle} onChange={(e) => setUnitTitle(e.target.value)} placeholder="The Global Tapestry" />
              </div>
            </div>
            <Button onClick={() => addUnit.mutate()} disabled={!pickedCourseId}>
              <Plus className="h-4 w-4 mr-1" /> Qo'shish
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
