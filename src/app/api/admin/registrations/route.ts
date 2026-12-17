import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getPersistenceMode, getPricingStatus, listRegistrations } from "@/lib/db";
import { isGoogleDriveConfigured, isGoogleSheetsConfigured } from "@/lib/google-sync";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const status = req.nextUrl.searchParams.get("status") || "all";
  const search = req.nextUrl.searchParams.get("search") || "";

  try {
    const [registrations, pricingStatus] = await Promise.all([
      listRegistrations(status, search),
      getPricingStatus(),
    ]);

    return NextResponse.json(
      {
        registrations,
        pricingStatus,
        integrations: {
          persistenceMode: getPersistenceMode(),
          sheetsConfigured: isGoogleSheetsConfigured(),
          driveConfigured: isGoogleDriveConfigured(),
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[GET /api/admin/registrations]", err);
    return NextResponse.json(
      { error: "Failed to load registrations" },
      { status: 500 }
    );
  }
}
