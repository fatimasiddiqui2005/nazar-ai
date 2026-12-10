import { NextRequest, NextResponse, connection } from "next/server";
import { matchesOrganizationFilter } from "@/lib/organizations";
import { readComplaints } from "@/lib/storage";

export async function GET(request: NextRequest) {
  await connection();

  try {
    const orgFilter = request.nextUrl.searchParams.get("org") || "All Organizations";
    const statusFilter = request.nextUrl.searchParams.get("status") || "All";

    let complaints = await readComplaints();

    if (orgFilter !== "All Organizations") {
      complaints = complaints.filter((item) =>
        matchesOrganizationFilter(item.organization_name, orgFilter)
      );
    }

    if (statusFilter !== "All") {
      complaints = complaints.filter((item) => item.status === statusFilter);
    }

    return NextResponse.json(
      { complaints },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("[GET /api/complaints] Error:", error);
    return NextResponse.json(
      { error: "Failed to load complaints." },
      { status: 500 }
    );
  }
}
