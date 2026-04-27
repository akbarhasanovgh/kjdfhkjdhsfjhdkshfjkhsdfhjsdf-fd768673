import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Check, Trash2, Mail, Loader2, Inbox } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface FeedbackRow {
  id: string;
  user_id: string;
  user_email: string | null;
  user_name: string | null;
  message: string;
  is_read: boolean;
  created_at: string;
}

type FilterMode = "all" | "unread" | "read";

export default function AdminFeedbackPage() {
  const [items, setItems] = useState<FeedbackRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterMode>("unread");
  const [busy, setBusy] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("user_feedback")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) {
      toast.error(error.message);
    } else {
      setItems((data as FeedbackRow[]) ?? []);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = items.filter((f) =>
    filter === "all" ? true : filter === "unread" ? !f.is_read : f.is_read
  );

  const unreadCount = items.filter((f) => !f.is_read).length;

  const toggleRead = async (row: FeedbackRow) => {
    setBusy(row.id);
    const { error } = await supabase
      .from("user_feedback")
      .update({ is_read: !row.is_read })
      .eq("id", row.id);
    if (error) toast.error(error.message);
    else {
      setItems((prev) =>
        prev.map((p) => (p.id === row.id ? { ...p, is_read: !p.is_read } : p))
      );
    }
    setBusy(null);
  };

  const remove = async (row: FeedbackRow) => {
    if (!confirm("O'chirilsinmi?")) return;
    setBusy(row.id);
    const { error } = await supabase.from("user_feedback").delete().eq("id", row.id);
    if (error) toast.error(error.message);
    else {
      setItems((prev) => prev.filter((p) => p.id !== row.id));
    }
    setBusy(null);
  };

  return (
    <AdminLayout title="User Feedback">
      <div className="space-y-4">
        {/* Filter pills */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            {(["unread", "all", "read"] as FilterMode[]).map((mode) => (
              <Button
                key={mode}
                size="sm"
                variant={filter === mode ? "default" : "outline"}
                onClick={() => setFilter(mode)}
                className="rounded-full capitalize"
              >
                {mode}
                {mode === "unread" && unreadCount > 0 && (
                  <Badge variant="destructive" className="ml-2 h-5 px-1.5 text-[10px]">
                    {unreadCount}
                  </Badge>
                )}
              </Button>
            ))}
          </div>
          <div className="text-sm text-muted-foreground">
            Total: {items.length}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : filtered.length === 0 ? (
          <Card className="p-12 text-center text-muted-foreground">
            <Inbox className="h-10 w-10 mx-auto mb-3 opacity-50" />
            <p>No feedback in this view.</p>
          </Card>
        ) : (
          <ScrollArea className="h-[calc(100vh-220px)]">
            <div className="space-y-3 pr-3">
              {filtered.map((row) => (
                <Card
                  key={row.id}
                  className={`p-4 transition-colors ${
                    !row.is_read ? "border-primary/40 bg-primary/[0.02]" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-2 flex-wrap">
                        <span className="font-semibold text-sm">
                          {row.user_name || "Foydalanuvchi"}
                        </span>
                        {row.user_email && (
                          <a
                            href={`mailto:${row.user_email}`}
                            className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
                          >
                            <Mail className="h-3 w-3" />
                            {row.user_email}
                          </a>
                        )}
                        {!row.is_read && (
                          <Badge variant="default" className="h-5 text-[10px]">
                            New
                          </Badge>
                        )}
                        <span className="text-xs text-muted-foreground ml-auto">
                          {formatDistanceToNow(new Date(row.created_at), {
                            addSuffix: true,
                          })}
                        </span>
                      </div>
                      <p className="text-sm whitespace-pre-wrap break-words leading-relaxed">
                        {row.message}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1 shrink-0">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => toggleRead(row)}
                        disabled={busy === row.id}
                        title={row.is_read ? "Mark unread" : "Mark read"}
                      >
                        <Check
                          className={`h-4 w-4 ${
                            row.is_read ? "text-emerald-500" : "text-muted-foreground"
                          }`}
                        />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => remove(row)}
                        disabled={busy === row.id}
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </ScrollArea>
        )}
      </div>
    </AdminLayout>
  );
}
