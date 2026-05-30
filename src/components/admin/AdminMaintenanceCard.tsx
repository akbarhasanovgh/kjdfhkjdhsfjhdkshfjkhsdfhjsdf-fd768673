// Admin maintenance card — manual triggers for cleanup + snapshot precompute.
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Database, FileJson, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

export function AdminMaintenanceCard() {
  const [cleaning, setCleaning] = useState(false);
  const [snapshotting, setSnapshotting] = useState(false);

  const runCleanup = async () => {
    setCleaning(true);
    try {
      const { data, error } = await supabase.rpc("cleanup_audit_data");
      if (error) throw error;
      const r = data as Record<string, unknown>;
      toast({
        title: "Cleanup tugadi",
        description: `Promocode: ${r.promocode_attempts_deleted}, Usage: ${r.user_usage_deleted}, Cache: ${r.http_cache_deleted}`,
      });
    } catch (e: any) {
      toast({ title: "Xato", description: e.message ?? "Cleanup muvaffaqiyatsiz", variant: "destructive" });
    } finally {
      setCleaning(false);
    }
  };

  const runSnapshot = async () => {
    setSnapshotting(true);
    try {
      const { data, error } = await supabase.functions.invoke("precompute-public-content");
      if (error) throw error;
      toast({
        title: "Snapshotlar yangilandi",
        description: `Universitetlar: ${data.universities}, Stipendiyalar: ${data.scholarships}, Blog: ${data.blog_index}, Hikoyalar: ${data.stories_index}`,
      });
    } catch (e: any) {
      toast({ title: "Xato", description: e.message ?? "Snapshot muvaffaqiyatsiz", variant: "destructive" });
    } finally {
      setSnapshotting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Maintenance</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={runCleanup} disabled={cleaning} variant="outline">
          {cleaning ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Database className="h-4 w-4 mr-2" />}
          Eski audit ma'lumotlarini tozalash
        </Button>
        <Button onClick={runSnapshot} disabled={snapshotting} variant="outline">
          {snapshotting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <FileJson className="h-4 w-4 mr-2" />}
          Public snapshotlarni qayta yaratish
        </Button>
      </CardContent>
    </Card>
  );
}
