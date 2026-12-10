"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertOctagon,
  ArrowDownWideNarrow,
  Building2,
  CheckCircle2,
  Filter,
  Inbox,
  RefreshCw,
  Wrench,
} from "lucide-react";
import { OrganizationCard } from "@/components/OrganizationCard";
import { ORGANIZATION_FILTERS } from "@/lib/organizations";
import type { ComplaintRecord, ComplaintStatus } from "@/types/complaint";

const STATUS_FILTERS: Array<"All" | ComplaintStatus> = [
  "All",
  "Pending",
  "In Progress",
  "Resolved",
];

export default function OrganizationPortalPage() {
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [orgFilter, setOrgFilter] = useState<string>("All Organizations");
  const [statusFilter, setStatusFilter] = useState<"All" | ComplaintStatus>(
    "All"
  );
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadComplaints = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (orgFilter !== "All Organizations") {
        params.set("org", orgFilter);
      }
      if (statusFilter !== "All") {
        params.set("status", statusFilter);
      }

      const query = params.toString();
      const res = await fetch(
        `/api/complaints${query ? `?${query}` : ""}`,
        { cache: "no-store" }
      );
      if (!res.ok) {
        throw new Error("Failed to fetch complaints queue.");
      }
      const data = (await res.json()) as { complaints?: ComplaintRecord[] };
      setErrorMsg(null);
      setComplaints(data.complaints ?? []);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not load complaints."
      );
    } finally {
      setLoading(false);
    }
  }, [orgFilter, statusFilter]);

  useEffect(() => {
    let active = true;
    const sync = async () => {
      try {
        const params = new URLSearchParams();
        if (orgFilter !== "All Organizations") {
          params.set("org", orgFilter);
        }
        if (statusFilter !== "All") {
          params.set("status", statusFilter);
        }
        const query = params.toString();
        const res = await fetch(
          `/api/complaints${query ? `?${query}` : ""}`,
          { cache: "no-store" }
        );
        if (!res.ok) {
          throw new Error("Failed to fetch complaints queue.");
        }
        const data = (await res.json()) as { complaints?: ComplaintRecord[] };
        if (active) {
          setErrorMsg(null);
          setComplaints(data.complaints ?? []);
        }
      } catch (err) {
        if (active) {
          setErrorMsg(
            err instanceof Error ? err.message : "Could not load complaints."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };
    void sync();
    return () => {
      active = false;
    };
  }, [orgFilter, statusFilter]);

  async function handleStatusChange(id: string, status: ComplaintStatus) {
    setUpdatingId(id);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/complaints/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error || "Failed to update status.");
      }

      await loadComplaints();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Status update failed."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  const totalCount = complaints.length;
  const criticalHighCount = complaints.filter(
    (c) => c.severity === "Critical" || c.severity === "High"
  ).length;
  const inProgressCount = complaints.filter(
    (c) => c.status === "In Progress"
  ).length;
  const resolvedCount = complaints.filter(
    (c) => c.status === "Resolved"
  ).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 space-y-6">
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
            <Building2 className="h-3.5 w-3.5" />
            <span>Authority Triage &amp; Dispatch Console</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Organization Priority Queue
          </h1>
          <p className="text-sm text-slate-600 flex items-center gap-1.5">
            <ArrowDownWideNarrow className="h-4 w-4 text-emerald-700" />
            <span>
              Strictly sorted from Highest to Lowest Severity (Critical &rarr;
              High &rarr; Medium &rarr; Low)
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadComplaints()}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-xs hover:bg-slate-50 cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Sync Queue</span>
        </button>
      </section>

      {/* Summary Stats */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Visible Complaints</span>
            <Inbox className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {totalCount}
          </p>
        </div>

        <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-rose-700">
            <span>Critical / High</span>
            <AlertOctagon className="h-4 w-4 text-rose-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-rose-800">
            {criticalHighCount}
          </p>
        </div>

        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-indigo-700">
            <span>In Progress</span>
            <Wrench className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-indigo-800">
            {inProgressCount}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-700">
            <span>Resolved</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-emerald-800">
            {resolvedCount}
          </p>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3">
          <label
            htmlFor="org-filter-select"
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 shrink-0"
          >
            <Filter className="h-3.5 w-3.5 text-emerald-700" />
            <span>Organization:</span>
          </label>
          <select
            id="org-filter-select"
            value={orgFilter}
            onChange={(e) => setOrgFilter(e.target.value)}
            className="w-full sm:w-60 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          >
            {ORGANIZATION_FILTERS.map((org) => (
              <option key={org} value={org}>
                {org}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_FILTERS.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === status
                  ? "bg-emerald-700 text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </section>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {errorMsg}
        </div>
      )}

      {/* Priority Queue */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          Loading prioritized complaints...
        </div>
      ) : complaints.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center space-y-2">
          <p className="text-base font-bold text-slate-800">
            No matching complaints in queue
          </p>
          <p className="text-xs text-slate-500">
            Try switching the Organization or Status filter, or submit a new
            issue from the Citizen Portal.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {complaints.map((complaint) => (
            <OrganizationCard
              key={complaint.id}
              complaint={complaint}
              updatingId={updatingId}
              onStatusChange={(id, status) =>
                void handleStatusChange(id, status)
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
