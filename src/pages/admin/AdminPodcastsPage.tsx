import { AdminLayout } from "@/components/admin/AdminLayout";
import { AdminCrudTable, FieldConfig } from "@/components/admin/AdminCrudTable";
import { useAdminCrud } from "@/hooks/useAdminCrud";
import { Badge } from "@/components/ui/badge";
import { FileUpload } from "@/components/admin/FileUpload";

interface Podcast {
  id: string;
  title: string;
  description: string | null;
  audio_url: string;
  cover_image: string | null;
  duration: string | null;
  language: string;
  created_at: string;
}

const getFields = (): FieldConfig[] => [
  { name: "title", label: "Title", type: "text", required: true, placeholder: "Episode 1: University Life" },
  { name: "description", label: "Description", type: "textarea", placeholder: "Episode description..." },
  { 
    name: "audio_url", 
    label: "Audio File", 
    type: "custom", 
    required: true,
    customRender: (value, onChange) => (
      <FileUpload
        bucket="podcasts"
        accept=".mp3,audio/mpeg,audio/mp3"
        value={value}
        onChange={onChange}
        label=""
        placeholder="Upload MP3 (max 100MB)"
      />
    )
  },
  { name: "cover_image", label: "Cover Image URL", type: "text", placeholder: "https://..." },
  { name: "duration", label: "Duration", type: "text", placeholder: "45:30" },
  { 
    name: "language", 
    label: "Language", 
    type: "select",
    required: true,
    options: [
      { value: "english", label: "🇬🇧 English" },
      { value: "russian", label: "🇷🇺 Russian" },
      { value: "uzbek", label: "🇺🇿 Uzbek" },
      { value: "french", label: "🇫🇷 French" },
    ]
  },
];

const languageLabels: Record<string, string> = {
  english: "🇬🇧 English",
  russian: "🇷🇺 Russian",
  uzbek: "🇺🇿 Uzbek",
  french: "🇫🇷 French",
};

export default function AdminPodcastsPage() {
  const { items, create, update, remove } = useAdminCrud<Podcast>("podcasts");
  const fields = getFields();

  const columns = [
    { key: "title" as const, label: "Title" },
    { 
      key: "language" as const, 
      label: "Language",
      render: (item: Podcast) => (
        <Badge variant="outline">{languageLabels[item.language] || item.language}</Badge>
      )
    },
    { key: "duration" as const, label: "Duration" },
    { 
      key: "audio_url" as const, 
      label: "Audio",
      render: (item: Podcast) => (
        <a 
          href={item.audio_url} 
          target="_blank" 
          rel="noopener noreferrer"
          className="text-primary hover:underline text-sm"
        >
          Listen
        </a>
      )
    },
  ];

  return (
    <AdminLayout title="Podcasts Management">
      <AdminCrudTable
        title="Podcast"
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
