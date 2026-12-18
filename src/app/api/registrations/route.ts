import { NextRequest, NextResponse } from "next/server";
import {
  createRegistration,
  DbAppError,
  updateIntegrationMetadata,
} from "@/lib/db";
import {
  appendRegistrationToSheet,
  uploadScreenshotToDrive,
} from "@/lib/google-sync";
import { registrationSchema, validateImageBuffer } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();

    const rawFields = {
      fullName: String(formData.get("fullName") ?? ""),
      email: String(formData.get("email") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      studentRegNo: String(formData.get("studentRegNo") ?? ""),
      participants: formData.get("participants") ?? "1",
      utrNumber: String(formData.get("utrNumber") ?? ""),
      referralSource: String(formData.get("referralSource") ?? ""),
    };

    const parsed = registrationSchema.safeParse(rawFields);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        {
          error: firstIssue?.message || "Please check all required registration fields",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const file = formData.get("paymentScreenshot");
    if (
      !file ||
      typeof file === "string" ||
      typeof (file as Blob).arrayBuffer !== "function"
    ) {
      return NextResponse.json(
        { error: "Payment screenshot upload (JPG, JPEG, or PNG) is required." },
        { status: 400 }
      );
    }

    const uploadedBlob = file as Blob;
    const buffer = Buffer.from(await uploadedBlob.arrayBuffer());
    const imgCheck = validateImageBuffer(buffer, uploadedBlob.type || "");
    if (!imgCheck.valid) {
      return NextResponse.json(
        { error: imgCheck.error || "Invalid screenshot file." },
        { status: 400 }
      );
    }

    // 1. Save registration atomically in database (computes authoritative price)
    const record = await createRegistration({
      ...parsed.data,
      screenshotMime: imgCheck.mime,
      screenshotBuffer: buffer,
    });

    // 2. Optional Google Drive + Google Sheets sync (if configured via .env)
    const driveRes = await uploadScreenshotToDrive({
      filename: `${record.registrationCode}_${record.studentRegNo}.${imgCheck.ext}`,
      mimeType: imgCheck.mime,
      buffer,
    });

    const screenshotLink = driveRes?.webViewLink || "Stored in Admin Portal";

    const sheetSynced = await appendRegistrationToSheet({
      registrationCode: record.registrationCode,
      createdAt: record.createdAt,
      fullName: record.fullName,
      email: record.email,
      phone: record.phone,
      studentRegNo: record.studentRegNo,
      participants: record.participants,
      pricingTier:
        record.pricingTier === "early_bird"
          ? `Early Bird (₹${record.lockedUnitPrice.toLocaleString("en-IN")})`
          : `Standard Offer (₹${record.lockedUnitPrice.toLocaleString("en-IN")})`,
      lockedUnitPrice: record.lockedUnitPrice,
      totalAmount: record.totalAmount,
      utrNumber: record.utrNumber,
      screenshotUrl: screenshotLink,
      status: "Pending Verification",
      ticketCode: "",
      notes: "",
      referralSource: record.referralSource,
    });

    if (driveRes?.webViewLink || sheetSynced) {
      await updateIntegrationMetadata(
        record.id,
        driveRes?.webViewLink ?? null,
        sheetSynced
      );
    }

    return NextResponse.json(
      {
        registrationCode: record.registrationCode,
        fullName: record.fullName,
        studentRegNo: record.studentRegNo,
        participants: record.participants,
        lockedUnitPrice: record.lockedUnitPrice,
        totalAmount: record.totalAmount,
        pricingTier: record.pricingTier,
        status: record.status,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof DbAppError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    console.error("[POST /api/registrations]", err);
    return NextResponse.json(
      { error: "Failed to save your registration. Please try again." },
      { status: 500 }
    );
  }
}
