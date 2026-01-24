import { AdminLayout } from "@/components/admin/AdminLayout";
import { AdminCrudTable, FieldConfig } from "@/components/admin/AdminCrudTable";
import { useAdminCrud } from "@/hooks/useAdminCrud";
import { Badge } from "@/components/ui/badge";

interface Scholarship {
  id: string;
  name: string;
  provider: string;
  description: string | null;
  amount_usd: number | null;
  amount_text: string | null;
  deadline: string | null;
  eligibility: string[];
  countries: string[];
  majors: string[];
  is_recurring: boolean;
  link: string | null;
  created_at: string;
}

const fields: FieldConfig[] = [
  { name: "name", label: "Scholarship Name", type: "text", required: true, placeholder: "Rhodes Scholarship" },
  { name: "provider", label: "Provider", type: "text", required: true, placeholder: "Rhodes Trust" },
  { name: "description", label: "Description", type: "textarea", placeholder: "Scholarship details..." },
  { name: "amount_usd", label: "Amount (USD)", type: "number", placeholder: "50000" },
  { name: "amount_text", label: "Amount Text", type: "text", placeholder: "Full tuition + stipend" },
  { name: "deadline", label: "Deadline", type: "date" },
  { name: "eligibility", label: "Eligibility (comma-separated)", type: "array", placeholder: "GPA 3.5+, Leadership experience" },
  { name: "countries", label: "Countries (comma-separated)", type: "array", placeholder: "United States, United Kingdom" },
  { name: "majors", label: "Majors (comma-separated)", type: "array", placeholder: "All majors, STEM" },
  { name: "is_recurring", label: "Recurring Annually", type: "switch" },
  { name: "link", label: "Application Link", type: "text", placeholder: "https://..." },
];

export default function AdminScholarshipsPage() {
  const { items, create, update, remove } = useAdminCrud<Scholarship>("scholarships");

  const columns = [
    { key: "name" as const, label: "Name" },
    { key: "provider" as const, label: "Provider" },
    { 
      key: "amount_usd" as const, 
      label: "Amount",
      render: (item: Scholarship) => item.amount_usd ? `$${item.amount_usd.toLocaleString()}` : item.amount_text || "-"
    },
    { key: "deadline" as const, label: "Deadline" },
    { 
      key: "is_recurring" as const, 
      label: "Type",
      render: (item: Scholarship) => (
        <Badge variant={item.is_recurring ? "default" : "secondary"}>
          {item.is_recurring ? "Recurring" : "One-time"}
        </Badge>
      )
    },
  ];

  return (
    <AdminLayout title="Scholarships Management">
      <AdminCrudTable
        title="Scholarship"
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
