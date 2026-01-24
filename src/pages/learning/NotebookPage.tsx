import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useNotebooks, useNotebook, useCreateNotebook, useUpdateNotebook, useDeleteNotebook } from "@/hooks/useNotebooks";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { motion } from "framer-motion";
import { Plus, FileText, Pin, Trash2, Save, ArrowLeft, Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { format } from "date-fns";

export default function NotebookPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const { data: notebooks, isLoading: loadingList } = useNotebooks();
  const { data: currentNotebook, isLoading: loadingNote } = useNotebook(id || "");
  const { mutate: createNotebook, isPending: creating } = useCreateNotebook();
  const { mutate: updateNotebook, isPending: updating } = useUpdateNotebook();
  const { mutate: deleteNotebook } = useDeleteNotebook();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    if (currentNotebook) {
      setTitle(currentNotebook.title);
      setContent(currentNotebook.content || "");
      setHasChanges(false);
    }
  }, [currentNotebook]);

  const handleCreate = () => {
    createNotebook(
      { title: "Untitled Note" },
      {
        onSuccess: (notebook) => {
          navigate(`/learning/notebook/${notebook.id}`);
          toast.success("Note created");
        },
      }
    );
  };

  const handleSave = () => {
    if (!id) return;
    updateNotebook(
      { id, title, content },
      {
        onSuccess: () => {
          setHasChanges(false);
          toast.success("Saved");
        },
      }
    );
  };

  const handleDelete = (noteId: string) => {
    if (!confirm("Delete this note?")) return;
    deleteNotebook(noteId, {
      onSuccess: () => {
        if (noteId === id) {
          navigate("/learning/notebook");
        }
        toast.success("Note deleted");
      },
    });
  };

  const handlePin = (noteId: string, isPinned: boolean) => {
    updateNotebook({ id: noteId, is_pinned: !isPinned });
  };

  if (!user) {
    return (
      <SidebarLayout>
        <div className="p-6 text-center py-20">
          <h2 className="text-xl font-semibold mb-2">Sign in to use Notebook</h2>
          <p className="text-muted-foreground">Save notes and study materials</p>
        </div>
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout>
      <div className="flex h-[calc(100vh-3.5rem)]">
        {/* Sidebar */}
        <div className="w-64 border-r border-border p-4 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">Notes</h2>
            <Button size="icon" variant="ghost" onClick={handleCreate} disabled={creating}>
              {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-1">
            {loadingList ? (
              <div className="text-center py-4 text-muted-foreground">Loading...</div>
            ) : notebooks?.length === 0 ? (
              <div className="text-center py-4 text-muted-foreground text-sm">
                No notes yet. Create one!
              </div>
            ) : (
              notebooks?.map((note) => (
                <motion.div
                  key={note.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  <div
                    className={`p-2 rounded-lg cursor-pointer group flex items-start gap-2 ${
                      note.id === id ? "bg-muted" : "hover:bg-muted/50"
                    }`}
                    onClick={() => navigate(`/learning/notebook/${note.id}`)}
                  >
                    {note.is_pinned && <Pin className="h-3 w-3 text-primary shrink-0 mt-1" />}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{note.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(note.updated_at), "MMM d, yyyy")}
                      </p>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>

        {/* Editor */}
        <div className="flex-1 flex flex-col">
          {id && currentNotebook ? (
            <>
              <div className="border-b border-border p-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => navigate("/learning/notebook")}
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </Button>
                  <Input
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      setHasChanges(true);
                    }}
                    className="text-lg font-semibold border-none shadow-none focus-visible:ring-0 px-0"
                    placeholder="Note title..."
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handlePin(currentNotebook.id, currentNotebook.is_pinned || false)}
                  >
                    <Pin className={`h-4 w-4 ${currentNotebook.is_pinned ? "text-primary fill-current" : ""}`} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(currentNotebook.id)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                  <Button onClick={handleSave} disabled={!hasChanges || updating} className="gap-2">
                    {updating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    Save
                  </Button>
                </div>
              </div>
              <Textarea
                value={content}
                onChange={(e) => {
                  setContent(e.target.value);
                  setHasChanges(true);
                }}
                placeholder="Start writing..."
                className="flex-1 resize-none border-none rounded-none focus-visible:ring-0 p-4 text-base"
              />
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-muted-foreground">
              <div className="text-center">
                <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Select a note or create a new one</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </SidebarLayout>
  );
}
