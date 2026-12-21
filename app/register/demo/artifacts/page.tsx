import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import ArtifactsDemoClient from "./ArtifactsDemoClient";

export const metadata: Metadata = {
  title: "Sample Post-Registration Emails, Pass & App Guide | ParadeOne Demo",
  description:
    "Interactive preview of every confirmation email, staging pass, printable windshield QR pass, PWA/Traccar setup guide, and SMS alert a float receives.",
};

type ArtifactsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function readParam(val: string | string[] | undefined, fallback: string): string {
  if (typeof val === "string" && val.trim().length > 0) return val.trim();
  return fallback;
}

export default async function DemoArtifactsPage({ searchParams }: ArtifactsPageProps) {
  const params = await searchParams;
  const initialView = readParam(params.view, "confirmation");
  const entryName = readParam(params.entry, "Pride Center San Antonio — Illuminated Float");
  const referenceId = readParam(params.ref, "SAP27-4812");
  const primaryName = readParam(params.primary, "Maria Gonzalez");
  const primaryEmail = readParam(params.email, "events@pridecentersa.example.org");
  const commsName = readParam(params.comms, "Jordan Reyes (Float Helper)");
  const commsPhone = readParam(params.phone, "(210) 555-0199");
  const heightFt = readParam(params.height, "13.8");
  const lengthFt = readParam(params.length, "40");
  const demoToken = readParam(params.token, "demo_sa27x9k2");

  return (
    <div className="min-h-screen bg-[#f4f6f9] text-[#002040] antialiased [color-scheme:light]">
      {/* Pride Spectrum Accent Bar */}
      <div
        className="h-1.5 w-full print:hidden"
        style={{
          background:
            "linear-gradient(90deg, #f01030 0%, #f06000 20%, #f09000 40%, #009040 60%, #0060f0 80%, #6000f0 100%)",
        }}
      />

      {/* Clean Header */}
      <header className="border-b border-slate-200/90 bg-white print:hidden">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/register/demo" className="shrink-0">
              <Image
                src="/paradeone-mark.png"
                alt="ParadeOne"
                width={42}
                height={42}
                className="rounded-lg"
                priority
              />
            </Link>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-base font-extrabold tracking-tight text-[#002040]">
                  ParadeOne
                </span>
                <span className="rounded-full bg-[#6000f0]/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#6000f0]">
                  Sample Communication Artifacts
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Full Post-Registration Experience • Assumes All Planned Roadmap Features Are Live
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/register/demo/noc"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#002040] px-3.5 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-[#003366]"
            >
              NOC &amp; Staging Map Demo →
            </Link>
            <Link
              href="/register/demo"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-[#002040] shadow-2xs transition hover:bg-slate-50"
            >
              ← Back to Registration Form
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 print:max-w-none print:p-0">
        <ArtifactsDemoClient
          initialView={initialView}
          entryName={entryName}
          referenceId={referenceId}
          primaryName={primaryName}
          primaryEmail={primaryEmail}
          commsName={commsName}
          commsPhone={commsPhone}
          heightFt={heightFt}
          lengthFt={lengthFt}
          demoToken={demoToken}
        />

        <footer className="mt-12 border-t border-slate-200 pt-6 pb-8 text-center text-xs text-slate-500 print:hidden">
          <p>
            ParadeOne • Interactive Demo Artifacts (Placeholder names, division numbers, gate
            windows, and QR links are illustrative only — no emails or texts are sent).
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-4">
            <Link href="/register/demo" className="font-semibold text-[#0060f0] hover:underline">
              Registration Form Demo
            </Link>
            <span aria-hidden="true">•</span>
            <Link href="/sms-terms" className="font-medium text-[#0060f0] hover:underline">
              SMS Terms
            </Link>
            <Link href="/privacy" className="font-medium text-[#0060f0] hover:underline">
              Privacy Policy
            </Link>
          </div>
        </footer>
      </main>
    </div>
  );
}
