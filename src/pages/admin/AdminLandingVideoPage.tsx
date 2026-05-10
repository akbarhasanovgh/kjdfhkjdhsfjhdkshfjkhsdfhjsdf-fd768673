import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Upload, Trash2, Video as VideoIcon } from "lucide-react";
import { AdaptiveVideo } from "@/components/landing/AdaptiveVideo";

const MAX_BYTES = 1024 * 1024 * 1024; // 1 GB

interface LandingVideoRow {
  id: string;
  video_url: string;
  hls_url: string | null;
  poster_url: string | null;
  is_active: boolean;
  max_width_px: number | null;
  updated_at: string;
}

export default function AdminLandingVideoPage() {
  const [current, setCurrent] = useState<LandingVideoRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [posterUrl, setPosterUrl] = useState("");
  const [hlsUrl, setHlsUrl] = useState("");
  const [maxWidth, setMaxWidth] = useState<number>(992);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("landing_video")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    setCurrent(data as LandingVideoRow | null);
    setPosterUrl((data as any)?.poster_url ?? "");
    setHlsUrl((data as any)?.hls_url ?? "");
    setMaxWidth((data as any)?.max_width_px ?? 992);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleUpload = async (file: File) => {
    if (file.size > MAX_BYTES) {
      toast.error("Fayl 1 GB dan kichik bo'lishi kerak");
      return;
    }
    if (!file.type.startsWith("video/")) {
      toast.error("Faqat video fayl yuklang (mp4/webm/mov)");
      return;
    }
    setUploading(true);
    setProgress(10);
    try {
      const ext = file.name.split(".").pop() || "mp4";
      const path = `demo-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("landing-videos")
        .upload(path, file, {
          cacheControl: "31536000",
          upsert: false,
          contentType: file.type,
        });
      if (upErr) throw upErr;
      setProgress(80);
      const { data: pub } = supabase.storage
        .from("landing-videos")
        .getPublicUrl(path);

      // Deactivate old + insert new
      await supabase.from("landing_video").update({ is_active: false }).eq("is_active", true);
      const { error: insErr } = await supabase.from("landing_video").insert({
        video_url: pub.publicUrl,
        poster_url: posterUrl || null,
        hls_url: hlsUrl.trim() || null,
        is_active: true,
        max_width_px: Math.max(320, Math.min(1600, Number(maxWidth) || 992)),
      } as any);
      if (insErr) throw insErr;
      setProgress(100);
      toast.success("Video yuklandi");
      await load();
    } catch (e: any) {
      toast.error(e.message || "Yuklashda xatolik");
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const handleRemove = async () => {
    if (!current) return;
    if (!confirm("Videoni o'chirishni tasdiqlaysizmi?")) return;
    await supabase.from("landing_video").update({ is_active: false }).eq("id", current.id);
    toast.success("Video o'chirildi");
    load();
  };

  const handleSavePoster = async () => {
    if (!current) return;
    await supabase.from("landing_video").update({ poster_url: posterUrl || null }).eq("id", current.id);
    toast.success("Poster saqlandi");
    load();
  };

  const handleSaveHls = async () => {
    if (!current) return;
    const trimmed = hlsUrl.trim();
    if (trimmed && !/\.m3u8(\?|$)/i.test(trimmed)) {
      toast.error("HLS URL .m3u8 bilan tugashi kerak");
      return;
    }
    await supabase
      .from("landing_video")
      .update({ hls_url: trimmed || null })
      .eq("id", current.id);
    toast.success("HLS manzili saqlandi");
    load();
  };

  const handleSaveMaxWidth = async () => {
    if (!current) return;
    const w = Math.max(320, Math.min(1600, Number(maxWidth) || 992));
    await supabase
      .from("landing_video")
      .update({ max_width_px: w } as any)
      .eq("id", current.id);
    toast.success("Video kengligi saqlandi");
    load();
  };

  return (
    <AdminLayout title="Landing Demo Video">
      <div className="max-w-3xl space-y-6">
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-3">
            <VideoIcon className="h-5 w-5 text-primary" />
            <div>
              <h3 className="font-semibold">Demo video yuklash</h3>
              <p className="text-sm text-muted-foreground">
                Maksimal 1 GB. MP4/WebM tavsiya etiladi. H.264 + faststart bilan kodlangan video tezroq yuklanadi.
              </p>
            </div>
          </div>

          <div>
            <Label htmlFor="poster">Poster URL (ixtiyoriy — birinchi kadr o'rniga ko'rsatiladi)</Label>
            <div className="flex gap-2 mt-2">
              <Input
                id="poster"
                placeholder="https://..."
                value={posterUrl}
                onChange={(e) => setPosterUrl(e.target.value)}
              />
              {current && (
                <Button variant="outline" onClick={handleSavePoster}>Saqlash</Button>
              )}
            </div>
          </div>

          <div>
            <Label htmlFor="file">Video fayl</Label>
            <Input
              id="file"
              type="file"
              accept="video/mp4,video/webm,video/quicktime"
              disabled={uploading}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleUpload(f);
              }}
              className="mt-2"
            />
            {uploading && (
              <div className="mt-3">
                <div className="h-2 bg-muted rounded overflow-hidden">
                  <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
                </div>
                <p className="text-xs text-muted-foreground mt-1">Yuklanmoqda... {progress}%</p>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-border">
            <Label htmlFor="hls">HLS playlist URL (.m3u8) — adaptiv strim</Label>
            <p className="text-xs text-muted-foreground mt-1">
              Tezroq va sifatsiz yuqotmasdan strim qilish uchun MP4 ni Cloudflare Stream, Mux yoki bunny.net Stream'ga
              yuklang va olingan <code>.m3u8</code> manzilini shu yerga qo'ying. MP4 zaxira sifatida qoladi.
            </p>
            <div className="flex gap-2 mt-2">
              <Input
                id="hls"
                placeholder="https://.../playlist.m3u8"
                value={hlsUrl}
                onChange={(e) => setHlsUrl(e.target.value)}
              />
              {current && (
                <Button variant="outline" onClick={handleSaveHls}>Saqlash</Button>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-border">
            <div className="flex items-center justify-between">
              <Label htmlFor="lvw">Video maksimal kengligi (mehmonlar uchun)</Label>
              <span className="text-xs text-muted-foreground tabular-nums">{maxWidth}px</span>
            </div>
            <input
              id="lvw"
              type="range"
              min={320}
              max={1600}
              step={20}
              value={maxWidth}
              onChange={(e) => setMaxWidth(Number(e.target.value))}
              className="w-full mt-2 accent-primary"
            />
            {current && (
              <Button variant="outline" size="sm" className="mt-2" onClick={handleSaveMaxWidth}>
                Kenglikni saqlash
              </Button>
            )}
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="font-semibold mb-4">Hozirgi video</h3>
          {loading ? (
            <p className="text-sm text-muted-foreground">Yuklanmoqda...</p>
          ) : current ? (
            <div className="space-y-3">
              <div className="mx-auto" style={{ maxWidth: `${current.max_width_px ?? 992}px` }}>
                <AdaptiveVideo
                  hlsUrl={current.hls_url}
                  mp4Url={current.video_url}
                  posterUrl={current.poster_url}
                  autoPlay={false}
                  muted={false}
                  className="w-full rounded-lg bg-black aspect-video"
                />
              </div>
              {current.hls_url && (
                <p className="text-xs text-primary truncate">HLS: {current.hls_url}</p>
              )}
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground truncate">{current.video_url}</p>
                <Button variant="destructive" size="sm" onClick={handleRemove}>
                  <Trash2 className="h-4 w-4 mr-1" /> O'chirish
                </Button>
              </div>
            </div>
          ) : (
            <div className="text-center py-10 text-muted-foreground">
              <Upload className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">Hali video yuklanmagan</p>
            </div>
          )}
        </Card>
      </div>
    </AdminLayout>
  );
}
