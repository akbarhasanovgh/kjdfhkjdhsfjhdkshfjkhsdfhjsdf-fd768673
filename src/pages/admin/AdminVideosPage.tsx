import { AdminLayout } from "@/components/admin/AdminLayout";
import { AdminCrudTable, FieldConfig } from "@/components/admin/AdminCrudTable";
import { useAdminCrud, Video } from "@/hooks/useAdminCrud";
import { Badge } from "@/components/ui/badge";

const fields: FieldConfig[] = [
  { name: "title", label: "Video Title", type: "text", required: true, placeholder: "How to Write a Personal Statement" },
  { name: "description", label: "Description", type: "textarea", placeholder: "Video description..." },
  { name: "embed_url", label: "Embed URL (YouTube/Vimeo)", type: "text", required: true, placeholder: "https://youtube.com/embed/..." },
  { name: "thumbnail_url", label: "Thumbnail URL", type: "text", placeholder: "https://..." },
  { name: "category", label: "Category", type: "text", placeholder: "Admissions, Study Tips..." },
  { name: "duration", label: "Duration", type: "text", placeholder: "10:30" },
  { name: "tags", label: "Tags (comma-separated)", type: "array", placeholder: "essay, tips, admissions" },
  { name: "is_active", label: "Active", type: "switch" },
];

export default function AdminVideosPage() {
  const { items, create, update, remove } = useAdminCrud<Video>("videos");

  const columns = [
    { key: "title" as const, label: "Title" },
    { 
      key: "category" as const, 
      label: "Category",
      render: (item: Video) => item.category ? (
        <Badge variant="outline">{item.category}</Badge>
      ) : "-"
    },
    { key: "duration" as const, label: "Duration" },
    { 
      key: "is_active" as const, 
      label: "Status",
      render: (item: Video) => (
        <Badge variant={item.is_active ? "default" : "secondary"}>
          {item.is_active ? "Active" : "Inactive"}
        </Badge>
      )
    },
  ];

  return (
    <AdminLayout title="Videos Management">
      <AdminCrudTable
        title="Video"
        items={items.data}
        isLoading={items.isLoading}
        columns={columns}
        fields={fields}
        onCreate={(data) => create.mutate({ ...data, is_active: data.is_active ?? true })}
        onUpdate={(data) => update.mutate(data)}
        onDelete={(id) => remove.mutate(id)}
        isCreating={create.isPending}
        isUpdating={update.isPending}
        isDeleting={remove.isPending}
      />
    </AdminLayout>
  );
}
