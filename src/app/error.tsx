"use client";

export default function ErrorBoundary({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAFBFD] px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-md">
        <h2 className="text-lg font-extrabold text-[#0C1B2A]">
          Something went wrong
        </h2>
        <p className="mt-2 text-xs text-slate-600">
          Please refresh the page to load the latest version of Safarnama.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-lg bg-[#0C1B2A] px-4 py-2 text-xs font-bold text-white"
          >
            Try Again
          </button>
          <a
            href="/"
            className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700"
          >
            Reload Home
          </a>
        </div>
      </div>
    </div>
  );
}
