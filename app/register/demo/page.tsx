import type { Metadata } from "next";
import Image from "next/image";
import RegistrationDemoClient from "./RegistrationDemoClient";

export const metadata: Metadata = {
  title: "Registration v2 Demo — San Antonio Pride 2027 | ParadeOne",
  description:
    "Interactive preview of the upgraded San Antonio Pride parade registration form, City of San Antonio / SAFD safety attestations, Texas Fair Notice waiver e-signature, and self-service readiness checklist.",
};

export default function RegistrationDemoPage() {
  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <div className="h-1.5 w-full bg-gradient-to-r from-red-500 via-yellow-400 via-50% to-purple-500" />

      <div className="border-b border-amber-500/40 bg-amber-950/50 px-4 py-2.5 text-center text-xs font-medium text-amber-100 sm:text-sm">
        <span className="mr-2 inline-block rounded-full bg-amber-500/25 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-200">
          Interactive Demo Preview
        </span>
        Safe sandbox for Joe&apos;s review — submitting generates a real downloadable Waiver PDF &amp; Readiness Checklist preview without writing to the live database or sending real emails.
      </div>

      <section className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Image
              src="/paradeone-mark.png"
              alt="ParadeOne"
              width={56}
              height={56}
              className="rounded-xl bg-white"
              priority
            />
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">
                ParadeOne Registration v2
              </p>
              <p className="mt-0.5 text-sm font-medium text-slate-200">
                Pride San Antonio • Pride Bigger Than Texas 2027
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs text-slate-300">
            <div className="font-semibold text-white">Saturday, June 26, 2027 • 9:00 PM</div>
            <div className="text-slate-400">SAC Staging → N. Main Ave → Euclid &amp; McCullough</div>
          </div>
        </header>

        <RegistrationDemoClient />
      </section>
    </main>
  );
}
