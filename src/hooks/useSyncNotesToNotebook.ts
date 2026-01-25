import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export const PODCAST_NOTES_FOLDER = "Notes from Podcasts";
export const STUDY_HUB_NOTES_FOLDER = "Notes from Study Hub";

interface SyncNoteParams {
  type: "podcast" | "course";
  sourceName: string; // e.g., "Paul Rosolie Podcast" or "SAT Math Course"
  content: string;
}

export function useSyncNoteToNotebook() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ type, sourceName, content }: SyncNoteParams) => {
      if (!user) throw new Error("Not authenticated");

      const folder = type === "podcast" ? PODCAST_NOTES_FOLDER : STUDY_HUB_NOTES_FOLDER;
      const title = `Notes: ${sourceName}`;
      
      // Format the content with source info at the top
      const formattedContent = `<p><strong>Source:</strong> ${sourceName}</p><p><strong>Saved:</strong> ${new Date().toLocaleDateString()}</p><hr/><p>${content}</p>`;

      // Check if a note with this title already exists in the folder
      const { data: existingNote, error: fetchError } = await supabase
        .from("notebooks")
        .select("id, content")
        .eq("user_id", user.id)
        .eq("folder", folder)
        .eq("title", title)
        .maybeSingle();

      if (fetchError) throw fetchError;

      if (existingNote) {
        // Append to existing note
        const newContent = existingNote.content 
          ? `${existingNote.content}<hr/><p><strong>Added:</strong> ${new Date().toLocaleDateString()}</p><p>${content}</p>`
          : formattedContent;

        const { error: updateError } = await supabase
          .from("notebooks")
          .update({ content: newContent, updated_at: new Date().toISOString() })
          .eq("id", existingNote.id);

        if (updateError) throw updateError;
        return { id: existingNote.id, isNew: false };
      } else {
        // Create new note in the folder
        const { data: notebook, error: insertError } = await supabase
          .from("notebooks")
          .insert({
            user_id: user.id,
            title,
            content: formattedContent,
            folder,
          })
          .select()
          .single();

        if (insertError) throw insertError;
        return { id: notebook.id, isNew: true };
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notebooks"] });
    },
  });
}
