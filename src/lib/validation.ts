import { z } from "zod";

export const registrationSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name is too long"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address"),
  phone: z
    .string()
    .trim()
    .transform((val) => val.replace(/[\s\-+]/g, "").replace(/^91(?=\d{10}$)/, ""))
    .refine((val) => /^[6-9]\d{9}$/.test(val), {
      message: "Enter a valid 10-digit Indian mobile number",
    }),
  studentRegNo: z
    .string()
    .trim()
    .min(4, "Student registration number is required (min 4 characters)")
    .max(30, "Student registration number is too long")
    .transform((val) => val.toUpperCase()),
  participants: z.coerce
    .number()
    .int("Number of participants must be a whole number")
    .min(1, "At least 1 participant is required")
    .max(10, "Maximum 10 participants per registration; split larger groups"),
  utrNumber: z
    .string()
    .trim()
    .transform((val) => val.replace(/\s+/g, "").toUpperCase())
    .refine((val) => /^[A-Z0-9]{8,30}$/.test(val), {
      message: "Enter a valid Transaction ID / UTR number (8–30 alphanumeric characters)",
    }),
  referralSource: z
    .string()
    .trim()
    .min(2, "Please tell us how you came to know about us")
    .max(200, "Response is too long (max 200 characters)"),
});

export const MAX_SCREENSHOT_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateImageBuffer(
  buffer: Buffer,
  mimeType: string
): { valid: boolean; ext: "jpg" | "png"; mime: string; error?: string } {
  if (!buffer || buffer.length === 0) {
    return { valid: false, ext: "jpg", mime: mimeType, error: "Payment screenshot is required" };
  }
  if (buffer.length > MAX_SCREENSHOT_BYTES) {
    return { valid: false, ext: "jpg", mime: mimeType, error: "Screenshot must be under 5 MB" };
  }

  const isJpeg =
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff;

  const isPng =
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a;

  if (isJpeg && (mimeType === "image/jpeg" || mimeType === "image/jpg" || mimeType === "")) {
    return { valid: true, ext: "jpg", mime: "image/jpeg" };
  }
  if (isPng && (mimeType === "image/png" || mimeType === "")) {
    return { valid: true, ext: "png", mime: "image/png" };
  }

  // Fallback on magic bytes even if browser sent generic mime
  if (isJpeg) return { valid: true, ext: "jpg", mime: "image/jpeg" };
  if (isPng) return { valid: true, ext: "png", mime: "image/png" };

  return {
    valid: false,
    ext: "jpg",
    mime: mimeType,
    error: "Only valid JPG, JPEG, or PNG screenshots are allowed",
  };
}
