import { useState, useRef } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { useAdminAvatarOptions } from "@/hooks/useAvatarOptions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus, Trash2, Upload, Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

export default function AdminAvatarsPage() {
  const { avatars, uploadAvatar, addAvatar, deleteAvatar, toggleAvatar } = useAdminAvatarOptions();
  const [name, setName] = useState("");
  const [category, setCategory] = useState("default");
  const [previewUrl, setPreviewUrl] = useState("");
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
      { name, image_url: previewUrl, category },
      {
        onSuccess: () => {
          setName("");
          setPreviewUrl("");
          setCategory("default");
        },
      }
    );
  };

  return (
    <AdminLayout title="Profile Avatars">
      <div className="space-y-6">
        {/* Add new avatar */}
        <Card className="border-2 border-foreground">
          <CardHeader>
            <CardTitle className="text-lg font-black uppercase">Yangi avatar qo'shish</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                <Label className="text-xs font-bold uppercase">Rasm</Label>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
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
              <div className="flex items-center gap-4">
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="w-16 h-16 rounded-full object-cover border-2 border-foreground"
                />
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

        {/* Existing avatars grid */}
        <Card className="border-2 border-foreground">
          <CardHeader>
            <CardTitle className="text-lg font-black uppercase flex items-center gap-2">
              Mavjud avatarlar
              <Badge variant="outline" className="font-bold">
                {avatars.data?.length || 0}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {avatars.isLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            ) : !avatars.data?.length ? (
              <p className="text-center text-muted-foreground py-8">
                Hali avatar qo'shilmagan
              </p>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-4">
                {avatars.data.map((avatar) => (
                  <div
                    key={avatar.id}
                    className={cn(
                      "relative group text-center",
                      !avatar.is_active && "opacity-50"
                    )}
                  >
                    <img
                      src={avatar.image_url}
                      alt={avatar.name}
                      className="w-full aspect-square rounded-full object-cover border-2 border-foreground"
                    />
                    <p className="text-xs font-bold mt-1.5 truncate">{avatar.name}</p>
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
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
