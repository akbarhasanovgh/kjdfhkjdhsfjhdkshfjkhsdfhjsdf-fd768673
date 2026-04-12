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
  required_tier: "free" | "premium" | "elite";
}

const fields: FieldConfig[] = [
  { name: "title", label: "Title", type: "text", required: true, placeholder: "How to Get Into Top Universities" },
  { name: "excerpt", label: "Excerpt (shown in listings)", type: "textarea", placeholder: "Brief summary that appears on the blog listing page..." },
  { 
    name: "content", 
    label: "Full Article Content", 
    type: "richtext", 
    required: true, 
    placeholder: "Write your full blog post here. You can use markdown formatting:\n\n# Heading 1\n## Heading 2\n### Heading 3\n\n**TextBolder text** and *italic text*\n\n- Bullet point 1\n- Bullet point 2\n\n1. Numbered list\n2. Second item\n\n[Link text](https://example.com)" 
  },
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
  { 
    name: "required_tier", 
    label: "Access Tier", 
    type: "select",
    required: true,
    options: [
      { value: "free", label: "Free (Everyone)" },
      { value: "premium", label: "Premium Only" },
      { value: "elite", label: "Elite Only" },
    ]
  },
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
    { 
      key: "required_tier" as const, 
      label: "Access",
      render: (item: BlogPost) => (
        <Badge variant={
          item.required_tier === "elite" ? "destructive" : 
          item.required_tier === "premium" ? "default" : "outline"
        }>
          {item.required_tier || "free"}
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
