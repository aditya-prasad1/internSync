"use client";
import { useState, useMemo, useEffect } from "react";
import { signIn, signOut, useSession } from "next-auth/react";
import type { ApplicationRecord, ApplicationStatus } from "@/lib/pipeline";


const STATUS_STYLES: Record<ApplicationStatus, string> = {
  Applied: "bg-zinc-800 text-zinc-300 border border-zinc-700",
  OA: "bg-blue-950 text-blue-300 border border-blue-800",
  Interview: "bg-orange-950 text-orange-300 border border-orange-800",
  Offer: "bg-emerald-950 text-emerald-300 border border-emerald-800",
  Rejected: "bg-red-950 text-red-300 border border-red-800",
};

const ALL_STATUSES: ApplicationStatus[] = ["Applied", "OA", "Interview", "Offer", "Rejected"];

function StatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium tracking-wide ${STATUS_STYLES[status]}`}
    >
      {status}
    </span>
  );
}

interface MetricCardProps {
  label: string;
  value: number;
  accent?: string;
}

function MetricCard({ label, value, accent = "text-white" }: MetricCardProps) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl px-6 py-5 flex flex-col gap-1 hover:border-zinc-700 transition-colors duration-150">
      <span className="text-xs font-medium text-zinc-500 uppercase tracking-widest">{label}</span>
      <span className={`text-3xl font-semibold tabular-nums ${accent}`}>{value}</span>
    </div>
  );
}

export default function Page() {
  const [data, setData] = useState<ApplicationRecord[]>([]);
  const { data: session, status } = useSession();
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const applications = useMemo(
    () => (status === "authenticated" ? data : []),
    [status, data]
  );

  useEffect(() => {
    if (status !== "authenticated") return;

    async function loadApplications() {
      const res = await fetch("/api/applications");
      const payload = await res.json();

      if (!res.ok) {
        setData([]);
        return;
      }

      setData(Array.isArray(payload) ? payload : []);
    }

    loadApplications();
  }, [status]);

  async function handleSync() {
    setIsSyncing(true);
    setSyncError(null);

    try {
      const response = await fetch("/api/sync", {
        method: "POST",
      });

      const result = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(result.error ?? "Failed to sync applications");
      }

      const refreshed = await fetch("/api/applications");
      const payload = await refreshed.json();

      if (!refreshed.ok) {
        throw new Error((payload as { error?: string }).error ?? "Failed to reload applications");
      }

      setData(Array.isArray(payload) ? payload : []);
    } catch (error) {
      setSyncError(error instanceof Error ? error.message : "Failed to sync applications");
    } finally {
      setIsSyncing(false);
    }
  }


  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | "All">("All");

  const metrics = useMemo(() => ({
    total: applications.length,
    oa: applications.filter((a) => a.status === "OA").length,
    interview: applications.filter((a) => a.status === "Interview").length,
    offer: applications.filter((a) => a.status === "Offer").length,
  }), [applications]);

  const filtered = useMemo(() => {
    return applications.filter((app) => {
      const matchesSearch =
        (app.companyName || "").toLowerCase().includes(search.toLowerCase()) ||
        (app.title || "").toLowerCase().includes(search.toLowerCase()) ||
        (app.portalLink || "").toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === "All" || app.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [applications, search, statusFilter]);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans">
      {/* Nav */}
      <header className="border-b border-zinc-800 bg-zinc-950 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 rounded-md bg-white flex items-center justify-center">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <rect x="1" y="1" width="5" height="5" rx="1" fill="#09090b" />
                <rect x="8" y="1" width="5" height="5" rx="1" fill="#09090b" />
                <rect x="1" y="8" width="5" height="5" rx="1" fill="#09090b" />
                <rect x="8" y="8" width="5" height="5" rx="1" fill="#09090b" />
              </svg>
            </div>
            <span className="text-sm font-semibold text-white">Internship Tracker</span>
          </div>
          <div className="flex items-center gap-2">
            {status === "authenticated" ? (
              <>
                <button
                  type="button"
                  onClick={handleSync}
                  disabled={isSyncing}
                  className="rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-2 text-xs font-medium text-zinc-200 hover:border-zinc-500 hover:bg-zinc-700 transition-colors disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSyncing ? "Syncing..." : "Sync Gmail"}
                </button>
                <div className="hidden sm:block text-right mr-2">
                  <div className="text-xs text-zinc-400">Signed in as</div>
                  <div className="text-xs text-zinc-200 font-medium">{session?.user?.email}</div>
                </div>
                <button
                  type="button"
                  onClick={() => signOut()}
                  className="rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-2 text-xs font-medium text-zinc-200 hover:border-zinc-500 hover:bg-zinc-700 transition-colors"
                >
                  Sign out
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => signIn("google")}
                className="rounded-xl border border-blue-600 bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-500 transition-colors"
              >
                Sign in with Google
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10 space-y-8">
        {/* Page heading */}
        <div>
          <h1 className="text-xl font-semibold text-white">Applications</h1>
          <p className="text-sm text-zinc-500 mt-0.5">Track your internship pipeline.</p>
        </div>

        {status !== "authenticated" ? (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 px-6 py-8 text-sm text-zinc-400">
            Sign in with Google to load your applications and run syncs for your own Gmail account.
          </div>
        ) : null}

        {syncError ? (
          <div className="rounded-2xl border border-red-900 bg-red-950/40 px-6 py-4 text-sm text-red-200">
            {syncError}
          </div>
        ) : null}

        {/* Metric cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <MetricCard label="Total" value={metrics.total} />
          <MetricCard label="OAs" value={metrics.oa} accent="text-blue-300" />
          <MetricCard label="Interviews" value={metrics.interview} accent="text-orange-300" />
          <MetricCard label="Offers" value={metrics.offer} accent="text-emerald-300" />
        </div>

        {/* Table card */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
          {/* Toolbar */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 px-5 py-4 border-b border-zinc-800">
            <div className="relative flex-1 w-full sm:max-w-xs">
              <svg
                className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
                width="14"
                height="14"
                viewBox="0 0 16 16"
                fill="none"
              >
                <circle cx="6.5" cy="6.5" r="5" stroke="currentColor" strokeWidth="1.5" />
                <path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <input
                type="text"
                placeholder="Search company, title, or portal link..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-xl pl-9 pr-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-zinc-500 transition-colors"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as ApplicationStatus | "All")}
              className="bg-zinc-800 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-zinc-300 focus:outline-none focus:border-zinc-500 transition-colors appearance-none cursor-pointer pr-8"
              style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath d='M2 4l4 4 4-4' stroke='%2371717a' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E")`, backgroundRepeat: "no-repeat", backgroundPosition: "right 10px center" }}
            >
              <option value="All">All statuses</option>
              {ALL_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-800">
                  <th className="text-left px-5 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">Company</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">Title</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider hidden sm:table-cell">Application Date</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">Status</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider hidden md:table-cell">Portal Link</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-12 text-center text-sm text-zinc-600">
                      No applications match your search.
                    </td>
                  </tr>
                ) : (
                  filtered.map((app) => (
                    <tr
                      key={app.id}
                      className="hover:bg-zinc-800/40 transition-colors duration-100 cursor-default"
                    >
                      <td className="px-5 py-3.5 font-medium text-zinc-100">{app.companyName}</td>
                      <td className="px-5 py-3.5 text-zinc-400">{app.title}</td>
                      <td className="px-5 py-3.5 text-zinc-500 hidden sm:table-cell tabular-nums text-xs">
                        {app.applicationDate
                          ? new Date(app.applicationDate).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })
                          : "—"}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={app.status} />
                      </td>
                      <td className="px-5 py-3.5 hidden md:table-cell text-xs">
                        {app.portalLink ? (
                          <a
                            href={app.portalLink}
                            target="_blank"
                            rel="noreferrer"
                            className="text-blue-300 hover:text-blue-200 hover:underline break-all"
                          >
                            Open
                          </a>
                        ) : (
                          <span className="text-zinc-600">—</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Footer count */}
          <div className="px-5 py-3 border-t border-zinc-800 flex items-center justify-between">
            <span className="text-xs text-zinc-600">
              {filtered.length} of {applications.length} application{applications.length !== 1 ? "s" : ""}
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}