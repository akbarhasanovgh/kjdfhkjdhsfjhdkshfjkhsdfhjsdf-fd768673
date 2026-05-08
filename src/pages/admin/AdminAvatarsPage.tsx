import { useState, useRef } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { useAdminAvatarOptions } from "@/hooks/useAvatarOptions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Plus, Trash2, Upload, Eye, EyeOff, Crown } from "lucide-react";
import { cn } from "@/lib/utils";

const TIER_OPTIONS = [
  { value: "free", label: "Bepul", color: "bg-green-brand" },
  { value: "premium", label: "Scholar", color: "bg-coral" },
  { value: "elite", label: "Ivy", color: "bg-yellow-brand" },
];

export default function AdminAvatarsPage() {
  const { avatars, uploadAvatar, addAvatar, deleteAvatar, toggleAvatar } = useAdminAvatarOptions();
  const [name, setName] = useState("");
  const [category, setCategory] = useState("default");
  const [requiredTier, setRequiredTier] = useState("free");
  const [previewUrl, setPreviewUrl] = useState("");
  const [objectPosition, setObjectPosition] = useState("center");
  const [isUploading, setIsUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    try {
      const url = await uploadAvatar.mutateAsync(file);
      setPreviewUrl(url);
    } finally {
      setIsUploading(false);
    }
  };

  const handleAdd = () => {
    if (!name || !previewUrl) return;
    addAvatar.mutate(
      { name, image_url: previewUrl, category, required_tier: requiredTier, object_position: objectPosition } as any,
      {
        onSuccess: () => {
          setName("");
          setPreviewUrl("");
          setCategory("default");
          setRequiredTier("free");
          setObjectPosition("center");
        },
      }
    );
  };

  const getTierConfig = (tier: string) =>
    TIER_OPTIONS.find((t) => t.value === tier) || TIER_OPTIONS[0];

  // Group avatars by tier for display
  const groupedAvatars = TIER_OPTIONS.map((tier) => ({
    ...tier,
    items: avatars.data?.filter((a) => a.required_tier === tier.value) || [],
  })).filter((g) => g.items.length > 0);

  return (
    <AdminLayout title="Profile Avatars">
      <div className="space-y-6">
        {/* Add new avatar */}
        <Card className="border-2 border-foreground">
          <CardHeader>
            <CardTitle className="text-lg font-black uppercase">Yangi avatar qo'shish</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase">Nomi</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Masalan: Robot"
                  className="border-2 border-foreground"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase">Kategoriya</Label>
                <Input
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="default"
                  className="border-2 border-foreground"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase">Obuna turi</Label>
                <Select value={requiredTier} onValueChange={setRequiredTier}>
                  <SelectTrigger className="border-2 border-foreground font-bold">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TIER_OPTIONS.map((tier) => (
                      <SelectItem key={tier.value} value={tier.value}>
                        <div className="flex items-center gap-2">
                          <div className={cn("w-2.5 h-2.5 rounded-full", tier.color)} />
                          {tier.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase">Rasm / GIF</Label>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*,.gif"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <Button
                  variant="outline"
                  onClick={() => fileRef.current?.click()}
                  disabled={isUploading}
                  className="w-full border-2 border-foreground font-bold"
                >
                  {isUploading ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4 mr-2" />
                  )}
                  {previewUrl ? "O'zgartirish" : "Yuklash"}
                </Button>
              </div>
            </div>

            {previewUrl && (
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <img
                  src={previewUrl}
                  alt="Preview"
                  style={{ objectPosition }}
                  className="w-16 h-16 rounded-full object-cover border-2 border-foreground"
                />
                <div className="space-y-1">
                  <Label className="text-[10px] font-bold uppercase">Yuz markazi (object-position)</Label>
                  <Input
                    value={objectPosition}
                    onChange={(e) => setObjectPosition(e.target.value)}
                    placeholder="50% 30%"
                    className="border-2 border-foreground w-40 h-9"
                  />
                </div>
                <Badge className={cn("font-bold text-white border-0", getTierConfig(requiredTier).color)}>
                  {getTierConfig(requiredTier).label}
                </Badge>
                <Button
                  onClick={handleAdd}
                  disabled={!name || addAvatar.isPending}
                  className="font-bold uppercase bg-green-brand text-white border-2 border-foreground"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Qo'shish
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Existing avatars grouped by tier */}
        {avatars.isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : !avatars.data?.length ? (
          <Card className="border-2 border-foreground">
            <CardContent className="py-8">
              <p className="text-center text-muted-foreground">Hali avatar qo'shilmagan</p>
            </CardContent>
          </Card>
        ) : (
          groupedAvatars.map((group) => (
            <Card key={group.value} className="border-2 border-foreground">
              <CardHeader>
                <CardTitle className="text-lg font-black uppercase flex items-center gap-2">
                  <div className={cn("w-3 h-3 rounded-full", group.color)} />
                  {group.label} avatarlar
                  <Badge variant="outline" className="font-bold">
                    {group.items.length}
                  </Badge>
                  {group.value !== "free" && (
                    <Crown className="h-4 w-4 text-muted-foreground" />
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-4">
                  {group.items.map((avatar) => (
                    <div
                      key={avatar.id}
                      className={cn(
                        "relative group text-center",
                        !avatar.is_active && "opacity-50"
                      )}
                    >
                      <div className="relative">
                        <img
                          src={avatar.image_url}
                          alt={avatar.name}
                          style={{ objectPosition: avatar.object_position || "center" }}
                          className={cn(
                            "w-full aspect-square rounded-full object-cover border-2",
                            avatar.required_tier === "elite"
                              ? "border-yellow-brand"
                              : avatar.required_tier === "premium"
                              ? "border-coral"
                              : "border-foreground"
                          )}
                        />
                        {/* Tier badge */}
                        {avatar.required_tier !== "free" && (
                          <div
                            className={cn(
                              "absolute -bottom-1 left-1/2 -translate-x-1/2",
                              "px-1.5 py-0.5 rounded-full text-[8px] font-black text-white uppercase",
                              getTierConfig(avatar.required_tier).color
                            )}
                          >
                            {avatar.required_tier === "premium" ? "PRO" : "VIP"}
                          </div>
                        )}
                      </div>
                      <p className="text-xs font-bold mt-2 truncate">{avatar.name}</p>
                      <p className="text-[10px] text-muted-foreground">{avatar.category}</p>

                      {/* Actions overlay */}
                      <div className="absolute top-0 right-0 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          size="icon"
                          variant="outline"
                          className="h-6 w-6 bg-background"
                          onClick={() =>
                            toggleAvatar.mutate({
                              id: avatar.id,
                              is_active: !avatar.is_active,
                            })
                          }
                        >
                          {avatar.is_active ? (
                            <EyeOff className="h-3 w-3" />
                          ) : (
                            <Eye className="h-3 w-3" />
                          )}
                        </Button>
                        <Button
                          size="icon"
                          variant="destructive"
                          className="h-6 w-6"
                          onClick={() => deleteAvatar.mutate(avatar.id)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </AdminLayout>
  );
}
