// StoryAudioUploader — admin-only upload control for a single story's
// ElevenLabs audio narration. Uploads to the public `story-audio` bucket
// and writes the resulting public URL onto ai_stories.audio_url.

import { useRef, useState } from "react";
import { toast } from "sonner";
import { Headphones, Loader2, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";

interface Props {
  storyId: string;
  audioUrl: string | null;
}

const MAX_BYTES = 15 * 1024 * 1024; // 15MB — generous for ElevenLabs MP3s
const ACCEPTED = ["audio/mpeg", "audio/mp3", "audio/wav", "audio/x-wav", "audio/mp4", "audio/aac", "audio/ogg"];

export function StoryAudioUploader({ storyId, audioUrl }: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();

  async function handleFile(file: File) {
    if (!ACCEPTED.includes(file.type) && !file.name.match(/\.(mp3|wav|m4a|aac|ogg)$/i)) {
      toast.error("Faqat audio fayl yuklang (mp3, wav, m4a)");
      return;
    }
    if (file.size > MAX_BYTES) {
      toast.error(`Fayl juda katta (max ${Math.round(MAX_BYTES / 1024 / 1024)}MB)`);
      return;
    }
    setBusy(true);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "mp3";
      const path = `${storyId}/${Date.now()}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from("story-audio")
        .upload(path, file, {
          cacheControl: "31536000",
          upsert: true,
          contentType: file.type || "audio/mpeg",
        });
      if (upErr) throw upErr;

      const { data: pub } = supabase.storage.from("story-audio").getPublicUrl(path);
      const publicUrl = pub.publicUrl;

      const { error: updErr } = await supabase
        .from("ai_stories")
        .update({ audio_url: publicUrl })
        .eq("id", storyId);
      if (updErr) throw updErr;

      toast.success("Audio yuklandi");
      qc.invalidateQueries({ queryKey: ["admin-ai-stories"] });
      qc.invalidateQueries({ queryKey: ["ai-stories"] });
      qc.invalidateQueries({ queryKey: ["ai-story", storyId] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Yuklashda xatolik");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function removeAudio() {
    if (!audioUrl) return;
    if (!confirm("Audio o'chirilsinmi?")) return;
    setBusy(true);
    try {
      // Extract storage path from public URL
      const marker = "/storage/v1/object/public/story-audio/";
      const idx = audioUrl.indexOf(marker);
      if (idx >= 0) {
        const path = audioUrl.substring(idx + marker.length);
        await supabase.storage.from("story-audio").remove([path]);
      }
      const { error } = await supabase
        .from("ai_stories")
        .update({ audio_url: null })
        .eq("id", storyId);
      if (error) throw error;
      toast.success("Audio o'chirildi");
      qc.invalidateQueries({ queryKey: ["admin-ai-stories"] });
      qc.invalidateQueries({ queryKey: ["ai-stories"] });
      qc.invalidateQueries({ queryKey: ["ai-story", storyId] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "O'chirishda xatolik");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-1">
      <input
        ref={inputRef}
        type="file"
        accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleFile(f);
        }}
      />
      <Button
        type="button"
        size="sm"
        variant={audioUrl ? "secondary" : "ghost"}
        className="rounded-full h-8 px-2.5"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        title={audioUrl ? "Audio yangilash" : "Audio yuklash"}
      >
        {busy ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : audioUrl ? (
          <Headphones className="h-3.5 w-3.5 text-primary" />
        ) : (
          <Upload className="h-3.5 w-3.5" />
        )}
        <span className="ml-1 text-[11px] font-medium">
          {audioUrl ? "Audio" : "Audio yuklash"}
        </span>
      </Button>
      {audioUrl && (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-8 w-8 p-0"
          onClick={removeAudio}
          disabled={busy}
          title="Audioni o'chirish"
        >
          <Trash2 className="h-3.5 w-3.5 text-destructive" />
        </Button>
      )}
    </div>
  );
}
