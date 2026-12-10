"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Building2,
  Camera,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  LocateFixed,
  MailCheck,
  MapPin,
  MessageSquareText,
  Phone,
  RefreshCw,
  Sparkles,
  Upload,
  User,
  X,
} from "lucide-react";
import {
  ApprovalCard,
  type EditableComplaintDraft,
} from "@/components/ApprovalCard";
import { SeverityBadge } from "@/components/SeverityBadge";
import { StatusBadge } from "@/components/StatusBadge";
import { captureLiveGpsLocation } from "@/lib/geolocation";
import { SAMPLE_DEMO_PHOTOS, type SampleDemoPhoto } from "@/lib/samples";
import type {
  AnalyzeResponse,
  ComplaintRecord,
  GpsCoordinates,
} from "@/types/complaint";

interface ToastState {
  title: string;
  description: string;
  simulated: boolean;
}

export default function CitizenPortalPage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedSampleId, setSelectedSampleId] = useState<
    SampleDemoPhoto["id"] | null
  >(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [location, setLocation] = useState("");
  const [gpsCoords, setGpsCoords] = useState<GpsCoordinates | null>(null);
  const [isLocatingGps, setIsLocatingGps] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const [complainantName, setComplainantName] = useState("");
  const [complainantEmail, setComplainantEmail] = useState("");
  const [complainantPhone, setComplainantPhone] = useState("");
  const [userDescription, setUserDescription] = useState("");

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [draft, setDraft] = useState<EditableComplaintDraft | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [loadingComplaints, setLoadingComplaints] = useState(true);

  const fetchComplaints = useCallback(async () => {
    try {
      const res = await fetch("/api/complaints", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { complaints?: ComplaintRecord[] };
      setComplaints(data.complaints ?? []);
    } catch {
      // ignore transient network errors on background poll
    } finally {
      setLoadingComplaints(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch("/api/complaints", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { complaints?: ComplaintRecord[] };
        if (active) {
          setComplaints(data.complaints ?? []);
        }
      } catch {
        // ignore transient network errors
      } finally {
        if (active) {
          setLoadingComplaints(false);
        }
      }
    };
    void load();
    const onFocus = () => {
      void load();
    };
    window.addEventListener("focus", onFocus);
    return () => {
      active = false;
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 6500);
    return () => clearTimeout(timer);
  }, [toast]);

  async function compressImageIfNeeded(file: File): Promise<File> {
    if (file.size <= 1024 * 1024) return file;
    return new Promise((resolve) => {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        const maxDim = 1280;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (!blob || blob.size >= file.size) {
              resolve(file);
              return;
            }
            const baseName = file.name.replace(/\.[^.]+$/, "") || "issue";
            resolve(new File([blob], `${baseName}.jpg`, { type: "image/jpeg" }));
          },
          "image/jpeg",
          0.82
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      };
      img.src = objectUrl;
    });
  }

  async function handleFileChange(file: File | null) {
    if (!file) return;
    setErrorMsg(null);
    setDraft(null);
    setSelectedSampleId(null);
    const prepared = await compressImageIfNeeded(file);
    setSelectedFile(prepared);
    const objectUrl = URL.createObjectURL(prepared);
    setPreviewUrl(objectUrl);
  }

  function clearSelectedImage() {
    setSelectedFile(null);
    setSelectedSampleId(null);
    setPreviewUrl(null);
    setDraft(null);
    setErrorMsg(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function handleAttachLiveGps() {
    setGpsError(null);
    setIsLocatingGps(true);
    try {
      const result = await captureLiveGpsLocation();
      setGpsCoords(result.gps);
      setLocation(result.formattedLocation);
    } catch (err) {
      setGpsError(
        err instanceof Error ? err.message : "Could not capture live GPS."
      );
    } finally {
      setIsLocatingGps(false);
    }
  }

  function handleClearGps() {
    setGpsCoords(null);
    setGpsError(null);
    setLocation("");
  }

  async function runAnalysis(options?: {
    sample?: SampleDemoPhoto;
    overrideLocation?: string;
    overrideGps?: GpsCoordinates | null;
    overrideComplainantName?: string;
    overrideComplainantEmail?: string;
    overrideComplainantPhone?: string;
    overrideUserDescription?: string;
  }) {
    setErrorMsg(null);
    setDraft(null);

    const targetLocation =
      options?.overrideLocation !== undefined
        ? options.overrideLocation
        : location;
    const targetGps =
      options?.overrideGps !== undefined ? options.overrideGps : gpsCoords;
    const targetName = (
      options?.overrideComplainantName !== undefined
        ? options.overrideComplainantName
        : complainantName
    ).trim();
    const targetEmail = (
      options?.overrideComplainantEmail !== undefined
        ? options.overrideComplainantEmail
        : complainantEmail
    ).trim();
    const targetPhone = (
      options?.overrideComplainantPhone !== undefined
        ? options.overrideComplainantPhone
        : complainantPhone
    ).trim();
    const targetDescription = (
      options?.overrideUserDescription !== undefined
        ? options.overrideUserDescription
        : userDescription
    ).trim();

    if (!targetName) {
      setErrorMsg("Please enter your Full Name in Complainant Details.");
      return;
    }
    if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      setErrorMsg("Please enter a valid Email Address in Complainant Details.");
      return;
    }

    setIsAnalyzing(true);

    try {
      const formData = new FormData();

      if (options?.sample) {
        formData.append("sampleId", options.sample.id);
      } else if (selectedFile) {
        formData.append("image", selectedFile);
      } else if (selectedSampleId) {
        formData.append("sampleId", selectedSampleId);
      } else {
        setErrorMsg("Please capture/upload an image or pick a sample photo.");
        setIsAnalyzing(false);
        return;
      }

      formData.append("complainantName", targetName);
      formData.append("complainantEmail", targetEmail);
      if (targetPhone) {
        formData.append("complainantPhone", targetPhone);
      }
      if (targetDescription) {
        formData.append("userDescription", targetDescription);
      }
      if (targetLocation.trim()) {
        formData.append("location", targetLocation.trim());
      }
      if (targetGps) {
        formData.append("gpsLat", String(targetGps.lat));
        formData.append("gpsLng", String(targetGps.lng));
      }

      const res = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
      });

      const data = (await res.json()) as AnalyzeResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Failed to analyze street issue photo.");
      }

      setDraft({
        issue_title: data.issue_title,
        category: data.category,
        severity: data.severity,
        severity_score: data.severity_score,
        organization_name: data.organization_name,
        organization_email: data.organization_email,
        complaint_english: data.complaint_english,
        complaint_urdu: data.complaint_urdu,
        location: targetLocation.trim() || "Location not specified",
        gps: targetGps ?? null,
        complainantName: targetName,
        complainantEmail: targetEmail,
        complainantPhone: targetPhone || undefined,
        userDescription: targetDescription || undefined,
        image_url: data.image_url,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Unexpected analysis error."
      );
    } finally {
      setIsAnalyzing(false);
    }
  }

  function handleSampleClick(sample: SampleDemoPhoto) {
    setSelectedFile(null);
    setSelectedSampleId(sample.id);
    setPreviewUrl(sample.imageUrl);
    setGpsCoords(null);
    setGpsError(null);
    setLocation(sample.defaultLocation);
    setComplainantName(sample.defaultComplainantName);
    setComplainantEmail(sample.defaultComplainantEmail);
    setComplainantPhone(sample.defaultComplainantPhone);
    setUserDescription(sample.defaultUserDescription);
    void runAnalysis({
      sample,
      overrideLocation: sample.defaultLocation,
      overrideGps: null,
      overrideComplainantName: sample.defaultComplainantName,
      overrideComplainantEmail: sample.defaultComplainantEmail,
      overrideComplainantPhone: sample.defaultComplainantPhone,
      overrideUserDescription: sample.defaultUserDescription,
    });
  }

  async function handleApproveAndDispatch() {
    if (!draft) return;
    setErrorMsg(null);
    setIsSending(true);

    try {
      const res = await fetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });

      const data = (await res.json()) as {
        complaint?: ComplaintRecord;
        simulated?: boolean;
        message?: string;
        error?: string;
      };

      if (!res.ok || !data.complaint) {
        throw new Error(data.error || "Failed to dispatch complaint email.");
      }

      setToast({
        title: data.simulated
          ? "Simulated Dispatch Complete"
          : "Official Email Dispatched",
        description:
          data.message ||
          `Complaint logged and dispatched to ${draft.organization_email}.`,
        simulated: Boolean(data.simulated),
      });

      clearSelectedImage();
      setLocation("");
      setGpsCoords(null);
      setGpsError(null);
      setComplainantName("");
      setComplainantEmail("");
      setComplainantPhone("");
      setUserDescription("");
      await fetchComplaints();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to send official email."
      );
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 space-y-8">
      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 max-w-md rounded-2xl border border-emerald-200 bg-white p-4 shadow-xl flex items-start gap-3 animate-in fade-in"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <MailCheck className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-sm font-bold text-slate-900">{toast.title}</p>
              {toast.simulated && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                  Simulated Mode
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              {toast.description}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-slate-400 hover:text-slate-700 cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Compact Hero */}
      <section className="rounded-2xl bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-800 p-6 sm:p-8 text-white shadow-md">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-emerald-100">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Powered by Gemini 3.5 Flash Lite Vision</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Report Street Issues in Seconds
            </h1>
            <p className="text-sm sm:text-base text-emerald-100/90 leading-relaxed">
              Upload a street hazard photo, let Nazar AI assess severity and match the
              responsible Pakistani civic authority, review the bilingual English &amp;
              Urdu complaint, and dispatch directly.
            </p>
          </div>
          <div
            dir="rtl"
            className="font-urdu rounded-xl bg-white/10 border border-white/15 px-4 py-3 text-right text-base sm:text-lg text-emerald-50 shrink-0"
          >
            اپنے شہر کی بہتری کے لیے فوری شکایت درج کریں
          </div>
        </div>
      </section>

      {/* Error Banner */}
      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-3 text-rose-900"
        >
          <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1 text-sm">{errorMsg}</div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-rose-500 hover:text-rose-700 cursor-pointer"
            aria-label="Close error"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Upload & Sample Demo Form */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              1. Capture or Select Issue Photo
            </h2>
            <p className="text-xs text-slate-500">
              Supports potholes, open garbage, exposed electric wires, broken
              streetlights, or water leaks
            </p>
          </div>
        </div>

        {/* One-Click Sample Demo Photos */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              One-Click Sample Demo Photos (Fast Testing)
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {SAMPLE_DEMO_PHOTOS.map((sample) => {
              const isActive = selectedSampleId === sample.id;
              return (
                <button
                  key={sample.id}
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => handleSampleClick(sample)}
                  className={`group flex items-center gap-3 rounded-xl border p-2.5 text-left transition-all cursor-pointer disabled:opacity-60 ${
                    isActive
                      ? "border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-600/20"
                      : "border-slate-200 bg-slate-50/60 hover:border-emerald-400 hover:bg-white"
                  }`}
                >
                  <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-200 border border-slate-200">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={sample.imageUrl}
                      alt={sample.label}
                      className="h-full w-full object-cover transition-transform group-hover:scale-105"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {sample.label}
                    </p>
                    <p className="text-[11px] font-medium text-slate-500 truncate">
                      {sample.subtitle}
                    </p>
                    <p className="mt-0.5 text-[11px] font-semibold text-emerald-700">
                      Click to test &rarr;
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Upload Dropzone + Location */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
              className="hidden"
              id="issue-photo-input"
            />

            {!previewUrl ? (
              <label
                htmlFor="issue-photo-input"
                className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-6 py-10 text-center transition-colors hover:border-emerald-500 hover:bg-emerald-50/30 cursor-pointer"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 mb-3">
                  <Camera className="h-6 w-6" />
                </div>
                <p className="text-sm font-bold text-slate-800">
                  Tap to take a photo or upload image
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  JPG, PNG, or WebP up to 10 MB
                </p>
                <span className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-200 shadow-xs">
                  <Upload className="h-3.5 w-3.5" />
                  Browse Device
                </span>
              </label>
            ) : (
              <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                <div className="aspect-[16/10] w-full">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt="Selected street issue preview"
                    className="h-full w-full object-cover"
                  />
                </div>
                <button
                  type="button"
                  onClick={clearSelectedImage}
                  disabled={isAnalyzing}
                  className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-lg bg-slate-900/75 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-900 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                  Remove
                </button>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <label
                  htmlFor="location-input"
                  className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500"
                >
                  <MapPin className="h-3.5 w-3.5 text-emerald-700" />
                  <span>Location / Landmark (Optional)</span>
                </label>

                <button
                  type="button"
                  disabled={isLocatingGps || isAnalyzing}
                  onClick={() => void handleAttachLiveGps()}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                    gpsCoords
                      ? "border-emerald-600 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                      : "border-slate-300 bg-slate-50 text-slate-700 hover:border-emerald-500 hover:bg-emerald-50/50 hover:text-emerald-800"
                  }`}
                >
                  {isLocatingGps ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-700" />
                      <span>Getting GPS...</span>
                    </>
                  ) : (
                    <>
                      <LocateFixed className="h-3.5 w-3.5 text-emerald-700" />
                      <span>
                        {gpsCoords ? "Refresh Live GPS" : "Attach Live GPS"}
                      </span>
                    </>
                  )}
                </button>
              </div>

              <input
                id="location-input"
                type="text"
                value={location}
                onChange={(e) => {
                  setLocation(e.target.value);
                  if (!e.target.value.trim()) {
                    setGpsCoords(null);
                  }
                }}
                placeholder="Type address (e.g. GT Road near UET Taxila) or attach GPS"
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />

              {gpsCoords && (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs text-emerald-900">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <LocateFixed className="h-3.5 w-3.5 text-emerald-700" />
                    Live GPS Attached: {gpsCoords.lat.toFixed(5)},{" "}
                    {gpsCoords.lng.toFixed(5)}
                  </span>
                  <div className="flex items-center gap-3">
                    <a
                      href={`https://www.google.com/maps?q=${gpsCoords.lat},${gpsCoords.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
                    >
                      <span>View Map</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <button
                      type="button"
                      onClick={handleClearGps}
                      className="text-slate-500 hover:text-rose-700 font-semibold cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              )}

              {gpsError && (
                <p className="mt-1.5 text-xs font-medium text-rose-600">
                  {gpsError}
                </p>
              )}

              <p className="mt-1.5 text-xs text-slate-500">
                Attach your live GPS coordinates or type a street landmark so
                authorities can pinpoint the exact spot.
              </p>
            </div>
          </div>
        </div>

        {/* Complainant Details Section */}
        <div className="border-t border-slate-200 pt-5 space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              2. Complainant Details
            </h3>
            <p className="text-xs text-slate-500">
              Included in the formal English &amp; Urdu letters and set as the
              email Reply-To so authorities can follow up directly with you
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="complainant-name"
                className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
              >
                <User className="h-3.5 w-3.5 text-emerald-700" />
                <span>
                  Full Name <span className="text-rose-600">*</span>
                </span>
              </label>
              <input
                id="complainant-name"
                type="text"
                required
                value={complainantName}
                onChange={(e) => setComplainantName(e.target.value)}
                placeholder="e.g. Ali Khan"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="complainant-email"
                className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
              >
                <MailCheck className="h-3.5 w-3.5 text-emerald-700" />
                <span>
                  Email Address <span className="text-rose-600">*</span>
                </span>
              </label>
              <input
                id="complainant-email"
                type="email"
                required
                value={complainantEmail}
                onChange={(e) => setComplainantEmail(e.target.value)}
                placeholder="e.g. ali@example.com"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="complainant-phone"
                className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
              >
                <Phone className="h-3.5 w-3.5 text-emerald-700" />
                <span>Phone Number (Optional)</span>
              </label>
              <input
                id="complainant-phone"
                type="tel"
                value={complainantPhone}
                onChange={(e) => setComplainantPhone(e.target.value)}
                placeholder="e.g. 0300-1234567"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="user-description"
              className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
            >
              <MessageSquareText className="h-3.5 w-3.5 text-emerald-700" />
              <span>Additional Context / Notes (Optional)</span>
            </label>
            <textarea
              id="user-description"
              rows={2}
              value={userDescription}
              onChange={(e) => setUserDescription(e.target.value)}
              placeholder="e.g. This transformer wire has been sparking near the school gate since yesterday morning"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          <button
            type="button"
            disabled={isAnalyzing || (!selectedFile && !selectedSampleId)}
            onClick={() => void runAnalysis()}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Analyzing with Gemini 3.5 Flash Lite...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>Analyze Issue &amp; Draft Bilingual Complaint</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* Human-in-the-Loop Approval Preview */}
      {draft && (
        <ApprovalCard
          draft={draft}
          isSending={isSending}
          onChange={setDraft}
          onApprove={() => void handleApproveAndDispatch()}
          onCancel={() => setDraft(null)}
        />
      )}

      {/* Citizen Complaint Tracker */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              My Submitted Complaints
            </h2>
            <p className="text-xs text-slate-500">
              Live status updates synced in real time with the Organization Portal
            </p>
          </div>

          <button
            type="button"
            onClick={() => void fetchComplaints()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh Status</span>
          </button>
        </div>

        {loadingComplaints ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading submitted complaints...
          </div>
        ) : complaints.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No complaints submitted yet. Upload a photo or click a sample demo
            above to test!
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5">
            {complaints.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col sm:flex-row sm:items-center gap-4"
              >
                <div className="h-20 w-full sm:w-28 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.image_url}
                    alt={item.issue_title}
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                      {item.issue_title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2">
                      <SeverityBadge
                        severity={item.severity}
                        score={item.severity_score}
                      />
                      <StatusBadge status={item.status} />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                      <Building2 className="h-3.5 w-3.5 text-emerald-700" />
                      {item.organization_name}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {item.location}
                    </span>
                    {item.gps && (
                      <a
                        href={`https://www.google.com/maps?q=${item.gps.lat},${item.gps.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-emerald-700 font-semibold hover:underline"
                      >
                        <LocateFixed className="h-3 w-3" />
                        <span>GPS Pin</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Email {item.emailStatus} ({item.emailMode})
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      <Clock className="h-3.5 w-3.5" />
                      {new Date(item.createdAt).toLocaleString("en-PK", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
