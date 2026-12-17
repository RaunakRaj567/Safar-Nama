import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getRegistrationScreenshot } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const img = await getRegistrationScreenshot(id);
  if (!img) {
    return NextResponse.json({ error: "Screenshot not found" }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(img.buffer), {
    status: 200,
    headers: {
      "Content-Type": img.mime,
      "Cache-Control": "private, no-store",
    },
  });
}
