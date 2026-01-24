import { AdminLayout } from "@/components/admin/AdminLayout";
import { AdminCrudTable, FieldConfig } from "@/components/admin/AdminCrudTable";
import { useAdminCrud } from "@/hooks/useAdminCrud";
import { Badge } from "@/components/ui/badge";

interface University {
  id: string;
  name: string;
  country: string;
  city: string | null;
  ranking: number | null;
  acceptance_rate: number | null;
  tuition_usd: number | null;
  sat_min: number | null;
  sat_max: number | null;
  ielts_min: number | null;
  toefl_min: number | null;
  website: string | null;
  logo_url: string | null;
  popular_fields: string[];
  created_at: string;
}

const fields: FieldConfig[] = [
  { name: "name", label: "University Name", type: "text", required: true, placeholder: "Harvard University" },
  { name: "country", label: "Country", type: "text", required: true, placeholder: "United States" },
  { name: "city", label: "City", type: "text", placeholder: "Cambridge" },
  { name: "ranking", label: "World Ranking", type: "number", placeholder: "1" },
  { name: "acceptance_rate", label: "Acceptance Rate (%)", type: "number", placeholder: "5" },
  { name: "tuition_usd", label: "Tuition (USD/year)", type: "number", placeholder: "55000" },
  { name: "sat_min", label: "SAT Min", type: "number", placeholder: "1460" },
  { name: "sat_max", label: "SAT Max", type: "number", placeholder: "1580" },
  { name: "ielts_min", label: "IELTS Min", type: "number", placeholder: "7" },
  { name: "toefl_min", label: "TOEFL Min", type: "number", placeholder: "100" },
  { name: "website", label: "Website URL", type: "text", placeholder: "https://harvard.edu" },
  { name: "logo_url", label: "Logo URL", type: "text", placeholder: "https://..." },
  { name: "popular_fields", label: "Popular Fields (comma-separated)", type: "array", placeholder: "Business, Law, Medicine" },
];

export default function AdminUniversitiesPage() {
  const { items, create, update, remove } = useAdminCrud<University>("universities");

  const columns = [
    { key: "name" as const, label: "Name" },
    { key: "country" as const, label: "Country" },
    { 
      key: "ranking" as const, 
      label: "Ranking",
      render: (item: University) => item.ranking ? `#${item.ranking}` : "-"
    },
    { 
      key: "acceptance_rate" as const, 
      label: "Accept Rate",
      render: (item: University) => item.acceptance_rate ? `${item.acceptance_rate}%` : "-"
    },
    { 
      key: "tuition_usd" as const, 
      label: "Tuition",
      render: (item: University) => item.tuition_usd ? `$${item.tuition_usd.toLocaleString()}` : "-"
    },
  ];

  return (
    <AdminLayout title="Universities Management">
      <AdminCrudTable
        title="University"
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
