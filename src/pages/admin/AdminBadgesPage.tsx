import { AdminLayout } from "@/components/admin/AdminLayout";
import { AdminCrudTable, FieldConfig } from "@/components/admin/AdminCrudTable";
import { useAdminCrud } from "@/hooks/useAdminCrud";
import { Badge } from "@/components/ui/badge";
import { ImageUpload } from "@/components/admin/ImageUpload";

interface BadgeItem {
  id: string;
  name: string;
  description: string | null;
  icon: string;
  category: string;
  criteria: Record<string, any>;
  created_at: string;
}

const CRITERIA_TYPES = [
  { value: "profile_complete", label: "Profile Complete (%)" },
  { value: "has_scores", label: "Has Test Scores" },
  { value: "has_targets", label: "Has Target Countries" },
  { value: "has_field_of_study", label: "Has Field of Study" },
  { value: "target_countries_count", label: "Target Countries Count" },
  { value: "notes_count", label: "Notes Count" },
  { value: "courses_viewed", label: "Courses Viewed" },
  { value: "watch_hours", label: "Watch Hours" },
  { value: "sat_score", label: "SAT Score Min" },
  { value: "badges_earned", label: "Badges Earned Count" },
  { value: "early_adopter", label: "Early Adopter" },
  { value: "manual", label: "Manual Award Only" },
];

const fields: FieldConfig[] = [
  { name: "name", label: "Badge Name", type: "text", required: true, placeholder: "e.g. Brilliant Mind" },
  { name: "description", label: "Description (shown on hover)", type: "textarea", placeholder: "What user needs to do to earn this badge" },
  {
    name: "icon",
    label: "Icon (Emoji or Image URL)",
    type: "custom",
    required: true,
    customRender: (value: string, onChange: (v: string) => void) => (
      <div className="space-y-3">
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">Option 1: Paste an emoji</p>
          <input
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={value && !value.startsWith("http") ? value : ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder="🏆 🎯 🧠 💡 🚀 ⭐"
          />
        </div>
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">Option 2: Upload an image</p>
          <ImageUpload
            value={value && value.startsWith("http") ? value : ""}
            onChange={onChange}
            label=""
            placeholder="Badge icon image (PNG, SVG recommended)"
          />
        </div>
        {value && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            Preview:
            {value.startsWith("http") ? (
              <img src={value} alt="badge" className="w-8 h-8 rounded-full object-cover" />
            ) : (
              <span className="text-2xl">{value}</span>
            )}
          </div>
        )}
      </div>
    ),
  },
  {
    name: "category",
    label: "Category",
    type: "select",
    required: true,
    options: [
      { value: "profile", label: "Profile" },
      { value: "learning", label: "Learning" },
      { value: "achievement", label: "Achievement" },
    ],
  },
  {
    name: "criteria_type",
    label: "Criteria Type",
    type: "select",
    required: true,
    options: CRITERIA_TYPES,
  },
  {
    name: "criteria_value",
    label: "Criteria Value (if applicable)",
    type: "number",
    placeholder: "e.g. 100, 5, 1400",
  },
];

export default function AdminBadgesPage() {
  const { items, create, update, remove } = useAdminCrud<BadgeItem>("badges");

  const columns = [
    {
      key: "icon" as const,
      label: "Icon",
      render: (item: BadgeItem) =>
        item.icon.startsWith("http") ? (
          <img src={item.icon} alt={item.name} className="w-8 h-8 rounded-full object-cover" />
        ) : (
          <span className="text-2xl">{item.icon}</span>
        ),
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
      ),
    },
    {
      key: "criteria" as const,
      label: "Criteria",
      render: (item: BadgeItem) => {
        const c = item.criteria as Record<string, any>;
        return (
          <span className="text-xs text-muted-foreground">
            {c?.type || "none"}{c?.value ? ` ≥ ${c.value}` : ""}
          </span>
        );
      },
    },
  ];

  const handleCreate = (data: any) => {
    const { criteria_type, criteria_value, ...rest } = data;
    const criteria: Record<string, any> = { type: criteria_type };
    if (criteria_value !== undefined && criteria_value !== null && criteria_value !== "") {
      criteria.value = Number(criteria_value);
    }
    create.mutate({ ...rest, criteria });
  };

  const handleUpdate = (data: any) => {
    const { criteria_type, criteria_value, ...rest } = data;
    if (criteria_type) {
      const criteria: Record<string, any> = { type: criteria_type };
      if (criteria_value !== undefined && criteria_value !== null && criteria_value !== "") {
        criteria.value = Number(criteria_value);
      }
      rest.criteria = criteria;
    }
    update.mutate(rest);
  };

  // Transform items for editing to split criteria into fields
  const transformedItems = items.data?.map((item) => ({
    ...item,
    criteria_type: (item.criteria as any)?.type || "",
    criteria_value: (item.criteria as any)?.value ?? "",
  }));

  return (
    <AdminLayout title="Badges Management">
      <AdminCrudTable
        title="Badge"
        items={transformedItems}
        isLoading={items.isLoading}
        columns={columns}
        fields={fields}
        onCreate={handleCreate}
        onUpdate={handleUpdate}
        onDelete={(id) => remove.mutate(id)}
        isCreating={create.isPending}
        isUpdating={update.isPending}
        isDeleting={remove.isPending}
      />
    </AdminLayout>
  );
}
