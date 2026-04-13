import { useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  usePromocodes,
  useCreatePromocode,
  useUpdatePromocode,
  useDeletePromocode,
  Promocode,
} from "@/hooks/usePromocodes";
import { Plus, Pencil, Trash2, Copy, Check, Ticket, Users } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

export default function AdminPromocodesPage() {
  const { data: promocodes, isLoading } = usePromocodes();
  const createPromocode = useCreatePromocode();
  const updatePromocode = useUpdatePromocode();
  const deletePromocode = useDeletePromocode();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPromocode, setEditingPromocode] = useState<Promocode | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    code: "",
    tier: "premium" as "premium" | "elite",
    promo_type: "discount" as "discount" | "subscription",
    discount_percent: "50",
    max_activations: "",
    duration_days: "30",
    is_active: true,
    expires_at: "",
  });

  const resetForm = () => {
    setFormData({
      code: "",
      tier: "premium",
      promo_type: "discount",
      discount_percent: "50",
      max_activations: "",
      duration_days: "30",
      is_active: true,
      expires_at: "",
    });
    setEditingPromocode(null);
  };

  const openCreateDialog = () => {
    resetForm();
    setIsDialogOpen(true);
  };

  const openEditDialog = (promocode: Promocode) => {
    setEditingPromocode(promocode);
    setFormData({
      code: promocode.code,
      tier: promocode.tier,
      promo_type: (promocode as any).discount_percent > 0 ? "discount" : "subscription",
      discount_percent: ((promocode as any).discount_percent || 0).toString(),
      max_activations: promocode.max_activations?.toString() || "",
      duration_days: promocode.duration_days.toString(),
      is_active: promocode.is_active,
      expires_at: promocode.expires_at ? promocode.expires_at.split("T")[0] : "",
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const data: any = {
      code: formData.code,
      tier: formData.tier,
      discount_percent: formData.promo_type === "discount" ? parseInt(formData.discount_percent) : 0,
      max_activations: formData.max_activations ? parseInt(formData.max_activations) : null,
      duration_days: parseInt(formData.duration_days),
      is_active: formData.is_active,
      expires_at: formData.expires_at || null,
    };

    if (editingPromocode) {
      await updatePromocode.mutateAsync({ id: editingPromocode.id, ...data });
    } else {
      await createPromocode.mutateAsync(data);
    }

    setIsDialogOpen(false);
    resetForm();
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this promocode?")) {
      await deletePromocode.mutateAsync(id);
    }
  };

  const copyCode = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    toast.success("Code copied to clipboard");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const generateRandomCode = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let result = "";
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setFormData((prev) => ({ ...prev, code: result }));
  };

  return (
    <AdminLayout title="Promocodes">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-blue-brand border-2 border-foreground flex items-center justify-center">
              <Ticket className="h-6 w-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold">Manage Promocodes</h2>
              <p className="text-sm text-muted-foreground">
                Create and manage subscription promocodes
              </p>
            </div>
          </div>
          <Button onClick={openCreateDialog} className="gap-2">
            <Plus className="h-4 w-4" />
            Create Promocode
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-green-brand/20 rounded-lg flex items-center justify-center">
                  <Ticket className="h-6 w-6 text-green-brand" />
                </div>
                <div>
                  <p className="text-2xl font-bold">
                    {promocodes?.filter((p) => p.is_active).length || 0}
                  </p>
                  <p className="text-sm text-muted-foreground">Active Codes</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-brand/20 rounded-lg flex items-center justify-center">
                  <Users className="h-6 w-6 text-blue-brand" />
                </div>
                <div>
                  <p className="text-2xl font-bold">
                    {promocodes?.reduce((sum, p) => sum + p.current_activations, 0) || 0}
                  </p>
                  <p className="text-sm text-muted-foreground">Total Activations</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-coral/20 rounded-lg flex items-center justify-center">
                  <Ticket className="h-6 w-6 text-coral" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{promocodes?.length || 0}</p>
                  <p className="text-sm text-muted-foreground">Total Codes</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Table */}
        <Card>
          <CardHeader>
            <CardTitle>All Promocodes</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading...</div>
            ) : !promocodes?.length ? (
              <div className="text-center py-8 text-muted-foreground">
                No promocodes yet. Create your first one!
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Activations</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Expires</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {promocodes.map((promocode) => (
                    <TableRow key={promocode.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <code className="font-mono font-bold bg-muted px-2 py-1 rounded">
                            {promocode.code}
                          </code>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => copyCode(promocode.code, promocode.id)}
                          >
                            {copiedId === promocode.id ? (
                              <Check className="h-4 w-4 text-green-500" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell>
                        {(promocode as any).discount_percent > 0 ? (
                          <Badge className="bg-green-brand text-white">
                            {(promocode as any).discount_percent}% CHEGIRMA
                          </Badge>
                        ) : (
                          <Badge
                            variant={promocode.tier === "elite" ? "default" : "secondary"}
                            className={
                              promocode.tier === "elite"
                                ? "bg-coral text-white"
                                : "bg-blue-brand text-white"
                            }
                          >
                            {promocode.tier.toUpperCase()}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <span className="font-medium">{promocode.current_activations}</span>
                        <span className="text-muted-foreground">
                          {promocode.max_activations ? ` / ${promocode.max_activations}` : " / ∞"}
                        </span>
                      </TableCell>
                      <TableCell>{promocode.duration_days} days</TableCell>
                      <TableCell>
                        {promocode.expires_at
                          ? format(new Date(promocode.expires_at), "MMM d, yyyy")
                          : "Never"}
                      </TableCell>
                      <TableCell>
                        <Badge variant={promocode.is_active ? "default" : "secondary"}>
                          {promocode.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditDialog(promocode)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(promocode.id)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingPromocode ? "Edit Promocode" : "Create Promocode"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="code">Code</Label>
              <div className="flex gap-2">
                <Input
                  id="code"
                  value={formData.code}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))
                  }
                  placeholder="SUMMER2024"
                  className="font-mono uppercase"
                  required
                />
                <Button type="button" variant="outline" onClick={generateRandomCode}>
                  Random
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Promocode Type</Label>
              <Select
                value={formData.promo_type}
                onValueChange={(value: "discount" | "subscription") =>
                  setFormData((prev) => ({ ...prev, promo_type: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="discount">Discount (% off pricing)</SelectItem>
                  <SelectItem value="subscription">Subscription (grant tier)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {formData.promo_type === "discount" ? (
              <div className="space-y-2">
                <Label htmlFor="discount_percent">Discount Percent</Label>
                <Input
                  id="discount_percent"
                  type="number"
                  value={formData.discount_percent}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, discount_percent: e.target.value }))
                  }
                  required
                  min="1"
                  max="100"
                  placeholder="50"
                />
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="tier">Subscription Tier</Label>
                <Select
                  value={formData.tier}
                  onValueChange={(value: "premium" | "elite") =>
                    setFormData((prev) => ({ ...prev, tier: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="premium">Premium</SelectItem>
                    <SelectItem value="elite">Elite</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="max_activations">Max Activations</Label>
                <Input
                  id="max_activations"
                  type="number"
                  value={formData.max_activations}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, max_activations: e.target.value }))
                  }
                  placeholder="Unlimited"
                  min="1"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="duration_days">Duration (days)</Label>
                <Input
                  id="duration_days"
                  type="number"
                  value={formData.duration_days}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, duration_days: e.target.value }))
                  }
                  required
                  min="1"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="expires_at">Expires At (optional)</Label>
              <Input
                id="expires_at"
                type="date"
                value={formData.expires_at}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, expires_at: e.target.value }))
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="is_active">Active</Label>
              <Switch
                id="is_active"
                checked={formData.is_active}
                onCheckedChange={(checked) =>
                  setFormData((prev) => ({ ...prev, is_active: checked }))
                }
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createPromocode.isPending || updatePromocode.isPending}
              >
                {editingPromocode ? "Update" : "Create"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
