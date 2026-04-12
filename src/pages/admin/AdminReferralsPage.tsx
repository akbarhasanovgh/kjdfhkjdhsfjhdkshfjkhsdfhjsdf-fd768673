import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { Check, Clock, SpinnerGap, Users, X } from "@phosphor-icons/react";

interface ReferralRow {
  id: string;
  referrer_id: string;
  referred_user_id: string;
  status: string;
  created_at: string;
  referrer_email?: string;
  referred_email?: string;
}

export default function AdminReferralsPage() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<"pending" | "completed" | "rejected" | "all">("pending");

  const { data: referrals = [], isLoading } = useQuery({
    queryKey: ["admin-referrals", filter],
    queryFn: async () => {
      let query = supabase
        .from("referrals")
        .select("*")
        .order("created_at", { ascending: false });

      if (filter !== "all") {
        query = query.eq("status", filter);
      }

      const { data, error } = await query;
      if (error) throw error;

      // Fetch emails for referrers and referred users
      const userIds = new Set<string>();
      (data || []).forEach((r) => {
        userIds.add(r.referrer_id);
        userIds.add(r.referred_user_id);
      });

      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, email, full_name")
        .in("user_id", Array.from(userIds));

      const profileMap = new Map(
        (profiles || []).map((p) => [p.user_id, p])
      );

      return (data || []).map((r) => ({
        ...r,
        referrer_email: profileMap.get(r.referrer_id)?.email || "—",
        referrer_name: profileMap.get(r.referrer_id)?.full_name || "",
        referred_email: profileMap.get(r.referred_user_id)?.email || "—",
        referred_name: profileMap.get(r.referred_user_id)?.full_name || "",
      }));
    },
  });

  const approveMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("referrals")
        .update({ status: "completed" })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-referrals"] });
      toast.success("Referral tasdiqlandi! Mukofotlar berildi.");
    },
    onError: () => toast.error("Xatolik yuz berdi"),
  });

  const rejectMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("referrals")
        .update({ status: "rejected" })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-referrals"] });
      toast.success("Referral rad etildi.");
    },
    onError: () => toast.error("Xatolik yuz berdi"),
  });

  const pendingCount = referrals.filter((r: any) => r.status === "pending").length;

  const statusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge className="bg-yellow-500/20 text-yellow-700 border-yellow-500/30"><Clock className="h-3 w-3 mr-1" />Kutilmoqda</Badge>;
      case "completed":
        return <Badge className="bg-green-500/20 text-green-700 border-green-500/30"><Check className="h-3 w-3 mr-1" />Tasdiqlangan</Badge>;
      case "rejected":
        return <Badge className="bg-red-500/20 text-red-700 border-red-500/30"><X className="h-3 w-3 mr-1" />Rad etilgan</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <AdminLayout title="Referrals">
      <div className="space-y-4">
        {/* Stats */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-4 py-2 bg-yellow-500/10 border rounded-lg">
            <Clock className="h-4 w-4 text-yellow-600" />
            <span className="text-sm font-bold">{pendingCount} pending</span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-muted border rounded-lg">
            <Users className="h-4 w-4" />
            <span className="text-sm font-bold">{referrals.length} total</span>
          </div>
        </div>

        {/* Filter */}
        <div className="flex gap-2">
          {(["pending", "completed", "rejected", "all"] as const).map((f) => (
            <Button
              key={f}
              size="sm"
              variant={filter === f ? "default" : "outline"}
              onClick={() => setFilter(f)}
              className="text-xs capitalize"
            >
              {f === "pending" ? "Kutilmoqda" : f === "completed" ? "Tasdiqlangan" : f === "rejected" ? "Rad etilgan" : "Hammasi"}
            </Button>
          ))}
        </div>

        {/* Table */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <SpinnerGap className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : referrals.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            Referrallar topilmadi
          </div>
        ) : (
          <div className="border rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Taklif qiluvchi</th>
                  <th className="text-left px-4 py-3 font-semibold">Yangi foydalanuvchi</th>
                  <th className="text-left px-4 py-3 font-semibold">Sana</th>
                  <th className="text-left px-4 py-3 font-semibold">Status</th>
                  <th className="text-right px-4 py-3 font-semibold">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {referrals.map((r: any) => (
                  <tr key={r.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <div>
                        <span className="font-medium">{r.referrer_name || "—"}</span>
                        <span className="text-xs text-muted-foreground block">{r.referrer_email}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div>
                        <span className="font-medium">{r.referred_name || "—"}</span>
                        <span className="text-xs text-muted-foreground block">{r.referred_email}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">
                      {new Date(r.created_at).toLocaleDateString("uz-UZ", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="px-4 py-3">{statusBadge(r.status)}</td>
                    <td className="px-4 py-3 text-right">
                      {r.status === "pending" && (
                        <div className="flex items-center gap-2 justify-end">
                          <Button
                            size="sm"
                            className="bg-green-600 hover:bg-green-700 text-white h-8 px-3 text-xs"
                            onClick={() => approveMutation.mutate(r.id)}
                            disabled={approveMutation.isPending}
                          >
                            <Check className="h-3 w-3 mr-1" /> Tasdiqlash
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            className="h-8 px-3 text-xs"
                            onClick={() => rejectMutation.mutate(r.id)}
                            disabled={rejectMutation.isPending}
                          >
                            <X className="h-3 w-3 mr-1" /> Rad etish
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
