import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { SAMPLE_DEMO_PHOTOS } from "@/lib/samples";
import type {
  AnalysisResult,
  ComplaintCategory,
  ComplaintSeverity,
} from "@/types/complaint";

const ALLOWED_CATEGORIES: ComplaintCategory[] = [
  "Infrastructure",
  "Sanitation",
  "Electricity",
  "Water",
  "Other",
];

const ALLOWED_SEVERITIES: ComplaintSeverity[] = [
  "Critical",
  "High",
  "Medium",
  "Low",
];

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const EXT_TO_MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

const ANALYSIS_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    issue_title: {
      type: Type.STRING,
      description: "Short descriptive title of the civic issue (5-12 words).",
    },
    category: {
      type: Type.STRING,
      enum: ["Infrastructure", "Sanitation", "Electricity", "Water", "Other"],
    },
    severity: {
      type: Type.STRING,
      enum: ["Critical", "High", "Medium", "Low"],
    },
    severity_score: {
      type: Type.INTEGER,
      description:
        "Numeric severity priority score from 1 to 100 (90-100 Critical life safety hazard, 70-89 High, 40-69 Medium, 1-39 Low).",
    },
    organization_name: {
      type: Type.STRING,
      description:
        "Matched Pakistani civic authority, e.g., IESCO, WASA, TMA Taxila / RWMC, or NHA / RDA.",
    },
    organization_email: {
      type: Type.STRING,
      description: "Mapped official or demo civic complaint email address.",
    },
    complaint_english: {
      type: Type.STRING,
      description:
        "Formal, polite official complaint letter in English addressed to the authority.",
    },
    complaint_urdu: {
      type: Type.STRING,
      description:
        "Formal Urdu translation of the official complaint letter in proper Nastaliq/Urdu script.",
    },
  },
  required: [
    "issue_title",
    "category",
    "severity",
    "severity_score",
    "organization_name",
    "organization_email",
    "complaint_english",
    "complaint_urdu",
  ],
};

function sanitizeAnalysis(raw: Partial<AnalysisResult>): AnalysisResult {
  const category = ALLOWED_CATEGORIES.includes(
    raw.category as ComplaintCategory
  )
    ? (raw.category as ComplaintCategory)
    : "Other";

  const severity = ALLOWED_SEVERITIES.includes(
    raw.severity as ComplaintSeverity
  )
    ? (raw.severity as ComplaintSeverity)
    : "Medium";

  const rawScore = Number(raw.severity_score);
  const severity_score = Number.isFinite(rawScore)
    ? Math.max(1, Math.min(100, Math.round(rawScore)))
    : 50;

  return {
    issue_title: raw.issue_title?.trim() || "Civic Infrastructure Issue",
    category,
    severity,
    severity_score,
    organization_name:
      raw.organization_name?.trim() || "TMA Taxila / Municipal Authority",
    organization_email:
      raw.organization_email?.trim() || "complaints.demo@nazar-civic.pk",
    complaint_english:
      raw.complaint_english?.trim() ||
      "Formal civic complaint requesting inspection and repair.",
    complaint_urdu:
      raw.complaint_urdu?.trim() ||
      "شہری مسئلے کی فوری جانچ اور مرمت کے لیے باضابطہ شکایت۔",
  };
}

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === "your_gemini_api_key_here") {
      return NextResponse.json(
        {
          error:
            "GEMINI_API_KEY is missing in .env.local. Add a valid Gemini API key and restart the server to analyze photos.",
        },
        { status: 503 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("image");
    const sampleId = formData.get("sampleId");
    const locationInput = formData.get("location");
    const gpsLatInput = formData.get("gpsLat");
    const gpsLngInput = formData.get("gpsLng");
    const complainantNameInput = formData.get("complainantName");
    const complainantEmailInput = formData.get("complainantEmail");
    const complainantPhoneInput = formData.get("complainantPhone");
    const userDescriptionInput = formData.get("userDescription");

    const complainantName =
      typeof complainantNameInput === "string" ? complainantNameInput.trim() : "";
    const complainantEmail =
      typeof complainantEmailInput === "string"
        ? complainantEmailInput.trim()
        : "";
    const complainantPhone =
      typeof complainantPhoneInput === "string"
        ? complainantPhoneInput.trim()
        : "";
    const userDescription =
      typeof userDescriptionInput === "string" ? userDescriptionInput.trim() : "";

    if (!complainantName || !complainantEmail) {
      return NextResponse.json(
        { error: "Complainant name and email address are required." },
        { status: 400 }
      );
    }

    const location =
      typeof locationInput === "string" && locationInput.trim().length > 0
        ? locationInput.trim()
        : "Location not specified";

    const parsedLat =
      typeof gpsLatInput === "string" && gpsLatInput.trim() !== ""
        ? Number(gpsLatInput)
        : NaN;
    const parsedLng =
      typeof gpsLngInput === "string" && gpsLngInput.trim() !== ""
        ? Number(gpsLngInput)
        : NaN;
    const hasGps = Number.isFinite(parsedLat) && Number.isFinite(parsedLng);
    const gpsNote = hasGps
      ? `\nGPS Coordinates: ${parsedLat.toFixed(6)}, ${parsedLng.toFixed(6)}`
      : "";

    let imageBuffer: Buffer;
    let mimeType = "image/jpeg";
    let imageUrl = "";

    if (file instanceof File && file.size > 0) {
      mimeType = file.type || "image/jpeg";
      const ext = MIME_TO_EXT[mimeType.toLowerCase()];
      if (!ext) {
        return NextResponse.json(
          { error: "Unsupported image format. Please upload JPG, PNG, or WebP." },
          { status: 400 }
        );
      }

      if (file.size > 10 * 1024 * 1024) {
        return NextResponse.json(
          { error: "Image must be smaller than 10 MB." },
          { status: 400 }
        );
      }

      const arrayBuffer = await file.arrayBuffer();
      imageBuffer = Buffer.from(arrayBuffer);
      imageUrl = `data:${mimeType};base64,${imageBuffer.toString("base64")}`;
    } else if (typeof sampleId === "string" && sampleId.trim()) {
      const sample = SAMPLE_DEMO_PHOTOS.find((s) => s.id === sampleId.trim());
      if (!sample) {
        return NextResponse.json(
          { error: "Unknown sample photo selected." },
          { status: 400 }
        );
      }
      const relativeSamplePath = sample.imageUrl.replace(/^\/+/, "");
      const absoluteSamplePath = path.join(
        process.cwd(),
        "public",
        relativeSamplePath
      );
      imageBuffer = await fs.readFile(absoluteSamplePath);
      const ext = path.extname(absoluteSamplePath).toLowerCase();
      mimeType = EXT_TO_MIME[ext] || "image/jpeg";
      imageUrl = sample.imageUrl;
    } else {
      return NextResponse.json(
        { error: "Please upload an image or choose a sample demo photo." },
        { status: 400 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });
    const prompt = `You are Nazar (نظر), an AI civic-issue inspection and complaint-drafting assistant for Pakistani cities (such as Taxila, Rawalpindi, Islamabad, and nearby areas).

Analyze the attached street photograph carefully.
Reported Location: "${location}"${gpsNote}
Complainant Name: "${complainantName}"
Complainant Email: "${complainantEmail}"
Complainant Phone: "${complainantPhone || "Not provided"}"
Citizen Notes / Additional Context: "${userDescription || "None provided"}"

Tasks:
1. Identify the exact civic problem visible in the image (e.g., deep pothole, open garbage pile, exposed live electric wires, broken streetlight, leaking water pipe, blocked drain).
2. Classify into one of: Infrastructure | Sanitation | Electricity | Water | Other.
3. Assess public safety risk strictly:
   - "Critical" (score 85-100): immediate danger to human life/safety (live exposed wires, open manhole on busy road, collapsed structure).
   - "High" (score 65-84): major traffic hazard, burst water main, serious structural road crater.
   - "Medium" (score 40-64): sanitation/garbage accumulation, broken streetlight, moderate damage.
   - "Low" (score 1-39): minor cosmetic or localized maintenance issue.
4. Route to the most appropriate Pakistani civic authority:
   - Electricity / tangled or exposed wires / transformers / streetlights -> "IESCO (Islamabad Electric Supply Company)" (email: "complaints.demo+iesco@nazar-civic.pk")
   - Water leak / burst pipe / sewage / blocked storm drain -> "WASA (Water and Sanitation Agency)" (email: "complaints.demo+wasa@nazar-civic.pk")
   - Garbage dump / solid waste / street sanitation -> "TMA Taxila / RWMC" (email: "complaints.demo+rwmc@nazar-civic.pk")
   - Potholes / damaged roads / highways / footpaths -> "NHA / RDA (Highways & Development Authority)" (email: "complaints.demo+nha@nazar-civic.pk")
5. Draft a formal, polite, actionable complaint letter in English (complaint_english) referencing the visible issue, the reported location, and naturally weaving in the citizen's additional notes/context (if provided). Sign off formally at the bottom with the citizen's actual name (${complainantName}), email (${complainantEmail}), and phone number (${complainantPhone || "omit phone line if not provided"}). NEVER use generic placeholders like "[Your Name]" or "Concerned Citizen".
6. Draft an accurate, formal Urdu translation (complaint_urdu) in natural Pakistani official Urdu style that also incorporates the citizen's additional context and signs off at the bottom with ${complainantName}, ${complainantEmail}${complainantPhone ? `, and ${complainantPhone}` : ""}.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                mimeType,
                data: imageBuffer.toString("base64"),
              },
            },
            { text: prompt },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: ANALYSIS_SCHEMA,
      },
    });

    const rawText = response.text;
    if (!rawText) {
      throw new Error("Gemini returned an empty analysis response.");
    }

    const parsed = JSON.parse(rawText) as Partial<AnalysisResult>;
    const sanitized = sanitizeAnalysis(parsed);

    return NextResponse.json({
      ...sanitized,
      image_url: imageUrl,
      analysis_mode: "Gemini",
    });
  } catch (error) {
    console.error("[/api/analyze] Error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to analyze image.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
