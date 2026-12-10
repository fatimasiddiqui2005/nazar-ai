"use client";

import { useState } from "react";
import {
  Building2,
  ExternalLink,
  Languages,
  Loader2,
  LocateFixed,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Send,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { SeverityBadge } from "@/components/SeverityBadge";
import { captureLiveGpsLocation } from "@/lib/geolocation";
import type { AnalyzeResponse, GpsCoordinates } from "@/types/complaint";

export interface EditableComplaintDraft {
  issue_title: string;
  category: AnalyzeResponse["category"];
  severity: AnalyzeResponse["severity"];
  severity_score: number;
  organization_name: string;
  organization_email: string;
  complaint_english: string;
  complaint_urdu: string;
  location: string;
  gps?: GpsCoordinates | null;
  complainantName: string;
  complainantEmail: string;
  complainantPhone?: string;
  userDescription?: string;
  image_url: string;
}

interface ApprovalCardProps {
  draft: EditableComplaintDraft;
  isSending: boolean;
  onChange: (updated: EditableComplaintDraft) => void;
  onApprove: () => void;
  onCancel: () => void;
}

export function ApprovalCard({
  draft,
  isSending,
  onChange,
  onApprove,
  onCancel,
}: ApprovalCardProps) {
  const [activeTab, setActiveTab] = useState<"english" | "urdu">("english");
  const [locatingGps, setLocatingGps] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  async function handleAttachGps() {
    setGpsError(null);
    setLocatingGps(true);
    try {
      const result = await captureLiveGpsLocation();
      onChange({
        ...draft,
        location: result.formattedLocation,
        gps: result.gps,
      });
    } catch (err) {
      setGpsError(
        err instanceof Error ? err.message : "Could not fetch live GPS."
      );
    } finally {
      setLocatingGps(false);
    }
  }

  return (
    <section className="rounded-2xl border-2 border-emerald-200 bg-white shadow-lg overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-100 bg-emerald-50/70 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-700 text-white">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Human-in-the-Loop Approval Preview
            </h2>
            <p className="text-xs text-slate-600">
              Review AI routing &amp; bilingual letters before official email dispatch
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 border border-slate-200">
            {draft.category}
          </span>
          <SeverityBadge severity={draft.severity} score={draft.severity_score} />
        </div>
      </div>

      <div className="p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="md:col-span-1 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Attached Evidence
            </p>
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={draft.image_url}
                alt={draft.issue_title}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 space-y-1.5 text-xs">
              <p className="font-bold uppercase tracking-wider text-slate-500 text-[10px]">
                Submitted By (Email Reply-To)
              </p>
              <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                <User className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                <span className="truncate">{draft.complainantName}</span>
              </p>
              <p className="text-slate-700 flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                <span className="truncate">{draft.complainantEmail}</span>
              </p>
              {draft.complainantPhone && (
                <p className="text-slate-700 flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                  <span>{draft.complainantPhone}</span>
                </p>
              )}
            </div>
          </div>

          <div className="md:col-span-2 space-y-4">
            <div>
              <label
                htmlFor="approval-title"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
              >
                Detected Issue Title
              </label>
              <input
                id="approval-title"
                type="text"
                value={draft.issue_title}
                onChange={(e) =>
                  onChange({ ...draft, issue_title: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="approval-org"
                  className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
                >
                  <Building2 className="h-3.5 w-3.5 text-emerald-700" />
                  <span>Matched Authority</span>
                </label>
                <input
                  id="approval-org"
                  type="text"
                  value={draft.organization_name}
                  onChange={(e) =>
                    onChange({ ...draft, organization_name: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>

              <div>
                <label
                  htmlFor="approval-email"
                  className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
                >
                  <span className="flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-emerald-700" />
                    <span>Recipient Email</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold normal-case text-emerald-700">
                    <Pencil className="h-2.5 w-2.5" />
                    Editable for demo
                  </span>
                </label>
                <input
                  id="approval-email"
                  type="email"
                  value={draft.organization_email}
                  onChange={(e) =>
                    onChange({ ...draft, organization_email: e.target.value })
                  }
                  className="w-full rounded-xl border border-emerald-300 bg-emerald-50/40 px-3.5 py-2 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="approval-location"
                  className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500"
                >
                  <MapPin className="h-3.5 w-3.5 text-emerald-700" />
                  <span>Location</span>
                </label>

                <div className="flex items-center gap-2">
                  {draft.gps && (
                    <a
                      href={`https://www.google.com/maps?q=${draft.gps.lat},${draft.gps.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline"
                    >
                      <span>View Map</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  <button
                    type="button"
                    disabled={locatingGps || isSending}
                    onClick={() => void handleAttachGps()}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 cursor-pointer"
                  >
                    {locatingGps ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <LocateFixed className="h-3 w-3" />
                    )}
                    <span>{draft.gps ? "Refresh GPS" : "Attach GPS"}</span>
                  </button>
                </div>
              </div>
              <input
                id="approval-location"
                type="text"
                value={draft.location}
                onChange={(e) =>
                  onChange({ ...draft, location: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
              {gpsError && (
                <p className="mt-1 text-xs text-rose-600">{gpsError}</p>
              )}
            </div>
          </div>
        </div>

        {/* Bilingual Complaint Tabs */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/60 overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
              <Languages className="h-4 w-4 text-emerald-700" />
              <span>Official Bilingual Complaint Draft</span>
            </div>

            <div className="flex rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setActiveTab("english")}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition-all ${
                  activeTab === "english"
                    ? "bg-white text-emerald-800 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("urdu")}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition-all ${
                  activeTab === "urdu"
                    ? "bg-white text-emerald-800 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Urdu (اردو)
              </button>
            </div>
          </div>

          <div className="p-4">
            {activeTab === "english" ? (
              <textarea
                rows={7}
                value={draft.complaint_english}
                onChange={(e) =>
                  onChange({ ...draft, complaint_english: e.target.value })
                }
                aria-label="English complaint letter"
                className="w-full rounded-lg border border-slate-200 bg-white p-3.5 text-sm leading-relaxed text-slate-800 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            ) : (
              <textarea
                rows={7}
                dir="rtl"
                value={draft.complaint_urdu}
                onChange={(e) =>
                  onChange({ ...draft, complaint_urdu: e.target.value })
                }
                aria-label="Urdu complaint letter"
                className="font-urdu w-full rounded-lg border border-slate-200 bg-white p-4 text-right text-base text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            )}
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSending}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
            <span>Edit / Cancel</span>
          </button>

          <button
            type="button"
            onClick={onApprove}
            disabled={isSending}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {isSending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Dispatching Official Email...</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                <span>Approve &amp; Dispatch Official Email</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
