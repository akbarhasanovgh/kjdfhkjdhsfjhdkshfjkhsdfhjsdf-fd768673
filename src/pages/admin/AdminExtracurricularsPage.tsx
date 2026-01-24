import { AdminLayout } from "@/components/admin/AdminLayout";
import { AdminCrudTable, FieldConfig } from "@/components/admin/AdminCrudTable";
import { useAdminCrud } from "@/hooks/useAdminCrud";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface ExtracurricularCategory {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  created_at: string;
}

interface ExtracurricularIdea {
  id: string;
  name: string;
  description: string | null;
  category_id: string | null;
  difficulty: string | null;
  impact_level: string | null;
  time_commitment: string | null;
  resources: string[];
  created_at: string;
}

const categoryFields: FieldConfig[] = [
  { name: "name", label: "Category Name", type: "text", required: true, placeholder: "Leadership" },
  { name: "description", label: "Description", type: "textarea", placeholder: "Activities that demonstrate leadership skills" },
  { name: "icon", label: "Icon Name (Lucide)", type: "text", placeholder: "Users, Trophy, Award..." },
];

const ideaFields: FieldConfig[] = [
  { name: "name", label: "Activity Name", type: "text", required: true, placeholder: "Student Council President" },
  { name: "description", label: "Description", type: "textarea", placeholder: "Activity description..." },
  { 
    name: "difficulty", 
    label: "Difficulty", 
    type: "select",
    options: [
      { value: "beginner", label: "Beginner" },
      { value: "intermediate", label: "Intermediate" },
      { value: "advanced", label: "Advanced" },
    ]
  },
  { 
    name: "impact_level", 
    label: "Impact Level", 
    type: "select",
    options: [
      { value: "low", label: "Low" },
      { value: "medium", label: "Medium" },
      { value: "high", label: "High" },
    ]
  },
  { name: "time_commitment", label: "Time Commitment", type: "text", placeholder: "5-10 hours/week" },
  { name: "resources", label: "Resources (comma-separated)", type: "array", placeholder: "School clubs, Online courses" },
];

export default function AdminExtracurricularsPage() {
  const categories = useAdminCrud<ExtracurricularCategory>("extracurricular_categories");
  const ideas = useAdminCrud<ExtracurricularIdea>("extracurricular_ideas");

  const categoryColumns = [
    { key: "name" as const, label: "Name" },
    { key: "description" as const, label: "Description" },
    { key: "icon" as const, label: "Icon" },
  ];

  const ideaColumns = [
    { key: "name" as const, label: "Name" },
    { 
      key: "difficulty" as const, 
      label: "Difficulty",
      render: (item: ExtracurricularIdea) => item.difficulty ? (
        <Badge variant="outline">{item.difficulty}</Badge>
      ) : "-"
    },
    { 
      key: "impact_level" as const, 
      label: "Impact",
      render: (item: ExtracurricularIdea) => item.impact_level ? (
        <Badge variant={item.impact_level === "high" ? "default" : "secondary"}>
          {item.impact_level}
        </Badge>
      ) : "-"
    },
    { key: "time_commitment" as const, label: "Time" },
  ];

  return (
    <AdminLayout title="Extracurriculars Management">
      <Tabs defaultValue="ideas" className="space-y-4">
        <TabsList>
          <TabsTrigger value="ideas">Activity Ideas</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
        </TabsList>

        <TabsContent value="ideas">
          <AdminCrudTable
            title="Activity"
            items={ideas.items.data}
            isLoading={ideas.items.isLoading}
            columns={ideaColumns}
            fields={ideaFields}
            onCreate={(data) => ideas.create.mutate(data)}
            onUpdate={(data) => ideas.update.mutate(data)}
            onDelete={(id) => ideas.remove.mutate(id)}
            isCreating={ideas.create.isPending}
            isUpdating={ideas.update.isPending}
            isDeleting={ideas.remove.isPending}
          />
        </TabsContent>

        <TabsContent value="categories">
          <AdminCrudTable
            title="Category"
            items={categories.items.data}
            isLoading={categories.items.isLoading}
            columns={categoryColumns}
            fields={categoryFields}
            onCreate={(data) => categories.create.mutate(data)}
            onUpdate={(data) => categories.update.mutate(data)}
            onDelete={(id) => categories.remove.mutate(id)}
            isCreating={categories.create.isPending}
            isUpdating={categories.update.isPending}
            isDeleting={categories.remove.isPending}
          />
        </TabsContent>
      </Tabs>
    </AdminLayout>
  );
}
