import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import RegistrationDemoClient from "./RegistrationDemoClient";

export const metadata: Metadata = {
  title: "San Antonio Pride 2027 Registration (Preview) | ParadeOne",
  description:
    "Interactive preview of the upgraded ParadeOne registration experience for San Antonio's Pride Bigger Than Texas Night Parade.",
};

export default function RegistrationDemoPage() {
  return (
    <div className="min-h-screen bg-[#f4f6f9] text-[#002040] antialiased [color-scheme:light]">
      {/* Top Pride Spectrum Brand Accent Bar (matched to ParadeOne logo palette) */}
      <div
        className="h-1.5 w-full"
        style={{
          background:
            "linear-gradient(90deg, #f01030 0%, #f06000 20%, #f09000 40%, #009040 60%, #0060f0 80%, #6000f0 100%)",
        }}
      />

      {/* Clean Top Navigation / Sandbox Strip */}
      <header className="border-b border-slate-200/90 bg-white">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Image
              src="/paradeone-mark.png"
              alt="ParadeOne"
              width={44}
              height={44}
              className="rounded-lg"
              priority
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-extrabold tracking-tight text-[#002040]">
                  ParadeOne
                </span>
                <span className="rounded-full bg-[#0060f0]/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#0060f0]">
                  2027 Registration Preview
                </span>
              </div>
              <p className="text-xs text-slate-500">
                San Antonio &ldquo;Pride Bigger Than Texas&rdquo; Night Parade
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-semibold text-emerald-800">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Sandbox Mode • No Live Data Saved
            </span>
          </div>
        </div>
      </header>

      {/* Hero Event Banner */}
      <div className="border-b border-slate-200/80 bg-gradient-to-b from-white to-[#f4f6f9]">
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6000f0]">
            Official Entrant Application
          </p>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#002040] sm:text-3xl">
            San Antonio Pride Night Parade — 2027
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
            Complete your float, vehicle, or marching group registration below. Once submitted,
            you&apos;ll receive your downloadable signed Texas Waiver PDF and a private Parade Pass
            Readiness link for parade-night staging and alerts.
          </p>

          {/* Clean Event Fact Pills */}
          <div className="mt-5 flex flex-wrap gap-2.5 text-xs font-semibold text-[#002040]">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 shadow-xs">
              <span className="h-2 w-2 rounded-full bg-[#f01030]" />
              June 2027 • 8:30 PM High Heel Race / 9:00 PM Step-Off
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 shadow-xs">
              <span className="h-2 w-2 rounded-full bg-[#0060f0]" />
              N. Main Ave (SAC Staging → Crockett Park → Lexington)
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 shadow-xs">
              <span className="h-2 w-2 rounded-full bg-[#009040]" />
              ~135–160 Entrants • 6 SAC Divisions
            </span>
          </div>
        </div>
      </div>

      {/* Main Registration Form Container */}
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <RegistrationDemoClient />

        {/* Subtle Footer */}
        <footer className="mt-12 border-t border-slate-200 pt-6 pb-8 text-center text-xs text-slate-500">
          <div className="flex flex-wrap items-center justify-center gap-4">
            <span>ParadeOne • Interactive Registration V2 Demo</span>
            <span aria-hidden="true">•</span>
            <Link href="/privacy" className="font-medium text-[#0060f0] hover:underline">
              Privacy Policy
            </Link>
            <Link href="/terms" className="font-medium text-[#0060f0] hover:underline">
              Terms of Service
            </Link>
            <Link href="/sms-terms" className="font-medium text-[#0060f0] hover:underline">
              SMS Terms
            </Link>
          </div>
          <p className="mt-2 text-[11px] text-slate-400">
            Preview build for Pride San Antonio review — no personal data is transmitted or stored.
          </p>
        </footer>
      </main>
    </div>
  );
}
