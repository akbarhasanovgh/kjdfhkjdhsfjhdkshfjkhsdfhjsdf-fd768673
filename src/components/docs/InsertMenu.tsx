import { useState } from "react";
import { Heading1, Minus, Quote, Type, Youtube } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { parseYouTubeId, type BlockType, type NewBlockInput } from "@/hooks/useDocs";
import { cn } from "@/lib/utils";

const ITEMS: { type: BlockType; label: string; hint: string; icon: typeof Type }[] = [
  { type: "text", label: "Matn", hint: "Oddiy paragraf", icon: Type },
  { type: "heading", label: "Sarlavha", hint: "Bo'lim nomi", icon: Heading1 },
  { type: "quote", label: "Iqtibos", hint: "Ajratilgan fikr", icon: Quote },
  { type: "youtube", label: "YouTube", hint: "Videoni hujjat ichiga qo'yish", icon: Youtube },
  { type: "divider", label: "Ajratuvchi", hint: "Chiziq", icon: Minus },
];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInsert: (block: NewBlockInput) => void;
}

export function InsertMenu({ open, onOpenChange, onInsert }: Props) {
  const [videoUrl, setVideoUrl] = useState("");
  const [askVideo, setAskVideo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    setVideoUrl("");
    setAskVideo(false);
    setError(null);
    onOpenChange(false);
  };

  const pick = (type: BlockType) => {
    if (type === "youtube") {
      setAskVideo(true);
      return;
    }
    onInsert({ content: "", type });
    close();
  };

  const addVideo = () => {
    const id = parseYouTubeId(videoUrl);
    if (!id) {
      setError("Havola noto'g'ri. YouTube havolasini to'liq joylashtiring.");
      return;
    }
    onInsert({ content: "", type: "youtube", data: { videoId: id, url: videoUrl.trim() } });
    close();
  };

  return (
    <Dialog open={open} onOpenChange={(v) => (v ? onOpenChange(true) : close())}>
      <DialogContent className="rounded-2xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-[18px] tracking-tight">
            {askVideo ? "YouTube video" : "Nima qo'shamiz?"}
          </DialogTitle>
        </DialogHeader>

        {askVideo ? (
          <div className="space-y-3">
            <Input
              autoFocus
              value={videoUrl}
              onChange={(e) => {
                setVideoUrl(e.target.value);
                setError(null);
              }}
              onKeyDown={(e) => e.key === "Enter" && addVideo()}
              placeholder="https://youtube.com/watch?v=..."
              className="h-11 rounded-xl"
            />
            {error && <p className="text-[12.5px] text-destructive">{error}</p>}
            <Button onClick={addVideo} className="w-full h-11 rounded-xl">
              Qo'shish
            </Button>
          </div>
        ) : (
          <div className="space-y-1">
            {ITEMS.map(({ type, label, hint, icon: Icon }) => (
              <button
                key={type}
                onClick={() => pick(type)}
                className={cn(
                  "w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left",
                  "hover:bg-secondary transition-colors duration-150",
                )}
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-border">
                  <Icon className="h-4 w-4 text-muted-foreground" />
                </span>
                <span>
                  <span className="block text-[14px] font-medium">{label}</span>
                  <span className="block text-[12.5px] text-muted-foreground">{hint}</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
