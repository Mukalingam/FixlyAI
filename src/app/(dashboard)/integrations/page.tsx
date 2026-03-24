"use client";

import { useState, useEffect } from "react";
import {
  Plug,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  Headphones,
  LifeBuoy,
  Wrench,
  Server,
  Loader2,
  AlertCircle,
  Key,
  Globe,
  Mail,
  User,
  Eye,
  EyeOff,
  UserPlus,
  Copy,
  Download,
  Check,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useAuth } from "@/hooks/use-auth";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
type IntegrationStatus = "connected" | "not_connected" | "coming_soon";

interface Integration {
  id: string;
  name: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  status: IntegrationStatus;
  lastSync?: string;
  ticketsSynced?: number;
  healthy?: boolean;
  dbId?: string;
}

// ---------------------------------------------------------------------------
// Static integration definitions
// ---------------------------------------------------------------------------
const DEFAULT_INTEGRATIONS: Integration[] = [
  {
    id: "freshdesk",
    name: "Freshdesk",
    description:
      "Sync tickets from Freshdesk and let AI classify, route, and respond to them automatically.",
    icon: Headphones,
    iconBg: "bg-teal-100 text-teal-600",
    status: "not_connected",
  },
  {
    id: "zendesk",
    name: "Zendesk",
    description:
      "Import tickets from Zendesk Support and leverage AI for classification and knowledge base generation.",
    icon: LifeBuoy,
    iconBg: "bg-fixly-100 text-fixly-600",
    status: "not_connected",
  },
  {
    id: "jira-sm",
    name: "Jira Service Management",
    description:
      "Connect Jira SM to sync service requests and incidents with intelligent triage and routing.",
    icon: Wrench,
    iconBg: "bg-fixly-100 text-fixly-600",
    status: "not_connected",
  },
  {
    id: "servicenow",
    name: "ServiceNow",
    description:
      "Integrate with ServiceNow ITSM to automate incident classification and knowledge management.",
    icon: Server,
    iconBg: "bg-purple-100 text-purple-600",
    status: "not_connected",
  },
];

// ---------------------------------------------------------------------------
// Status helpers
// ---------------------------------------------------------------------------
function StatusIndicator({ integration }: { integration: Integration }) {
  if (integration.status === "connected") {
    return (
      <div className="flex items-center gap-1.5">
        <span className="relative flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-400 opacity-75" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-orange-500" />
        </span>
        <span className="text-sm font-medium text-orange-600">Connected</span>
      </div>
    );
  }
  if (integration.status === "coming_soon") {
    return (
      <Badge variant="secondary" className="text-slate-500">
        Coming Soon
      </Badge>
    );
  }
  return (
    <div className="flex items-center gap-1.5">
      <XCircle className="h-4 w-4 text-slate-400" />
      <span className="text-sm text-slate-500">Not Connected</span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Helper: mask an API key / token for display
// ---------------------------------------------------------------------------
function maskSecret(value: string): string {
  if (!value) return "---";
  if (value.length <= 8) return "*".repeat(value.length);
  return value.slice(0, 4) + "*".repeat(value.length - 8) + value.slice(-4);
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
export default function IntegrationsPage() {
  const { user } = useAuth();
  const [integrations, setIntegrations] =
    useState<Integration[]>(DEFAULT_INTEGRATIONS);
  const [connectDialog, setConnectDialog] = useState<string | null>(null);
  const [disconnectDialog, setDisconnectDialog] = useState<string | null>(null);
  const [manageDialog, setManageDialog] = useState<string | null>(null);
  const [manageSyncing, setManageSyncing] = useState(false);
  const [manageLastSync, setManageLastSync] = useState<string | null>(null);

  // Restore connection state from localStorage on mount
  useEffect(() => {
    const configs: { key: string; id: string }[] = [
      { key: "fixly_freshdesk_config", id: "freshdesk" },
      { key: "fixly_zendesk_config", id: "zendesk" },
      { key: "fixly_jira_config", id: "jira-sm" },
      { key: "fixly_servicenow_config", id: "servicenow" },
    ];
    configs.forEach(({ key, id }) => {
      const stored = localStorage.getItem(key);
      if (stored) {
        setIntegrations((prev) =>
          prev.map((i) =>
            i.id === id
              ? {
                  ...i,
                  status: "connected" as IntegrationStatus,
                  lastSync: "Saved",
                  ticketsSynced: 0,
                  healthy: true,
                }
              : i
          )
        );
      }
    });
  }, []);

  // Form state — Freshdesk
  const [freshdeskDomain, setFreshdeskDomain] = useState("");
  const [freshdeskApiKey, setFreshdeskApiKey] = useState("");
  // Form state — Zendesk
  const [zendeskSubdomain, setZendeskSubdomain] = useState("");
  const [zendeskEmail, setZendeskEmail] = useState("");
  const [zendeskApiToken, setZendeskApiToken] = useState("");
  // Form state — Jira
  const [jiraDomain, setJiraDomain] = useState("");
  const [jiraEmail, setJiraEmail] = useState("");
  const [jiraApiToken, setJiraApiToken] = useState("");
  // Form state — ServiceNow
  const [snInstance, setSnInstance] = useState("");
  const [snUsername, setSnUsername] = useState("");
  const [snPassword, setSnPassword] = useState("");

  const [connecting, setConnecting] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);
  const [connectSuccess, setConnectSuccess] = useState(false);

  // Import agents state
  const [importDialog, setImportDialog] = useState<string | null>(null);
  const [importLoading, setImportLoading] = useState(false);
  const [importResults, setImportResults] = useState<{
    message: string;
    results: { name: string; email: string; password: string; role: string; status: string; error?: string }[];
  } | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);

  function resetForm() {
    setFreshdeskDomain("");
    setFreshdeskApiKey("");
    setZendeskSubdomain("");
    setZendeskEmail("");
    setZendeskApiToken("");
    setJiraDomain("");
    setJiraEmail("");
    setJiraApiToken("");
    setSnInstance("");
    setSnUsername("");
    setSnPassword("");
    setConnectError(null);
    setConnectSuccess(false);
    setConnecting(false);
  }

  function openConnect(providerId: string) {
    resetForm();
    setConnectDialog(providerId);
  }

  function closeConnect() {
    setConnectDialog(null);
    resetForm();
  }

  async function handleConnect(providerId: string) {
    setConnecting(true);
    setConnectError(null);

    const orgId = user?.user_metadata?.organization_id || user?.id || null;

    let config: Record<string, string> = {};
    let name = "";

    if (providerId === "freshdesk") {
      if (!freshdeskDomain.trim() || !freshdeskApiKey.trim()) {
        setConnectError("Please fill in all fields.");
        setConnecting(false);
        return;
      }
      config = {
        domain: freshdeskDomain.trim(),
        api_key: freshdeskApiKey.trim(),
      };
      name = `Freshdesk (${freshdeskDomain.trim()})`;
    } else if (providerId === "zendesk") {
      if (
        !zendeskSubdomain.trim() ||
        !zendeskEmail.trim() ||
        !zendeskApiToken.trim()
      ) {
        setConnectError("Please fill in all fields.");
        setConnecting(false);
        return;
      }
      config = {
        subdomain: zendeskSubdomain.trim(),
        email: zendeskEmail.trim(),
        api_token: zendeskApiToken.trim(),
      };
      name = `Zendesk (${zendeskSubdomain.trim()})`;
    } else if (providerId === "jira-sm") {
      if (
        !jiraDomain.trim() ||
        !jiraEmail.trim() ||
        !jiraApiToken.trim()
      ) {
        setConnectError("Please fill in all fields.");
        setConnecting(false);
        return;
      }
      config = {
        domain: jiraDomain.trim(),
        email: jiraEmail.trim(),
        api_token: jiraApiToken.trim(),
      };
      name = `Jira SM (${jiraDomain.trim()})`;
    } else if (providerId === "servicenow") {
      if (
        !snInstance.trim() ||
        !snUsername.trim() ||
        !snPassword.trim()
      ) {
        setConnectError("Please fill in all fields.");
        setConnecting(false);
        return;
      }
      config = {
        instance: snInstance.trim(),
        username: snUsername.trim(),
        password: snPassword.trim(),
      };
      name = `ServiceNow (${snInstance.trim()})`;
    }

    try {
      const res = await fetch("/api/v1/integrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organization_id: orgId,
          provider: providerId,
          name,
          config,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setConnectError(data.error || "Failed to connect. Please try again.");
        setConnecting(false);
        return;
      }

      if (!data.connection_test?.success) {
        const errDetail = data.connection_test?.error || "Unknown error";
        setConnectError(
          `Connection test failed: ${errDetail}. Please double-check your credentials.`
        );
        setConnecting(false);
        return;
      }

      // Store credentials in localStorage for dashboard/tickets to use
      if (providerId === "freshdesk") {
        localStorage.setItem(
          "fixly_freshdesk_config",
          JSON.stringify({ domain: config.domain, api_key: config.api_key })
        );
      } else if (providerId === "zendesk") {
        localStorage.setItem("fixly_zendesk_config", JSON.stringify(config));
      } else if (providerId === "jira-sm") {
        localStorage.setItem("fixly_jira_config", JSON.stringify(config));
      } else if (providerId === "servicenow") {
        localStorage.setItem(
          "fixly_servicenow_config",
          JSON.stringify(config)
        );
      }

      // Update local state to show connected
      setIntegrations((prev) =>
        prev.map((i) =>
          i.id === providerId
            ? {
                ...i,
                status: "connected" as IntegrationStatus,
                lastSync: "Just now",
                ticketsSynced: 0,
                healthy: true,
                dbId: data.integration?.id,
              }
            : i
        )
      );

      setConnectSuccess(true);
      setConnecting(false);

      setTimeout(() => {
        closeConnect();
      }, 1500);
    } catch {
      setConnectError(
        "Network error. Please check your connection and try again."
      );
      setConnecting(false);
    }
  }

  function handleDisconnect(providerId: string) {
    if (providerId === "freshdesk") {
      localStorage.removeItem("fixly_freshdesk_config");
    } else if (providerId === "zendesk") {
      localStorage.removeItem("fixly_zendesk_config");
    } else if (providerId === "jira-sm") {
      localStorage.removeItem("fixly_jira_config");
    } else if (providerId === "servicenow") {
      localStorage.removeItem("fixly_servicenow_config");
    }
    setIntegrations((prev) =>
      prev.map((i) =>
        i.id === providerId
          ? {
              ...i,
              status: "not_connected" as IntegrationStatus,
              lastSync: undefined,
              ticketsSynced: undefined,
              healthy: undefined,
              dbId: undefined,
            }
          : i
      )
    );
    setDisconnectDialog(null);
    setManageDialog(null);
  }

  function getStoredConfig(providerId: string): Record<string, string> | null {
    const keyMap: Record<string, string> = {
      freshdesk: "fixly_freshdesk_config",
      zendesk: "fixly_zendesk_config",
      "jira-sm": "fixly_jira_config",
      servicenow: "fixly_servicenow_config",
    };
    const raw = localStorage.getItem(keyMap[providerId] || "");
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  async function handleSyncNow(providerId: string) {
    setManageSyncing(true);
    try {
      const cfg = getStoredConfig(providerId);
      if (!cfg) return;

      let url = "";
      if (providerId === "freshdesk") {
        url = `/api/v1/freshdesk/sync?domain=${encodeURIComponent(cfg.domain)}&api_key=${encodeURIComponent(cfg.api_key)}`;
      } else if (providerId === "zendesk") {
        url = `/api/v1/zendesk/sync?subdomain=${encodeURIComponent(cfg.subdomain)}&email=${encodeURIComponent(cfg.email)}&api_token=${encodeURIComponent(cfg.api_token)}`;
      } else if (providerId === "jira-sm") {
        url = `/api/v1/jira/sync?domain=${encodeURIComponent(cfg.domain)}&email=${encodeURIComponent(cfg.email)}&api_token=${encodeURIComponent(cfg.api_token)}`;
      } else if (providerId === "servicenow") {
        url = `/api/v1/servicenow/sync?instance=${encodeURIComponent(cfg.instance)}&username=${encodeURIComponent(cfg.username)}&password=${encodeURIComponent(cfg.password)}`;
      }

      const res = await fetch(url);
      const data = await res.json();
      if (data.stats) {
        setIntegrations((prev) =>
          prev.map((i) =>
            i.id === providerId
              ? {
                  ...i,
                  ticketsSynced: data.stats.totalTickets,
                  lastSync: "Just now",
                  healthy: true,
                }
              : i
          )
        );
        setManageLastSync(new Date().toLocaleString());
      }
    } catch {
      // ignore
    } finally {
      setManageSyncing(false);
    }
  }

  async function handleImportAgents(providerId: string) {
    setImportLoading(true);
    setImportResults(null);

    const cfg = getStoredConfig(providerId);
    if (!cfg) {
      setImportLoading(false);
      return;
    }

    try {
      // 1. Fetch agents from the integration
      let agentsUrl = "";
      if (providerId === "freshdesk") {
        agentsUrl = `/api/v1/freshdesk/agents?domain=${encodeURIComponent(cfg.domain)}&api_key=${encodeURIComponent(cfg.api_key)}`;
      } else if (providerId === "zendesk") {
        agentsUrl = `/api/v1/zendesk/agents?subdomain=${encodeURIComponent(cfg.subdomain)}&email=${encodeURIComponent(cfg.email)}&api_token=${encodeURIComponent(cfg.api_token)}`;
      } else {
        setImportLoading(false);
        return;
      }

      const agentsRes = await fetch(agentsUrl);
      const agentsData = await agentsRes.json();

      if (!agentsData.agents || agentsData.agents.length === 0) {
        setImportResults({ message: "No agents found in this integration.", results: [] });
        setImportLoading(false);
        return;
      }

      // 2. Import them as Fixly members
      const importRes = await fetch("/api/v1/auth/import-agents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: providerId,
          agents: agentsData.agents.map((a: { id: string; name: string; email: string }) => ({
            id: a.id,
            name: a.name,
            email: a.email,
          })),
        }),
      });

      const importData = await importRes.json();
      setImportResults(importData);
    } catch {
      setImportResults({ message: "Failed to import agents.", results: [] });
    } finally {
      setImportLoading(false);
    }
  }

  function copyAllCredentials() {
    if (!importResults) return;
    const created = importResults.results.filter((r) => r.status === "created");
    const text = created
      .map((r) => `Name: ${r.name}\nEmail: ${r.email}\nPassword: ${r.password}\n`)
      .join("\n---\n\n");
    navigator.clipboard.writeText(text);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2000);
  }

  function downloadCredentialsCsv() {
    if (!importResults) return;
    const created = importResults.results.filter((r) => r.status === "created");
    const csv = "Name,Email,Password,Role\n" + created
      .map((r) => `"${r.name}","${r.email}","${r.password}","${r.role}"`)
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "fixly-team-credentials.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function renderManageDetails(providerId: string) {
    const cfg = getStoredConfig(providerId);
    if (!cfg) return null;
    const integration = integrations.find((i) => i.id === providerId);

    return (
      <div className="space-y-4">
        <div className="rounded-lg bg-slate-50 p-4 space-y-2 text-sm">
          {providerId === "freshdesk" && (
            <>
              <div className="flex justify-between">
                <span className="text-slate-500">Domain</span>
                <span className="font-medium text-slate-700">{cfg.domain}.freshdesk.com</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">API Key</span>
                <span className="font-mono text-slate-700">{maskSecret(cfg.api_key)}</span>
              </div>
            </>
          )}
          {providerId === "zendesk" && (
            <>
              <div className="flex justify-between">
                <span className="text-slate-500">Subdomain</span>
                <span className="font-medium text-slate-700">{cfg.subdomain}.zendesk.com</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Email</span>
                <span className="text-slate-700">{cfg.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">API Token</span>
                <span className="font-mono text-slate-700">{maskSecret(cfg.api_token)}</span>
              </div>
            </>
          )}
          {providerId === "jira-sm" && (
            <>
              <div className="flex justify-between">
                <span className="text-slate-500">Domain</span>
                <span className="font-medium text-slate-700">{cfg.domain}.atlassian.net</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Email</span>
                <span className="text-slate-700">{cfg.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">API Token</span>
                <span className="font-mono text-slate-700">{maskSecret(cfg.api_token)}</span>
              </div>
            </>
          )}
          {providerId === "servicenow" && (
            <>
              <div className="flex justify-between">
                <span className="text-slate-500">Instance</span>
                <span className="font-medium text-slate-700">{cfg.instance}.service-now.com</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Username</span>
                <span className="text-slate-700">{cfg.username}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Password</span>
                <span className="font-mono text-slate-700">{maskSecret(cfg.password)}</span>
              </div>
            </>
          )}
        </div>

        <div className="rounded-lg border border-slate-200 p-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-500">Last Sync</span>
            <span className="text-slate-700">{manageLastSync || integration?.lastSync || "---"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Tickets Synced</span>
            <span className="text-slate-700">{integration?.ticketsSynced?.toLocaleString() ?? "---"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Status</span>
            <Badge variant="success">Healthy</Badge>
          </div>
        </div>

        <div className="flex items-center gap-2 pt-2 flex-wrap">
          <Button
            size="sm"
            onClick={() => handleSyncNow(providerId)}
            disabled={manageSyncing}
          >
            {manageSyncing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Syncing...
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4" />
                Sync Now
              </>
            )}
          </Button>
          {(providerId === "freshdesk" || providerId === "zendesk") && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setImportResults(null);
                setCopiedAll(false);
                setImportDialog(providerId);
              }}
            >
              <UserPlus className="h-4 w-4" />
              Import Agents
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="text-red-600 hover:text-red-700 hover:bg-red-50 ml-auto"
            onClick={() => handleDisconnect(providerId)}
          >
            Disconnect
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-fixly-100">
          <Plug className="h-5 w-5 text-fixly-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#38240D]">
            Integrations
          </h1>
          <p className="text-sm text-slate-500">
            Connect your helpdesk tools to unlock intelligent support
          </p>
        </div>
      </div>

      {/* Integration Cards */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {integrations.map((integration) => {
          const Icon = integration.icon;
          const isComingSoon = integration.status === "coming_soon";
          const isConnected = integration.status === "connected";

          return (
            <Card
              key={integration.id}
              className={`transition-shadow ${
                isComingSoon ? "opacity-75" : "hover:shadow-md"
              }`}
            >
              <CardContent className="p-6">
                {/* Top row: icon + status */}
                <div className="flex items-start justify-between">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl ${integration.iconBg}`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <StatusIndicator integration={integration} />
                </div>

                {/* Name + description */}
                <h3 className="mt-4 text-lg font-semibold text-[#38240D]">
                  {integration.name}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-500">
                  {integration.description}
                </p>

                {/* Connected details */}
                {isConnected && (
                  <div className="mt-4 flex flex-wrap items-center gap-4 rounded-lg bg-slate-50 px-4 py-3 text-sm">
                    <div className="flex items-center gap-1.5 text-slate-600">
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Last sync: {integration.lastSync}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-600">
                      <CheckCircle2 className="h-3.5 w-3.5 text-orange-500" />
                      <span>
                        {integration.ticketsSynced?.toLocaleString()} tickets
                        synced
                      </span>
                    </div>
                    {integration.healthy && (
                      <Badge variant="success" className="ml-auto">
                        Healthy
                      </Badge>
                    )}
                  </div>
                )}

                {/* Action button */}
                <div className="mt-5">
                  {isConnected ? (
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setManageLastSync(null);
                          setManageDialog(integration.id);
                        }}
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Manage
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        onClick={() => setDisconnectDialog(integration.id)}
                      >
                        Disconnect
                      </Button>
                    </div>
                  ) : isComingSoon ? (
                    <Button variant="outline" size="sm" disabled>
                      <Clock className="h-3.5 w-3.5" />
                      Notify Me
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => openConnect(integration.id)}
                    >
                      <Plug className="h-3.5 w-3.5" />
                      Connect
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* ---- Freshdesk Connect Dialog ---- */}
      <Dialog open={connectDialog === "freshdesk"} onClose={closeConnect}>
        <DialogContent>
          <DialogHeader onClose={closeConnect}>
            <DialogTitle>Connect Freshdesk</DialogTitle>
            <DialogDescription>
              Enter your Freshdesk subdomain and API key to start syncing
              tickets.
            </DialogDescription>
          </DialogHeader>

          {connectSuccess ? (
            <div className="flex flex-col items-center py-6 text-center">
              <CheckCircle2 className="h-12 w-12 text-orange-500" />
              <p className="mt-3 text-lg font-semibold text-[#38240D]">
                Connected successfully!
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Your Freshdesk tickets will start syncing shortly.
              </p>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleConnect("freshdesk");
              }}
              className="space-y-4"
            >
              {connectError && (
                <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-600">
                  <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                  <span>{connectError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700">
                  Freshdesk Subdomain
                </label>
                <div className="flex items-center gap-0">
                  <div className="relative flex-1">
                    <Globe className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      placeholder="yourcompany"
                      value={freshdeskDomain}
                      onChange={(e) => setFreshdeskDomain(e.target.value)}
                      className="pl-10 rounded-r-none"
                      disabled={connecting}
                    />
                  </div>
                  <span className="flex h-10 items-center rounded-r-lg border border-l-0 border-slate-200 bg-slate-50 px-3 text-sm text-slate-500">
                    .freshdesk.com
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Just enter the subdomain — e.g. for yourcompany.freshdesk.com enter <strong>yourcompany</strong>
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700">
                  API Key
                </label>
                <div className="relative">
                  <Key className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    type="password"
                    placeholder="Your Freshdesk API key"
                    value={freshdeskApiKey}
                    onChange={(e) => setFreshdeskApiKey(e.target.value)}
                    className="pl-10"
                    disabled={connecting}
                  />
                </div>
                <p className="text-xs text-slate-400">
                  Find this in Freshdesk → Profile Settings → Your API Key
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeConnect}
                  disabled={connecting}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={connecting}>
                  {connecting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Testing connection...
                    </>
                  ) : (
                    <>
                      <Plug className="h-4 w-4" />
                      Connect
                    </>
                  )}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* ---- Zendesk Connect Dialog ---- */}
      <Dialog open={connectDialog === "zendesk"} onClose={closeConnect}>
        <DialogContent>
          <DialogHeader onClose={closeConnect}>
            <DialogTitle>Connect Zendesk</DialogTitle>
            <DialogDescription>
              Enter your Zendesk subdomain, email, and API token to start
              syncing tickets.
            </DialogDescription>
          </DialogHeader>

          {connectSuccess ? (
            <div className="flex flex-col items-center py-6 text-center">
              <CheckCircle2 className="h-12 w-12 text-orange-500" />
              <p className="mt-3 text-lg font-semibold text-[#38240D]">
                Connected successfully!
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Your Zendesk tickets will start syncing shortly.
              </p>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleConnect("zendesk");
              }}
              className="space-y-4"
            >
              {connectError && (
                <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-600">
                  <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                  <span>{connectError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700">
                  Zendesk Subdomain
                </label>
                <div className="relative">
                  <Globe className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    placeholder="your-company"
                    value={zendeskSubdomain}
                    onChange={(e) => setZendeskSubdomain(e.target.value)}
                    className="pl-10"
                    disabled={connecting}
                  />
                </div>
                <p className="text-xs text-slate-400">
                  The subdomain from your-company.zendesk.com
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700">
                  Admin Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    type="email"
                    placeholder="admin@your-company.com"
                    value={zendeskEmail}
                    onChange={(e) => setZendeskEmail(e.target.value)}
                    className="pl-10"
                    disabled={connecting}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700">
                  API Token
                </label>
                <div className="relative">
                  <Key className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    type="password"
                    placeholder="Your Zendesk API token"
                    value={zendeskApiToken}
                    onChange={(e) => setZendeskApiToken(e.target.value)}
                    className="pl-10"
                    disabled={connecting}
                  />
                </div>
                <p className="text-xs text-slate-400">
                  Find this in Zendesk → Admin → Channels → API
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeConnect}
                  disabled={connecting}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={connecting}>
                  {connecting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Testing connection...
                    </>
                  ) : (
                    <>
                      <Plug className="h-4 w-4" />
                      Connect
                    </>
                  )}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* ---- Jira SM Connect Dialog ---- */}
      <Dialog open={connectDialog === "jira-sm"} onClose={closeConnect}>
        <DialogContent>
          <DialogHeader onClose={closeConnect}>
            <DialogTitle>Connect Jira Service Management</DialogTitle>
            <DialogDescription>
              Enter your Jira domain, email, and API token to start syncing
              issues.
            </DialogDescription>
          </DialogHeader>

          {connectSuccess ? (
            <div className="flex flex-col items-center py-6 text-center">
              <CheckCircle2 className="h-12 w-12 text-orange-500" />
              <p className="mt-3 text-lg font-semibold text-[#38240D]">
                Connected successfully!
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Your Jira issues will start syncing shortly.
              </p>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleConnect("jira-sm");
              }}
              className="space-y-4"
            >
              {connectError && (
                <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-600">
                  <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                  <span>{connectError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700">
                  Jira Domain
                </label>
                <div className="flex items-center gap-0">
                  <div className="relative flex-1">
                    <Globe className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      placeholder="your-company"
                      value={jiraDomain}
                      onChange={(e) => setJiraDomain(e.target.value)}
                      className="pl-10 rounded-r-none"
                      disabled={connecting}
                    />
                  </div>
                  <span className="flex h-10 items-center rounded-r-lg border border-l-0 border-slate-200 bg-slate-50 px-3 text-sm text-slate-500">
                    .atlassian.net
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Just the subdomain — e.g. for your-company.atlassian.net enter <strong>your-company</strong>
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    type="email"
                    placeholder="admin@your-company.com"
                    value={jiraEmail}
                    onChange={(e) => setJiraEmail(e.target.value)}
                    className="pl-10"
                    disabled={connecting}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700">
                  API Token
                </label>
                <div className="relative">
                  <Key className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    type="password"
                    placeholder="Your Jira API token"
                    value={jiraApiToken}
                    onChange={(e) => setJiraApiToken(e.target.value)}
                    className="pl-10"
                    disabled={connecting}
                  />
                </div>
                <p className="text-xs text-slate-400">
                  Generate at id.atlassian.com → Security → API tokens
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeConnect}
                  disabled={connecting}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={connecting}>
                  {connecting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Testing connection...
                    </>
                  ) : (
                    <>
                      <Plug className="h-4 w-4" />
                      Connect
                    </>
                  )}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* ---- ServiceNow Connect Dialog ---- */}
      <Dialog open={connectDialog === "servicenow"} onClose={closeConnect}>
        <DialogContent>
          <DialogHeader onClose={closeConnect}>
            <DialogTitle>Connect ServiceNow</DialogTitle>
            <DialogDescription>
              Enter your ServiceNow instance name, username, and password to
              start syncing incidents.
            </DialogDescription>
          </DialogHeader>

          {connectSuccess ? (
            <div className="flex flex-col items-center py-6 text-center">
              <CheckCircle2 className="h-12 w-12 text-orange-500" />
              <p className="mt-3 text-lg font-semibold text-[#38240D]">
                Connected successfully!
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Your ServiceNow incidents will start syncing shortly.
              </p>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleConnect("servicenow");
              }}
              className="space-y-4"
            >
              {connectError && (
                <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-600">
                  <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                  <span>{connectError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700">
                  Instance Name
                </label>
                <div className="flex items-center gap-0">
                  <div className="relative flex-1">
                    <Globe className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      placeholder="your-instance"
                      value={snInstance}
                      onChange={(e) => setSnInstance(e.target.value)}
                      className="pl-10 rounded-r-none"
                      disabled={connecting}
                    />
                  </div>
                  <span className="flex h-10 items-center rounded-r-lg border border-l-0 border-slate-200 bg-slate-50 px-3 text-sm text-slate-500">
                    .service-now.com
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Just the instance name — e.g. for dev12345.service-now.com enter <strong>dev12345</strong>
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700">
                  Username
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    placeholder="admin"
                    value={snUsername}
                    onChange={(e) => setSnUsername(e.target.value)}
                    className="pl-10"
                    disabled={connecting}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700">
                  Password
                </label>
                <div className="relative">
                  <Key className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    type="password"
                    placeholder="Your ServiceNow password"
                    value={snPassword}
                    onChange={(e) => setSnPassword(e.target.value)}
                    className="pl-10"
                    disabled={connecting}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeConnect}
                  disabled={connecting}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={connecting}>
                  {connecting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Testing connection...
                    </>
                  ) : (
                    <>
                      <Plug className="h-4 w-4" />
                      Connect
                    </>
                  )}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* ---- Manage Dialog ---- */}
      <Dialog
        open={manageDialog !== null}
        onClose={() => setManageDialog(null)}
      >
        <DialogContent>
          <DialogHeader onClose={() => setManageDialog(null)}>
            <DialogTitle>
              Manage{" "}
              {integrations.find((i) => i.id === manageDialog)?.name || "Integration"}
            </DialogTitle>
            <DialogDescription>
              View connection details, sync status, and manage your integration.
            </DialogDescription>
          </DialogHeader>
          {manageDialog && renderManageDetails(manageDialog)}
        </DialogContent>
      </Dialog>

      {/* ---- Disconnect Confirmation Dialog ---- */}
      <Dialog
        open={disconnectDialog !== null}
        onClose={() => setDisconnectDialog(null)}
      >
        <DialogContent>
          <DialogHeader onClose={() => setDisconnectDialog(null)}>
            <DialogTitle>Disconnect Integration</DialogTitle>
            <DialogDescription>
              Are you sure you want to disconnect this integration? Ticket
              syncing will stop immediately.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setDisconnectDialog(null)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() =>
                disconnectDialog && handleDisconnect(disconnectDialog)
              }
            >
              Disconnect
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ---- Import Agents Dialog ---- */}
      <Dialog
        open={importDialog !== null}
        onClose={() => setImportDialog(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader onClose={() => setImportDialog(null)}>
            <DialogTitle>
              <span className="flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-fixly-600" />
                Import Agents from{" "}
                {integrations.find((i) => i.id === importDialog)?.name || "Integration"}
              </span>
            </DialogTitle>
            <DialogDescription>
              Fetch agents from your connected platform and automatically create Fixly accounts with
              Tickets, Chatbot, and Agents access.
            </DialogDescription>
          </DialogHeader>

          {!importResults && !importLoading && (
            <div className="space-y-4 pt-2">
              <p className="text-sm text-slate-600">
                This will create Fixly accounts for all agents found in your{" "}
                {integrations.find((i) => i.id === importDialog)?.name} instance.
                Each agent will receive the <strong>Agent</strong> role with access to
                Tickets, Chatbot, and Agents features.
              </p>
              <p className="text-sm text-slate-500">
                A secure random password will be generated for each account. You can copy or
                download all credentials to share with your team.
              </p>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setImportDialog(null)}>
                  Cancel
                </Button>
                <Button
                  onClick={() => importDialog && handleImportAgents(importDialog)}
                >
                  <UserPlus className="h-4 w-4" />
                  Import Agents
                </Button>
              </div>
            </div>
          )}

          {importLoading && (
            <div className="flex flex-col items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-fixly-500" />
              <p className="mt-3 text-sm text-slate-500">
                Fetching agents and creating accounts...
              </p>
            </div>
          )}

          {importResults && (
            <div className="space-y-4 pt-2">
              {/* Summary */}
              <div className="rounded-lg bg-fixly-50 border border-fixly-200 p-3">
                <p className="text-sm font-medium text-fixly-800">
                  {importResults.message}
                </p>
              </div>

              {/* Credentials table */}
              {importResults.results.length > 0 && (
                <div className="rounded-lg border border-slate-200 overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-slate-500">Name</th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-slate-500">Email</th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-slate-500">Password</th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-slate-500">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {importResults.results.map((r, idx) => (
                        <tr key={idx}>
                          <td className="px-3 py-2 text-slate-700">{r.name}</td>
                          <td className="px-3 py-2 text-slate-600 text-xs">{r.email}</td>
                          <td className="px-3 py-2 font-mono text-xs text-slate-700">
                            {r.status === "created" ? r.password : "—"}
                          </td>
                          <td className="px-3 py-2">
                            {r.status === "created" && (
                              <Badge className="bg-green-100 text-green-700 border-green-200 text-[10px]">
                                Created
                              </Badge>
                            )}
                            {r.status === "exists" && (
                              <Badge className="bg-amber-100 text-amber-700 border-amber-200 text-[10px]">
                                Exists
                              </Badge>
                            )}
                            {r.status === "failed" && (
                              <Badge className="bg-red-100 text-red-700 border-red-200 text-[10px]">
                                Failed
                              </Badge>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Action buttons */}
              {importResults.results.some((r) => r.status === "created") && (
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="outline" onClick={copyAllCredentials}>
                    {copiedAll ? (
                      <>
                        <Check className="h-4 w-4 text-green-600" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        Copy All
                      </>
                    )}
                  </Button>
                  <Button size="sm" variant="outline" onClick={downloadCredentialsCsv}>
                    <Download className="h-4 w-4" />
                    Download CSV
                  </Button>
                </div>
              )}

              <div className="flex justify-end">
                <Button onClick={() => setImportDialog(null)}>Done</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
