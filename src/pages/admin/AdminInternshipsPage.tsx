import { AdminLayout } from "@/components/admin/AdminLayout";
import { AdminCrudTable, FieldConfig } from "@/components/admin/AdminCrudTable";
import { useAdminCrud } from "@/hooks/useAdminCrud";
import { Badge } from "@/components/ui/badge";

interface Internship {
  id: string;
  title: string;
  company: string;
  description: string | null;
  location: string | null;
  duration: string | null;
  deadline: string | null;
  is_remote: boolean;
  is_paid: boolean;
  requirements: string[];
  majors: string[];
  link: string | null;
  created_at: string;
}

const fields: FieldConfig[] = [
  { name: "title", label: "Position Title", type: "text", required: true, placeholder: "Software Engineering Intern" },
  { name: "company", label: "Company", type: "text", required: true, placeholder: "Google" },
  { name: "description", label: "Description", type: "textarea", placeholder: "Internship details..." },
  { name: "location", label: "Location", type: "text", placeholder: "Mountain View, CA" },
  { name: "duration", label: "Duration", type: "text", placeholder: "12 weeks" },
  { name: "deadline", label: "Application Deadline", type: "date" },
  { name: "is_remote", label: "Remote", type: "switch" },
  { name: "is_paid", label: "Paid", type: "switch" },
  { name: "requirements", label: "Requirements (comma-separated)", type: "array", placeholder: "Python, Data structures" },
  { name: "majors", label: "Majors (comma-separated)", type: "array", placeholder: "Computer Science, Data Science" },
  { name: "link", label: "Application Link", type: "text", placeholder: "https://..." },
];

export default function AdminInternshipsPage() {
  const { items, create, update, remove } = useAdminCrud<Internship>("internships");

  const columns = [
    { key: "title" as const, label: "Position" },
    { key: "company" as const, label: "Company" },
    { key: "location" as const, label: "Location" },
    { 
      key: "is_remote" as const, 
      label: "Type",
      render: (item: Internship) => (
        <Badge variant={item.is_remote ? "default" : "secondary"}>
          {item.is_remote ? "Remote" : "On-site"}
        </Badge>
      )
    },
    { 
      key: "is_paid" as const, 
      label: "Paid",
      render: (item: Internship) => (
        <Badge variant={item.is_paid ? "default" : "outline"}>
          {item.is_paid ? "Paid" : "Unpaid"}
        </Badge>
      )
    },
  ];

  return (
    <AdminLayout title="Internships Management">
      <AdminCrudTable
        title="Internship"
        items={items.data}
        isLoading={items.isLoading}
        columns={columns}
        fields={fields}
        onCreate={(data) => create.mutate({ ...data, is_paid: data.is_paid ?? true })}
        onUpdate={(data) => update.mutate(data)}
        onDelete={(id) => remove.mutate(id)}
        isCreating={create.isPending}
        isUpdating={update.isPending}
        isDeleting={remove.isPending}
      />
    </AdminLayout>
  );
}
