import { AdminLayout } from "@/components/admin/AdminLayout";
import { AdminCrudTable, FieldConfig } from "@/components/admin/AdminCrudTable";
import { useAdminCrud } from "@/hooks/useAdminCrud";
import { Badge } from "@/components/ui/badge";

interface Major {
  id: string;
  name: string;
  category: string;
  description: string | null;
  icon: string | null;
  created_at: string;
}

const fields: FieldConfig[] = [
  { name: "name", label: "Major Name", type: "text", required: true, placeholder: "Computer Science" },
  { name: "category", label: "Category", type: "text", required: true, placeholder: "Engineering & Technology" },
  { name: "description", label: "Description", type: "textarea", placeholder: "Major description..." },
  { name: "icon", label: "Icon Name (Lucide)", type: "text", placeholder: "Code, Brain, Calculator..." },
];

export default function AdminMajorsPage() {
  const { items, create, update, remove } = useAdminCrud<Major>("majors");

  const columns = [
    { key: "name" as const, label: "Name" },
    { 
      key: "category" as const, 
      label: "Category",
      render: (item: Major) => <Badge variant="outline">{item.category}</Badge>
    },
    { key: "description" as const, label: "Description" },
  ];

  return (
    <AdminLayout title="Majors Management">
      <AdminCrudTable
        title="Major"
        items={items.data}
        isLoading={items.isLoading}
        columns={columns}
        fields={fields}
        onCreate={(data) => create.mutate(data)}
        onUpdate={(data) => update.mutate(data)}
        onDelete={(id) => remove.mutate(id)}
        isCreating={create.isPending}
        isUpdating={update.isPending}
        isDeleting={remove.isPending}
      />
    </AdminLayout>
  );
}
