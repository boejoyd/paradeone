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
          <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-slate-600">
            Register your float, vehicle, or marching group for the{" "}
            <strong className="text-[#002040]">June 2027 San Antonio Pride Night Parade</strong>.
            The evening kicks off with the{" "}
            <strong className="text-[#002040]">8:30 PM High Heel Race</strong>, followed by the
            main parade step-off at <strong className="text-[#002040]">9:00 PM</strong> down{" "}
            <strong className="text-[#002040]">N. Main Ave</strong> from San Antonio College (SAC)
            staging past Crockett Park to Lexington Ave.
          </p>

          {/* What Happens Next — Clear 3-Step Process */}
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#0060f0]">
                1. Submit &amp; Sign Today
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Complete this form and e-sign the Texas Liability Waiver to immediately download
                your signed Waiver PDF and receive your confirmation email.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#6000f0]">
                2. Review &amp; Division Assignment
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Parade Operations reviews your vehicle specs and safety attestations, then assigns
                your SAC Staging Division and official Lineup Number prior to parade week.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#009040]">
                3. Parade Night Check-In &amp; Alerts
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Use your private Parade Pass link to update your Day-Of Helper anytime, self
                check-in via GPS at SAC staging, and receive live route pacing alerts.
              </p>
            </div>
          </div>

          {/* Direct Demo Links to Sample Post-Registration Artifacts */}
          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-200/80 pt-4 text-xs">
            <span className="mr-1 font-bold text-[#002040]">Preview sample float artifacts:</span>
            <Link
              href="/register/demo/artifacts?view=confirmation"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-[#0060f0] shadow-2xs transition hover:border-[#0060f0]/50 hover:bg-[#0060f0]/[0.04]"
            >
              Confirmation Email
            </Link>
            <Link
              href="/register/demo/artifacts?view=parade-pass"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-[#6000f0] shadow-2xs transition hover:border-[#6000f0]/50 hover:bg-[#6000f0]/[0.04]"
            >
              Pass &amp; Parking Email
            </Link>
            <Link
              href="/register/demo/artifacts?view=printable-pass"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-[#009040] shadow-2xs transition hover:border-[#009040]/50 hover:bg-[#009040]/[0.04]"
            >
              Printable Windshield Pass
            </Link>
            <Link
              href="/register/demo/artifacts?view=app-guide"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-[#c2410c] shadow-2xs transition hover:border-[#f06000]/50 hover:bg-orange-50"
            >
              App &amp; Check-In Guide
            </Link>
            <Link
              href="/register/demo/artifacts?view=night-cockpit"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-[#002040] shadow-2xs transition hover:border-[#002040]/40 hover:bg-slate-100"
            >
              PWA Check-In &amp; Cockpit
            </Link>
            <Link
              href="/register/demo/artifacts?view=sms-timeline"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-[#f01030] shadow-2xs transition hover:border-[#f01030]/40 hover:bg-rose-50"
            >
              SMS Alert Timeline
            </Link>
            <Link
              href="/register/demo/noc"
              className="rounded-lg bg-[#002040] px-3 py-1 font-bold text-white shadow-2xs transition hover:bg-[#003366]"
            >
              NOC &amp; Monopoly Staging Map Demo →
            </Link>
            <Link
              href="/register/demo/noc?readonly=1"
              className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 font-bold text-emerald-800 shadow-2xs transition hover:bg-emerald-100"
            >
              Read-Only Board Map
            </Link>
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
