import { AdminLayout } from "@/components/admin/AdminLayout";
import { AdminCrudTable, FieldConfig } from "@/components/admin/AdminCrudTable";
import { useAdminCrud } from "@/hooks/useAdminCrud";
import { Badge } from "@/components/ui/badge";

interface Podcast {
  id: string;
  title: string;
  description: string | null;
  audio_url: string;
  subtitle_text: string | null;
  category: string | null;
  thumbnail_url: string | null;
  duration: string | null;
  language: string | null;
  is_published: boolean;
  created_at: string;
}

const fields: FieldConfig[] = [
  { name: "title", label: "Sarlavha", type: "text", required: true },
  { name: "description", label: "Tavsif", type: "textarea" },
  { name: "audio_url", label: "Audio URL (mp3)", type: "text", required: true, placeholder: "https://..." },
  { name: "subtitle_text", label: "Subtitr / Transkript (to'liq matn)", type: "textarea", placeholder: "Eshitilayotgan matn — foydalanuvchi so'zlarni belgilab lug'atga qo'shadi" },
  { name: "category", label: "Kategoriya", type: "text", placeholder: "Philosophy, History, Science..." },
  { name: "thumbnail_url", label: "Muqova rasmi URL", type: "text" },
  { name: "duration", label: "Davomiyligi", type: "text", placeholder: "12:30" },
  { name: "language", label: "Til", type: "select", options: [
    { value: "en", label: "English" },
    { value: "uz", label: "Uzbek" },
  ]},
  { name: "is_published", label: "Nashr etilgan", type: "switch" },
];

export default function AdminPodcastsPage() {
  const { items, create, update, remove } = useAdminCrud<Podcast>("podcasts");

  const columns = [
    { key: "title" as const, label: "Sarlavha" },
    { key: "category" as const, label: "Kategoriya", render: (i: Podcast) => i.category ? <Badge variant="outline">{i.category}</Badge> : "-" },
    { key: "duration" as const, label: "Davomiyligi" },
    { key: "is_published" as const, label: "Holati", render: (i: Podcast) => <Badge variant={i.is_published ? "default" : "secondary"}>{i.is_published ? "Faol" : "Nofaol"}</Badge> },
  ];

  return (
    <AdminLayout title="Podkastlar">
      <AdminCrudTable
        title="Podkast"
        items={items.data}
        isLoading={items.isLoading}
        columns={columns}
        fields={fields}
        onCreate={(data) => create.mutate({ ...data, is_published: data.is_published ?? true, language: data.language ?? "en" })}
        onUpdate={(data) => update.mutate(data)}
        onDelete={(id) => remove.mutate(id)}
        isCreating={create.isPending}
        isUpdating={update.isPending}
        isDeleting={remove.isPending}
      />
    </AdminLayout>
  );
}
