import { useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { useAllUsers } from "@/hooks/useAdmin";
import { useUpdateSubscription, SubscriptionTier } from "@/hooks/useSubscription";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

import { format, addDays } from "date-fns";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Crown, MagnifyingGlass, PencilSimple, Sparkle, SpinnerGap, User } from "@phosphor-icons/react";

interface SubscriptionWithProfile {
  id: string;
  user_id: string;
  tier: SubscriptionTier;
  started_at: string;
  expires_at: string | null;
  full_name: string | null;
  email: string | null;
}

export default function AdminSubscriptionsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [tierFilter, setTierFilter] = useState<string>("all");
  const [editingUser, setEditingUser] = useState<SubscriptionWithProfile | null>(null);
  const [editTier, setEditTier] = useState<SubscriptionTier>("free");
  const [editStartDate, setEditStartDate] = useState("");
  const [editExpireDate, setEditExpireDate] = useState("");
  
  const updateSubscription = useUpdateSubscription();

  // Fetch subscriptions with profile data
  const { data: subscriptions, isLoading, refetch } = useQuery({
    queryKey: ["admin-subscriptions"],
    queryFn: async () => {
      // Get all profiles with their subscriptions
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("user_id, full_name, email");
      
      if (profilesError) throw profilesError;

      const { data: subs, error: subsError } = await supabase
        .from("user_subscriptions")
        .select("*");
      
      if (subsError) throw subsError;

      // Merge data
      return profiles.map(profile => {
        const sub = subs.find(s => s.user_id === profile.user_id);
        return {
          id: sub?.id || "",
          user_id: profile.user_id,
          tier: (sub?.tier || "free") as SubscriptionTier,
          started_at: sub?.started_at || new Date().toISOString(),
          expires_at: sub?.expires_at || null,
          full_name: profile.full_name,
          email: profile.email,
        };
      });
    },
  });

  const filteredSubs = subscriptions?.filter((sub) => {
    if (tierFilter !== "all" && sub.tier !== tierFilter) return false;
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      sub.full_name?.toLowerCase().includes(query) ||
      sub.email?.toLowerCase().includes(query)
    );
  });

  const handleEditClick = (sub: SubscriptionWithProfile) => {
    setEditingUser(sub);
    setEditTier(sub.tier);
    setEditStartDate(sub.started_at ? format(new Date(sub.started_at), "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd"));
    setEditExpireDate(sub.expires_at ? format(new Date(sub.expires_at), "yyyy-MM-dd") : "");
  };

  const handleSaveSubscription = async () => {
    if (!editingUser) return;

    try {
      await updateSubscription.mutateAsync({
        userId: editingUser.user_id,
        tier: editTier,
        startedAt: new Date(editStartDate).toISOString(),
        expiresAt: editExpireDate ? new Date(editExpireDate).toISOString() : undefined,
      });
      
      toast.success("Subscription updated successfully");
      setEditingUser(null);
      refetch();
    } catch (error) {
      toast.error("Failed to update subscription");
    }
  };

  const getTierBadge = (tier: SubscriptionTier) => {
    switch (tier) {
      case "elite":
        return (
          <Badge className="bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0">
            <Crown className="h-3 w-3 mr-1" />
            Elite
          </Badge>
        );
      case "premium":
        return (
          <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white border-0">
            <Sparkle className="h-3 w-3 mr-1" />
            Premium
          </Badge>
        );
      default:
        return <Badge variant="outline">Free</Badge>;
    }
  };

  const tierCounts = {
    free: subscriptions?.filter(s => s.tier === "free").length || 0,
    premium: subscriptions?.filter(s => s.tier === "premium").length || 0,
    elite: subscriptions?.filter(s => s.tier === "elite").length || 0,
  };

  return (
    <AdminLayout title="Subscriptions Management">
      <div className="space-y-4">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-3xl font-bold">{tierCounts.free}</p>
              <p className="text-sm text-muted-foreground">Free Users</p>
            </CardContent>
          </Card>
          <Card className="border-purple-500/30">
            <CardContent className="pt-6 text-center">
              <p className="text-3xl font-bold text-purple-500">{tierCounts.premium}</p>
              <p className="text-sm text-muted-foreground">Premium Users</p>
            </CardContent>
          </Card>
          <Card className="border-amber-500/30">
            <CardContent className="pt-6 text-center">
              <p className="text-3xl font-bold text-amber-500">{tierCounts.elite}</p>
              <p className="text-sm text-muted-foreground">Elite Users</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1 max-w-sm">
            <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="MagnifyingGlass by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={tierFilter} onValueChange={setTierFilter}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Filter by tier" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Tiers</SelectItem>
              <SelectItem value="free">Free</SelectItem>
              <SelectItem value="premium">Premium</SelectItem>
              <SelectItem value="elite">Elite</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <SpinnerGap className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : filteredSubs && filteredSubs.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Tier</TableHead>
                    <TableHead>Started</TableHead>
                    <TableHead>Expires</TableHead>
                    <TableHead className="w-20">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSubs.map((sub) => (
                    <TableRow key={sub.user_id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{sub.full_name || "Unnamed"}</p>
                          <p className="text-sm text-muted-foreground">{sub.email}</p>
                        </div>
                      </TableCell>
                      <TableCell>{getTierBadge(sub.tier)}</TableCell>
                      <TableCell>
                        {sub.started_at ? format(new Date(sub.started_at), "MMM d, yyyy") : "-"}
                      </TableCell>
                      <TableCell>
                        {sub.expires_at ? (
                          <span className={new Date(sub.expires_at) < new Date() ? "text-destructive" : ""}>
                            {format(new Date(sub.expires_at), "MMM d, yyyy")}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">Never</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEditClick(sub)}
                        >
                          <PencilSimple className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                No subscriptions found
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* PencilSimple Dialog */}
      <Dialog open={!!editingUser} onOpenChange={() => setEditingUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>PencilSimple Subscription</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div>
              <p className="text-sm font-medium">{editingUser?.full_name || "Unnamed"}</p>
              <p className="text-sm text-muted-foreground">{editingUser?.email}</p>
            </div>

            <div className="space-y-2">
              <Label>Subscription Tier</Label>
              <Select value={editTier} onValueChange={(v) => setEditTier(v as SubscriptionTier)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="free">
                    <div className="flex items-center gap-2">
                      <User className="h-3 w-3" />
                      Free
                    </div>
                  </SelectItem>
                  <SelectItem value="premium">
                    <div className="flex items-center gap-2">
                      <Sparkle className="h-3 w-3 text-purple-500" />
                      Premium
                    </div>
                  </SelectItem>
                  <SelectItem value="elite">
                    <div className="flex items-center gap-2">
                      <Crown className="h-3 w-3 text-amber-500" />
                      Elite
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Start Date</Label>
              <Input
                type="date"
                value={editStartDate}
                onChange={(e) => setEditStartDate(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Expiration Date (leave empty for no expiration)</Label>
              <Input
                type="date"
                value={editExpireDate}
                onChange={(e) => setEditExpireDate(e.target.value)}
              />
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setEditExpireDate(format(addDays(new Date(editStartDate || new Date()), 30), "yyyy-MM-dd"))}
                >
                  +30 days
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setEditExpireDate(format(addDays(new Date(editStartDate || new Date()), 365), "yyyy-MM-dd"))}
                >
                  +1 year
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setEditExpireDate("")}
                >
                  No expiration
                </Button>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingUser(null)}>
              Cancel
            </Button>
            <Button onClick={handleSaveSubscription} disabled={updateSubscription.isPending}>
              {updateSubscription.isPending && <SpinnerGap className="h-4 w-4 mr-2 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
