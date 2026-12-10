import { NextRequest, NextResponse } from "next/server";
import { updateComplaintStatus } from "@/lib/storage";
import type { ComplaintStatus } from "@/types/complaint";

const ALLOWED_STATUSES: ComplaintStatus[] = [
  "Pending",
  "In Progress",
  "Resolved",
];

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = (await request.json()) as { status?: ComplaintStatus };

    if (!body.status || !ALLOWED_STATUSES.includes(body.status)) {
      return NextResponse.json(
        { error: "Invalid status value." },
        { status: 400 }
      );
    }

    const updated = await updateComplaintStatus(id, body.status);
    if (!updated) {
      return NextResponse.json(
        { error: "Complaint not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ complaint: updated });
  } catch (error) {
    console.error("[PATCH /api/complaints/[id]] Error:", error);
    return NextResponse.json(
      { error: "Failed to update complaint status." },
      { status: 500 }
    );
  }
}
