import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { addComplaint } from "@/lib/storage";
import type {
  ComplaintCategory,
  ComplaintRecord,
  ComplaintSeverity,
  EmailDispatchMode,
  GpsCoordinates,
} from "@/types/complaint";

interface SendEmailPayload {
  issue_title?: string;
  category?: ComplaintCategory;
  severity?: ComplaintSeverity;
  severity_score?: number;
  organization_name?: string;
  organization_email?: string;
  complaint_english?: string;
  complaint_urdu?: string;
  location?: string;
  gps?: GpsCoordinates | null;
  complainantName?: string;
  complainantEmail?: string;
  complainantPhone?: string;
  userDescription?: string;
  image_url?: string;
}

const EXT_TO_MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

async function loadAttachment(imageUrl: string): Promise<{
  filename: string;
  content: Buffer;
  contentType: string;
} | null> {
  if (!imageUrl) return null;

  if (imageUrl.startsWith("data:image/")) {
    const match = imageUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
    if (!match) return null;
    const contentType = match[1];
    const ext = contentType.split("/")[1]?.split("+")[0] || "jpg";
    return {
      filename: `civic-issue.${ext}`,
      content: Buffer.from(match[2], "base64"),
      contentType,
    };
  }

  const publicDir = path.resolve(process.cwd(), "public");
  const normalizedRelative = imageUrl.replace(/^\/+/, "");
  const resolved = path.resolve(publicDir, normalizedRelative);

  if (!resolved.startsWith(publicDir + path.sep)) {
    return null;
  }

  try {
    const content = await fs.readFile(resolved);
    const ext = path.extname(resolved).toLowerCase();
    return {
      filename: path.basename(resolved),
      content,
      contentType: EXT_TO_MIME[ext] || "image/jpeg",
    };
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as SendEmailPayload;

    if (
      !body.issue_title?.trim() ||
      !body.organization_name?.trim() ||
      !body.organization_email?.trim() ||
      !body.complaint_english?.trim() ||
      !body.complaint_urdu?.trim() ||
      !body.complainantName?.trim() ||
      !body.complainantEmail?.trim()
    ) {
      return NextResponse.json(
        {
          error:
            "Missing required complaint, recipient, or complainant fields.",
        },
        { status: 400 }
      );
    }

    const recipientEmail = body.organization_email.trim();
    const issueTitle = body.issue_title.trim();
    const organizationName = body.organization_name.trim();
    const complainantName = body.complainantName.trim();
    const complainantEmail = body.complainantEmail.trim();
    const complainantPhone = body.complainantPhone?.trim() || "";
    const userDescription = body.userDescription?.trim() || "";
    const safeSenderName =
      complainantName.replace(/[\r\n"<>]/g, "").trim() || "Citizen";
    const location = body.location?.trim() || "Location not specified";
    const gps =
      body.gps &&
      Number.isFinite(Number(body.gps.lat)) &&
      Number.isFinite(Number(body.gps.lng))
        ? { lat: Number(body.gps.lat), lng: Number(body.gps.lng) }
        : null;
    const mapsUrl = gps
      ? `https://www.google.com/maps?q=${gps.lat},${gps.lng}`
      : null;
    const severity = body.severity || "Medium";
    const severityScore = Math.max(
      1,
      Math.min(100, Math.round(Number(body.severity_score) || 50))
    );
    const category = body.category || "Other";
    const imageUrl = body.image_url?.trim() || "/samples/pothole.jpg";

    const subject = `[Nazar Civic Alert - ${severity.toUpperCase()} (${severityScore}/100)] ${issueTitle}`;
    const attachment = await loadAttachment(imageUrl);

    const htmlBody = `
      <div style="font-family: Arial, sans-serif; max-width: 680px; margin: 0 auto; color: #0f172a; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
        <div style="background: #064e3b; color: #ffffff; padding: 20px 24px;">
          <h2 style="margin: 0; font-size: 20px;">Nazar (نظر) — Official Civic Issue Report</h2>
          <p style="margin: 6px 0 0; font-size: 13px; color: #d1fae5;">Matched Authority: ${escapeHtml(organizationName)}</p>
        </div>
        <div style="padding: 24px;">
          <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 14px; margin-bottom: 18px;">
            <p style="margin: 0 0 6px; font-size: 12px; font-weight: bold; text-transform: uppercase; color: #065f46; letter-spacing: 0.5px;">Submitted By (Citizen Details)</p>
            <p style="margin: 0 0 4px; font-size: 13px;"><strong>Name:</strong> ${escapeHtml(complainantName)}</p>
            <p style="margin: 0 0 4px; font-size: 13px;"><strong>Email:</strong> <a href="mailto:${escapeHtml(complainantEmail)}" style="color: #047857;">${escapeHtml(complainantEmail)}</a></p>
            ${complainantPhone ? `<p style="margin: 0 0 4px; font-size: 13px;"><strong>Phone:</strong> ${escapeHtml(complainantPhone)}</p>` : ""}
            <p style="margin: 0; font-size: 13px;"><strong>Location:</strong> ${escapeHtml(location)}</p>
          </div>

          <p style="margin: 0 0 12px;"><strong>Issue:</strong> ${escapeHtml(issueTitle)}</p>
          <p style="margin: 0 0 12px;"><strong>Category:</strong> ${escapeHtml(category)} &nbsp;|&nbsp; <strong>Severity:</strong> ${escapeHtml(severity)} (${severityScore}/100)</p>
          <p style="margin: 0 0 ${gps ? "8px" : "20px"};"><strong>Location:</strong> ${escapeHtml(location)}</p>
          ${
            gps && mapsUrl
              ? `<p style="margin: 0 0 20px; font-size: 13px;"><strong>Live GPS Pin:</strong> <a href="${mapsUrl}" style="color: #047857;">${gps.lat.toFixed(6)}, ${gps.lng.toFixed(6)} (View on Google Maps)</a></p>`
              : ""
          }

          <h3 style="margin: 0 0 8px; font-size: 15px; color: #065f46;">Official Complaint (English)</h3>
          <div style="background: #f8fafc; padding: 14px; border-radius: 8px; white-space: pre-wrap; line-height: 1.6; border: 1px solid #e2e8f0;">${escapeHtml(body.complaint_english.trim())}</div>

          <h3 style="margin: 20px 0 8px; font-size: 15px; color: #065f46;">باضابطہ شکایت (Urdu)</h3>
          <div dir="rtl" style="background: #f8fafc; padding: 14px; border-radius: 8px; white-space: pre-wrap; line-height: 1.9; border: 1px solid #e2e8f0; text-align: right; font-family: 'Noto Nastaliq Urdu', 'Segoe UI', Tahoma, sans-serif;">${escapeHtml(body.complaint_urdu.trim())}</div>
        </div>
      </div>
    `;

    const textBody = `${subject}\n\n--- SUBMITTED BY ---\nName: ${complainantName}\nEmail: ${complainantEmail}${complainantPhone ? `\nPhone: ${complainantPhone}` : ""}\nLocation: ${location}${gps && mapsUrl ? `\nGPS Pin: ${gps.lat.toFixed(6)}, ${gps.lng.toFixed(6)} (${mapsUrl})` : ""}\n\nAuthority: ${organizationName}\nCategory: ${category}\nSeverity: ${severity} (${severityScore}/100)\n\n--- ENGLISH COMPLAINT ---\n${body.complaint_english.trim()}\n\n--- URDU COMPLAINT ---\n${body.complaint_urdu.trim()}`;

    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPass = process.env.SMTP_PASS?.trim();
    const smtpHost = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
    const smtpPort = Number(process.env.SMTP_PORT || 587);
    const fromHeader = `"${safeSenderName} (via Nazar)" <${smtpUser || "nazar-alerts@civic.local"}>`;

    let emailMode: EmailDispatchMode = "Simulated";
    let fallbackReason: string | undefined;

    if (smtpUser && smtpPass) {
      try {
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: smtpPort,
          secure: smtpPort === 465,
          auth: {
            user: smtpUser,
            pass: smtpPass,
          },
          connectionTimeout: 8000,
          greetingTimeout: 8000,
        });

        await transporter.sendMail({
          from: fromHeader,
          replyTo: complainantEmail,
          to: recipientEmail,
          subject,
          text: textBody,
          html: htmlBody,
          attachments: attachment
            ? [
                {
                  filename: attachment.filename,
                  content: attachment.content,
                  contentType: attachment.contentType,
                },
              ]
            : [],
        });

        emailMode = "SMTP";
      } catch (smtpError) {
        fallbackReason =
          smtpError instanceof Error
            ? smtpError.message
            : "SMTP delivery failed";
        console.warn(
          "[Nazar Email] SMTP failed, falling back to Simulated Dispatch Mode:",
          fallbackReason
        );
      }
    } else {
      fallbackReason = "SMTP_USER / SMTP_PASS not configured";
    }

    if (emailMode === "Simulated") {
      console.info("[Nazar Simulated Dispatch]", {
        from: fromHeader,
        replyTo: complainantEmail,
        to: recipientEmail,
        subject,
        organizationName,
        submittedBy: {
          name: complainantName,
          email: complainantEmail,
          phone: complainantPhone || undefined,
        },
        location,
        attachment: attachment
          ? `${attachment.filename} (${attachment.content.byteLength} bytes)`
          : "none",
        reason: fallbackReason,
      });
    }

    const now = new Date().toISOString();
    const newRecord: ComplaintRecord = {
      id: `nzr-${crypto.randomUUID().slice(0, 8)}`,
      issue_title: issueTitle,
      category,
      severity,
      severity_score: severityScore,
      organization_name: organizationName,
      organization_email: recipientEmail,
      complaint_english: body.complaint_english.trim(),
      complaint_urdu: body.complaint_urdu.trim(),
      location,
      ...(gps ? { gps } : {}),
      complainantName,
      complainantEmail,
      ...(complainantPhone ? { complainantPhone } : {}),
      ...(userDescription ? { userDescription } : {}),
      image_url: imageUrl,
      status: "Pending",
      emailStatus: "Dispatched",
      emailMode,
      emailDispatchedAt: now,
      createdAt: now,
      updatedAt: now,
    };

    await addComplaint(newRecord);

    return NextResponse.json(
      {
        complaint: newRecord,
        simulated: emailMode === "Simulated",
        message:
          emailMode === "SMTP"
            ? `Official email dispatched to ${recipientEmail}.`
            : `Simulated Dispatch Mode: Logged email payload & recorded dispatch to ${recipientEmail}.`,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[/api/send-email] Error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to dispatch complaint.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
