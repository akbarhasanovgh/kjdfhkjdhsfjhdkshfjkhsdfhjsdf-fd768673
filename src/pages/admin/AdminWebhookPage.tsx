import { useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  Webhook,
  Copy,
  Eye,
  EyeOff,
  ExternalLink,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Code,
  Database,
  Users,
  Activity,
  GraduationCap,
  BookOpen,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";

const WEBHOOK_URL = `https://wmaywhxsjafwezabjnnr.supabase.co/functions/v1/crm-webhook`;

const RESOURCES = [
  { key: "users", label: "Users & Profiles", icon: Users, description: "Email, name, country, scores, extracurriculars" },
  { key: "subscriptions", label: "Subscriptions", icon: Database, description: "Tier, start/expiry dates" },
  { key: "activity", label: "User Activity", icon: Activity, description: "Activity logs, entity types, metadata" },
  { key: "test_results", label: "Test Results", icon: GraduationCap, description: "Mock test scores, sections, time taken" },
  { key: "learning_progress", label: "Learning Progress", icon: BookOpen, description: "Course progress, watched seconds, completion" },
];

export default function AdminWebhookPage() {
  const [showKey, setShowKey] = useState(false);
  const [testResult, setTestResult] = useState<{ status: "success" | "error" | null; message: string }>({ status: null, message: "" });
  const [isTesting, setIsTesting] = useState(false);
  const [testResource, setTestResource] = useState("users");
  const [confirmText, setConfirmText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard`);
  };

  const testWebhook = async () => {
    setIsTesting(true);
    setTestResult({ status: null, message: "" });

    try {
      const response = await fetch(`${WEBHOOK_URL}?resource=${testResource}&limit=3`, {
        method: "GET",
        headers: { "x-api-key": "test-from-admin" },
      });

      if (response.status === 401) {
        setTestResult({ status: "success", message: "Webhook is active — returned 401 Unauthorized (expected without valid API key)" });
      } else {
        const data = await response.json();
        setTestResult({ status: "success", message: `Webhook responded with status ${response.status}: ${JSON.stringify(data).slice(0, 200)}...` });
      }
    } catch (error) {
      setTestResult({ status: "error", message: `Connection failed: ${error instanceof Error ? error.message : "Unknown error"}` });
    } finally {
      setIsTesting(false);
    }
  };

  const handleDeleteAllData = async () => {
    if (confirmText !== "DELETE ALL") return;
    setIsDeleting(true);
    try {
      // Delete data from all webhook-exposed tables
      const tables = [
        "user_activity",
        "mock_test_results", 
        "learning_progress",
        "learning_notes",
        "user_subscriptions",
        "habit_logs",
        "todos",
        "notebooks",
        "saved_scholarships",
        "saved_internships",
        "reading_progress",
        "research_collection_items",
        "research_collections",
        "podcast_notes",
        "user_badges",
        "user_usage",
        "page_views",
        "device_fingerprints",
        "email_verifications",
        "promocode_activations",
        "battle_participants",
      ];

      let errors: string[] = [];
      for (const table of tables) {
        const { error } = await supabase.from(table as any).delete().neq("id", "00000000-0000-0000-0000-000000000000");
        if (error) errors.push(`${table}: ${error.message}`);
      }

      if (errors.length > 0) {
        toast.error(`Some tables failed to clear: ${errors.join(", ")}`);
      } else {
        toast.success("All webhook-exposed data has been deleted successfully");
      }
    } catch (error) {
      toast.error("Failed to delete data: " + (error instanceof Error ? error.message : "Unknown error"));
    } finally {
      setIsDeleting(false);
      setConfirmText("");
      setDeleteOpen(false);
    }
  };

  const exampleCurl = `curl -X GET "${WEBHOOK_URL}?resource=users&limit=50&since=2025-01-01" \\
  -H "x-api-key: YOUR_CRM_API_KEY"`;

  const exampleResponse = JSON.stringify({
    success: true,
    timestamp: "2026-02-15T12:00:00.000Z",
    pagination: { limit: 50, offset: 0 },
    users: {
      data: [
        { user_id: "uuid", email: "user@example.com", full_name: "John Doe", country: "US", grade: "12", sat_score: 1400 }
      ],
      count: 1
    }
  }, null, 2);

  return (
    <AdminLayout title="CRM Webhook">
      <div className="space-y-6 max-w-4xl">
        {/* Status Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10">
                  <Webhook className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <CardTitle>CRM Data Webhook</CardTitle>
                  <CardDescription>Secure API endpoint for CRM integration</CardDescription>
                </div>
              </div>
              <Badge variant="default" className="gap-1">
                <CheckCircle2 className="h-3 w-3" />
                Active
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Endpoint URL */}
            <div>
              <label className="text-sm font-medium text-muted-foreground">Endpoint URL</label>
              <div className="flex gap-2 mt-1">
                <Input value={WEBHOOK_URL} readOnly className="font-mono text-sm" />
                <Button variant="outline" size="icon" onClick={() => copyToClipboard(WEBHOOK_URL, "URL")}>
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* API Key */}
            <div>
              <label className="text-sm font-medium text-muted-foreground">API Key Header</label>
              <div className="flex gap-2 mt-1">
                <Input
                  value={showKey ? "x-api-key: <your CRM_API_KEY value>" : "x-api-key: ••••••••••••••••"}
                  readOnly
                  className="font-mono text-sm"
                />
                <Button variant="outline" size="icon" onClick={() => setShowKey(!showKey)}>
                  {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                The API key is stored as a secure backend secret (CRM_API_KEY). Update it in your backend settings.
              </p>
            </div>

            {/* HTTP Method */}
            <div>
              <label className="text-sm font-medium text-muted-foreground">Method</label>
              <div className="mt-1">
                <Badge variant="secondary" className="font-mono">GET</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Available Resources */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Available Resources</CardTitle>
            <CardDescription>Data available through the webhook endpoint</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3">
              {RESOURCES.map((r) => (
                <div key={r.key} className="flex items-center gap-3 p-3 rounded-lg border bg-card">
                  <r.icon className="h-5 w-5 text-muted-foreground shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">{r.label}</span>
                      <Badge variant="outline" className="font-mono text-xs">?resource={r.key}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                  </div>
                </div>
              ))}
              <div className="flex items-center gap-3 p-3 rounded-lg border bg-card">
                <Database className="h-5 w-5 text-muted-foreground shrink-0" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm">All Resources</span>
                    <Badge variant="outline" className="font-mono text-xs">?resource=all</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">Fetches all resources in a single request</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Query Parameters */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Query Parameters</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 pr-4 font-medium">Parameter</th>
                    <th className="text-left py-2 pr-4 font-medium">Type</th>
                    <th className="text-left py-2 pr-4 font-medium">Default</th>
                    <th className="text-left py-2 font-medium">Description</th>
                  </tr>
                </thead>
                <tbody className="text-muted-foreground">
                  <tr className="border-b">
                    <td className="py-2 pr-4 font-mono text-foreground">resource</td>
                    <td className="py-2 pr-4">string</td>
                    <td className="py-2 pr-4">all</td>
                    <td className="py-2">Which data to fetch</td>
                  </tr>
                  <tr className="border-b">
                    <td className="py-2 pr-4 font-mono text-foreground">limit</td>
                    <td className="py-2 pr-4">number</td>
                    <td className="py-2 pr-4">100</td>
                    <td className="py-2">Max rows per resource (max 1000)</td>
                  </tr>
                  <tr className="border-b">
                    <td className="py-2 pr-4 font-mono text-foreground">offset</td>
                    <td className="py-2 pr-4">number</td>
                    <td className="py-2 pr-4">0</td>
                    <td className="py-2">Pagination offset</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-4 font-mono text-foreground">since</td>
                    <td className="py-2 pr-4">ISO date</td>
                    <td className="py-2 pr-4">—</td>
                    <td className="py-2">Filter records created after this date</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Test & Examples */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Test & Examples</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="test">
              <TabsList>
                <TabsTrigger value="test">Live Test</TabsTrigger>
                <TabsTrigger value="curl">cURL Example</TabsTrigger>
                <TabsTrigger value="response">Response Format</TabsTrigger>
              </TabsList>

              <TabsContent value="test" className="space-y-3 mt-4">
                <div className="flex items-center gap-3">
                  <select
                    value={testResource}
                    onChange={(e) => setTestResource(e.target.value)}
                    className="border rounded-md px-3 py-2 text-sm bg-background"
                  >
                    <option value="all">All Resources</option>
                    {RESOURCES.map((r) => (
                      <option key={r.key} value={r.key}>{r.label}</option>
                    ))}
                  </select>
                  <Button onClick={testWebhook} disabled={isTesting} className="gap-2">
                    {isTesting ? <RefreshCw className="h-4 w-4 animate-spin" /> : <ExternalLink className="h-4 w-4" />}
                    Test Connectivity
                  </Button>
                </div>
                {testResult.status && (
                  <div className={`p-3 rounded-lg text-sm flex items-start gap-2 ${
                    testResult.status === "success" ? "bg-green-500/10 text-green-700 dark:text-green-400" : "bg-destructive/10 text-destructive"
                  }`}>
                    {testResult.status === "success" ? <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" /> : <XCircle className="h-4 w-4 mt-0.5 shrink-0" />}
                    <span className="break-all">{testResult.message}</span>
                  </div>
                )}
                <p className="text-xs text-muted-foreground">
                  This sends a test request without your real API key, so it should return 401 — confirming the endpoint is live and secure.
                </p>
              </TabsContent>

              <TabsContent value="curl" className="mt-4">
                <div className="relative">
                  <pre className="bg-muted p-4 rounded-lg text-sm font-mono overflow-x-auto whitespace-pre-wrap">{exampleCurl}</pre>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute top-2 right-2"
                    onClick={() => copyToClipboard(exampleCurl, "cURL command")}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </TabsContent>

              <TabsContent value="response" className="mt-4">
                <div className="relative">
                  <pre className="bg-muted p-4 rounded-lg text-sm font-mono overflow-x-auto whitespace-pre-wrap">{exampleResponse}</pre>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute top-2 right-2"
                    onClick={() => copyToClipboard(exampleResponse, "Example response")}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Integration Guide */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">CRM Integration Guide</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <div className="space-y-2">
              <p className="font-medium text-foreground">1. Configure your CRM webhook</p>
              <p>In your CRM, create a new webhook or HTTP integration pointing to the endpoint URL above.</p>
            </div>
            <Separator />
            <div className="space-y-2">
              <p className="font-medium text-foreground">2. Set authentication header</p>
              <p>Add the <code className="bg-muted px-1 rounded font-mono text-xs">x-api-key</code> header with your CRM_API_KEY value.</p>
            </div>
            <Separator />
            <div className="space-y-2">
              <p className="font-medium text-foreground">3. Schedule data sync</p>
              <p>Set your CRM to poll the endpoint at your desired interval (e.g., every hour). Use the <code className="bg-muted px-1 rounded font-mono text-xs">since</code> parameter to only fetch new records.</p>
            </div>
            <Separator />
            <div className="space-y-2">
              <p className="font-medium text-foreground">4. Handle pagination</p>
              <p>For large datasets, use <code className="bg-muted px-1 rounded font-mono text-xs">limit</code> and <code className="bg-muted px-1 rounded font-mono text-xs">offset</code> to paginate through results.</p>
            </div>
          </CardContent>
        </Card>

        {/* Danger Zone */}
        <Card className="border-destructive/50">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-destructive/10">
                <AlertTriangle className="h-6 w-6 text-destructive" />
              </div>
              <div>
                <CardTitle className="text-lg text-destructive">Danger Zone</CardTitle>
                <CardDescription>Irreversible actions — proceed with extreme caution</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between p-4 rounded-lg border border-destructive/30 bg-destructive/5">
              <div>
                <p className="font-medium text-sm">Delete all webhook-exposed data</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Permanently removes all user activity, test results, learning progress, subscriptions, habits, notebooks, and more. This cannot be undone.
                </p>
              </div>
              <AlertDialog open={deleteOpen} onOpenChange={(open) => { setDeleteOpen(open); if (!open) setConfirmText(""); }}>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" className="gap-2 shrink-0 ml-4">
                    <Trash2 className="h-4 w-4" />
                    Delete All Data
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle className="flex items-center gap-2 text-destructive">
                      <AlertTriangle className="h-5 w-5" />
                      Delete All Webhook Data
                    </AlertDialogTitle>
                    <AlertDialogDescription className="space-y-3">
                      <p>
                        This will permanently delete <strong>all data</strong> exposed through the CRM webhook, including:
                      </p>
                      <ul className="list-disc pl-5 space-y-1 text-sm">
                        <li>User activity logs</li>
                        <li>Mock test results</li>
                        <li>Learning progress & notes</li>
                        <li>Subscriptions</li>
                        <li>Habits & habit logs</li>
                        <li>Todos & notebooks</li>
                        <li>Saved scholarships & internships</li>
                        <li>Research collections</li>
                        <li>Badges & usage records</li>
                      </ul>
                      <p className="font-medium text-destructive">
                        This action is irreversible. User profiles and auth accounts will NOT be deleted.
                      </p>
                      <div className="pt-2">
                        <label className="text-sm font-medium text-foreground">
                          Type <code className="bg-muted px-1.5 py-0.5 rounded font-mono text-xs">DELETE ALL</code> to confirm:
                        </label>
                        <Input
                          value={confirmText}
                          onChange={(e) => setConfirmText(e.target.value)}
                          placeholder="DELETE ALL"
                          className="mt-2 font-mono"
                        />
                      </div>
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <Button
                      variant="destructive"
                      onClick={handleDeleteAllData}
                      disabled={confirmText !== "DELETE ALL" || isDeleting}
                      className="gap-2"
                    >
                      {isDeleting ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                      {isDeleting ? "Deleting..." : "Permanently Delete"}
                    </Button>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
