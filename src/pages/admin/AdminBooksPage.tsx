import { AdminLayout } from "@/components/admin/AdminLayout";
import { AdminCrudTable, FieldConfig } from "@/components/admin/AdminCrudTable";
import { useAdminCrud } from "@/hooks/useAdminCrud";
import { Badge } from "@/components/ui/badge";
import { FileUpload } from "@/components/admin/FileUpload";

interface Book {
  id: string;
  title: string;
  author: string;
  description: string | null;
  pdf_url: string;
  cover_image: string | null;
  category: string | null;
  created_at: string;
}

const getFields = (): FieldConfig[] => [
  { name: "title", label: "Book Title", type: "text", required: true, placeholder: "The College Application Guide" },
  { name: "author", label: "Author", type: "text", required: true, placeholder: "John Smith" },
  { name: "description", label: "Description", type: "textarea", placeholder: "Book description..." },
  { 
    name: "pdf_url", 
    label: "PDF File", 
    type: "custom", 
    required: true,
    customRender: (value, onChange) => (
      <FileUpload
        bucket="books"
        accept=".pdf,application/pdf"
        value={value}
        onChange={onChange}
        label=""
        placeholder="Upload PDF (max 50MB)"
      />
    )
  },
  { name: "cover_image", label: "Cover Image URL", type: "text", placeholder: "https://..." },
  { name: "category", label: "Category", type: "text", placeholder: "Self-help, Education, Business..." },
];

export default function AdminBooksPage() {
  const { items, create, update, remove } = useAdminCrud<Book>("books");
  const fields = getFields();

  const columns = [
    { key: "title" as const, label: "Title" },
    { key: "author" as const, label: "Author" },
    { 
      key: "category" as const, 
      label: "Category",
      render: (item: Book) => item.category ? (
        <Badge variant="outline">{item.category}</Badge>
      ) : "-"
    },
    { 
      key: "pdf_url" as const, 
      label: "PDF",
      render: (item: Book) => (
        <a 
          href={item.pdf_url} 
          target="_blank" 
          rel="noopener noreferrer"
          className="text-primary hover:underline text-sm"
        >
          View PDF
        </a>
      )
    },
  ];

  return (
    <AdminLayout title="Books Management">
      <AdminCrudTable
        title="Book"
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
