import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Upload, Trash2, Loader2, ImageIcon } from "lucide-react";
import { ICON_REGISTRY, useCustomIcons, type IconKey } from "@/hooks/useCustomIcons";

export default function AdminIconsPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useCustomIcons();
  const overrides = data?.map ?? {};

  const [busyKey, setBusyKey] = useState<string | null>(null);

  const upsert = useMutation({
    mutationFn: async ({ key, label, url }: { key: string; label: string; url: string }) => {
      const existing = data?.rows.find((r) => r.icon_key === key);
      if (existing) {
        const { error } = await supabase
          .from("custom_icons")
          .update({ image_url: url, label })
          .eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("custom_icons")
          .insert({ icon_key: key, label, image_url: url });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["custom_icons"] });
      toast.success("Ikonka yangilandi");
    },
    onError: (e: any) => toast.error(e?.message || "Saqlab bo'lmadi"),
  });

  const remove = useMutation({
    mutationFn: async (key: string) => {
      const { error } = await supabase.from("custom_icons").delete().eq("icon_key", key);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["custom_icons"] });
      toast.success("Standart ikonkaga qaytarildi");
    },
    onError: (e: any) => toast.error(e?.message || "O'chirib bo'lmadi"),
  });

  const handleFile = async (key: IconKey, label: string, file: File) => {
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Rasm hajmi 2MB dan kam bo'lishi kerak");
      return;
    }
    setBusyKey(key);
    try {
      const ext = file.name.split(".").pop() || "png";
      const path = `${key}-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("icons")
        .upload(path, file, { cacheControl: "31536000, immutable", upsert: true });
      if (upErr) throw upErr;
      const { data: pub } = supabase.storage.from("icons").getPublicUrl(path);
      await upsert.mutateAsync({ key, label, url: pub.publicUrl });
    } catch (e: any) {
      toast.error(e?.message || "Yuklab bo'lmadi");
    } finally {
      setBusyKey(null);
    }
  };

  const handleUrl = async (key: IconKey, label: string, url: string) => {
    if (!url.trim()) return;
    setBusyKey(key);
    try {
      await upsert.mutateAsync({ key, label, url: url.trim() });
    } finally {
      setBusyKey(null);
    }
  };

  // Group keys by prefix
  const groups: Record<string, [IconKey, string][]> = {};
  for (const [k, label] of Object.entries(ICON_REGISTRY) as [IconKey, string][]) {
    const prefix = k.split(".")[0];
    (groups[prefix] ||= []).push([k, label]);
  }

  return (
    <AdminLayout title="Custom Icons">
      <div className="space-y-6 max-w-5xl">
        <p className="text-sm text-muted-foreground">
          Platforma ikonkalarini o'z rasmlaringizga almashtiring. PNG/SVG, shaffof fon tavsiya etiladi. Maks 2MB.
        </p>

        {isLoading && <p className="text-sm text-muted-foreground">Yuklanmoqda...</p>}

        {Object.entries(groups).map(([prefix, items]) => (
          <div key={prefix} className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              {prefix}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {items.map(([key, label]) => {
                const url = overrides[key];
                const busy = busyKey === key;
                return (
                  <Card key={key}>
                    <CardContent className="p-4 flex gap-4 items-start">
                      <div className="w-16 h-16 rounded-xl border border-border bg-secondary flex items-center justify-center shrink-0 overflow-hidden">
                        {url ? (
                          <img src={url} alt="" className="w-12 h-12 object-contain" />
                        ) : (
                          <ImageIcon className="w-6 h-6 text-muted-foreground" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0 space-y-2">
                        <div>
                          <div className="font-medium text-sm truncate">{label}</div>
                          <div className="text-xs text-muted-foreground font-mono">{key}</div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Label className="cursor-pointer">
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp,image/svg+xml"
                              className="hidden"
                              disabled={busy}
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleFile(key, label, f);
                                e.currentTarget.value = "";
                              }}
                            />
                            <span className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg bg-foreground text-background text-xs font-medium hover:opacity-90 transition-opacity">
                              {busy ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Upload className="w-3.5 h-3.5" />
                              )}
                              Yuklash
                            </span>
                          </Label>
                          {url && (
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={busy}
                              onClick={() => remove.mutate(key)}
                              className="h-9 text-destructive hover:text-destructive"
                            >
                              <Trash2 className="w-3.5 h-3.5 mr-1" />
                              Qaytarish
                            </Button>
                          )}
                        </div>
                        <Input
                          placeholder="Yoki URL kiriting"
                          className="h-9 text-xs"
                          defaultValue={url || ""}
                          onBlur={(e) => {
                            const v = e.target.value.trim();
                            if (v && v !== url) handleUrl(key, label, v);
                          }}
                        />
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </AdminLayout>
  );
}
