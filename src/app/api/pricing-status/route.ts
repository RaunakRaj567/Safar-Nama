import { NextResponse } from "next/server";
import { getPricingStatus } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const status = await getPricingStatus();
    return NextResponse.json(
      {
        ...status,
        upi: {
          pa: process.env.UPI_ID?.trim() || "rajan123444@ibl",
          pn: process.env.UPI_PAYEE_NAME?.trim() || "RAJNISH KUMAR",
        },
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (err) {
    console.error("[GET /api/pricing-status]", err);
    return NextResponse.json(
      { error: "Unable to load live pricing status" },
      { status: 500 }
    );
  }
}
