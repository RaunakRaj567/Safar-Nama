import { Readable } from "node:stream";
import { google } from "googleapis";

function getGoogleCredentials() {
  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim();
  const privateKeyRaw = process.env.GOOGLE_PRIVATE_KEY?.trim();

  if (!clientEmail || !privateKeyRaw) {
    return null;
  }

  return {
    clientEmail,
    privateKey: privateKeyRaw.replace(/\\n/g, "\n"),
  };
}

export function isGoogleSheetsConfigured(): boolean {
  return Boolean(getGoogleCredentials() && process.env.GOOGLE_SHEETS_ID?.trim());
}

export function isGoogleDriveConfigured(): boolean {
  return Boolean(getGoogleCredentials() && process.env.GOOGLE_DRIVE_FOLDER_ID?.trim());
}

function getAuthClient(scopes: string[]) {
  const creds = getGoogleCredentials();
  if (!creds) return null;
  return new google.auth.JWT({
    email: creds.clientEmail,
    key: creds.privateKey,
    scopes,
  });
}

export async function uploadScreenshotToDrive(params: {
  filename: string;
  mimeType: string;
  buffer: Buffer;
}): Promise<{ fileId: string; webViewLink: string } | null> {
  const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID?.trim();
  const auth = getAuthClient(["https://www.googleapis.com/auth/drive.file"]);
  if (!auth || !folderId) return null;

  try {
    const drive = google.drive({ version: "v3", auth });
    const res = await drive.files.create({
      requestBody: {
        name: params.filename,
        parents: [folderId],
      },
      media: {
        mimeType: params.mimeType,
        body: Readable.from(params.buffer),
      },
      fields: "id, webViewLink",
      supportsAllDrives: true,
    });

    if (!res.data.id) return null;
    return {
      fileId: res.data.id,
      webViewLink:
        res.data.webViewLink || `https://drive.google.com/file/d/${res.data.id}/view`,
    };
  } catch (err) {
    console.error("[GoogleDriveSync] Failed to upload screenshot:", err);
    return null;
  }
}

export interface SheetRegistrationRow {
  registrationCode: string;
  createdAt: string;
  fullName: string;
  email: string;
  phone: string;
  studentRegNo: string;
  participants: number;
  pricingTier: string;
  lockedUnitPrice: number;
  totalAmount: number;
  utrNumber: string;
  screenshotUrl: string;
  status: string;
  ticketCode: string;
  notes: string;
  referralSource: string;
}

export async function appendRegistrationToSheet(row: SheetRegistrationRow): Promise<boolean> {
  const spreadsheetId = process.env.GOOGLE_SHEETS_ID?.trim();
  const tab = process.env.GOOGLE_SHEETS_TAB?.trim() || "Registrations";
  const auth = getAuthClient(["https://www.googleapis.com/auth/spreadsheets"]);
  if (!auth || !spreadsheetId) return false;

  try {
    const sheets = google.sheets({ version: "v4", auth });

    // Ensure header row exists if sheet is empty
    const headerCheck = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${tab}!A1:P1`,
    });

    if (!headerCheck.data.values || headerCheck.data.values.length === 0) {
      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: `${tab}!A1:P1`,
        valueInputOption: "RAW",
        requestBody: {
          values: [
            [
              "Registration ID",
              "Submitted At",
              "Full Name",
              "Email",
              "Phone",
              "Student Reg No",
              "Participants",
              "Pricing Tier",
              "Unit Price (INR)",
              "Total Amount (INR)",
              "UTR / Transaction ID",
              "Screenshot Link",
              "Status",
              "Ticket Code",
              "Admin Notes",
              "Heard About Us",
            ],
          ],
        },
      });
    }

    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: `${tab}!A:P`,
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [
          [
            row.registrationCode,
            row.createdAt,
            row.fullName,
            row.email,
            row.phone,
            row.studentRegNo,
            row.participants,
            row.pricingTier,
            row.lockedUnitPrice,
            row.totalAmount,
            row.utrNumber,
            row.screenshotUrl,
            row.status,
            row.ticketCode,
            row.notes,
            row.referralSource,
          ],
        ],
      },
    });
    return true;
  } catch (err) {
    console.error("[GoogleSheetsSync] Failed to append row:", err);
    return false;
  }
}

export async function updateSheetStatus(
  registrationCode: string,
  status: string,
  ticketCode: string,
  notes: string
): Promise<boolean> {
  const spreadsheetId = process.env.GOOGLE_SHEETS_ID?.trim();
  const tab = process.env.GOOGLE_SHEETS_TAB?.trim() || "Registrations";
  const auth = getAuthClient(["https://www.googleapis.com/auth/spreadsheets"]);
  if (!auth || !spreadsheetId) return false;

  try {
    const sheets = google.sheets({ version: "v4", auth });
    const colA = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${tab}!A:A`,
    });

    const rows = colA.data.values || [];
    const rowIdx = rows.findIndex((r) => r[0] === registrationCode);
    if (rowIdx === -1) return false;

    const sheetRowNum = rowIdx + 1;
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `${tab}!M${sheetRowNum}:O${sheetRowNum}`,
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [[status, ticketCode, notes]],
      },
    });
    return true;
  } catch (err) {
    console.error("[GoogleSheetsSync] Failed to update status:", err);
    return false;
  }
}
