import { AdminLayout } from "@/components/admin/AdminLayout";
import { AdminCrudTable, FieldConfig } from "@/components/admin/AdminCrudTable";
import { useAdminCrud } from "@/hooks/useAdminCrud";
import { Badge } from "@/components/ui/badge";

interface Course {
  id: string;
  title: string;
  provider: string;
  description: string | null;
  link: string | null;
  duration: string | null;
  level: string | null;
  majors: string[];
  is_free: boolean;
  rating: number | null;
  created_at: string;
}

const fields: FieldConfig[] = [
  { name: "title", label: "Course Title", type: "text", required: true, placeholder: "Introduction to Computer Science" },
  { name: "provider", label: "Provider", type: "text", required: true, placeholder: "Coursera, edX, Khan Academy..." },
  { name: "description", label: "Description", type: "textarea", placeholder: "Course description..." },
  { name: "link", label: "Course URL", type: "text", placeholder: "https://coursera.org/..." },
  { name: "duration", label: "Duration", type: "text", placeholder: "4 weeks" },
  { 
    name: "level", 
    label: "Level", 
    type: "select",
    options: [
      { value: "beginner", label: "Beginner" },
      { value: "intermediate", label: "Intermediate" },
      { value: "advanced", label: "Advanced" },
    ]
  },
  { name: "majors", label: "Related Majors (comma-separated)", type: "array", placeholder: "Computer Science, Data Science" },
  { name: "is_free", label: "Free Course", type: "switch" },
  { name: "rating", label: "Rating (0-5)", type: "number", placeholder: "4.5" },
];

export default function AdminCoursesPage() {
  const { items, create, update, remove } = useAdminCrud<Course>("courses");

  const columns = [
    { key: "title" as const, label: "Title" },
    { key: "provider" as const, label: "Provider" },
    { 
      key: "level" as const, 
      label: "Level",
      render: (item: Course) => item.level ? (
        <Badge variant="outline">{item.level}</Badge>
      ) : "-"
    },
    { key: "duration" as const, label: "Duration" },
    { 
      key: "is_free" as const, 
      label: "Price",
      render: (item: Course) => (
        <Badge variant={item.is_free ? "default" : "secondary"}>
          {item.is_free ? "Free" : "Paid"}
        </Badge>
      )
    },
  ];

  return (
    <AdminLayout title="Courses Management">
      <AdminCrudTable
        title="Course"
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
