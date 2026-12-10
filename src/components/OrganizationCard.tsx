"use client";

import { useState } from "react";
import {
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Loader2,
  Mail,
  MailCheck,
  MapPin,
  Maximize2,
  MessageSquareText,
  Phone,
  User,
  Wrench,
  X,
} from "lucide-react";
import { SeverityBadge } from "@/components/SeverityBadge";
import { StatusBadge } from "@/components/StatusBadge";
import type { ComplaintRecord, ComplaintStatus } from "@/types/complaint";

interface OrganizationCardProps {
  complaint: ComplaintRecord;
  updatingId: string | null;
  onStatusChange: (id: string, status: ComplaintStatus) => void;
}

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-PK", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function OrganizationCard({
  complaint,
  updatingId,
  onStatusChange,
}: OrganizationCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [letterLang, setLetterLang] = useState<"english" | "urdu">("english");
  const [zoomOpen, setZoomOpen] = useState(false);

  const isUpdating = updatingId === complaint.id;

  return (
    <>
      <article className="rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md overflow-hidden">
        <div className="p-5 sm:p-6">
          <div className="flex flex-col lg:flex-row gap-5">
            {/* Attached Photo */}
            <div className="lg:w-64 shrink-0">
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                className="group relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 block cursor-pointer"
                title="Click to enlarge photo"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={complaint.image_url}
                  alt={complaint.issue_title}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-lg bg-slate-900/75 px-2 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
                  <Maximize2 className="h-3 w-3" />
                  Zoom
                </span>
              </button>
            </div>

            {/* Complaint Metadata & Controls */}
            <div className="flex-1 min-w-0 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <SeverityBadge
                      severity={complaint.severity}
                      score={complaint.severity_score}
                    />
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 border border-slate-200">
                      {complaint.category}
                    </span>
                  </div>
                  <StatusBadge status={complaint.status} />
                </div>

                <h3 className="text-lg font-bold text-slate-900 leading-snug">
                  {complaint.issue_title}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-600">
                  <div className="flex items-start gap-2">
                    <Building2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-slate-800">
                        {complaint.organization_name}
                      </p>
                      <p className="text-slate-500">
                        {complaint.organization_email}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-slate-800">
                        {complaint.location}
                      </p>
                      {complaint.gps && (
                        <a
                          href={`https://www.google.com/maps?q=${complaint.gps.lat},${complaint.gps.lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline mt-0.5"
                        >
                          <span>
                            GPS Pin ({complaint.gps.lat.toFixed(4)},{" "}
                            {complaint.gps.lng.toFixed(4)})
                          </span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      <p className="text-slate-500 flex items-center gap-1 mt-0.5">
                        <Clock className="h-3 w-3" />
                        Reported: {formatDateTime(complaint.createdAt)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="inline-flex flex-wrap items-center gap-2 rounded-lg bg-emerald-50/70 border border-emerald-100 px-3 py-1.5 text-xs text-emerald-900">
                  <MailCheck className="h-3.5 w-3.5 text-emerald-700" />
                  <span>
                    Email {complaint.emailStatus} (
                    <strong>{complaint.emailMode}</strong>) on{" "}
                    {formatDateTime(complaint.emailDispatchedAt)}
                  </span>
                </div>

                {/* Submitted By (Citizen Details) */}
                {complaint.complainantName && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 space-y-1.5 text-xs">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-700">
                        Submitted By
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                        <User className="h-3.5 w-3.5 text-emerald-700" />
                        {complaint.complainantName}
                      </span>
                      {complaint.complainantEmail && (
                        <a
                          href={`mailto:${complaint.complainantEmail}`}
                          className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
                        >
                          <Mail className="h-3.5 w-3.5" />
                          {complaint.complainantEmail}
                        </a>
                      )}
                      {complaint.complainantPhone && (
                        <span className="inline-flex items-center gap-1 text-slate-700">
                          <Phone className="h-3.5 w-3.5 text-slate-500" />
                          {complaint.complainantPhone}
                        </span>
                      )}
                    </div>
                    {complaint.userDescription && (
                      <p className="text-slate-600 flex items-start gap-1.5 pt-0.5 leading-relaxed">
                        <MessageSquareText className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span>&ldquo;{complaint.userDescription}&rdquo;</span>
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Action Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
                <button
                  type="button"
                  onClick={() => setExpanded((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:text-emerald-900 cursor-pointer"
                >
                  {expanded ? (
                    <>
                      <ChevronUp className="h-4 w-4" />
                      <span>Hide Complaint Letter (English / اردو)</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-4 w-4" />
                      <span>View Complaint Letter (English / اردو)</span>
                    </>
                  )}
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isUpdating || complaint.status === "In Progress"}
                    onClick={() =>
                      onStatusChange(complaint.id, "In Progress")
                    }
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                      complaint.status === "In Progress"
                        ? "bg-indigo-100 text-indigo-800 border border-indigo-200 cursor-default"
                        : "bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
                    }`}
                  >
                    {isUpdating ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Wrench className="h-3.5 w-3.5" />
                    )}
                    <span>Mark In Progress</span>
                  </button>

                  <button
                    type="button"
                    disabled={isUpdating || complaint.status === "Resolved"}
                    onClick={() => onStatusChange(complaint.id, "Resolved")}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                      complaint.status === "Resolved"
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-200 cursor-default"
                        : "bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-50"
                    }`}
                  >
                    {isUpdating ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    <span>Mark Resolved</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Expandable Bilingual Complaint Drawer */}
        {expanded && (
          <div className="border-t border-slate-200 bg-slate-50 px-5 py-4 sm:px-6 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Dispatched Official Letter
              </span>
              <div className="flex rounded-lg bg-white border border-slate-200 p-0.5">
                <button
                  type="button"
                  onClick={() => setLetterLang("english")}
                  className={`rounded-md px-3 py-1 text-xs font-semibold cursor-pointer ${
                    letterLang === "english"
                      ? "bg-emerald-700 text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLetterLang("urdu")}
                  className={`rounded-md px-3 py-1 text-xs font-semibold cursor-pointer ${
                    letterLang === "urdu"
                      ? "bg-emerald-700 text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Urdu (اردو)
                </button>
              </div>
            </div>

            {letterLang === "english" ? (
              <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm leading-relaxed text-slate-800 whitespace-pre-wrap">
                {complaint.complaint_english}
              </div>
            ) : (
              <div
                dir="rtl"
                className="font-urdu rounded-xl border border-slate-200 bg-white p-4 text-right text-base text-slate-900 whitespace-pre-wrap"
              >
                {complaint.complaint_urdu}
              </div>
            )}
          </div>
        )}
      </article>

      {/* Lightbox Modal */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          onClick={() => setZoomOpen(false)}
        >
          <div
            className="relative max-w-3xl w-full rounded-2xl bg-white p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              className="absolute right-5 top-5 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-slate-900/75 text-white hover:bg-slate-900 cursor-pointer"
              aria-label="Close image preview"
            >
              <X className="h-5 w-5" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={complaint.image_url}
              alt={complaint.issue_title}
              className="max-h-[78vh] w-full rounded-xl object-contain bg-slate-100"
            />
            <p className="mt-2.5 px-2 text-xs font-medium text-slate-600">
              {complaint.issue_title} &bull; {complaint.location}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
