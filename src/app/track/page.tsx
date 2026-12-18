"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import QRCode from "qrcode";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Printer,
  Search,
  Ticket,
  XCircle,
} from "lucide-react";
import Navbar from "@/components/Navbar";

interface TrackResult {
  registrationCode: string;
  fullName: string;
  studentRegNo: string;
  participants: number;
  pricingTier: string;
  lockedUnitPrice: number;
  totalAmount: number;
  status: "pending" | "verified" | "rejected";
  rejectionReason: string | null;
  ticketCode: string | null;
  verifiedAt: string | null;
  createdAt: string;
}

function TrackContent() {
  const searchParams = useSearchParams();
  const [code, setCode] = useState(searchParams.get("code") || "");
  const [cred, setCred] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrackResult | null>(null);
  const [ticketQr, setTicketQr] = useState<string>("");

  useEffect(() => {
    if (result?.status === "verified" && result.ticketCode) {
      const payload = JSON.stringify({
        ticket: result.ticketCode,
        reg: result.registrationCode,
        studentRegNo: result.studentRegNo,
        name: result.fullName,
        pax: result.participants,
        trip: "SAFARNAMA-MANALI-JAN22",
      });
      QRCode.toDataURL(payload, { width: 220, margin: 1 })
        .then(setTicketQr)
        .catch(() => setTicketQr(""));
    } else {
      setTicketQr("");
    }
  }, [result]);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);

    if (!code.trim() || !cred.trim()) {
      setError("Enter both your Registration ID and Phone Number / Student Reg No.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(
        `/api/registrations/track?code=${encodeURIComponent(
          code.trim()
        )}&cred=${encodeURIComponent(cred.trim())}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration not found");
        return;
      }
      setResult(data);
    } catch {
      setError("Unable to reach server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#EEF5FC]">
      <div className="no-print">
        <Navbar />
      </div>

      <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="no-print rounded-3xl border border-sky-200 bg-white p-6 shadow-md sm:p-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#081529] text-sky-300">
              <Ticket className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-[#081529] sm:text-2xl">
                Track Registration &amp; E-Ticket
              </h1>
              <p className="text-xs text-slate-500">
                Check payment verification status or print your confirmed pass.
              </p>
            </div>
          </div>

          <form onSubmit={handleSearch} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#081529]">
                Registration ID
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="e.g. SN-MAN-A1B2C3"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-3 font-mono text-sm uppercase outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-200"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#081529]">
                Registered Phone Number or Student Registration Number
              </label>
              <input
                type="text"
                value={cred}
                onChange={(e) => setCred(e.target.value)}
                placeholder="10-digit Phone or Student Reg No"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-200"
              />
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#081529] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#12294D] disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
              Check Status
            </button>
          </form>
        </div>

        {/* Result Card */}
        {result && (
          <div className="mt-6 overflow-hidden rounded-3xl border border-sky-200 bg-white shadow-lg">
            <div className="bg-[#081529] px-6 py-5 text-white">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-sky-300">
                    SAFARNAMA × TRUERISE TRAVELS – MANALI – KASOL SPECIAL
                  </p>
                  <h2 className="mt-0.5 font-mono text-lg font-extrabold">
                    {result.registrationCode}
                  </h2>
                </div>

                {result.status === "verified" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                    Payment Verified • Confirmed
                  </span>
                )}
                {result.status === "pending" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-300">
                    <Clock className="h-4 w-4" />
                    Payment Verification Pending
                  </span>
                )}
                {result.status === "rejected" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/20 px-3 py-1 text-xs font-bold text-rose-300">
                    <XCircle className="h-4 w-4" />
                    Payment Rejected
                  </span>
                )}
              </div>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-2 gap-4 text-xs sm:grid-cols-3">
                <div>
                  <span className="block text-slate-500">Lead Traveler</span>
                  <strong className="text-sm text-[#081529]">
                    {result.fullName}
                  </strong>
                </div>
                <div>
                  <span className="block text-slate-500">Student Reg No</span>
                  <strong className="text-sm text-[#081529]">
                    {result.studentRegNo}
                  </strong>
                </div>
                <div>
                  <span className="block text-slate-500">Participants</span>
                  <strong className="text-sm text-[#081529]">
                    {result.participants}
                  </strong>
                </div>
                <div>
                  <span className="block text-slate-500">Locked Total</span>
                  <strong className="text-sm text-[#081529]">
                    ₹{result.totalAmount.toLocaleString("en-IN")}
                  </strong>
                </div>
                <div>
                  <span className="block text-slate-500">Trip Dates</span>
                  <strong className="text-sm text-[#081529]">
                    22 – 26 Jan
                  </strong>
                </div>
                <div>
                  <span className="block text-slate-500">Pickup Point</span>
                  <strong className="inline-flex items-center gap-1 text-sm text-[#081529]">
                    <MapPin className="h-3.5 w-3.5 text-sky-600" />
                    Jalandhar
                  </strong>
                </div>
              </div>

              {result.status === "pending" && (
                <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
                  Your payment is currently being verified manually by our team.
                  Once approved, your official Boarding E-Ticket will appear here.
                </div>
              )}

              {result.status === "rejected" && (
                <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900">
                  <strong>Reason:</strong>{" "}
                  {result.rejectionReason || "Payment could not be verified."}
                </div>
              )}

              {result.status === "verified" && result.ticketCode && (
                <div className="mt-6 rounded-2xl border-2 border-dashed border-sky-300 bg-[#F4F9FF] p-5">
                  <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
                        Confirmed Boarding Pass
                      </span>
                      <p className="mt-1 font-mono text-xl font-black text-[#081529]">
                        {result.ticketCode}
                      </p>
                      <p className="mt-1 text-xs text-slate-600">
                        Show this QR pass at the Jalandhar pickup point on 22nd
                        January.
                      </p>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="no-print mt-4 inline-flex items-center gap-2 rounded-xl bg-[#081529] px-4 py-2 text-xs font-bold text-white hover:bg-[#12294D]"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        Print / Save PDF Ticket
                      </button>
                    </div>
                    {ticketQr && (
                      <img
                        src={ticketQr}
                        alt="Verified Boarding Pass QR"
                        className="h-36 w-36 rounded-xl border border-sky-200 bg-white p-1.5"
                      />
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function TrackPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#EEF5FC]" />}>
      <TrackContent />
    </Suspense>
  );
}
