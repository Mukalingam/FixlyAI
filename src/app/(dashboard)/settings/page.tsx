"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Settings,
  Building2,
  Sparkles,
  Users,
  CreditCard,
  UserPlus,
  Shield,
  Trash2,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Copy,
  Eye,
  EyeOff,
  Pencil,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useAuth } from "@/hooks/use-auth";

interface DBMember {
  id: string;
  email: string;
  full_name: string;
  role: string;
  permissions: Record<string, boolean> | null;
  avatar_url: string | null;
  created_at: string;
}

const ROLE_COLORS: Record<string, string> = {
  owner: "bg-amber-100 text-amber-700 border-amber-200",
  admin: "bg-fixly-100 text-fixly-700 border-fixly-200",
  manager: "bg-teal-100 text-teal-700 border-teal-200",
  agent: "bg-orange-100 text-orange-700 border-orange-200",
  viewer: "bg-slate-100 text-slate-600 border-slate-200",
};

const FEATURES = [
  { key: "tickets", label: "Ticket Classifier" },
  { key: "chatbot", label: "Chatbot" },
  { key: "analytics", label: "Analytics" },
  { key: "agents", label: "Agents" },
  { key: "insights", label: "Insights" },
  { key: "knowledge_base", label: "Knowledge Base" },
];

const ALL_FEATURES_ON = Object.fromEntries(FEATURES.map((f) => [f.key, true]));

export default function SettingsPage() {
  const { user, profile } = useAuth();
  const [threshold, setThreshold] = useState(80);
  const [autoClassify, setAutoClassify] = useState(true);
  const [orgName, setOrgName] = useState("");
  const [orgIndustry, setOrgIndustry] = useState("");
  const [orgSize, setOrgSize] = useState("");
  const [orgSaved, setOrgSaved] = useState(false);

  // Team management — loaded from DB
  const [teamMembers, setTeamMembers] = useState<DBMember[]>([]);
  const [teamLoading, setTeamLoading] = useState(true);

  // Add member dialog
  const [inviteDialog, setInviteDialog] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [invitePassword, setInvitePassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [inviteRole, setInviteRole] = useState("agent");
  const [invitePermissions, setInvitePermissions] = useState<Record<string, boolean>>({ ...ALL_FEATURES_ON });
  const [inviting, setInviting] = useState(false);
  const [inviteSuccess, setInviteSuccess] = useState(false);
  const [inviteError, setInviteError] = useState("");
  const [createdCredentials, setCreatedCredentials] = useState<{
    email: string;
    password: string;
    name: string;
    role: string;
  } | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Edit permissions dialog
  const [editMember, setEditMember] = useState<DBMember | null>(null);
  const [editPermissions, setEditPermissions] = useState<Record<string, boolean>>({ ...ALL_FEATURES_ON });
  const [editSaving, setEditSaving] = useState(false);

  // Remove dialog
  const [removeDialog, setRemoveDialog] = useState<string | null>(null);
  const [removeLoading, setRemoveLoading] = useState(false);

  // Is the current user an owner or admin?
  const isOwnerOrAdmin = profile?.role === "owner" || profile?.role === "admin";

  // Load team members from DB
  const loadMembers = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/auth/members", { credentials: "include", cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setTeamMembers(data.members ?? []);
      }
    } catch {
      // Failed to load
    } finally {
      setTeamLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  // Load org/AI settings from localStorage (non-critical data)
  useEffect(() => {
    const orgData = localStorage.getItem("fixly_org_settings");
    if (orgData) {
      const org = JSON.parse(orgData);
      setOrgName(org.name || "");
      setOrgIndustry(org.industry || "");
      setOrgSize(org.size || "");
    }
    const aiConfig = localStorage.getItem("fixly_ai_config");
    if (aiConfig) {
      const config = JSON.parse(aiConfig);
      setThreshold(config.threshold ?? 80);
      setAutoClassify(config.autoClassify ?? true);
    }
  }, []);

  function saveOrgSettings() {
    localStorage.setItem(
      "fixly_org_settings",
      JSON.stringify({ name: orgName, industry: orgIndustry, size: orgSize })
    );
    setOrgSaved(true);
    setTimeout(() => setOrgSaved(false), 2000);
  }

  function saveAIConfig(newThreshold: number, newAutoClassify: boolean) {
    localStorage.setItem(
      "fixly_ai_config",
      JSON.stringify({ threshold: newThreshold, autoClassify: newAutoClassify })
    );
  }

  // ---- Create Member ----
  async function handleCreateMember() {
    if (!inviteEmail.trim() || !inviteName.trim() || !invitePassword.trim()) return;
    if (invitePassword.length < 6) {
      setInviteError("Password must be at least 6 characters");
      return;
    }
    setInviting(true);
    setInviteError("");

    try {
      const res = await fetch("/api/v1/auth/create-member", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: inviteEmail.trim(),
          password: invitePassword,
          full_name: inviteName.trim(),
          role: inviteRole,
          permissions: inviteRole === "admin" ? null : invitePermissions,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setInviteError(data.error || "Failed to create member");
        setInviting(false);
        return;
      }

      // Refresh member list from DB
      await loadMembers();

      setCreatedCredentials({
        email: inviteEmail.trim(),
        password: invitePassword,
        name: inviteName.trim(),
        role: inviteRole,
      });
      setInviteSuccess(true);
      setInviting(false);
    } catch {
      setInviteError("Network error. Please try again.");
      setInviting(false);
    }
  }

  function closeInviteDialog() {
    setInviteDialog(false);
    setInviteEmail("");
    setInviteName("");
    setInvitePassword("");
    setShowPassword(false);
    setInviteRole("agent");
    setInvitePermissions({ ...ALL_FEATURES_ON });
    setInviteSuccess(false);
    setInviteError("");
    setCreatedCredentials(null);
    setCopiedField(null);
  }

  async function copyToClipboard(text: string, field: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Fallback
    }
  }

  // ---- Edit Role (inline dropdown) ----
  async function handleRoleChange(memberId: string, newRole: string) {
    // Optimistic update
    setTeamMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, role: newRole, permissions: newRole === "admin" ? null : m.permissions } : m))
    );

    try {
      const res = await fetch("/api/v1/auth/edit-member", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ member_id: memberId, role: newRole }),
      });
      if (!res.ok) {
        // Revert on failure
        await loadMembers();
      }
    } catch {
      await loadMembers();
    }
  }

  // ---- Edit Permissions Dialog ----
  function openEditPermissions(member: DBMember) {
    setEditMember(member);
    setEditPermissions(member.permissions ? { ...ALL_FEATURES_ON, ...member.permissions } : { ...ALL_FEATURES_ON });
  }

  async function saveEditPermissions() {
    if (!editMember) return;
    setEditSaving(true);
    try {
      const res = await fetch("/api/v1/auth/edit-member", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ member_id: editMember.id, permissions: editPermissions }),
      });
      if (res.ok) {
        await loadMembers();
        setEditMember(null);
      }
    } catch {
      // Failed
    } finally {
      setEditSaving(false);
    }
  }

  // ---- Remove Member ----
  async function handleRemoveMember(memberId: string) {
    setRemoveLoading(true);
    try {
      const res = await fetch("/api/v1/auth/delete-member", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ member_id: memberId }),
      });
      if (res.ok) {
        await loadMembers();
      }
    } catch {
      // Failed
    } finally {
      setRemoveLoading(false);
      setRemoveDialog(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-fixly-100">
          <Settings className="h-5 w-5 text-fixly-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#38240D]">
            Settings
          </h1>
          <p className="text-sm text-slate-500">
            Manage your organization, AI configuration, and team
          </p>
        </div>
      </div>

      {/* Organization */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-slate-500" />
            <CardTitle>Organization</CardTitle>
          </div>
          <CardDescription>
            Your organization details and configuration
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 max-w-2xl">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700">
                Organization Name
              </label>
              <Input
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder="Your Company"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700">
                Industry
              </label>
              <select
                value={orgIndustry}
                onChange={(e) => setOrgIndustry(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-fixly-500 focus:outline-none focus:ring-1 focus:ring-fixly-500"
              >
                <option value="">Select industry</option>
                <option value="technology">Technology</option>
                <option value="healthcare">Healthcare</option>
                <option value="finance">Finance</option>
                <option value="education">Education</option>
                <option value="retail">Retail</option>
                <option value="manufacturing">Manufacturing</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700">
                Organization Size
              </label>
              <select
                value={orgSize}
                onChange={(e) => setOrgSize(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-fixly-500 focus:outline-none focus:ring-1 focus:ring-fixly-500"
              >
                <option value="">Select size</option>
                <option value="1-10">1-10 employees</option>
                <option value="11-50">11-50 employees</option>
                <option value="51-200">51-200 employees</option>
                <option value="201-1000">201-1,000 employees</option>
                <option value="1000+">1,000+ employees</option>
              </select>
            </div>
            <div className="flex items-end">
              <Button onClick={saveOrgSettings} className="gap-2">
                {orgSaved ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    Saved
                  </>
                ) : (
                  "Save Changes"
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* AI Configuration */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-slate-500" />
            <CardTitle>AI Configuration</CardTitle>
          </div>
          <CardDescription>
            Fine-tune how the AI classifies and routes tickets
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="max-w-md space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-700">
                Classification Confidence Threshold
              </label>
              <span className="rounded-md bg-fixly-50 px-2.5 py-1 text-sm font-bold text-fixly-700">
                {threshold}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={threshold}
              onChange={(e) => {
                const val = Number(e.target.value);
                setThreshold(val);
                saveAIConfig(val, autoClassify);
              }}
              className="w-full h-2 rounded-full appearance-none cursor-pointer bg-slate-200 accent-fixly-600"
            />
            <div className="flex justify-between text-xs text-slate-400">
              <span>0% - Accept all</span>
              <span>100% - Only high confidence</span>
            </div>
            <p className="text-sm text-slate-500">
              Tickets classified below this threshold will be flagged for manual
              review.
            </p>
          </div>

          <div className="flex items-center justify-between max-w-md">
            <div>
              <p className="text-sm font-medium text-slate-700">
                Auto-classify new tickets
              </p>
              <p className="text-xs text-slate-500">
                Automatically classify tickets when they are synced
              </p>
            </div>
            <button
              onClick={() => {
                const newVal = !autoClassify;
                setAutoClassify(newVal);
                saveAIConfig(threshold, newVal);
              }}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                autoClassify ? "bg-fixly-600" : "bg-slate-300"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                  autoClassify ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Team Members */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-slate-500" />
              <CardTitle>Team Members</CardTitle>
            </div>
            {isOwnerOrAdmin && (
              <Button
                size="sm"
                onClick={() => setInviteDialog(true)}
                className="gap-1.5"
              >
                <UserPlus className="h-4 w-4" />
                Add Member
              </Button>
            )}
          </div>
          <CardDescription>
            People who have access to your organization
          </CardDescription>
        </CardHeader>
        <CardContent>
          {teamLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
              <span className="ml-2 text-sm text-slate-500">Loading team...</span>
            </div>
          ) : teamMembers.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No team members yet. Add people to your organization.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="pb-3 pr-4 text-left font-medium text-slate-500">Name</th>
                    <th className="pb-3 pr-4 text-left font-medium text-slate-500">Email</th>
                    <th className="pb-3 pr-4 text-left font-medium text-slate-500">Role</th>
                    <th className="pb-3 pr-4 text-left font-medium text-slate-500">Access</th>
                    <th className="pb-3 text-right font-medium text-slate-500">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {teamMembers.map((member) => (
                    <tr key={member.id} className="group">
                      <td className="py-3 pr-4 font-medium text-[#38240D]">
                        {member.full_name}
                      </td>
                      <td className="py-3 pr-4 text-slate-500">
                        {member.email}
                      </td>
                      <td className="py-3 pr-4">
                        {member.role === "owner" || !isOwnerOrAdmin ? (
                          <Badge className={`border capitalize ${ROLE_COLORS[member.role] || ROLE_COLORS.viewer}`}>
                            {member.role}
                          </Badge>
                        ) : (
                          <select
                            value={member.role}
                            onChange={(e) => handleRoleChange(member.id, e.target.value)}
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium capitalize focus:border-fixly-500 focus:outline-none"
                          >
                            <option value="admin">Admin</option>
                            <option value="manager">Manager</option>
                            <option value="agent">Agent</option>
                            <option value="viewer">Viewer</option>
                          </select>
                        )}
                      </td>
                      <td className="py-3 pr-4">
                        {member.role === "owner" || member.role === "admin" ? (
                          <span className="text-xs text-slate-400">Full access</span>
                        ) : member.permissions ? (
                          <div className="flex flex-wrap gap-1">
                            {FEATURES.filter((f) => member.permissions?.[f.key]).map((f) => (
                              <span key={f.key} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                                {f.label}
                              </span>
                            ))}
                            {FEATURES.every((f) => !member.permissions?.[f.key]) && (
                              <span className="text-xs text-slate-400">No features</span>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Full access</span>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        {member.role !== "owner" && isOwnerOrAdmin && (
                          <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            {member.role !== "admin" && (
                              <button
                                onClick={() => openEditPermissions(member)}
                                className="p-1 text-slate-400 hover:text-fixly-600 transition-colors"
                                title="Edit permissions"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                            )}
                            <button
                              onClick={() => setRemoveDialog(member.id)}
                              className="p-1 text-slate-400 hover:text-red-600 transition-colors"
                              title="Remove member"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Billing */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-slate-500" />
            <CardTitle>Billing</CardTitle>
          </div>
          <CardDescription>
            Manage your subscription and payment method
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between rounded-lg bg-slate-50 px-5 py-4">
            <div>
              <p className="text-sm font-medium text-[#38240D]">Free Trial</p>
              <p className="mt-0.5 text-sm text-slate-500">
                14-day free trial active
              </p>
            </div>
            <Button variant="outline" size="sm">
              Upgrade Plan
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Add Member Dialog */}
      <Dialog open={inviteDialog} onClose={() => closeInviteDialog()}>
        <DialogContent>
          <DialogHeader onClose={() => closeInviteDialog()}>
            <DialogTitle>
              {inviteSuccess ? "Member Created" : "Add Team Member"}
            </DialogTitle>
            <DialogDescription>
              {inviteSuccess
                ? "Share these login credentials with the new member"
                : "Create a new account for your team member"}
            </DialogDescription>
          </DialogHeader>

          {inviteSuccess && createdCredentials ? (
            <div className="space-y-4">
              <div className="flex flex-col items-center py-4 text-center">
                <CheckCircle2 className="h-12 w-12 text-orange-500" />
                <p className="mt-3 text-lg font-semibold text-[#38240D]">
                  Account created successfully!
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Share the credentials below with{" "}
                  <strong>{createdCredentials.name}</strong> so they can log in.
                </p>
              </div>

              <div className="rounded-lg border border-fixly-200 bg-fixly-50 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Name</p>
                    <p className="text-sm font-medium text-[#38240D]">{createdCredentials.name}</p>
                  </div>
                  <Badge className={`border capitalize ${ROLE_COLORS[createdCredentials.role]}`}>
                    {createdCredentials.role}
                  </Badge>
                </div>

                <div className="space-y-1">
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Email</p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 rounded bg-white px-3 py-1.5 text-sm font-mono text-slate-800 border border-slate-200">
                      {createdCredentials.email}
                    </code>
                    <button
                      onClick={() => copyToClipboard(createdCredentials.email, "email")}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-white hover:text-slate-600 transition-colors"
                    >
                      {copiedField === "email" ? <CheckCircle2 className="h-4 w-4 text-orange-500" /> : <Copy className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Password</p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 rounded bg-white px-3 py-1.5 text-sm font-mono text-slate-800 border border-slate-200">
                      {createdCredentials.password}
                    </code>
                    <button
                      onClick={() => copyToClipboard(createdCredentials.password, "password")}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-white hover:text-slate-600 transition-colors"
                    >
                      {copiedField === "password" ? <CheckCircle2 className="h-4 w-4 text-orange-500" /> : <Copy className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  onClick={() => {
                    const text = `Fixly AI Login Credentials\n\nName: ${createdCredentials.name}\nEmail: ${createdCredentials.email}\nPassword: ${createdCredentials.password}\nRole: ${createdCredentials.role}\n\nLogin at: ${window.location.origin}/login`;
                    copyToClipboard(text, "all");
                  }}
                  className="w-full mt-2 flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <Copy className="h-4 w-4" />
                  {copiedField === "all" ? "Copied all credentials!" : "Copy all credentials"}
                </button>
              </div>

              <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 p-3">
                <AlertCircle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                <p className="text-xs text-amber-700">
                  Make sure to share these credentials securely. The password
                  cannot be retrieved later. The member can change it after logging in.
                </p>
              </div>

              <div className="flex justify-end pt-1">
                <Button onClick={closeInviteDialog}>Done</Button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleCreateMember();
              }}
              className="space-y-4"
            >
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700">Full Name</label>
                <Input value={inviteName} onChange={(e) => setInviteName(e.target.value)} placeholder="John Doe" disabled={inviting} required />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700">Email Address</label>
                <Input type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="john@company.com" disabled={inviting} required />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700">Password</label>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={invitePassword}
                    onChange={(e) => setInvitePassword(e.target.value)}
                    placeholder="Min. 6 characters"
                    disabled={inviting}
                    required
                    minLength={6}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <p className="text-xs text-slate-400">You will share this password with the team member</p>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700">Role</label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                  disabled={inviting}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-fixly-500 focus:outline-none focus:ring-1 focus:ring-fixly-500"
                >
                  <option value="admin">Admin - Full access</option>
                  <option value="manager">Manager - Manage tickets and team</option>
                  <option value="agent">Agent - Work on tickets</option>
                  <option value="viewer">Viewer - Read-only access</option>
                </select>
              </div>

              {inviteRole !== "admin" && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700 flex items-center gap-1.5">
                    <Shield className="h-4 w-4 text-slate-400" />
                    Feature Permissions
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {FEATURES.map((feature) => (
                      <label
                        key={feature.key}
                        className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm cursor-pointer hover:bg-slate-50"
                      >
                        <input
                          type="checkbox"
                          checked={invitePermissions[feature.key]}
                          onChange={(e) =>
                            setInvitePermissions((prev) => ({ ...prev, [feature.key]: e.target.checked }))
                          }
                          className="h-4 w-4 rounded border-slate-300 text-fixly-600 focus:ring-fixly-500"
                        />
                        {feature.label}
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {inviteError && (
                <div className="flex items-center gap-2 rounded-lg bg-red-50 border border-red-200 px-3 py-2">
                  <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
                  <p className="text-sm text-red-700">{inviteError}</p>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={closeInviteDialog} disabled={inviting}>
                  Cancel
                </Button>
                <Button type="submit" disabled={inviting} className="gap-1.5">
                  {inviting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Creating Account...
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-4 w-4" />
                      Create Account
                    </>
                  )}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Permissions Dialog */}
      <Dialog open={editMember !== null} onClose={() => setEditMember(null)}>
        <DialogContent>
          <DialogHeader onClose={() => setEditMember(null)}>
            <DialogTitle>Edit Permissions</DialogTitle>
            <DialogDescription>
              Update feature access for {editMember?.full_name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {FEATURES.map((feature) => (
                <label
                  key={feature.key}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm cursor-pointer hover:bg-slate-50"
                >
                  <input
                    type="checkbox"
                    checked={editPermissions[feature.key]}
                    onChange={(e) =>
                      setEditPermissions((prev) => ({ ...prev, [feature.key]: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-slate-300 text-fixly-600 focus:ring-fixly-500"
                  />
                  {feature.label}
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setEditMember(null)} disabled={editSaving}>
                Cancel
              </Button>
              <Button onClick={saveEditPermissions} disabled={editSaving} className="gap-1.5">
                {editSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                Save Permissions
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Remove Member Dialog */}
      <Dialog open={removeDialog !== null} onClose={() => setRemoveDialog(null)}>
        <DialogContent>
          <DialogHeader onClose={() => setRemoveDialog(null)}>
            <DialogTitle>Remove Team Member</DialogTitle>
            <DialogDescription>
              This will permanently delete their account and revoke all access. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setRemoveDialog(null)} disabled={removeLoading}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => removeDialog && handleRemoveMember(removeDialog)}
              disabled={removeLoading}
              className="gap-1.5"
            >
              {removeLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              Remove
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
