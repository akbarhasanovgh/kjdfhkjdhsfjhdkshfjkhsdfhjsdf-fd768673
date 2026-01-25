import { AdminLayout } from "@/components/admin/AdminLayout";
import { AdminCrudTable, FieldConfig } from "@/components/admin/AdminCrudTable";
import { useAdminCrud } from "@/hooks/useAdminCrud";
import { Badge } from "@/components/ui/badge";

interface BlogPost {
  id: string;
  title: string;
  content: string;
  excerpt: string | null;
  category: string;
  tags: string[];
  cover_image: string | null;
  author: string;
  created_at: string;
}

const fields: FieldConfig[] = [
  { name: "title", label: "Title", type: "text", required: true, placeholder: "How to Get Into Top Universities" },
  { name: "excerpt", label: "Excerpt", type: "textarea", placeholder: "Brief summary shown in listings..." },
  { name: "content", label: "Content (Markdown)", type: "textarea", required: true, placeholder: "Full blog post content..." },
  { 
    name: "category", 
    label: "Category", 
    type: "select",
    required: true,
    options: [
      { value: "university", label: "University" },
      { value: "world", label: "Explore World" },
    ]
  },
  { name: "tags", label: "Tags (comma-separated)", type: "array", placeholder: "admissions, tips, ivy league" },
  { name: "cover_image", label: "Cover Image URL", type: "text", placeholder: "https://..." },
  { name: "author", label: "Author Name", type: "text", placeholder: "EduPath Team" },
];

export default function AdminBlogPage() {
  const { items, create, update, remove } = useAdminCrud<BlogPost>("blog_posts");

  const columns = [
    { key: "title" as const, label: "Title" },
    { 
      key: "category" as const, 
      label: "Category",
      render: (item: BlogPost) => (
        <Badge variant={item.category === "university" ? "default" : "secondary"}>
          {item.category}
        </Badge>
      )
    },
    { key: "author" as const, label: "Author" },
    { 
      key: "tags" as const, 
      label: "Tags",
      render: (item: BlogPost) => (
        <div className="flex gap-1 flex-wrap">
          {item.tags?.slice(0, 2).map((tag) => (
            <Badge key={tag} variant="outline" className="text-xs">{tag}</Badge>
          ))}
          {item.tags?.length > 2 && <Badge variant="outline" className="text-xs">+{item.tags.length - 2}</Badge>}
        </div>
      )
    },
  ];

  return (
    <AdminLayout title="Blog Posts Management">
      <AdminCrudTable
        title="Blog Post"
        items={items.data}
        isLoading={items.isLoading}
        columns={columns}
        fields={fields}
        onCreate={(data) => create.mutate({ ...data, author: data.author || "EduPath Team" })}
        onUpdate={(data) => update.mutate(data)}
        onDelete={(id) => remove.mutate(id)}
        isCreating={create.isPending}
        isUpdating={update.isPending}
        isDeleting={remove.isPending}
      />
    </AdminLayout>
  );
}
