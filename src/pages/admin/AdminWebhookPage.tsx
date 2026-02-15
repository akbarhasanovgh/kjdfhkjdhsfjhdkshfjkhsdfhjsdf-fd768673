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
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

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
      </div>
    </AdminLayout>
  );
}
