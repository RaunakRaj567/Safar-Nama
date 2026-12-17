import { NextRequest, NextResponse } from "next/server";
import { trackRegistration } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code")?.trim() || "";
  const cred = req.nextUrl.searchParams.get("cred")?.trim() || "";

  if (!code || !cred) {
    return NextResponse.json(
      { error: "Please enter both Registration ID and Phone Number / Student Reg No." },
      { status: 400 }
    );
  }

  try {
    const reg = await trackRegistration(code, cred);
    if (!reg) {
      return NextResponse.json(
        { error: "No matching registration found. Check your Registration ID and Phone / Student Reg No." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      registrationCode: reg.registrationCode,
      fullName: reg.fullName,
      studentRegNo: reg.studentRegNo,
      participants: reg.participants,
      pricingTier: reg.pricingTier,
      lockedUnitPrice: reg.lockedUnitPrice,
      totalAmount: reg.totalAmount,
      status: reg.status,
      rejectionReason: reg.rejectionReason,
      ticketCode: reg.status === "verified" ? reg.ticketCode : null,
      verifiedAt: reg.verifiedAt,
      createdAt: reg.createdAt,
    });
  } catch (err) {
    console.error("[GET /api/registrations/track]", err);
    return NextResponse.json(
      { error: "Unable to look up registration right now." },
      { status: 500 }
    );
  }
}
