import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { DbAppError, getPricingStatus, rejectRegistration } from "@/lib/db";
import { updateSheetStatus } from "@/lib/google-sync";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  let reason = "Payment screenshot or UTR could not be verified";
  try {
    const body = await req.json();
    if (typeof body?.reason === "string" && body.reason.trim()) {
      reason = body.reason.trim();
    }
  } catch {
    // default reason
  }

  try {
    const updated = await rejectRegistration(id, session.username, reason);

    await updateSheetStatus(
      updated.registrationCode,
      "Rejected",
      "",
      `Rejected by ${session.username}: ${reason}`
    );

    const pricingStatus = await getPricingStatus();
    return NextResponse.json({ registration: updated, pricingStatus });
  } catch (err) {
    if (err instanceof DbAppError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.statusCode }
      );
    }
    console.error("[PATCH /api/admin/registrations/[id]/reject]", err);
    return NextResponse.json(
      { error: "Failed to reject registration" },
      { status: 500 }
    );
  }
}
