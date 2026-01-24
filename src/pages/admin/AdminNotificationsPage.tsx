import { AdminLayout } from "@/components/admin/AdminLayout";
import { AdminCrudTable, FieldConfig } from "@/components/admin/AdminCrudTable";
import { useAdminNotifications, Notification } from "@/hooks/useAdminCrud";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

const fields: FieldConfig[] = [
  { name: "title", label: "Title", type: "text", required: true, placeholder: "Deadline Reminder" },
  { name: "message", label: "Message", type: "textarea", required: true, placeholder: "Notification message content..." },
  { 
    name: "template_type", 
    label: "Type", 
    type: "select",
    required: true,
    options: [
      { value: "reminder", label: "Reminder" },
      { value: "announcement", label: "Announcement" },
      { value: "deadline", label: "Deadline" },
      { value: "welcome", label: "Welcome" },
      { value: "custom", label: "Custom" },
    ]
  },
  { 
    name: "target_audience", 
    label: "Target Audience", 
    type: "select",
    required: true,
    options: [
      { value: "all", label: "All Users" },
      { value: "users", label: "Regular Users Only" },
      { value: "admins", label: "Admins Only" },
    ]
  },
  { name: "is_active", label: "Active", type: "switch" },
];

const typeColors: Record<string, string> = {
  reminder: "bg-blue-500/10 text-blue-600",
  announcement: "bg-purple-500/10 text-purple-600",
  deadline: "bg-red-500/10 text-red-600",
  welcome: "bg-green-500/10 text-green-600",
  custom: "bg-gray-500/10 text-gray-600",
};

export default function AdminNotificationsPage() {
  const { items, create, update, remove } = useAdminNotifications();

  const columns = [
    { key: "title" as const, label: "Title" },
    { 
      key: "template_type" as const, 
      label: "Type",
      render: (item: Notification) => (
        <Badge className={typeColors[item.template_type] || ""}>
          {item.template_type}
        </Badge>
      )
    },
    { key: "target_audience" as const, label: "Audience" },
    { 
      key: "is_active" as const, 
      label: "Status",
      render: (item: Notification) => (
        <Badge variant={item.is_active ? "default" : "secondary"}>
          {item.is_active ? "Active" : "Inactive"}
        </Badge>
      )
    },
    { 
      key: "created_at" as const, 
      label: "Created",
      render: (item: Notification) => format(new Date(item.created_at), "MMM d, yyyy")
    },
  ];

  return (
    <AdminLayout title="Notifications Management">
      <AdminCrudTable
        title="Notification"
        items={items.data}
        isLoading={items.isLoading}
        columns={columns}
        fields={fields}
        onCreate={(data) => create.mutate({ ...data, is_active: data.is_active ?? true })}
        onUpdate={(data) => update.mutate(data)}
        onDelete={(id) => remove.mutate(id)}
        isCreating={create.isPending}
        isUpdating={update.isPending}
        isDeleting={remove.isPending}
      />
    </AdminLayout>
  );
}
