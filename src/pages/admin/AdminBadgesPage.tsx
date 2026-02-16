import { AdminLayout } from "@/components/admin/AdminLayout";
import { AdminCrudTable, FieldConfig } from "@/components/admin/AdminCrudTable";
import { useAdminCrud } from "@/hooks/useAdminCrud";
import { Badge } from "@/components/ui/badge";
import * as Icons from "lucide-react";
import { LucideIcon } from "lucide-react";

interface BadgeItem {
  id: string;
  name: string;
  description: string | null;
  icon: string;
  category: string;
  criteria: Record<string, any>;
  created_at: string;
}

const fields: FieldConfig[] = [
  { name: "name", label: "Badge Name", type: "text", required: true, placeholder: "First Note" },
  { name: "description", label: "Description", type: "textarea", placeholder: "Awarded when user creates their first note" },
  { name: "icon", label: "Icon Name (Lucide)", type: "text", required: true, placeholder: "Award, Trophy, Star, Medal..." },
  { 
    name: "category", 
    label: "Category", 
    type: "select",
    required: true,
    options: [
      { value: "profile", label: "Profile Completion" },
      { value: "learning", label: "Learning" },
      { value: "achievement", label: "Achievement" },
    ]
  },
];

export default function AdminBadgesPage() {
  const { items, create, update, remove } = useAdminCrud<BadgeItem>("badges");

  const getIcon = (iconName: string): LucideIcon => {
    const IconComponent = (Icons as unknown as Record<string, LucideIcon>)[iconName];
    return IconComponent || Icons.Award;
  };

  const columns = [
    { 
      key: "icon" as const, 
      label: "Icon",
      render: (item: BadgeItem) => {
        const Icon = getIcon(item.icon);
        return <Icon className="h-5 w-5" />;
      }
    },
    { key: "name" as const, label: "Name" },
    { key: "description" as const, label: "Description" },
    { 
      key: "category" as const, 
      label: "Category",
      render: (item: BadgeItem) => (
        <Badge variant={item.category === "learning" ? "default" : "secondary"}>
          {item.category}
        </Badge>
      )
    },
  ];

  return (
    <AdminLayout title="Badges Management">
      <AdminCrudTable
        title="Badge"
        items={items.data}
        isLoading={items.isLoading}
        columns={columns}
        fields={fields}
        onCreate={(data) => create.mutate({ ...data, criteria: {} })}
        onUpdate={(data) => update.mutate(data)}
        onDelete={(id) => remove.mutate(id)}
        isCreating={create.isPending}
        isUpdating={update.isPending}
        isDeleting={remove.isPending}
      />
    </AdminLayout>
  );
}
