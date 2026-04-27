import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { AdminCrudTable, FieldConfig } from "@/components/admin/AdminCrudTable";
import { useAdminCrud } from "@/hooks/useAdminCrud";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Loader2, Upload, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Announcement {
  id: string;
  title: string;
  message: string;
  image_url: string | null;
  link_url: string | null;
  blog_post_id: string | null;
  is_active: boolean;
  created_at: string;
}

interface BlogOption {
  value: string;
  label: string;
}

/**
 * Inline image upload that targets the `portfolio-media` public bucket
 * (the only public bucket reliably available in this project).
 */
function AnnouncementImageField({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const [uploading, setUploading] = useState(false);

  const handleFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Faqat rasm fayllarini yuklash mumkin");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Rasm hajmi 5MB dan kichik bo'lishi kerak");
      return;
    }
    setUploading(true);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `announcements/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage
        .from("portfolio-media")
        .upload(path, file, { cacheControl: "3600", upsert: false });
      if (error) throw error;
      const { data } = supabase.storage.from("portfolio-media").getPublicUrl(path);
      onChange(data.publicUrl);
      toast.success("Rasm yuklandi");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Yuklashda xatolik";
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      {value ? (
        <div className="relative inline-block">
          <img
            src={value}
            alt="preview"
            className="max-h-40 rounded-md border border-border object-cover"
          />
          <Button
            type="button"
            variant="destructive"
            size="icon"
            onClick={() => onChange("")}
            className="absolute -top-2 -right-2 h-6 w-6"
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      ) : (
        <label className="flex items-center justify-center gap-2 px-4 py-6 border-2 border-dashed border-border rounded-md cursor-pointer hover:bg-muted/30 transition-colors">
          {uploading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span className="text-sm">Yuklanmoqda...</span>
            </>
          ) : (
            <>
              <Upload className="h-4 w-4" />
              <span className="text-sm">Rasm tanlang (max 5MB)</span>
            </>
          )}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            disabled={uploading}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
              e.target.value = "";
            }}
          />
        </label>
      )}
      <Input
        type="url"
        placeholder="Yoki rasm URL kiriting"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

/**
 * Blog post picker: loads available blog posts and lets admin link an
 * announcement to one. Selecting "(hech qaysi)" clears the link.
 */
function BlogPostSelectField({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const [posts, setPosts] = useState<BlogOption[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("blog_posts")
        .select("id, title")
        .order("created_at", { ascending: false })
        .limit(200);
      if (!cancelled) {
        setPosts(
          (data ?? []).map((p) => ({ value: p.id, label: p.title }))
        );
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-1">
      <Label className="text-xs text-muted-foreground">
        Mavjud blog postga ulang (ixtiyoriy — to'ldirilsa "Batafsil o'qish" shu postga olib boradi)
      </Label>
      <select
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        disabled={loading}
        className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
      >
        <option value="">— Hech qaysi —</option>
        {posts.map((p) => (
          <option key={p.value} value={p.value}>
            {p.label}
          </option>
        ))}
      </select>
    </div>
  );
}

const fields: FieldConfig[] = [
  {
    name: "title",
    label: "Sarlavha",
    type: "text",
    required: true,
    placeholder: "E'lon sarlavhasi",
  },
  {
    name: "message",
    label: "Xabar",
    type: "textarea",
    required: true,
    placeholder: "E'lon matni (qisqa va aniq)",
  },
  {
    name: "image_url",
    label: "Rasm (ixtiyoriy)",
    type: "custom",
    customRender: (value: string, onChange) => (
      <AnnouncementImageField value={value || ""} onChange={onChange} />
    ),
  },
  {
    name: "blog_post_id",
    label: "Blog post (ixtiyoriy)",
    type: "custom",
    customRender: (value: string, onChange) => (
      <BlogPostSelectField value={value || ""} onChange={onChange} />
    ),
  },
  {
    name: "link_url",
    label: "Yoki maxsus havola (ixtiyoriy)",
    type: "text",
    placeholder: "https://... yoki /blog/xyz",
    description:
      "Agar blog post tanlanmagan bo'lsa, bu havola 'Batafsil o'qish' tugmasida ishlatiladi.",
  },
  {
    name: "is_active",
    label: "Faol",
    type: "switch",
    defaultValue: 1,
  },
];

export default function AdminAnnouncementsPage() {
  const { items, create, update, remove } =
    useAdminCrud<Announcement>("announcements" as never);

  const columns = [
    {
      key: "image_url" as const,
      label: "Rasm",
      render: (item: Announcement) =>
        item.image_url ? (
          <img
            src={item.image_url}
            alt={item.title}
            className="w-12 h-12 rounded-md object-cover border border-border"
          />
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
    },
    { key: "title" as const, label: "Sarlavha" },
    {
      key: "message" as const,
      label: "Xabar",
      render: (item: Announcement) => (
        <span className="text-xs text-muted-foreground line-clamp-2 max-w-[300px]">
          {item.message}
        </span>
      ),
    },
    {
      key: "link" as const,
      label: "Havola",
      render: (item: Announcement) => {
        if (item.blog_post_id)
          return <Badge variant="secondary">Blog post</Badge>;
        if (item.link_url) return <Badge variant="outline">Tashqi</Badge>;
        return <span className="text-xs text-muted-foreground">—</span>;
      },
    },
    {
      key: "is_active" as const,
      label: "Holat",
      render: (item: Announcement) => (
        <Badge variant={item.is_active ? "default" : "secondary"}>
          {item.is_active ? "Faol" : "Yashirin"}
        </Badge>
      ),
    },
  ];

  const sanitize = (data: Record<string, unknown>) => {
    const clean: Record<string, unknown> = { ...data };
    // Empty strings → null for nullable columns
    for (const k of ["image_url", "link_url", "blog_post_id"]) {
      if (clean[k] === "" || clean[k] === undefined) clean[k] = null;
    }
    return clean;
  };

  return (
    <AdminLayout title="E'lonlar">
      <AdminCrudTable
        title="E'lon"
        items={items.data}
        isLoading={items.isLoading}
        columns={columns}
        fields={fields}
        onCreate={(d) => create.mutate(sanitize(d) as never)}
        onUpdate={(d) => update.mutate(sanitize(d) as never)}
        onDelete={(id) => remove.mutate(id)}
        isCreating={create.isPending}
        isUpdating={update.isPending}
        isDeleting={remove.isPending}
      />
    </AdminLayout>
  );
}
