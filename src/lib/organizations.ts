import type { ComplaintSeverity } from "@/types/complaint";

export const ORGANIZATION_FILTERS = [
  "All Organizations",
  "IESCO",
  "WASA",
  "TMA / RWMC",
  "RDA / NHA",
] as const;

export type OrganizationFilter = (typeof ORGANIZATION_FILTERS)[number];

export const SEVERITY_RANK: Record<ComplaintSeverity, number> = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

export interface AuthorityProfile {
  key: Exclude<OrganizationFilter, "All Organizations">;
  name: string;
  email: string;
  keywords: string[];
}

export const PAKISTANI_AUTHORITIES: AuthorityProfile[] = [
  {
    key: "IESCO",
    name: "IESCO (Islamabad Electric Supply Company)",
    email: "complaints.demo+iesco@nazar-civic.pk",
    keywords: ["iesco", "wapda", "lesco", "electric", "power", "transformer", "wire"],
  },
  {
    key: "WASA",
    name: "WASA (Water and Sanitation Agency)",
    email: "complaints.demo+wasa@nazar-civic.pk",
    keywords: ["wasa", "water", "drainage", "sewer", "sewage", "pipeline", "leak"],
  },
  {
    key: "TMA / RWMC",
    name: "TMA Taxila / RWMC",
    email: "complaints.demo+rwmc@nazar-civic.pk",
    keywords: ["tma", "rwmc", "waste", "garbage", "trash", "sanitation", "municipal"],
  },
  {
    key: "RDA / NHA",
    name: "NHA / RDA (Highways & Development Authority)",
    email: "complaints.demo+nha@nazar-civic.pk",
    keywords: ["rda", "nha", "highway", "road", "pothole", "bridge", "street"],
  },
];

export function matchesOrganizationFilter(
  organizationName: string,
  filter: string
): boolean {
  if (!filter || filter === "All Organizations") {
    return true;
  }

  const normalized = organizationName.toLowerCase();
  const profile = PAKISTANI_AUTHORITIES.find((item) => item.key === filter);
  if (!profile) {
    return normalized.includes(filter.toLowerCase());
  }

  return profile.keywords.some((kw) => normalized.includes(kw));
}
