export type ComplaintCategory =
  | "Infrastructure"
  | "Sanitation"
  | "Electricity"
  | "Water"
  | "Other";

export type ComplaintSeverity = "Critical" | "High" | "Medium" | "Low";

export type ComplaintStatus = "Pending" | "In Progress" | "Resolved";

export type EmailDispatchMode = "SMTP" | "Simulated";

export interface GpsCoordinates {
  lat: number;
  lng: number;
}

export interface AnalysisResult {
  issue_title: string;
  category: ComplaintCategory;
  severity: ComplaintSeverity;
  severity_score: number;
  organization_name: string;
  organization_email: string;
  complaint_english: string;
  complaint_urdu: string;
}

export interface AnalyzeResponse extends AnalysisResult {
  image_url: string;
  analysis_mode?: "Gemini" | "Fallback";
}

export interface ComplaintRecord extends AnalysisResult {
  id: string;
  location: string;
  gps?: GpsCoordinates | null;
  complainantName: string;
  complainantEmail: string;
  complainantPhone?: string;
  userDescription?: string;
  image_url: string;
  status: ComplaintStatus;
  emailStatus: "Dispatched";
  emailMode: EmailDispatchMode;
  emailDispatchedAt: string;
  createdAt: string;
  updatedAt: string;
}
