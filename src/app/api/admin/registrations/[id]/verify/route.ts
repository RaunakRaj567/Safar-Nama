import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { DbAppError, getPricingStatus, verifyRegistration } from "@/lib/db";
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
  let allowGraceOverride = false;
  try {
    const body = await req.json();
    allowGraceOverride = Boolean(body?.allowGraceOverride);
  } catch {
    // empty body ok
  }

  try {
    const updated = await verifyRegistration(
      id,
      session.username,
      allowGraceOverride
    );

    await updateSheetStatus(
      updated.registrationCode,
      "Verified",
      updated.ticketCode || "",
      allowGraceOverride
        ? `Verified by ${session.username} (Grace Override)`
        : `Verified by ${session.username}`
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
    console.error("[PATCH /api/admin/registrations/[id]/verify]", err);
    return NextResponse.json(
      { error: "Failed to verify registration" },
      { status: 500 }
    );
  }
}
