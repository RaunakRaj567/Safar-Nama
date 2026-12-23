"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  ImagePlus,
  Loader2,
  Minus,
  Plus,
  QrCode,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Ticket,
  Trash2,
  Users,
} from "lucide-react";
import type { PricingStatus } from "@/lib/db";
import {
  CONFIRMATION_LINES,
  ENQUIRY_CONTACT,
  getEarlyBirdDisplayStats,
} from "@/lib/trip-data";

export interface UpiConfig {
  pa: string;
  pn: string;
}

interface SubmissionReceipt {
  registrationCode: string;
  fullName: string;
  studentRegNo: string;
  participants: number;
  lockedUnitPrice: number;
  totalAmount: number;
  pricingTier: "early_bird" | "regular";
  status: string;
}

export default function PaymentAndBookingSection({
  pricing,
  upi,
  onPricingRefresh,
  onSubmitted,
}: {
  pricing: PricingStatus;
  upi: UpiConfig;
  onPricingRefresh: () => Promise<void>;
  onSubmitted?: () => void;
}) {
  const [participants, setParticipants] = useState(1);
  const [qrMode, setQrMode] = useState<"dynamic" | "original">("dynamic");
  const [dynamicQrDataUrl, setDynamicQrDataUrl] = useState<string>("");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [studentRegNo, setStudentRegNo] = useState("");
  const [utrNumber, setUtrNumber] = useState("");
  const [referralSource, setReferralSource] = useState("");
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<SubmissionReceipt | null>(null);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [popupCountdown, setPopupCountdown] = useState<number | null>(null);
  const [copiedTracking, setCopiedTracking] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const totalAmount = participants * pricing.currentUnitPrice;

  useEffect(() => {
    if (popupCountdown === null) return;
    if (popupCountdown <= 0) {
      window.location.reload();
      return;
    }
    const timer = setTimeout(() => {
      setPopupCountdown((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => clearTimeout(timer);
  }, [popupCountdown]);

  function copyTrackingId(code: string) {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(code).catch(() => undefined);
    } else {
      const ta = document.createElement("textarea");
      ta.value = code;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopiedTracking(true);
    setTimeout(() => setCopiedTracking(false), 2500);
  }

  const upiUri = useMemo(() => {
    const params = new URLSearchParams({
      pa: upi.pa,
      pn: upi.pn,
      am: String(totalAmount),
      cu: "INR",
      tn: `Tripsathi Manali Kasol ${participants}P`,
    });
    return `upi://pay?${params.toString()}`;
  }, [upi.pa, upi.pn, totalAmount, participants]);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(upiUri, {
      width: 340,
      margin: 2,
      color: { dark: "#0C1B2A", light: "#FFFFFF" },
      errorCorrectionLevel: "M",
    })
      .then((url) => {
        if (active) setDynamicQrDataUrl(url);
      })
      .catch(() => {
        if (active) setDynamicQrDataUrl("");
      });
    return () => {
      active = false;
    };
  }, [upiUri]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  async function compressScreenshot(file: File): Promise<File> {
    if (file.size <= 700 * 1024) return file;
    return new Promise((resolve) => {
      const img = new Image();
      const objUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(objUrl);
        const maxDim = 1400;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              resolve(file);
              return;
            }
            const compressed = new File(
              [blob],
              file.name.replace(/\.[^.]+$/, ".jpg"),
              { type: "image/jpeg" }
            );
            resolve(compressed.size < file.size ? compressed : file);
          },
          "image/jpeg",
          0.82
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        resolve(file);
      };
      img.src = objUrl;
    });
  }

  async function handleFileChange(file: File | null) {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    if (!file) {
      setScreenshotFile(null);
      return;
    }

    const allowedTypes = ["image/jpeg", "image/jpg", "image/png"];
    if (file.type && !allowedTypes.includes(file.type.toLowerCase())) {
      setErrorMsg("Please select a JPG, JPEG, or PNG screenshot.");
      setScreenshotFile(null);
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setErrorMsg("Screenshot file must be smaller than 15 MB.");
      setScreenshotFile(null);
      return;
    }

    const processed = await compressScreenshot(file);
    if (processed.size > 5 * 1024 * 1024) {
      setErrorMsg("Compressed screenshot is still larger than 5 MB. Please upload a smaller image.");
      setScreenshotFile(null);
      return;
    }

    setErrorMsg(null);
    setScreenshotFile(processed);
    setPreviewUrl(URL.createObjectURL(processed));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!fullName.trim()) {
      setErrorMsg("Full Name is required.");
      return;
    }
    if (!email.trim()) {
      setErrorMsg("Email Address is required.");
      return;
    }
    const cleanPhone = phone.replace(/[\s\-+]/g, "").replace(/^91(?=\d{10}$)/, "");
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setErrorMsg("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (studentRegNo.trim().length < 4) {
      setErrorMsg("Student Registration Number is required.");
      return;
    }
    if (utrNumber.replace(/\s+/g, "").length < 8) {
      setErrorMsg("Please enter a valid Transaction ID / UTR Number (at least 8 characters).");
      return;
    }
    if (referralSource.trim().length < 2) {
      setErrorMsg("Please tell us how you came to know about us.");
      return;
    }
    if (!screenshotFile) {
      setErrorMsg("Please upload your PhonePe / UPI payment screenshot.");
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("fullName", fullName.trim());
      fd.append("email", email.trim());
      fd.append("phone", cleanPhone);
      fd.append("studentRegNo", studentRegNo.trim().toUpperCase());
      fd.append("participants", String(participants));
      fd.append("utrNumber", utrNumber.replace(/\s+/g, "").toUpperCase());
      fd.append("referralSource", referralSource.trim());
      fd.append("paymentScreenshot", screenshotFile);

      const res = await fetch("/api/registrations", {
        method: "POST",
        body: fd,
      });

      const rawText = await res.text();
      let data: Record<string, unknown> = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {
          error:
            res.status === 413
              ? "Screenshot is too large for upload. Please try a smaller screenshot."
              : `Server error (${res.status}). Please try again.`,
        };
      }
      if (!res.ok) {
        setErrorMsg(
          String(data.error || "Could not submit registration. Please verify your details.")
        );
        return;
      }

      setReceipt(data as unknown as SubmissionReceipt);
      setCopiedTracking(false);
      setPopupCountdown(8);
      onSubmitted?.();
      await onPricingRefresh();
    } catch {
      setErrorMsg("Network error while submitting. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function resetForAnotherBooking() {
    setReceipt(null);
    setErrorMsg(null);
    setFullName("");
    setEmail("");
    setPhone("");
    setStudentRegNo("");
    setUtrNumber("");
    setReferralSource("");
    setParticipants(1);
    handleFileChange(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  const { booked: displayBooked, progressPct: displayProgressPct } =
    getEarlyBirdDisplayStats(pricing.confirmedSlots, pricing.earlyBirdLimit);

  return (
    <section className="border-t border-slate-200 bg-[#F3F6FA] py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Clean Pricing & Slot Availability Banner */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-amber-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-800">
                  {pricing.isEarlyBirdActive
                    ? "Limited to First 50 Confirmed Registrations"
                    : "Early Bird Offer Ended — Standard Rate"}
                </span>
                <span className="rounded-md bg-teal-50 px-2.5 py-1 text-xs font-bold text-[#0F766E]">
                  Save ₹{pricing.saveAmount.toLocaleString("en-IN")}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-baseline gap-2.5">
                <span className="text-lg font-semibold text-slate-400 line-through">
                  ₹{pricing.originalPrice.toLocaleString("en-IN")}
                </span>
                <span className="text-3xl font-black tracking-tight text-[#0C1B2A] sm:text-4xl">
                  ₹{pricing.currentUnitPrice.toLocaleString("en-IN")}
                </span>
                <span className="text-sm font-medium text-slate-600">
                  per person
                </span>
              </div>

              <p className="mt-1.5 text-xs text-slate-600 sm:text-sm">
                {pricing.isEarlyBirdActive
                  ? `First ${pricing.earlyBirdLimit} confirmed registrations pay ₹${pricing.earlyBirdPrice.toLocaleString("en-IN")}/person. After ${pricing.earlyBirdLimit} confirmed slots, new registrations switch to ₹${pricing.regularOfferPrice.toLocaleString("en-IN")}/person.`
                  : `All ${pricing.earlyBirdLimit} Early Bird slots are confirmed. Current offer price is ₹${pricing.regularOfferPrice.toLocaleString("en-IN")} per person.`}
              </p>
            </div>

            <div className="w-full rounded-xl border border-slate-200 bg-slate-50 p-4 lg:w-80">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-[#0C1B2A]">
                  {displayBooked}/{pricing.earlyBirdLimit} Early Bird Slots Booked
                </span>
                <button
                  type="button"
                  onClick={() => void onPricingRefresh()}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0284C7] hover:underline"
                  title="Refresh live count"
                >
                  <RefreshCw className="h-3 w-3" />
                  Refresh
                </button>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-[#0284C7] transition-all duration-500"
                  style={{
                    width: `${displayProgressPct}%`,
                  }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500">
                Only payment-verified bookings count toward the 50-slot cap.
              </p>
            </div>
          </div>
        </div>

        {/* Two-column Checkout Layout */}
        <div className="mt-6 grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* LEFT: PhonePe Payment Card (#payment) */}
          <div
            id="payment"
            className="scroll-mt-20 rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 lg:col-span-5"
          >
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#5F259F] text-white">
                <QrCode className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-[#0C1B2A]">
                  Pay with PhonePe
                </h2>
                <p className="text-xs text-slate-500">
                  Scan the QR code using your PhonePe or any supported UPI app.
                </p>
              </div>
            </div>

            {/* Participant Stepper */}
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-bold text-[#0C1B2A]">
                  <Users className="h-4 w-4 text-[#0284C7]" />
                  Participants
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Decrease participants"
                    onClick={() => setParticipants((p) => Math.max(1, p - 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-[#0C1B2A] active:scale-95"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-7 text-center text-sm font-extrabold text-[#0C1B2A]">
                    {participants}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase participants"
                    disabled={participants >= 10}
                    onClick={() => setParticipants((p) => Math.min(10, p + 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-[#0C1B2A] active:scale-95 disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-3">
                <div className="text-xs text-slate-600">
                  <span className="font-bold text-[#0C1B2A]">
                    ₹{pricing.currentUnitPrice.toLocaleString("en-IN")}
                  </span>{" "}
                  per person × {participants}
                </div>
                <div className="text-right">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Total Payable
                  </span>
                  <span className="text-2xl font-black text-[#0C1B2A]">
                    ₹{totalAmount.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            </div>

            {/* QR Mode Tabs */}
            <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setQrMode("dynamic")}
                className={`rounded-md px-3 py-2 text-xs font-bold transition ${
                  qrMode === "dynamic"
                    ? "bg-white text-[#0C1B2A] shadow-xs"
                    : "text-slate-600 hover:text-[#0C1B2A]"
                }`}
              >
                Exact ₹{totalAmount.toLocaleString("en-IN")} QR
              </button>
              <button
                type="button"
                onClick={() => setQrMode("original")}
                className={`rounded-md px-3 py-2 text-xs font-bold transition ${
                  qrMode === "original"
                    ? "bg-white text-[#0C1B2A] shadow-xs"
                    : "text-slate-600 hover:text-[#0C1B2A]"
                }`}
              >
                Original PhonePe QR
              </button>
            </div>

            {/* QR Display */}
            <div className="mt-4 flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-center">
              {qrMode === "dynamic" ? (
                <>
                  {dynamicQrDataUrl ? (
                    <img
                      src={dynamicQrDataUrl}
                      alt={`Dynamic PhonePe UPI QR for ₹${totalAmount}`}
                      className="h-60 w-60 rounded-lg border border-slate-200 bg-white p-2 sm:h-68 sm:w-68"
                    />
                  ) : (
                    <div className="flex h-60 w-60 items-center justify-center">
                      <Loader2 className="h-7 w-7 animate-spin text-[#5F259F]" />
                    </div>
                  )}
                  <p className="mt-2.5 text-xs font-bold text-[#0C1B2A]">
                    Payee: {upi.pn} ({upi.pa})
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Pre-fills ₹{totalAmount.toLocaleString("en-IN")} in PhonePe, GPay &amp; Paytm
                  </p>
                </>
              ) : (
                <>
                  <img
                    src="/images/phonepe-qr.jpeg"
                    alt="Tripsathi Original PhonePe QR Code"
                    className="h-60 w-60 rounded-lg bg-black object-contain sm:h-68 sm:w-68"
                  />
                  <p className="mt-2.5 text-xs font-bold text-[#0C1B2A]">
                    Original PhonePe QR — Enter ₹{totalAmount.toLocaleString("en-IN")} manually
                  </p>
                </>
              )}

              <a
                href={upiUri}
                className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#5F259F] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#4B1D80]"
              >
                <Smartphone className="h-4 w-4" />
                Open PhonePe / UPI App (₹{totalAmount.toLocaleString("en-IN")})
                <ExternalLink className="h-3.5 w-3.5" />
              </a>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(upi.pa);
                  setCopiedUpi(true);
                  setTimeout(() => setCopiedUpi(false), 2000);
                }}
                className="mt-2 inline-flex min-h-[38px] w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                {copiedUpi ? "✓ Copied UPI ID: " + upi.pa : "Copy UPI ID: " + upi.pa}
              </button>
            </div>

            <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <p>
                After paying, submit your Transaction ID / UTR and payment
                screenshot. Registration remains{" "}
                <strong>Payment Verification Pending</strong> until verified by
                our admin.
              </p>
            </div>

            <div className="mt-3 rounded-lg border border-[#0284C7]/25 bg-sky-50/70 p-3 text-xs text-[#0C1B2A]">
              <p className="font-extrabold text-[#0284C7]">
                For Enquiry Contact:
              </p>
              <p className="mt-1 font-bold">
                <a href={ENQUIRY_CONTACT.phoneHref} className="hover:underline">
                  {ENQUIRY_CONTACT.phoneDisplay}
                </a>{" "}
                •{" "}
                <a
                  href={ENQUIRY_CONTACT.whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#0F766E] hover:underline"
                >
                  WhatsApp
                </a>{" "}
                •{" "}
                <a
                  href={ENQUIRY_CONTACT.emailHref}
                  className="break-all hover:underline"
                >
                  {ENQUIRY_CONTACT.email}
                </a>
              </p>
              <p className="mt-1.5 border-t border-sky-200/80 pt-1.5 font-bold">
                <span className="text-rose-700">Female Enquiry:</span>{" "}
                <a
                  href={ENQUIRY_CONTACT.femalePhoneHref}
                  className="hover:underline"
                >
                  {ENQUIRY_CONTACT.femalePhoneDisplay}
                </a>{" "}
                •{" "}
                <a
                  href={ENQUIRY_CONTACT.femaleWhatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#0F766E] hover:underline"
                >
                  WhatsApp
                </a>
              </p>
            </div>
          </div>

          {/* RIGHT: Registration Form (#book-now) */}
          <div
            id="book-now"
            className="scroll-mt-20 rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7 lg:col-span-7"
          >
            {receipt ? (
              <div className="py-1">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-[#0F766E]">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                      <Clock className="h-3 w-3" />
                      Payment Verification Pending
                    </span>
                    <h3 className="mt-1 text-lg font-extrabold text-[#0C1B2A]">
                      Registration ID: {receipt.registrationCode}
                    </h3>
                  </div>
                </div>

                <div className="mt-5 space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm leading-relaxed text-[#0C1B2A]">
                  {CONFIRMATION_LINES.map((line, i) => (
                    <p
                      key={line}
                      className={i === 0 ? "text-base font-extrabold text-[#0F766E]" : ""}
                    >
                      {line}
                    </p>
                  ))}
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs sm:grid-cols-4">
                  <div>
                    <span className="block text-slate-500">Participant</span>
                    <strong className="text-[#0C1B2A]">{receipt.fullName}</strong>
                  </div>
                  <div>
                    <span className="block text-slate-500">Student Reg No</span>
                    <strong className="text-[#0C1B2A]">{receipt.studentRegNo}</strong>
                  </div>
                  <div>
                    <span className="block text-slate-500">Participants</span>
                    <strong className="text-[#0C1B2A]">{receipt.participants}</strong>
                  </div>
                  <div>
                    <span className="block text-slate-500">Locked Total</span>
                    <strong className="text-[#0F766E]">
                      ₹{receipt.totalAmount.toLocaleString("en-IN")}
                    </strong>
                  </div>
                </div>

                <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                  <Link
                    href={`/track?code=${encodeURIComponent(
                      receipt.registrationCode
                    )}`}
                    className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#0C1B2A] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#162C44]"
                  >
                    <Ticket className="h-4 w-4 text-sky-300" />
                    Track Verification Status
                  </Link>
                  <button
                    type="button"
                    onClick={resetForAnotherBooking}
                    className="inline-flex min-h-[46px] items-center justify-center rounded-lg border border-slate-300 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Submit Another Booking
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="border-b border-slate-100 pb-4">
                  <h2 className="text-xl font-extrabold text-[#0C1B2A]">
                    Trip Registration Form
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                    Fill in your details and attach your PhonePe payment proof.
                  </p>
                </div>

                {errorMsg && (
                  <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-800 sm:text-sm">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-[#0C1B2A]">
                        Full Name <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Aarav Sharma"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0C1B2A] outline-none transition focus:border-[#0284C7] focus:ring-2 focus:ring-sky-100"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-[#0C1B2A]">
                        Student Registration Number{" "}
                        <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={studentRegNo}
                        onChange={(e) => setStudentRegNo(e.target.value.toUpperCase())}
                        placeholder="e.g. 12214567"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm uppercase text-[#0C1B2A] outline-none transition focus:border-[#0284C7] focus:ring-2 focus:ring-sky-100"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-[#0C1B2A]">
                        Email Address <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@gmail.com"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0C1B2A] outline-none transition focus:border-[#0284C7] focus:ring-2 focus:ring-sky-100"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-[#0C1B2A]">
                        Phone Number (WhatsApp){" "}
                        <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="tel"
                        inputMode="numeric"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="10-digit mobile number"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0C1B2A] outline-none transition focus:border-[#0284C7] focus:ring-2 focus:ring-sky-100"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-[#0C1B2A]">
                        Number of Participants{" "}
                        <span className="text-rose-600">*</span>
                      </label>
                      <select
                        value={participants}
                        onChange={(e) => setParticipants(Number(e.target.value))}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0C1B2A] outline-none transition focus:border-[#0284C7] focus:ring-2 focus:ring-sky-100"
                      >
                        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                          <option key={n} value={n}>
                            {n} {n === 1 ? "Person" : "People"} — ₹
                            {(n * pricing.currentUnitPrice).toLocaleString("en-IN")}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-[#0C1B2A]">
                        Transaction ID / UTR Number{" "}
                        <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={utrNumber}
                        onChange={(e) => setUtrNumber(e.target.value.toUpperCase())}
                        placeholder="e.g. 435219876543"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm uppercase text-[#0C1B2A] outline-none transition focus:border-[#0284C7] focus:ring-2 focus:ring-sky-100"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#0C1B2A]">
                      Where did you come to know about us?{" "}
                      <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={200}
                      value={referralSource}
                      onChange={(e) => setReferralSource(e.target.value)}
                      placeholder="e.g. Instagram, Friend's name, Campus poster, WhatsApp..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0C1B2A] outline-none transition focus:border-[#0284C7] focus:ring-2 focus:ring-sky-100"
                    />
                  </div>

                  {/* Screenshot Upload with Preview */}
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#0C1B2A]">
                      Payment Screenshot (JPG, JPEG, PNG){" "}
                      <span className="text-rose-600">*</span>
                    </label>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                      onChange={(e) =>
                        handleFileChange(e.target.files?.[0] ?? null)
                      }
                      className="hidden"
                      id="payment-screenshot-input"
                    />

                    {!previewUrl ? (
                      <label
                        htmlFor="payment-screenshot-input"
                        className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition hover:border-[#0284C7] hover:bg-sky-50/40"
                      >
                        <ImagePlus className="h-7 w-7 text-[#0284C7]" />
                        <span className="mt-2 text-sm font-bold text-[#0C1B2A]">
                          Upload PhonePe payment screenshot
                        </span>
                        <span className="mt-1 text-xs text-slate-500">
                          JPG, JPEG, or PNG (max 5 MB)
                        </span>
                      </label>
                    ) : (
                      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-center">
                        <img
                          src={previewUrl}
                          alt="Selected payment screenshot preview"
                          className="h-36 w-full rounded-lg border border-slate-200 bg-white object-contain sm:h-28 sm:w-28"
                        />
                        <div className="flex-1 text-xs">
                          <p className="break-all font-bold text-[#0C1B2A]">
                            {screenshotFile?.name}
                          </p>
                          <p className="mt-0.5 text-slate-500">
                            {screenshotFile
                              ? `${(screenshotFile.size / 1024).toFixed(1)} KB`
                              : ""}
                          </p>
                          <div className="mt-2.5 flex gap-2">
                            <label
                              htmlFor="payment-screenshot-input"
                              className="cursor-pointer rounded-md border border-slate-300 bg-white px-3 py-1.5 font-bold text-[#0C1B2A] hover:bg-slate-50"
                            >
                              Replace
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                handleFileChange(null);
                                if (fileInputRef.current)
                                  fileInputRef.current.value = "";
                              }}
                              className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-white px-3 py-1.5 font-bold text-rose-700 hover:bg-rose-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs">
                    <span className="font-semibold text-slate-600">
                      Amount to verify ({participants} × ₹
                      {pricing.currentUnitPrice.toLocaleString("en-IN")})
                    </span>
                    <span className="text-base font-black text-[#0C1B2A]">
                      ₹{totalAmount.toLocaleString("en-IN")}
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#EA580C] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#C2410C] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Saving Registration &amp; Screenshot...
                      </>
                    ) : (
                      <>Submit Registration (₹{totalAmount.toLocaleString("en-IN")})</>
                    )}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 8-Second Post-Submission Tracking ID Popup */}
      {receipt && popupCountdown !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C1B2A]/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="border-b border-slate-100 bg-[#F0FDFA] px-5 py-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-900">
                  <Clock className="h-3.5 w-3.5" />
                  Payment Verification Pending
                </span>
                <span className="text-xs font-bold text-[#0F766E]">
                  Refreshing in {popupCountdown}s
                </span>
              </div>
              <h3 className="mt-2.5 text-lg font-extrabold text-[#0C1B2A]">
                Copy Your Tracking ID
              </h3>
              <p className="mt-0.5 text-xs text-slate-600">
                Save this Registration ID to check verification status and
                download your E-Ticket later.
              </p>
            </div>

            <div className="p-5">
              <div className="rounded-xl border-2 border-dashed border-[#0284C7]/40 bg-slate-50 p-4 text-center">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Registration / Tracking ID
                </span>
                <p className="mt-1 font-mono text-2xl font-black tracking-wide text-[#0C1B2A]">
                  {receipt.registrationCode}
                </p>

                <button
                  type="button"
                  onClick={() => copyTrackingId(receipt.registrationCode)}
                  className="mt-3 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#0C1B2A] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#162C44]"
                >
                  {copiedTracking ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-400" />
                      Copied: {receipt.registrationCode}
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 text-sky-300" />
                      Copy Tracking ID
                    </>
                  )}
                </button>
              </div>

              <div className="mt-4">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-[#EA580C] transition-all duration-1000 ease-linear"
                    style={{ width: `${(popupCountdown / 8) * 100}%` }}
                  />
                </div>
                <p className="mt-2 text-center text-[11px] text-slate-500">
                  Website will automatically refresh in{" "}
                  <strong>{popupCountdown}</strong> second
                  {popupCountdown === 1 ? "" : "s"}...
                </p>
              </div>

              <div className="mt-4 flex gap-2.5">
                <Link
                  href={`/track?code=${encodeURIComponent(
                    receipt.registrationCode
                  )}`}
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-[#0C1B2A] hover:bg-slate-50"
                >
                  <Ticket className="h-3.5 w-3.5 text-[#0284C7]" />
                  Track Now
                </Link>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#EA580C] px-3 py-2 text-xs font-bold text-white hover:bg-[#C2410C]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Refresh Now
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
