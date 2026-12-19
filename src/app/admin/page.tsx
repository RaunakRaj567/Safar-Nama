"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Eye,
  Loader2,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
  XCircle,
  ZoomIn,
} from "lucide-react";
import type { PricingStatus, RegistrationPublicRecord } from "@/lib/db";

export default function AdminPage() {
  const [checkingSession, setCheckingSession] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [adminUser, setAdminUser] = useState("");
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [remainingSecs, setRemainingSecs] = useState<number>(180);

  // Login state
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  // Dashboard state
  const [registrations, setRegistrations] = useState<RegistrationPublicRecord[]>([]);
  const [pricing, setPricing] = useState<PricingStatus | null>(null);
  const [integrations, setIntegrations] = useState({
    persistenceMode: "sqlite",
    sheetsConfigured: false,
    driveConfigured: false,
  });
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "verified" | "rejected">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loadingData, setLoadingData] = useState(false);

  // Inspect modal
  const [selected, setSelected] = useState<RegistrationPublicRecord | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [needsGraceOverride, setNeedsGraceOverride] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [zoomed, setZoomed] = useState(false);

  const loadData = useCallback(async () => {
    setLoadingData(true);
    try {
      const res = await fetch(
        `/api/admin/registrations?status=${encodeURIComponent(
          statusFilter
        )}&search=${encodeURIComponent(searchQuery)}`,
        { cache: "no-store" }
      );
      if (res.status === 401) {
        setAuthenticated(false);
        setExpiresAt(null);
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      setRegistrations(data.registrations || []);
      setPricing(data.pricingStatus || null);
      setIntegrations(
        data.integrations || {
          persistenceMode: "sqlite",
          sheetsConfigured: false,
          driveConfigured: false,
        }
      );
    } finally {
      setLoadingData(false);
    }
  }, [statusFilter, searchQuery]);

  const terminateAndGoHome = useCallback(async () => {
    try {
      await fetch("/api/admin/logout", { method: "POST", keepalive: true });
    } catch {
      // ignore network error during exit
    }
    setAuthenticated(false);
    setExpiresAt(null);
    setSelected(null);
    window.location.replace("/");
  }, []);

  useEffect(() => {
    fetch("/api/admin/session", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        const isAuth = Boolean(data.authenticated);
        setAuthenticated(isAuth);
        setAdminUser(data.username || "");
        setExpiresAt(
          isAuth && typeof data.expiresAt === "number"
            ? data.expiresAt
            : null
        );
      })
      .finally(() => setCheckingSession(false));
  }, []);

  useEffect(() => {
    if (!authenticated || !expiresAt) return;

    const updateTimer = () => {
      const secs = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
      setRemainingSecs(secs);
      if (secs <= 0) {
        void terminateAndGoHome();
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [authenticated, expiresAt, terminateAndGoHome]);

  useEffect(() => {
    if (authenticated) {
      void loadData();
    }
  }, [authenticated, loadData]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Invalid credentials");
        return;
      }
      setAuthenticated(true);
      setAdminUser(data.username);
      setExpiresAt(
        typeof data.expiresAt === "number" ? data.expiresAt : Date.now() + 180_000
      );
      setRemainingSecs(180);
      setPassword("");
    } catch {
      setLoginError("Login failed. Check connection.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await terminateAndGoHome();
  }

  async function handleVerify(id: string, allowGraceOverride = false) {
    setActionBusy(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/registrations/${id}/verify`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ allowGraceOverride }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === "EARLY_BIRD_LIMIT_EXCEEDED") {
          setNeedsGraceOverride(true);
        }
        setActionError(data.error || "Verification failed");
        return;
      }
      setSelected(data.registration);
      setNeedsGraceOverride(false);
      await loadData();
    } catch {
      setActionError("Network error while verifying.");
    } finally {
      setActionBusy(false);
    }
  }

  async function handleReject(id: string) {
    setActionBusy(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/registrations/${id}/reject`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason:
            rejectReason.trim() || "Payment screenshot or UTR could not be verified",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || "Rejection failed");
        return;
      }
      setSelected(data.registration);
      setRejectReason("");
      await loadData();
    } catch {
      setActionError("Network error while rejecting.");
    } finally {
      setActionBusy(false);
    }
  }

  function exportCsv() {
    const headers = [
      "Registration ID",
      "Created At",
      "Full Name",
      "Student Reg No",
      "Email",
      "Phone",
      "Participants",
      "Tier",
      "Unit Price",
      "Total Amount",
      "UTR",
      "Heard About Us",
      "Status",
      "Ticket Code",
      "Rejection Reason",
    ];
    const rows = registrations.map((r) => [
      r.registrationCode,
      r.createdAt,
      r.fullName,
      r.studentRegNo,
      r.email,
      r.phone,
      r.participants,
      r.pricingTier,
      r.lockedUnitPrice,
      r.totalAmount,
      r.utrNumber,
      r.referralSource || "",
      r.status,
      r.ticketCode || "",
      r.rejectionReason || "",
    ]);
    const csv = [headers, ...rows]
      .map((line) =>
        line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tripsathi-registrations-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#081529] text-white">
        <Loader2 className="h-8 w-8 animate-spin text-sky-400" />
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#081529] px-4">
        <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#0F2447] p-6 text-white shadow-2xl sm:p-8">
          <a
            href="/"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-sky-300 transition hover:bg-white/15 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Main Website
          </a>

          <div className="mt-5 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-500/20 text-sky-300">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold">Admin Payment Portal</h1>
              <p className="text-xs text-slate-300">
                Verify PhonePe screenshots, UTRs &amp; issue tickets
              </p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-sky-200">
                Admin Username
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                className="w-full rounded-xl border border-white/20 bg-[#081529] px-3.5 py-3 text-sm text-white outline-none focus:border-sky-400"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-sky-200">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-white/20 bg-[#081529] px-3.5 py-3 text-sm text-white outline-none focus:border-sky-400"
              />
            </div>

            {loginError && (
              <p className="rounded-xl border border-rose-400/40 bg-rose-500/20 px-3 py-2 text-xs text-rose-200">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-sky-500 px-5 py-3 text-sm font-extrabold text-slate-950 transition hover:bg-sky-400 disabled:opacity-60"
            >
              {loggingIn && <Loader2 className="h-4 w-4 animate-spin" />}
              Sign In to Admin Panel
            </button>
          </form>
        </div>
      </div>
    );
  }

  const verifiedRevenue = registrations
    .filter((r) => r.status === "verified")
    .reduce((acc, r) => acc + r.totalAmount, 0);

  return (
    <div className="min-h-screen bg-[#EEF5FC]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#081529] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => void terminateAndGoHome()}
            className="flex items-center gap-3 text-left hover:opacity-90"
          >
            <ShieldCheck className="h-6 w-6 text-sky-400" />
            <div>
              <h1 className="text-sm font-extrabold sm:text-base">
                TRIPSATHI ADMIN
              </h1>
              <p className="text-[11px] text-sky-300">
                Signed in as {adminUser}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-2">
            <span
              title="Auto-logout countdown"
              className={`hidden items-center gap-1 rounded-xl border px-2.5 py-1.5 font-mono text-xs font-bold sm:inline-flex ${
                remainingSecs <= 30
                  ? "border-rose-400/50 bg-rose-500/20 text-rose-200"
                  : "border-white/15 bg-white/5 text-sky-200"
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              {Math.floor(remainingSecs / 60)}:
              {String(remainingSecs % 60).padStart(2, "0")}
            </span>
            <button
              type="button"
              onClick={() => void terminateAndGoHome()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-sky-500 px-3 py-1.5 text-xs font-extrabold text-slate-950 transition hover:bg-sky-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Main Website</span>
              <span className="sm:hidden">Site</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-500/80"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Summary Stats */}
        {integrations.persistenceMode === "ephemeral_json" && (
          <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>
              <strong>Temporary Storage Active:</strong> Add a PostgreSQL{" "}
              <code>DATABASE_URL</code> in Environment Variables for permanent
              cloud storage.
            </span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <div className="rounded-2xl border border-sky-200 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-bold uppercase text-slate-500">
              Early Bird Slots
            </p>
            <p className="mt-1 text-2xl font-black text-[#081529]">
              {pricing ? `${pricing.confirmedSlots}/${pricing.earlyBirdLimit}` : "—"}
            </p>
            <p className="mt-0.5 text-xs text-sky-700">
              Active rate: ₹{pricing?.currentUnitPrice.toLocaleString("en-IN") ?? "—"}
            </p>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-bold uppercase text-slate-500">
              Pending Review
            </p>
            <p className="mt-1 text-2xl font-black text-amber-600">
              {pricing?.pendingCount ?? 0}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">Awaiting verification</p>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-bold uppercase text-slate-500">
              Verified Revenue
            </p>
            <p className="mt-1 text-2xl font-black text-emerald-700">
              ₹{verifiedRevenue.toLocaleString("en-IN")}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">From listed records</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-bold uppercase text-slate-500">
              Storage &amp; Sync
            </p>
            <p className="mt-1 text-xs font-bold text-[#081529]">
              DB:{" "}
              <span className="text-emerald-600">
                {integrations.persistenceMode === "postgres"
                  ? "PostgreSQL"
                  : integrations.persistenceMode === "netlify_blobs"
                  ? "Netlify Blobs"
                  : integrations.persistenceMode === "sqlite"
                  ? "Local SQLite"
                  : "Temporary"}
              </span>
            </p>
            <p className="mt-0.5 text-xs font-bold text-[#081529]">
              Sheets:{" "}
              <span
                className={
                  integrations.sheetsConfigured
                    ? "text-emerald-600"
                    : "text-slate-400"
                }
              >
                {integrations.sheetsConfigured ? "Connected" : "Optional"}
              </span>
            </p>
          </div>
        </div>

        {/* Filters & Actions */}
        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {(["all", "pending", "verified", "rejected"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold capitalize transition ${
                  statusFilter === tab
                    ? "bg-[#081529] text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Name, Reg No, UTR..."
                className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-xs outline-none focus:border-sky-500 sm:w-64"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void loadData()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? "animate-spin" : ""}`} />
                Refresh
              </button>
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3 py-2 text-xs font-bold text-white hover:bg-sky-700"
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Cards View */}
        <div className="mt-4 space-y-3 lg:hidden">
          {registrations.length === 0 ? (
            <div className="rounded-2xl bg-white p-8 text-center text-sm text-slate-500">
              No registrations match this filter yet.
            </div>
          ) : (
            registrations.map((reg) => (
              <div
                key={reg.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs font-bold text-sky-700">
                      {reg.registrationCode}
                    </p>
                    <h3 className="text-sm font-extrabold text-[#081529]">
                      {reg.fullName}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Student Reg: <strong>{reg.studentRegNo}</strong> • {reg.phone}
                    </p>
                  </div>
                  <StatusBadge status={reg.status} />
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                  <div>
                    <span className="text-slate-500">UTR: </span>
                    <span className="font-mono font-bold text-[#081529]">
                      {reg.utrNumber}
                    </span>
                  </div>
                  <div className="font-black text-[#081529]">
                    ₹{reg.totalAmount.toLocaleString("en-IN")} ({reg.participants}P)
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelected(reg);
                    setActionError(null);
                    setNeedsGraceOverride(false);
                    setZoomed(false);
                  }}
                  className="mt-3 flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#081529] px-4 py-2 text-xs font-bold text-white"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Inspect Payment &amp; Verify
                </button>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table View */}
        <div className="mt-4 hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:block">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3.5">Reg ID</th>
                  <th className="px-4 py-3.5">Student / Contact</th>
                  <th className="px-4 py-3.5">Student Reg No</th>
                  <th className="px-4 py-3.5">Pax &amp; Amount</th>
                  <th className="px-4 py-3.5">UTR / Txn ID</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {registrations.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                      No registrations match this filter yet.
                    </td>
                  </tr>
                ) : (
                  registrations.map((reg) => (
                    <tr key={reg.id} className="hover:bg-sky-50/40">
                      <td className="px-4 py-3.5 font-mono font-bold text-sky-800">
                        {reg.registrationCode}
                        {reg.ticketCode && (
                          <span className="mt-0.5 block text-[10px] text-emerald-700">
                            {reg.ticketCode}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-bold text-[#081529]">{reg.fullName}</p>
                        <p className="text-[11px] text-slate-500">
                          {reg.phone} • {reg.email}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 font-mono font-semibold text-[#081529]">
                        {reg.studentRegNo}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-extrabold text-[#081529]">
                          ₹{reg.totalAmount.toLocaleString("en-IN")}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {reg.participants} × ₹{reg.lockedUnitPrice.toLocaleString("en-IN")}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 font-mono font-semibold text-slate-700">
                        {reg.utrNumber}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={reg.status} />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSelected(reg);
                            setActionError(null);
                            setNeedsGraceOverride(false);
                            setZoomed(false);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#081529] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#12294D]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Review
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Inspect & Verify Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-6"
          onClick={() => setSelected(null)}
        >
          <div
            className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-[#081529] px-5 py-4 text-white">
              <div>
                <p className="font-mono text-xs text-sky-300">
                  {selected.registrationCode}
                </p>
                <h2 className="text-base font-extrabold">{selected.fullName}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-xl p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-6 p-5 sm:grid-cols-12 sm:p-6">
              {/* Screenshot Viewer */}
              <div className="sm:col-span-6">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-500">
                    Payment Screenshot
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoomed((z) => !z)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-sky-700"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                    {zoomed ? "Fit" : "Zoom"}
                  </button>
                </div>
                <div className="mt-2 overflow-auto rounded-2xl border border-slate-200 bg-slate-100 p-2">
                  <img
                    src={`/api/admin/registrations/${selected.id}/screenshot`}
                    alt={`Payment screenshot for ${selected.registrationCode}`}
                    className={`mx-auto rounded-xl object-contain transition ${
                      zoomed ? "max-h-none w-[160%] max-w-none" : "max-h-80 w-full"
                    }`}
                  />
                </div>
                {selected.driveFileUrl && (
                  <a
                    href={selected.driveFileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:underline"
                  >
                    Open in Google Drive <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              {/* Details & Actions */}
              <div className="space-y-4 sm:col-span-6">
                <div className="flex items-center justify-between">
                  <StatusBadge status={selected.status} />
                  {selected.ticketCode && (
                    <span className="font-mono text-xs font-bold text-emerald-700">
                      Ticket: {selected.ticketCode}
                    </span>
                  )}
                </div>

                <dl className="grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4 text-xs">
                  <div>
                    <dt className="text-slate-500">Student Reg No</dt>
                    <dd className="font-mono font-bold text-[#081529]">
                      {selected.studentRegNo}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Phone</dt>
                    <dd className="font-bold text-[#081529]">{selected.phone}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-slate-500">Email</dt>
                    <dd className="font-semibold text-[#081529] break-all">
                      {selected.email}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Participants</dt>
                    <dd className="font-bold text-[#081529]">
                      {selected.participants} (₹
                      {selected.lockedUnitPrice.toLocaleString("en-IN")}/person)
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Total Expected</dt>
                    <dd className="text-base font-black text-[#081529]">
                      ₹{selected.totalAmount.toLocaleString("en-IN")}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-slate-500">Transaction ID / UTR</dt>
                    <dd className="font-mono text-sm font-black text-sky-900">
                      {selected.utrNumber}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-slate-500">Heard About Us</dt>
                    <dd className="font-semibold text-[#081529]">
                      {selected.referralSource || "—"}
                    </dd>
                  </div>
                </dl>

                {actionError && (
                  <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
                    <p className="flex items-start gap-2 font-semibold">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      <span>{actionError}</span>
                    </p>
                    {needsGraceOverride && (
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => void handleVerify(selected.id, true)}
                        className="mt-2.5 w-full rounded-xl bg-amber-600 px-3 py-2 text-xs font-bold text-white hover:bg-amber-700"
                      >
                        Approve Anyway (Grace Override)
                      </button>
                    )}
                  </div>
                )}

                {selected.status !== "verified" && (
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => void handleVerify(selected.id, false)}
                    className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {actionBusy ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" />
                    )}
                    Verify Payment &amp; Generate Ticket
                  </button>
                )}

                {selected.status !== "rejected" && (
                  <div className="space-y-2 rounded-2xl border border-rose-200 bg-rose-50/50 p-3.5">
                    <label className="block text-[11px] font-bold text-rose-900">
                      Reject Reason (if mismatch or invalid screenshot)
                    </label>
                    <input
                      type="text"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="e.g. Amount mismatch / Blurred screenshot"
                      className="w-full rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs outline-none focus:border-rose-400"
                    />
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => void handleReject(selected.id)}
                      className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject Registration
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: "pending" | "verified" | "rejected" }) {
  if (status === "verified") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800">
        <CheckCircle2 className="h-3 w-3" />
        Verified
      </span>
    );
  }
  if (status === "rejected") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-[11px] font-bold text-rose-800">
        <XCircle className="h-3 w-3" />
        Rejected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-800">
      <Clock className="h-3 w-3" />
      Pending
    </span>
  );
}
