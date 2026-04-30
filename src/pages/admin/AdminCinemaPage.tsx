import { AdminLayout } from "@/components/admin/AdminLayout";
import { AdminCrudTable, FieldConfig } from "@/components/admin/AdminCrudTable";
import { useAdminCrud } from "@/hooks/useAdminCrud";
import { Badge } from "@/components/ui/badge";

interface CinemaClip {
  id: string;
  title: string;
  description: string | null;
  youtube_video_id: string;
  subtitle_text: string | null;
  category: string | null;
  thumbnail_url: string | null;
  duration: string | null;
  level: string | null;
  is_published: boolean;
  created_at: string;
}

const fields: FieldConfig[] = [
  { name: "title", label: "Sarlavha", type: "text", required: true },
  { name: "description", label: "Tavsif", type: "textarea" },
  { name: "youtube_video_id", label: "YouTube Video ID", type: "text", required: true, placeholder: "dQw4w9WgXcQ (URL emas, faqat ID)" },
  { name: "subtitle_text", label: "Subtitr / Transkript (to'liq matn)", type: "textarea", placeholder: "Filmdagi dialog matni — foydalanuvchi so'zlarni belgilab lug'atga qo'shadi" },
  { name: "category", label: "Kategoriya", type: "text", placeholder: "Drama, Comedy, Documentary..." },
  { name: "thumbnail_url", label: "Muqova rasmi URL", type: "text" },
  { name: "duration", label: "Davomiyligi", type: "text", placeholder: "5:42" },
  { name: "level", label: "Daraja", type: "select", options: [
    { value: "beginner", label: "Boshlang'ich" },
    { value: "intermediate", label: "O'rta" },
    { value: "advanced", label: "Yuqori" },
  ]},
  { name: "is_published", label: "Nashr etilgan", type: "switch" },
];

export default function AdminCinemaPage() {
  const { items, create, update, remove } = useAdminCrud<CinemaClip>("cinema_clips");

  const columns = [
    { key: "title" as const, label: "Sarlavha" },
    { key: "category" as const, label: "Kategoriya", render: (i: CinemaClip) => i.category ? <Badge variant="outline">{i.category}</Badge> : "-" },
    { key: "level" as const, label: "Daraja" },
    { key: "is_published" as const, label: "Holati", render: (i: CinemaClip) => <Badge variant={i.is_published ? "default" : "secondary"}>{i.is_published ? "Faol" : "Nofaol"}</Badge> },
  ];

  return (
    <AdminLayout title="Kino kliplari">
      <AdminCrudTable
        title="Kino"
        items={items.data}
        isLoading={items.isLoading}
        columns={columns}
        fields={fields}
        onCreate={(data) => create.mutate({ ...data, is_published: data.is_published ?? true })}
        onUpdate={(data) => update.mutate(data)}
        onDelete={(id) => remove.mutate(id)}
        isCreating={create.isPending}
        isUpdating={update.isPending}
        isDeleting={remove.isPending}
      />
    </AdminLayout>
  );
}
