"use client";

import { useState } from "react";
import Link from "next/link";

type ArtifactTabId =
  | "confirmation"
  | "parade-pass"
  | "printable-pass"
  | "app-guide"
  | "night-cockpit"
  | "sms-timeline";

type Props = {
  initialView: string;
  entryName: string;
  referenceId: string;
  primaryName: string;
  primaryEmail: string;
  commsName: string;
  commsPhone: string;
  heightFt: string;
  lengthFt: string;
  demoToken: string;
};

const TABS: { id: ArtifactTabId; label: string; shortLabel: string; color: string }[] = [
  { id: "confirmation", label: "1. Confirmation Email", shortLabel: "Email #1", color: "bg-[#0060f0]" },
  { id: "parade-pass", label: "2. Parade Pass & Parking Email", shortLabel: "Email #2", color: "bg-[#6000f0]" },
  { id: "printable-pass", label: "3. Windshield Pass (Print)", shortLabel: "Print Pass", color: "bg-[#009040]" },
  { id: "app-guide", label: "4. App & Check-In Guide", shortLabel: "App Guide", color: "bg-[#f06000]" },
  { id: "night-cockpit", label: "5. PWA Check-In & Cockpit", shortLabel: "PWA Demo", color: "bg-[#002040]" },
  { id: "sms-timeline", label: "6. SMS Alert Timeline", shortLabel: "SMS Texts", color: "bg-[#f01030]" },
];

const VALID_TABS = new Set<string>(TABS.map((t) => t.id));

/** Stylized deterministic SVG placeholder QR graphic for demo purposes only. */
function PlaceholderQr({ label, caption, size = 132 }: { label: string; caption: string; size?: number }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-white p-3 text-center shadow-2xs">
      <svg
        width={size}
        height={size}
        viewBox="0 0 29 29"
        role="img"
        aria-label={`Demo QR code for ${label}`}
        className="rounded border border-slate-100 bg-white"
      >
        <rect width="29" height="29" fill="#ffffff" />
        {/* Top-left finder */}
        <path d="M2,2 h7 v7 h-7 z M3,3 v5 h5 v-5 z M4,4 h3 v3 h-3 z" fill="#002040" />
        {/* Top-right finder */}
        <path d="M20,2 h7 v7 h-7 z M21,3 v5 h5 v-5 z M22,4 h3 v3 h-3 z" fill="#002040" />
        {/* Bottom-left finder */}
        <path d="M2,20 h7 v7 h-7 z M3,21 v5 h5 v-5 z M4,22 h3 v3 h-3 z" fill="#002040" />
        {/* Data pattern */}
        <g fill="#002040">
          <rect x="11" y="2" width="1" height="1" /><rect x="13" y="2" width="2" height="1" /><rect x="16" y="2" width="2" height="1" />
          <rect x="11" y="4" width="2" height="1" /><rect x="14" y="4" width="1" height="2" /><rect x="17" y="4" width="1" height="1" />
          <rect x="12" y="6" width="1" height="2" /><rect x="15" y="6" width="3" height="1" /><rect x="11" y="8" width="2" height="1" />
          <rect x="2" y="11" width="2" height="1" /><rect x="6" y="11" width="3" height="1" /><rect x="10" y="11" width="2" height="2" />
          <rect x="14" y="10" width="3" height="1" /><rect x="19" y="11" width="2" height="1" /><rect x="23" y="11" width="3" height="1" />
          <rect x="3" y="13" width="2" height="2" /><rect x="7" y="14" width="2" height="1" /><rect x="13" y="13" width="3" height="3" />
          <rect x="18" y="14" width="2" height="1" /><rect x="22" y="13" width="1" height="3" /><rect x="25" y="13" width="2" height="2" />
          <rect x="2" y="16" width="3" height="1" /><rect x="6" y="17" width="1" height="2" /><rect x="10" y="16" width="2" height="2" />
          <rect x="15" y="17" width="2" height="1" /><rect x="19" y="16" width="3" height="2" /><rect x="24" y="17" width="3" height="1" />
          <rect x="11" y="20" width="2" height="2" /><rect x="14" y="20" width="1" height="3" /><rect x="17" y="20" width="3" height="1" />
          <rect x="21" y="20" width="2" height="2" /><rect x="25" y="20" width="2" height="1" />
          <rect x="12" y="23" width="1" height="2" /><rect x="15" y="23" width="2" height="2" /><rect x="19" y="22" width="1" height="3" />
          <rect x="22" y="23" width="3" height="1" /><rect x="26" y="23" width="1" height="3" />
          <rect x="11" y="26" width="3" height="1" /><rect x="16" y="26" width="2" height="1" /><rect x="20" y="25" width="3" height="2" />
        </g>
      </svg>
      <p className="mt-2 text-xs font-extrabold text-[#002040]">{label}</p>
      <p className="mt-0.5 max-w-[148px] text-[10px] leading-snug text-slate-500">{caption}</p>
      <span className="mt-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-slate-500">
        Sample QR Graphic
      </span>
    </div>
  );
}

type OrderMode = "GO" | "SLOWER" | "HOLD" | "FASTER";

export default function ArtifactsDemoClient({
  initialView,
  entryName,
  referenceId,
  primaryName,
  primaryEmail,
  commsName,
  commsPhone,
  heightFt,
  lengthFt,
  demoToken,
}: Props) {
  const safeInitial = (VALID_TABS.has(initialView) ? initialView : "confirmation") as ArtifactTabId;
  const [activeTab, setActiveTab] = useState<ArtifactTabId>(safeInitial);

  // Interactive PWA Phone Preview state (Check-In Mode vs Parade Night-Mode vs Route Map)
  const [phoneMode, setPhoneMode] = useState<"checkin" | "order" | "map">("checkin");
  const [checkInState, setCheckInState] = useState<"enroute" | "inside" | "checkedin">("enroute");
  const [orderMode, setOrderMode] = useState<OrderMode>("GO");
  const [outOfOrder, setOutOfOrder] = useState(false);
  const [acked, setAcked] = useState(false);
  const [lastQuickReply, setLastQuickReply] = useState<string | null>(null);

  const parsedHeight = Number.parseFloat(heightFt);
  const needsHeightSpotter = Number.isFinite(parsedHeight) && parsedHeight > 13.5;

  function triggerOrder(next: OrderMode) {
    setOrderMode(next);
    setAcked(false);
    setLastQuickReply(null);
    if (phoneMode === "checkin") setPhoneMode("order");
  }

  const orderStyles: Record<OrderMode, { bg: string; label: string; sub: string }> = {
    GO: {
      bg: "bg-emerald-600",
      label: "GO • MOVE FORWARD",
      sub: "Hold steady 30 ft behind #B-13 • Normal parade pace",
    },
    SLOWER: {
      bg: "bg-amber-500",
      label: "SLOWER • EASE PACE",
      sub: "Gap closing ahead — slow to half-walk speed",
    },
    FASTER: {
      bg: "bg-sky-600",
      label: "FASTER • CLOSE GAP",
      sub: "Large gap ahead — step up pace gently until within 30 ft",
    },
    HOLD: {
      bg: "bg-red-600",
      label: "HOLD • STOP NOW",
      sub: "Safety hold down-route — await next green signal from NOC",
    },
  };

  return (
    <div className="space-y-6">
      {/* Intro Callout + Tab Switcher (hidden when printing the Windshield Pass) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 print:hidden">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-[#002040] sm:text-2xl">
              Post-Registration Communication Artifacts
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-600">
              Preview every email, printable pass, phone guide, and text message{" "}
              <strong className="text-[#002040]">{entryName}</strong> receives from signup through
              parade night. Items marked{" "}
              <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-amber-900">
                [TBD PLACEHOLDER]
              </span>{" "}
              can be finalized once Pride San Antonio &amp; SAPD lock the 2027 operational sheet.
            </p>
          </div>
          <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs font-bold text-[#002040]">
            Ref: {referenceId}
          </span>
        </div>

        {/* Clean Tab Bar */}
        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition ${
                  active
                    ? "border-[#002040] bg-[#002040] text-white shadow-xs"
                    : "border-slate-200 bg-slate-50 text-[#002040] hover:border-[#0060f0]/50 hover:bg-white"
                }`}
              >
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${active ? "bg-white" : tab.color}`} />
                <span className="leading-tight">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ================= TAB 1: CONFIRMATION EMAIL ================= */}
      {activeTab === "confirmation" && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 bg-slate-50 px-6 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0060f0]">
                Email #1 • Sent Immediately Upon Registration (via Resend)
              </span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                Sample Preview
              </span>
            </div>
            <div className="mt-3 space-y-1 text-xs text-slate-600">
              <p>
                <strong className="inline-block w-20 text-[#002040]">From:</strong>
                San Antonio Pride via ParadeOne &lt;noreply@paradeone.com&gt;
              </p>
              <p>
                <strong className="inline-block w-20 text-[#002040]">To:</strong>
                {primaryName} &lt;{primaryEmail}&gt;
              </p>
              <p>
                <strong className="inline-block w-20 text-[#002040]">Subject:</strong>
                You&apos;re Registered! San Antonio Pride 2027 Parade Pass &amp; Waiver ({referenceId})
              </p>
              <p className="pt-1">
                <strong className="inline-block w-20 text-[#002040]">Attachment:</strong>
                <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 font-mono text-[11px] font-semibold text-[#002040]">
                  PDF • {referenceId}-Texas-Waiver-Signed.pdf
                </span>
              </p>
            </div>
          </div>

          {/* Email Body */}
          <div className="mx-auto max-w-2xl space-y-5 p-6 text-sm leading-relaxed text-slate-700 sm:p-8">
            <div
              className="h-1.5 w-full rounded-full"
              style={{
                background:
                  "linear-gradient(90deg, #f01030 0%, #f06000 20%, #f09000 40%, #009040 60%, #0060f0 80%, #6000f0 100%)",
              }}
            />

            <div>
              <p className="text-lg font-extrabold text-[#002040]">
                Thank you for registering, {primaryName}!
              </p>
              <p className="mt-2">
                We&apos;ve received the application for{" "}
                <strong className="text-[#002040]">{entryName}</strong> in the{" "}
                <strong className="text-[#002040]">
                  2027 San Antonio &ldquo;Pride Bigger Than Texas&rdquo; Night Parade
                </strong>
                . Your signed Texas Liability Waiver PDF is attached for your records.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
              <p className="font-bold uppercase tracking-wider text-slate-600">
                Registration Summary
              </p>
              <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                <p><strong>Reference ID:</strong> <span className="font-mono">{referenceId}</span></p>
                <p><strong>Length / Height:</strong> {lengthFt} ft long • {heightFt} ft high</p>
                <p><strong>Primary Contact:</strong> {primaryName}</p>
                <p><strong>Day-Of Helper:</strong> {commsName} ({commsPhone})</p>
                <p><strong>City Ch. 19 / SAFD Rules:</strong> Attested ✓</p>
                <p><strong>Texas Fair Notice Waiver:</strong> Signed ✓ (PDF attached)</p>
              </div>
              {needsHeightSpotter && (
                <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-amber-900">
                  <strong>Overhead Clearance Notice (Tx § 621.207):</strong> Because your entry is{" "}
                  <strong>{heightFt} ft</strong> tall (between 13.6 ft and 14.0 ft), Parade
                  Operations has flagged it for tree-canopy and utility-line spotter awareness at
                  staging.
                </div>
              )}
            </div>

            {/* Bookmark Private Readiness Checklist CTA */}
            <div className="rounded-xl border border-[#0060f0]/25 bg-[#0060f0]/[0.04] p-5">
              <p className="text-sm font-bold text-[#002040]">
                Bookmark Your Private Parade Pass Link
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Check your readiness status anytime, confirm payment, or swap your Day-Of Float
                Comms Lead phone number without emailing organizers:
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab("parade-pass")}
                  className="rounded-lg bg-[#0060f0] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#0050cc]"
                >
                  Open My Parade Pass Preview →
                </button>
                <code className="break-all text-[11px] text-[#0060f0]">
                  https://www.paradeone.com/participant/{demoToken}
                </code>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <p className="font-bold uppercase tracking-wider text-slate-600">What Happens Next</p>
              <ul className="list-disc space-y-1.5 pl-5 text-slate-600">
                <li>
                  <strong>Review &amp; Payment Confirmation:</strong> Our team verifies your entry
                  details and marks your fee status cleared{" "}
                  <span className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[10px] font-bold text-amber-900">
                    [TBD: 2027 Fee Portal Link]
                  </span>
                  .
                </li>
                <li>
                  <strong>Approval Email (Email #2 — &ldquo;You&apos;re Officially Approved!&rdquo;):</strong>{" "}
                  Once our team verifies your specs and payment, we&apos;ll send your official
                  approval email with your private link to access your Registration Packet &amp; QR
                  codes.
                </li>
                <li>
                  <strong>Mid-June (Email #3 — June 15, 2027):</strong> You&apos;ll receive{" "}
                  <button
                    type="button"
                    onClick={() => setActiveTab("parade-pass")}
                    className="font-semibold text-[#0060f0] hover:underline"
                  >
                    Email #3 (Final Lineup #, Parking Map, 2-Page Print Packet &amp; App Guide)
                  </button>
                  .
                </li>
                <li>
                  <strong>48 Hours Before Parade:</strong> If your Day-Of Helper opted into SMS,
                  they&apos;ll get a quick test text confirming their alert link works.
                </li>
                <li>
                  <strong>Need to update org details?</strong> Reply to{" "}
                  <span className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[10px] font-bold text-amber-900">
                    [TBD: parade-support@pridesanantonio.org]
                  </span>
                  .
                </li>
              </ul>
            </div>
          </div>

          {/* NEW Email #2: Officially Approved Email Preview */}
          <div className="border-t-2 border-dashed border-slate-200 bg-emerald-50/40 px-6 py-6 sm:px-8">
            <div className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-xs">
              <div className="border-b border-emerald-100 bg-emerald-50 px-5 py-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-extrabold uppercase tracking-wider text-emerald-800">
                    Email #2 • &ldquo;Approved&rdquo; Email (Sent When Organizer Clicks Approve in NOC)
                  </span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    Unlocks QR Packet Link
                  </span>
                </div>
                <p className="mt-1.5 text-slate-600">
                  <strong className="text-[#002040]">Subject:</strong> You&apos;re Officially Approved!
                  Access Your Registration Packet &amp; QR Codes ({referenceId})
                </p>
              </div>
              <div className="space-y-3 p-5 text-xs leading-relaxed text-slate-700">
                <p className="text-sm font-extrabold text-[#002040]">
                  Great news, {primaryName} — {entryName} is officially approved for the 2027 San
                  Antonio Pride Night Parade!
                </p>
                <p>
                  Your application, safety attestations, and fee status have been verified by Parade
                  Operations. Use the private link below to view your registration packet, download
                  your helper QR codes, and update your Day-Of Float Comms Lead anytime:
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab("printable-pass")}
                    className="rounded-lg bg-[#009040] px-4 py-2 font-bold text-white hover:bg-[#007a36]"
                  >
                    View My 2-Page Pass &amp; QR Codes →
                  </button>
                  <code className="text-[11px] font-semibold text-[#0060f0]">
                    https://www.paradeone.com/participant/{demoToken}
                  </code>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ================= TAB 2: PARADE PASS, LINEUP & PARKING EMAIL ================= */}
      {activeTab === "parade-pass" && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 bg-slate-50 px-6 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#6000f0]">
                Email #2 • Sent ~June 15, 2027 Once Divisions A–F Lock (via Resend)
              </span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                Sample Preview
              </span>
            </div>
            <div className="mt-3 space-y-1 text-xs text-slate-600">
              <p>
                <strong className="inline-block w-20 text-[#002040]">From:</strong>
                San Antonio Pride Operations &lt;noreply@paradeone.com&gt;
              </p>
              <p>
                <strong className="inline-block w-20 text-[#002040]">To:</strong>
                {primaryName} &lt;{primaryEmail}&gt; (+ Day-Of Helper {commsName})
              </p>
              <p>
                <strong className="inline-block w-20 text-[#002040]">Subject:</strong>
                ACTION REQUIRED: Your Lineup Spot #B-14, Gate B Map &amp; Windshield Pass — SA Pride 2027
              </p>
              <p className="pt-1">
                <strong className="inline-block w-20 text-[#002040]">Attachment:</strong>
                <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 font-mono text-[11px] font-semibold text-[#002040]">
                  PDF • Windshield-Pass-B-14.pdf
                </span>
              </p>
            </div>
          </div>

          <div className="mx-auto max-w-2xl space-y-6 p-6 text-sm text-slate-700 sm:p-8">
            {/* Official Assignment Card */}
            <div className="overflow-hidden rounded-2xl border-2 border-[#002040] bg-white shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#002040] px-5 py-3 text-white">
                <span className="text-xs font-bold uppercase tracking-widest text-sky-200">
                  Official 2027 Assignment (Sample)
                </span>
                <span className="rounded-full bg-[#009040] px-2.5 py-0.5 text-[11px] font-bold">
                  DIVISION B • GATE B
                </span>
              </div>
              <div className="grid gap-4 p-5 sm:grid-cols-[auto_1fr] sm:items-center">
                <div className="rounded-xl bg-slate-100 px-5 py-3 text-center">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                    Lineup #
                  </p>
                  <p className="text-4xl font-black tracking-tight text-[#002040]">B-14</p>
                </div>
                <div className="space-y-1 text-xs">
                  <p className="text-base font-extrabold text-[#002040]">{entryName}</p>
                  <p>
                    <strong>Park BEHIND:</strong>{" "}
                    <span className="font-semibold text-[#0060f0]">#B-13 — SA Youth Alliance (Sample)</span>
                  </p>
                  <p>
                    <strong>Park AHEAD OF:</strong>{" "}
                    <span className="font-semibold text-[#0060f0]">#B-15 — Alamo City Marching Band (Sample)</span>
                  </p>
                  <p className="pt-1 text-[11px] text-slate-500">
                    If Parade Ops re-sorts the lineup on parade night, your ParadeOne phone screen
                    updates automatically and marks any out-of-order float.
                  </p>
                </div>
              </div>
            </div>

            {/* Gate Entry & Parking Instructions */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-xs leading-relaxed">
              <p className="text-sm font-bold text-[#002040]">
                Where to Enter, Stage &amp; Park (San Antonio College)
              </p>
              <div className="mt-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-rose-900">
                <strong>Important — SAPD Road Closures:</strong> Enter staging via{" "}
                <strong>Gate B (Belknap Pl &amp; W. Dewey Pl)</strong>.{" "}
                <strong>Do NOT follow Google Maps up Ashby Pl</strong> — SAPD barricades block
                through-traffic there starting{" "}
                <span className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[10px] font-bold text-amber-900">
                  [TBD: Exact Closure Hour]
                </span>
                .
              </div>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-slate-700">
                <li>
                  <strong>Floats &amp; Tow Vehicles:</strong> Proceed straight down W. Dewey Pl to
                  the Division B lane at SAC staging. Have your printed Windshield Pass visible on
                  the dash so SAPD waves you straight through.
                </li>
                <li>
                  <strong>Walkers &amp; Riders Parking:</strong> Park in designated{" "}
                  <strong>San Antonio College (SAC) parking garages</strong>{" "}
                  <span className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[10px] font-bold text-amber-900">
                    [TBD: Final 2027 Garage # / Lot Address]
                  </span>
                  . Monte Vista neighborhood street parking is heavily restricted; rideshare drop-off
                  is strongly encouraged.
                </li>
                <li>
                  <strong>No-Drop-Off Inside Moving Lanes:</strong> Unload walkers along designated
                  curbs before entering the lineup queue.
                </li>
              </ul>
            </div>

            {/* QR Codes Side by Side */}
            <div>
              <p className="text-sm font-bold text-[#002040]">
                Your Two Quick-Scan Parade-Night QR Codes
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Give the printed pass to your <strong>Day-Of Helper ({commsName})</strong> — NOT the
                driver. No account or password needed!
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-4 sm:justify-start">
                <PlaceholderQr
                  label="QR #1: Parade Pass & Check-In"
                  caption="Opens your live staging map, neighbor card, auto check-in & Night-Mode alerts."
                />
                <PlaceholderQr
                  label="QR #2: Traccar GPS Setup"
                  caption="Optional free backup app for rock-solid background GPS even with locked screen."
                />
              </div>
            </div>

            {/* Parade-Night Schedule */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 text-xs">
              <p className="text-sm font-bold text-[#002040]">Parade-Night Schedule (June 2027)</p>
              <div className="mt-3 divide-y divide-slate-100">
                {[
                  ["6:00 PM", "SAC Staging Opens", "Division B load-in window [TBD exact slot]. Self check-in automatically via GPS."],
                  ["8:15 PM", "T-45 Automated Roll-Call", "Confirm Day-Of Helper is on-site, extinguisher tagged, and night lights ON."],
                  ["8:30 PM", "High Heel Race", "All floats HOLD in staging while the High Heel Race clears N. Main Ave."],
                  ["9:00 PM", "Parade Step-Off", "Proceed south on N. Main Ave → Crockett Park → Lexington Ave."],
                  ["Disband", "Euclid & McCullough Area", "Keep rolling through the disband zone — do NOT stop in the turn lane."],
                ].map(([time, title, desc]) => (
                  <div key={time} className="grid grid-cols-[72px_1fr] gap-3 py-2.5">
                    <span className="font-mono font-bold text-[#0060f0]">{time}</span>
                    <div>
                      <p className="font-bold text-[#002040]">{title}</p>
                      <p className="text-slate-600">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setActiveTab("printable-pass")}
                className="rounded-lg bg-[#009040] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#007a36]"
              >
                Open Printable Windshield Pass →
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("app-guide")}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-[#002040] transition hover:bg-slate-50"
              >
                Read App Install &amp; Check-In Guide →
              </button>
            </div>
          </div>

          {/* NEW Email #2: Officially Approved Email Preview */}
          <div className="border-t-2 border-dashed border-slate-200 bg-emerald-50/40 px-6 py-6 sm:px-8">
            <div className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-xs">
              <div className="border-b border-emerald-100 bg-emerald-50 px-5 py-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-extrabold uppercase tracking-wider text-emerald-800">
                    Email #2 • &ldquo;Approved&rdquo; Email (Sent When Organizer Clicks Approve in NOC)
                  </span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    Unlocks QR Packet Link
                  </span>
                </div>
                <p className="mt-1.5 text-slate-600">
                  <strong className="text-[#002040]">Subject:</strong> You&apos;re Officially Approved!
                  Access Your Registration Packet &amp; QR Codes ({referenceId})
                </p>
              </div>
              <div className="space-y-3 p-5 text-xs leading-relaxed text-slate-700">
                <p className="text-sm font-extrabold text-[#002040]">
                  Great news, {primaryName} — {entryName} is officially approved for the 2027 San
                  Antonio Pride Night Parade!
                </p>
                <p>
                  Your application, safety attestations, and fee status have been verified by Parade
                  Operations. Use the private link below to view your registration packet, download
                  your helper QR codes, and update your Day-Of Float Comms Lead anytime:
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab("printable-pass")}
                    className="rounded-lg bg-[#009040] px-4 py-2 font-bold text-white hover:bg-[#007a36]"
                  >
                    View My 2-Page Pass &amp; QR Codes →
                  </button>
                  <code className="text-[11px] font-semibold text-[#0060f0]">
                    https://www.paradeone.com/participant/{demoToken}
                  </code>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ================= TAB 3: SEPARATED 2-PAGE PRINT PACKET ================= */}
      {activeTab === "printable-pass" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3 shadow-2xs print:hidden">
            <p className="text-xs text-slate-600">
              <strong className="text-[#002040]">2-Page Separated Print Packet:</strong>{" "}
              <strong>Page 1</strong> sits on the windshield for SAPD/SAFD (zero QR codes or phone
              numbers exposed to the street). <strong>Page 2</strong> stays inside the glovebox for
              the driver&apos;s helper to scan QR codes!
            </p>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-lg bg-[#009040] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#007a36]"
            >
              Print 2-Page Packet
            </button>
          </div>

          {/* PAGE 1: LANDSCAPE WINDSHIELD DASH PLACARD (ZERO QR CODES!) */}
          <section className="mx-auto max-w-3xl overflow-hidden rounded-2xl border-4 border-[#002040] bg-white shadow-md print:max-w-none print:rounded-none print:shadow-none">
            <div className="bg-[#009040] px-6 py-4 text-center text-white">
              <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-emerald-100">
                Page 1 of 2 • Place Landscape Inside Front Windshield (For SAPD &amp; Gate Officers)
              </p>
              <p className="mt-1 text-xl font-black tracking-wide sm:text-2xl">
                DIVISION B • ENTER GATE B (BELKNAP &amp; W. DEWEY)
              </p>
            </div>
            <div className="px-6 py-8 text-center sm:px-10">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">
                San Antonio Pride Night Parade 2027
              </p>
              <p className="mt-2 text-7xl font-black tracking-tight text-[#002040] sm:text-8xl">
                #B-14
              </p>
              <p className="mt-3 text-xl font-extrabold text-[#002040] sm:text-2xl">{entryName}</p>
              <p className="mt-1 text-xs font-semibold text-slate-500">
                Ref: {referenceId} • {lengthFt} ft Long × {heightFt} ft High
              </p>

              {/* High-Visibility SAFD / Height Safety Tags (Only Shown If Applicable) */}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                {needsHeightSpotter && (
                  <span className="rounded-xl border-2 border-amber-500 bg-amber-300 px-4 py-2 text-sm font-black uppercase tracking-wide text-[#002040]">
                    ⚠️ HEIGHT {heightFt} FT — OVERHEAD SPOTTER
                  </span>
                )}
                <span className="rounded-xl border-2 border-amber-500 bg-amber-100 px-4 py-2 text-sm font-black uppercase tracking-wide text-[#002040]">
                  🔥 GENERATOR — 2 EXTINGUISHERS
                </span>
              </div>

              <p className="mt-6 border-t border-slate-200 pt-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                No Private QR Codes or Phone Numbers on This Windshield Placard • Keep Page 2 Inside Cab
              </p>
            </div>
          </section>

          {/* PAGE 2: IN-THE-GLOVEBOX HELPER QUICK-START & QR SHEET */}
          <section className="mx-auto max-w-3xl overflow-hidden rounded-2xl border-2 border-slate-300 bg-white shadow-sm print:break-before-page print:max-w-none print:rounded-none print:shadow-none">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#002040] px-6 py-3.5 text-white">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-sky-300">
                  Page 2 of 2 • Keep Inside Glovebox / With Non-Driving Float Helper
                </p>
                <p className="text-base font-extrabold">
                  Helper QR Codes, Staging Directions &amp; Lineup Neighbors — #B-14
                </p>
              </div>
              <span className="rounded-lg bg-white/10 px-3 py-1 font-mono text-xs font-bold">
                PRIVATE TOKEN
              </span>
            </div>

            <div className="p-6 sm:p-8">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                  <p className="font-black uppercase tracking-wider text-[#002040]">
                    Gate Entry Directions
                  </p>
                  <p className="mt-1 text-sm font-bold text-[#002040]">
                    Enter Gate B: Belknap Pl &amp; W. Dewey Pl
                  </p>
                  <p className="mt-1 font-semibold text-rose-700">
                    DO NOT follow Google Maps up Ashby Pl (SAPD Barricade)
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                  <p className="font-black uppercase tracking-wider text-[#002040]">
                    Lineup Neighbor Sandwich
                  </p>
                  <p className="mt-1 font-bold text-[#002040]">Park BEHIND: #B-13 (SA Youth Alliance)</p>
                  <p className="mt-0.5 font-bold text-[#002040]">Park AHEAD OF: #B-15 (Alamo City Band)</p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-around gap-5 rounded-xl border border-slate-200 bg-slate-50/70 p-5">
                <PlaceholderQr
                  size={150}
                  label="QR #1: Parade Pass & Check-In"
                  caption="Scan with helper phone for staging mini-map, auto check-in & Night-Mode orders."
                />
                <PlaceholderQr
                  size={150}
                  label="QR #2: Traccar GPS Setup"
                  caption="Scan after installing free Traccar Client for background GPS tracking."
                />
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 text-xs text-slate-600">
                <p>
                  <strong className="text-[#002040]">Day-Of Helper:</strong> {commsName} • {commsPhone}
                  <span className="ml-2 text-slate-400">(Swap helper anytime by scanning QR #1!)</span>
                </p>
                <p className="font-bold text-[#002040]">
                  Parade Help Line: <span className="font-mono">[TBD: (210) 555-XXXX]</span>
                </p>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ================= TAB 4: APP INSTALL & CHECK-IN GUIDE ================= */}
      {activeTab === "app-guide" && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 bg-slate-50 px-6 py-4">
            <span className="text-xs font-bold uppercase tracking-wider text-[#f06000]">
              Participant Handbook • Share With Your Non-Driving Float Helper
            </span>
            <h2 className="mt-1 text-lg font-extrabold text-[#002040]">
              How to Install &amp; Use the ParadeOne App on Parade Night
            </h2>
          </div>

          <div className="space-y-6 p-6 text-sm text-slate-700 sm:p-8">
            {/* Step 1: Install PWA */}
            <div>
              <h3 className="flex items-center gap-2.5 text-base font-extrabold text-[#002040]">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#0060f0] text-xs font-bold text-white">
                  1
                </span>
                Add the ParadeOne Web App (PWA) to Your Home Screen — No App Store Needed
              </h3>
              <p className="mt-1.5 text-xs text-slate-600">
                The ParadeOne app runs straight from your private QR #1 link (no login or password!).
                Adding it to your Home Screen lets it open full-screen like a normal app during the
                parade.
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed">
                  <p className="font-extrabold text-[#002040]">iPhone (Safari)</p>
                  <ol className="mt-2 list-decimal space-y-1 pl-4 text-slate-600">
                    <li>Scan <strong>QR #1</strong> with your Camera app and open in <strong>Safari</strong>.</li>
                    <li>Tap the <strong>Share</strong> icon (square with arrow pointing up).</li>
                    <li>Scroll down and tap <strong>&ldquo;Add to Home Screen&rdquo;</strong>.</li>
                    <li>Tap <strong>Add</strong> — the ParadeOne icon appears on your Home Screen!</li>
                  </ol>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed">
                  <p className="font-extrabold text-[#002040]">Android (Chrome)</p>
                  <ol className="mt-2 list-decimal space-y-1 pl-4 text-slate-600">
                    <li>Scan <strong>QR #1</strong> with your Camera app and open in <strong>Chrome</strong>.</li>
                    <li>Tap the <strong>3-dot menu (⋮)</strong> in the top-right corner.</li>
                    <li>Tap <strong>&ldquo;Install app&rdquo;</strong> or <strong>&ldquo;Add to Home screen&rdquo;</strong>.</li>
                    <li>Tap <strong>Install / Add</strong> — launch it directly from your Home Screen!</li>
                  </ol>
                </div>
              </div>
            </div>

            {/* Step 2: Optional Free Traccar Client Background GPS */}
            <div>
              <h3 className="flex items-center gap-2.5 text-base font-extrabold text-[#002040]">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#6000f0] text-xs font-bold text-white">
                  2
                </span>
                Optional Recommended: Free Traccar Client App (Reliable Background GPS)
              </h3>
              <p className="mt-1.5 text-xs text-slate-600">
                Web browsers pause GPS if a phone screen locks or someone opens their camera. The free,
                open-source <strong>Traccar Client</strong> keeps sending GPS dots smoothly in the
                background and buffers offline if cell service dips in crowds.
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs leading-relaxed">
                  <p className="font-extrabold text-[#002040]">iPhone Setup (App Store)</p>
                  <ol className="mt-2 list-decimal space-y-1 pl-4 text-slate-600">
                    <li>Download free <strong>Traccar Client</strong> from the Apple App Store{" "}
                      <span className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[10px] font-bold text-amber-900">
                        [TBD: Final Direct Link]
                      </span>.
                    </li>
                    <li>Scan <strong>QR #2</strong> to auto-fill Server URL &amp; your float ID (zero typing!).</li>
                    <li>Toggle <strong>Service Status → ON</strong>.</li>
                    <li>Go to <strong>iOS Settings → Privacy → Location Services → Traccar Client</strong>: choose <strong>Always</strong> and turn <strong>Precise Location ON</strong>.</li>
                    <li className="font-bold text-rose-700">Do NOT swipe Traccar away from your recent apps screen (that stops background GPS on iOS).</li>
                  </ol>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs leading-relaxed">
                  <p className="font-extrabold text-[#002040]">Android Setup (Google Play)</p>
                  <ol className="mt-2 list-decimal space-y-1 pl-4 text-slate-600">
                    <li>Download free <strong>Traccar Client</strong> from Google Play{" "}
                      <span className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[10px] font-bold text-amber-900">
                        [TBD: Final Direct Link]
                      </span>.
                    </li>
                    <li>Scan <strong>QR #2</strong> to auto-fill Server URL &amp; your float ID (zero typing!).</li>
                    <li>Toggle <strong>Service Status → ON</strong> and allow Location <strong>&ldquo;Allow all the time&rdquo;</strong>.</li>
                    <li>Go to <strong>Settings → Apps → Traccar Client → Battery</strong> and select <strong>Unrestricted / Not Optimized</strong>.</li>
                    <li>Verify <strong>Status</strong> shows green HTTP 200 updates before heading to Gate B.</li>
                  </ol>
                </div>
              </div>
            </div>

            {/* Step 3: Zero-Volunteer Automated Check-In */}
            <div>
              <h3 className="flex items-center gap-2.5 text-base font-extrabold text-[#002040]">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#009040] text-xs font-bold text-white">
                  3
                </span>
                How Automated Staging Check-In Works (No Volunteer Clipboard!)
              </h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-3 text-xs">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                  <p className="font-extrabold text-emerald-900">Tier 1 — Hands-Free Auto</p>
                  <p className="mt-1 text-slate-700">
                    Pull into your SAC Division lane and pause. Once your phone&apos;s GPS stays
                    inside your staging geofence for <strong>15 continuous seconds</strong>, the app
                    automatically checks you in!
                  </p>
                </div>
                <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4">
                  <p className="font-extrabold text-sky-900">Tier 2 — Manual Button</p>
                  <p className="mt-1 text-slate-700">
                    If you want to confirm immediately once parked next to your neighbors, tap the
                    green <strong>&ldquo;I Am Parked — Check In Now&rdquo;</strong> button inside the app.
                  </p>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                  <p className="font-extrabold text-amber-900">Tier 3 — GPS Drift Fallback</p>
                  <p className="mt-1 text-slate-700">
                    If tall trees/buildings bounce your GPS dot outside the circle, tap{" "}
                    <strong>&ldquo;GPS Issue — Confirm With Neighbors&rdquo;</strong> to submit your
                    spot for instant NOC approval.
                  </p>
                </div>
              </div>
            </div>

            {/* Step 4: Parade-Night Packing & Safety Checklist */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-xs">
              <p className="text-sm font-bold text-[#002040]">Parade-Night Quick Checklist</p>
              <ul className="mt-2.5 grid gap-2 sm:grid-cols-2 text-slate-700">
                <li>☐ <strong>100% charged phone + battery pack</strong> (keep screen awake in Night Mode).</li>
                <li>☐ <strong>Non-driving helper</strong> holds the phone — driver keeps eyes on road.</li>
                <li>☐ Tap <strong>&ldquo;Test Audio Chime &amp; Start Night Mode&rdquo;</strong> at 8:15 PM.</li>
                <li>☐ <strong>Printed Windshield Pass</strong> placed clearly on dashboard.</li>
                <li>☐ <strong>2A:10B:C fire extinguisher</strong> (+ 2nd if using a generator) accessible.</li>
                <li>☐ <strong>Water &amp; reflective night lighting</strong> ready for walkers.</li>
              </ul>
              <p className="mt-3 text-[11px] text-slate-500">
                Note: For remote/off-grid backup, ParadeOne is also software-ready for an optional
                LoRa/Meshtastic tracker bridge{" "}
                <span className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[10px] font-bold text-amber-900">
                  [TBD: If Hardware Deployed]
                </span>
                .
              </p>
            </div>
          </div>

          {/* NEW Email #2: Officially Approved Email Preview */}
          <div className="border-t-2 border-dashed border-slate-200 bg-emerald-50/40 px-6 py-6 sm:px-8">
            <div className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-xs">
              <div className="border-b border-emerald-100 bg-emerald-50 px-5 py-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-extrabold uppercase tracking-wider text-emerald-800">
                    Email #2 • &ldquo;Approved&rdquo; Email (Sent When Organizer Clicks Approve in NOC)
                  </span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    Unlocks QR Packet Link
                  </span>
                </div>
                <p className="mt-1.5 text-slate-600">
                  <strong className="text-[#002040]">Subject:</strong> You&apos;re Officially Approved!
                  Access Your Registration Packet &amp; QR Codes ({referenceId})
                </p>
              </div>
              <div className="space-y-3 p-5 text-xs leading-relaxed text-slate-700">
                <p className="text-sm font-extrabold text-[#002040]">
                  Great news, {primaryName} — {entryName} is officially approved for the 2027 San
                  Antonio Pride Night Parade!
                </p>
                <p>
                  Your application, safety attestations, and fee status have been verified by Parade
                  Operations. Use the private link below to view your registration packet, download
                  your helper QR codes, and update your Day-Of Float Comms Lead anytime:
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab("printable-pass")}
                    className="rounded-lg bg-[#009040] px-4 py-2 font-bold text-white hover:bg-[#007a36]"
                  >
                    View My 2-Page Pass &amp; QR Codes →
                  </button>
                  <code className="text-[11px] font-semibold text-[#0060f0]">
                    https://www.paradeone.com/participant/{demoToken}
                  </code>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ================= TAB 5: INTERACTIVE PWA CHECK-IN & NIGHT-MODE COCKPIT ================= */}
      {activeTab === "night-cockpit" && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="grid gap-8 lg:grid-cols-[1fr_340px] lg:items-start">
            {/* Controls & Explanation */}
            <div className="space-y-5">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#002040]">
                  Interactive PWA Phone Preview • Check-In Mode &amp; Night-Mode Cockpit
                </span>
                <h2 className="mt-1 text-lg font-extrabold text-[#002040]">
                  {phoneMode === "checkin"
                    ? "Stage 1: Guided Check-In Mode (Mini-Map & Written Directions)"
                    : "Stage 2: Pure-Black OLED Parade Night Cockpit"}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  Switch between <strong>Check-In Mode</strong> (helps floats navigate barricades,
                  find their SAC lane, and self check-in with zero volunteers) and{" "}
                  <strong>Night-Mode Cockpit</strong> (high-contrast live pacing orders for{" "}
                  <strong className="text-[#002040]">#B-14</strong> once the parade starts).
                </p>
              </div>

              {/* Primary Phone Mode Switcher */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setPhoneMode("checkin")}
                  className={`rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                    phoneMode === "checkin"
                      ? "bg-[#0060f0] text-white shadow-xs"
                      : "border border-slate-300 bg-white text-[#002040] hover:bg-slate-50"
                  }`}
                >
                  1. Check-In Mode (Mini-Map + Directions)
                </button>
                <button
                  type="button"
                  onClick={() => setPhoneMode("order")}
                  className={`rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                    phoneMode === "order"
                      ? "bg-[#002040] text-white shadow-xs"
                      : "border border-slate-300 bg-white text-[#002040] hover:bg-slate-50"
                  }`}
                >
                  2. Parade Mode (Night Cockpit)
                </button>
                <button
                  type="button"
                  onClick={() => setPhoneMode("map")}
                  className={`rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                    phoneMode === "map"
                      ? "bg-[#6000f0] text-white shadow-xs"
                      : "border border-slate-300 bg-white text-[#002040] hover:bg-slate-50"
                  }`}
                >
                  3. Live Route Map
                </button>
              </div>

              {phoneMode === "checkin" ? (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                  <p className="font-bold uppercase tracking-wider text-slate-600">
                    Simulate Float Arrival at SAC Staging
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setCheckInState("enroute")}
                      className={`rounded-lg px-3 py-1.5 font-bold transition ${
                        checkInState === "enroute"
                          ? "bg-slate-800 text-white"
                          : "border border-slate-300 bg-white text-[#002040]"
                      }`}
                    >
                      Approaching Gate B
                    </button>
                    <button
                      type="button"
                      onClick={() => setCheckInState("inside")}
                      className={`rounded-lg px-3 py-1.5 font-bold transition ${
                        checkInState === "inside"
                          ? "bg-amber-500 text-white"
                          : "border border-slate-300 bg-white text-[#002040]"
                      }`}
                    >
                      Inside Div B Geofence
                    </button>
                    <button
                      type="button"
                      onClick={() => setCheckInState("checkedin")}
                      className={`rounded-lg px-3 py-1.5 font-bold transition ${
                        checkInState === "checkedin"
                          ? "bg-[#009040] text-white"
                          : "border border-slate-300 bg-white text-[#002040]"
                      }`}
                    >
                      Checked In ✓
                    </button>
                  </div>
                  <ul className="mt-2 list-disc space-y-1 pl-4 leading-relaxed text-slate-600">
                    <li>Shows open <strong>Gate B</strong> (green) and closed <strong>SAPD barricades</strong> (red) so drivers avoid Ashby Pl.</li>
                    <li>Clear <strong>step-by-step written directions</strong> paired with the visual mini-map.</li>
                    <li><strong>Neighbor Sandwich Card</strong> tells the float exactly who to park behind and ahead of.</li>
                    <li>Supports <strong>15s auto-geofence check-in</strong>, manual button, or GPS-drift fallback.</li>
                  </ul>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Simulate NOC Command Signal
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => triggerOrder("GO")}
                      className={`rounded-lg px-3.5 py-2 text-xs font-bold text-white transition ${
                        orderMode === "GO" ? "bg-emerald-600 ring-2 ring-emerald-300" : "bg-emerald-600/80 hover:bg-emerald-600"
                      }`}
                    >
                      GO / Move
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerOrder("SLOWER")}
                      className={`rounded-lg px-3.5 py-2 text-xs font-bold text-[#002040] transition ${
                        orderMode === "SLOWER" ? "bg-amber-400 ring-2 ring-amber-200" : "bg-amber-400/80 hover:bg-amber-400"
                      }`}
                    >
                      SLOWER
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerOrder("FASTER")}
                      className={`rounded-lg px-3.5 py-2 text-xs font-bold text-white transition ${
                        orderMode === "FASTER" ? "bg-sky-600 ring-2 ring-sky-300" : "bg-sky-600/80 hover:bg-sky-600"
                      }`}
                    >
                      FASTER
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerOrder("HOLD")}
                      className={`rounded-lg px-3.5 py-2 text-xs font-bold text-white transition ${
                        orderMode === "HOLD" ? "bg-red-600 ring-2 ring-red-300" : "bg-red-600/80 hover:bg-red-600"
                      }`}
                    >
                      HOLD / STOP
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-4 pt-2 text-xs font-semibold text-[#002040]">
                    <label className="flex cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        checked={outOfOrder}
                        onChange={(e) => setOutOfOrder(e.target.checked)}
                        className="h-4 w-4 rounded accent-[#6000f0]"
                      />
                      Simulate NOC Drag-and-Drop Re-Sort (&ldquo;Known Out of Order&rdquo;)
                    </label>
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
                <p className="font-bold text-[#002040]">Planned To-Do Features Shown Here:</p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4">
                  <li><strong>Check-In Mode:</strong> SAC staging mini-map + red barricades + written turn-by-turn directions + neighbor parking box.</li>
                  <li><strong>Night Mode:</strong> Pure-black OLED screen, <strong>Screen Wake Lock</strong>, &amp; <strong>Web Audio Chime</strong>.</li>
                  <li>Giant <strong>[ ROGER / GOT IT ]</strong> ACK + 4 one-tap status chips (no typing on a moving float!).</li>
                  <li>Flashing red hold banner if NOC orders <strong>HOLD</strong> while viewing the map.</li>
                  <li><strong>[ NEED HELP ]</strong> button pins exact GPS coordinates for Parade Ops.</li>
                </ul>
              </div>
            </div>

            {/* Interactive Phone Frame */}
            <div
              className={`mx-auto w-full max-w-[328px] rounded-[2rem] border-8 border-slate-900 p-3 shadow-xl transition-colors ${
                phoneMode === "checkin" ? "bg-slate-900 text-white" : "bg-black text-white"
              }`}
            >
              <div className="mx-auto mb-2.5 h-1.5 w-16 rounded-full bg-slate-700" />

              {/* Status Top Bar */}
              <div className="flex items-center justify-between px-1 pb-2 text-[11px] font-bold">
                <span className="text-slate-300">#B-14 • DIV B</span>
                <span className="flex items-center gap-1 text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  {phoneMode === "checkin"
                    ? checkInState === "checkedin"
                      ? "Checked In ✓"
                      : checkInState === "inside"
                        ? "In Geofence"
                        : "GPS Live"
                    : "GPS Live"}
                </span>
              </div>

              {/* Flashing Hold Overlay if on Map tab */}
              {phoneMode === "map" && orderMode === "HOLD" && (
                <div className="mb-2 animate-pulse rounded-lg bg-red-600 px-3 py-2 text-center text-xs font-black uppercase tracking-wide text-white">
                  HOLD ORDER — STOP NOW
                </div>
              )}

              {/* Out of Order Banner */}
              {phoneMode !== "checkin" && outOfOrder && (
                <div className="mb-2 rounded-lg border border-amber-400/70 bg-amber-950/90 px-2.5 py-1.5 text-[10px] font-bold text-amber-200">
                  Re-Ordered by NOC: #B-14 is known to be ahead of #B-13 tonight.
                </div>
              )}

              {phoneMode === "checkin" ? (
                <div className="space-y-2.5 text-[11px]">
                  {/* Staging Mini-Map SVG */}
                  <div className="overflow-hidden rounded-xl border border-slate-700 bg-slate-950 p-2">
                    <div className="mb-1 flex items-center justify-between text-[10px] font-bold">
                      <span className="text-sky-300">SAC Staging Mini-Map</span>
                      <span className="text-slate-400">Gate B Open</span>
                    </div>
                    <svg viewBox="0 0 260 150" className="w-full rounded-lg bg-[#0f172a]">
                      {/* Streets */}
                      <line x1="25" y1="35" x2="240" y2="35" stroke="#475569" strokeWidth="10" />
                      <line x1="205" y1="15" x2="205" y2="140" stroke="#475569" strokeWidth="10" />
                      <line x1="55" y1="35" x2="55" y2="140" stroke="#334155" strokeWidth="8" />
                      <line x1="55" y1="95" x2="205" y2="95" stroke="#475569" strokeWidth="12" />

                      {/* SAPD Red Barricade on Ashby Pl */}
                      <rect x="38" y="29" width="34" height="12" rx="2" fill="#dc2626" />
                      <text x="55" y="22" fill="#fca5a5" fontSize="8" fontWeight="bold" textAnchor="middle">
                        X Ashby CLOSED
                      </text>

                      {/* Gate B Open Marker */}
                      <circle cx="205" cy="35" r="9" fill="#009040" stroke="#ffffff" strokeWidth="2" />
                      <text x="190" y="20" fill="#86efac" fontSize="8" fontWeight="bold" textAnchor="middle">
                        GATE B (ENTER)
                      </text>

                      {/* Green Route Arrow */}
                      <path
                        d="M205,46 L205,95 L142,95"
                        fill="none"
                        stroke="#22c55e"
                        strokeWidth="3"
                        strokeDasharray="5 4"
                      />

                      {/* Div B Geofence Circle */}
                      <rect
                        x="72"
                        y="75"
                        width="110"
                        height="40"
                        rx="8"
                        fill={checkInState === "enroute" ? "#0060f0" : "#009040"}
                        fillOpacity="0.2"
                        stroke={checkInState === "enroute" ? "#38bdf8" : "#4ade80"}
                        strokeDasharray="4 3"
                        strokeWidth="1.5"
                      />
                      <text x="127" y="128" fill="#cbd5e1" fontSize="8" fontWeight="bold" textAnchor="middle">
                        DIV B • W. Dewey Pl Staging Lane
                      </text>

                      {/* Neighbor Slots */}
                      <rect x="82" y="87" width="24" height="16" rx="3" fill="#475569" />
                      <text x="94" y="98" fill="#e2e8f0" fontSize="7" fontWeight="bold" textAnchor="middle">#B-13</text>

                      <rect x="115" y="87" width="24" height="16" rx="3" fill="#009040" stroke="#fff" strokeWidth="1.5" />
                      <text x="127" y="98" fill="#ffffff" fontSize="7" fontWeight="bold" textAnchor="middle">YOU</text>

                      <rect x="148" y="87" width="24" height="16" rx="3" fill="#475569" />
                      <text x="160" y="98" fill="#e2e8f0" fontSize="7" fontWeight="bold" textAnchor="middle">#B-15</text>

                      {/* Live Moving Float Dot */}
                      {checkInState === "enroute" && (
                        <>
                          <circle cx="205" cy="64" r="5" fill="#38bdf8" stroke="#ffffff" strokeWidth="1.5" />
                          <text x="220" y="67" fill="#38bdf8" fontSize="7" fontWeight="bold">0.2 mi</text>
                        </>
                      )}
                      <text x="180" y="143" fill="#94a3b8" fontSize="7">Belknap Pl ↑</text>
                    </svg>
                  </div>

                  {/* Written Step-by-Step Directions */}
                  <div className="rounded-xl border border-slate-700 bg-slate-950 p-2.5">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-sky-300">
                      Written Directions to Your Spot
                    </p>
                    <ol className="mt-1.5 space-y-1 text-[10px] leading-snug text-slate-200">
                      <li><strong>1.</strong> Take <strong>Belknap Pl</strong> to <strong>Gate B</strong> (avoid Ashby Pl barricades).</li>
                      <li><strong>2.</strong> Show printed <strong>Windshield Pass (#B-14)</strong> to SAPD.</li>
                      <li><strong>3.</strong> Turn right onto <strong>W. Dewey Pl (Div B lane)</strong>.</li>
                      <li><strong>4.</strong> Park <strong>behind #B-13</strong> &amp; <strong>ahead of #B-15</strong>.</li>
                    </ol>
                  </div>

                  {/* Check-In Status Action Card */}
                  {checkInState === "enroute" && (
                    <div className="rounded-xl border border-sky-500/50 bg-sky-950/60 p-2.5 text-center">
                      <p className="text-[10px] font-bold text-sky-200">
                        ~0.2 mi from Div B geofence
                      </p>
                      <button
                        type="button"
                        onClick={() => setCheckInState("inside")}
                        className="mt-1.5 w-full rounded-lg bg-[#0060f0] py-2 text-[10px] font-bold text-white hover:bg-[#0050cc]"
                      >
                        Simulate Entering Geofence →
                      </button>
                    </div>
                  )}

                  {checkInState === "inside" && (
                    <div className="rounded-xl border border-emerald-500/70 bg-emerald-950/70 p-2.5 text-center">
                      <p className="text-[10px] font-bold text-emerald-200">
                        Inside Div B! Auto check-in in 15s…
                      </p>
                      <button
                        type="button"
                        onClick={() => setCheckInState("checkedin")}
                        className="mt-1.5 w-full rounded-lg bg-[#009040] py-2 text-[11px] font-black text-white hover:bg-[#007a36]"
                      >
                        I Am Parked — Check In Now
                      </button>
                    </div>
                  )}

                  {checkInState === "checkedin" && (
                    <div className="rounded-xl border border-emerald-400 bg-emerald-900/60 p-2.5 text-center">
                      <p className="text-xs font-black text-emerald-200">
                        ✓ Checked In! NOC Notified
                      </p>
                      <p className="mt-0.5 text-[10px] text-emerald-100/90">
                        Spot #B-14 locked. Ready for 8:15 PM roll-call.
                      </p>
                      <button
                        type="button"
                        onClick={() => setPhoneMode("order")}
                        className="mt-2 w-full rounded-lg bg-white py-2 text-[11px] font-black text-black hover:bg-slate-200"
                      >
                        Start Night-Mode Cockpit →
                      </button>
                    </div>
                  )}
                </div>
              ) : phoneMode === "map" ? (
                <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sky-300">N. Main Ave Route Map</span>
                    <button
                      type="button"
                      onClick={() => setPhoneMode("order")}
                      className="text-[10px] font-bold text-slate-400 hover:text-white"
                    >
                      Back to Order
                    </button>
                  </div>
                  {/* Clean Stylized Route SVG */}
                  <svg viewBox="0 0 240 165" className="w-full rounded-lg border border-slate-800 bg-black">
                    <line x1="120" y1="15" x2="120" y2="150" stroke="#334155" strokeWidth="10" strokeLinecap="round" />
                    <line x1="120" y1="15" x2="120" y2="150" stroke="#0f172a" strokeWidth="2" strokeDasharray="6 5" />
                    <circle cx="120" cy="40" r="6" fill="#64748b" />
                    <text x="134" y="44" fill="#94a3b8" fontSize="9" fontWeight="bold">#B-15 (Ahead)</text>
                    <circle cx="120" cy="82" r="9" fill="#009040" stroke="#ffffff" strokeWidth="2" />
                    <text x="134" y="86" fill="#ffffff" fontSize="10" fontWeight="bold">#B-14 (YOU)</text>
                    <circle cx="120" cy="126" r="6" fill="#64748b" />
                    <text x="134" y="130" fill="#94a3b8" fontSize="9" fontWeight="bold">#B-13 (Behind)</text>
                    <text x="12" y="20" fill="#38bdf8" fontSize="8">Southbound → Crockett Park</text>
                    <text x="12" y="156" fill="#64748b" fontSize="8">SAC / Dewey Pl Start ↑</text>
                  </svg>
                  <p className="text-[10px] text-slate-400">
                    Live Mapbox vector map + neighbor ghost dots appear here in production.
                  </p>
                </div>
              ) : (
                <>
                  {/* Giant Traffic-Light Command Banner */}
                  <div className={`rounded-2xl p-4 text-center ${orderStyles[orderMode].bg}`}>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-white/80">
                      Current Order From NOC
                    </p>
                    <p className="mt-1 text-xl font-black tracking-tight text-white">
                      {orderStyles[orderMode].label}
                    </p>
                    <p className="mt-1 text-[11px] font-medium text-white/95">
                      {orderStyles[orderMode].sub}
                    </p>
                  </div>

                  {/* Neighbor Sandwich Strip */}
                  <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-[10px]">
                    <div className="rounded-lg border border-slate-800 bg-slate-950 p-2">
                      <p className="text-slate-400">Behind</p>
                      <p className="font-bold text-white">{outOfOrder ? "#B-12" : "#B-13"}</p>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-slate-950 p-2">
                      <p className="text-slate-400">Ahead</p>
                      <p className="font-bold text-white">{outOfOrder ? "#B-13" : "#B-15"}</p>
                    </div>
                  </div>

                  {/* ROGER ACK Button */}
                  <button
                    type="button"
                    onClick={() => setAcked(true)}
                    className={`mt-2.5 w-full rounded-xl py-3 text-sm font-black uppercase tracking-wide transition ${
                      acked
                        ? "bg-emerald-950 text-emerald-300 ring-1 ring-emerald-500"
                        : "bg-white text-black hover:bg-slate-200"
                    }`}
                  >
                    {acked ? "✓ Acknowledged to NOC" : "ROGER / GOT IT"}
                  </button>

                  {/* 4 Quick-Reply Chips */}
                  <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                    {["Blocked Ahead", "Need 2 Min", "Clear & Moving", "Breakdown"].map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => setLastQuickReply(chip)}
                        className={`rounded-lg border px-2 py-2 text-[10px] font-bold transition ${
                          lastQuickReply === chip
                            ? "border-sky-400 bg-sky-950 text-sky-200"
                            : "border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
                        }`}
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                  {lastQuickReply && (
                    <p className="mt-1.5 text-center text-[10px] text-sky-300">
                      Sent &ldquo;{lastQuickReply}&rdquo; to NOC (demo)
                    </p>
                  )}
                </>
              )}

              {/* Bottom 3-Tab App Bar + Help */}
              <div className="mt-3 grid grid-cols-4 gap-1 border-t border-slate-800 pt-2.5">
                <button
                  type="button"
                  onClick={() => setPhoneMode("checkin")}
                  className={`rounded-lg py-2 text-[9px] font-bold ${
                    phoneMode === "checkin"
                      ? "bg-[#0060f0] text-white"
                      : "bg-slate-900 text-slate-300 hover:bg-slate-800"
                  }`}
                >
                  Check-In
                </button>
                <button
                  type="button"
                  onClick={() => setPhoneMode("order")}
                  className={`rounded-lg py-2 text-[9px] font-bold ${
                    phoneMode === "order"
                      ? "bg-white text-black"
                      : "bg-slate-900 text-slate-300 hover:bg-slate-800"
                  }`}
                >
                  Order
                </button>
                <button
                  type="button"
                  onClick={() => setPhoneMode("map")}
                  className={`rounded-lg py-2 text-[9px] font-bold ${
                    phoneMode === "map"
                      ? "bg-[#6000f0] text-white"
                      : "bg-slate-900 text-slate-300 hover:bg-slate-800"
                  }`}
                >
                  Map
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPhoneMode("order");
                    setLastQuickReply("NEED HELP (GPS Pin Dropped)");
                  }}
                  className="rounded-lg bg-rose-700 py-2 text-[9px] font-black text-white hover:bg-rose-600"
                >
                  HELP
                </button>
              </div>
            </div>
          </div>

          {/* NEW Email #2: Officially Approved Email Preview */}
          <div className="border-t-2 border-dashed border-slate-200 bg-emerald-50/40 px-6 py-6 sm:px-8">
            <div className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-xs">
              <div className="border-b border-emerald-100 bg-emerald-50 px-5 py-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-extrabold uppercase tracking-wider text-emerald-800">
                    Email #2 • &ldquo;Approved&rdquo; Email (Sent When Organizer Clicks Approve in NOC)
                  </span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    Unlocks QR Packet Link
                  </span>
                </div>
                <p className="mt-1.5 text-slate-600">
                  <strong className="text-[#002040]">Subject:</strong> You&apos;re Officially Approved!
                  Access Your Registration Packet &amp; QR Codes ({referenceId})
                </p>
              </div>
              <div className="space-y-3 p-5 text-xs leading-relaxed text-slate-700">
                <p className="text-sm font-extrabold text-[#002040]">
                  Great news, {primaryName} — {entryName} is officially approved for the 2027 San
                  Antonio Pride Night Parade!
                </p>
                <p>
                  Your application, safety attestations, and fee status have been verified by Parade
                  Operations. Use the private link below to view your registration packet, download
                  your helper QR codes, and update your Day-Of Float Comms Lead anytime:
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab("printable-pass")}
                    className="rounded-lg bg-[#009040] px-4 py-2 font-bold text-white hover:bg-[#007a36]"
                  >
                    View My 2-Page Pass &amp; QR Codes →
                  </button>
                  <code className="text-[11px] font-semibold text-[#0060f0]">
                    https://www.paradeone.com/participant/{demoToken}
                  </code>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ================= TAB 6: SMS ALERT TIMELINE (TWILIO 10DLC) ================= */}
      {activeTab === "sms-timeline" && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 bg-slate-50 px-6 py-4">
            <span className="text-xs font-bold uppercase tracking-wider text-[#f01030]">
              Twilio A2P 10DLC Compliant Sample Texts • Sent Only If Opted In
            </span>
            <h2 className="mt-1 text-lg font-extrabold text-[#002040]">
              Parade-Week &amp; Parade-Night SMS Timeline ({commsPhone})
            </h2>
          </div>

          <div className="mx-auto max-w-2xl space-y-3 p-6 sm:p-8">
            {[
              {
                when: "Right After Opt-In",
                tag: "10DLC Confirmation",
                body: `ParadeOne / SA Pride: You're opted in for parade-day alerts for ${entryName} (${referenceId}). Msg freq varies. Msg&data rates may apply. Reply HELP for help, STOP to cancel.`,
              },
              {
                when: "T-48 Hours (Thursday)",
                tag: "Link Test Ping",
                body: `ParadeOne / SA Pride: Quick check! Save your #B-14 Parade Pass before Saturday: https://www.paradeone.com/participant/${demoToken} . Reply OK to confirm you received this.`,
              },
              {
                when: "Saturday • 5:45 PM",
                tag: "Gate B Open",
                body: `ParadeOne / SA Pride: SAC staging is OPEN for Div B (#B-14). Enter Gate B at Belknap & W. Dewey Pl (avoid Ashby barricades). Check in automatically via your Parade Pass once parked!`,
              },
              {
                when: "Saturday • 8:15 PM",
                tag: "T-45 Auto Roll-Call",
                body: `ParadeOne / SA Pride: T-45 Roll-Call for #B-14! Confirm extinguisher ready, lights ON & helper holding phone. Open Night Mode now: https://www.paradeone.com/participant/${demoToken}`,
              },
              {
                when: "Saturday • 8:30 PM",
                tag: "High Heel Race Hold",
                body: `ParadeOne / SA Pride: HOLD ALL FLOATS. The High Heel Race is starting on N. Main Ave. Stay parked until your screen turns GREEN at 9:00 PM.`,
              },
              {
                when: "Saturday • 9:00 PM",
                tag: "Step-Off & Live Fallback",
                body: `ParadeOne / SA Pride: Parade is MOVING! Div B steps off behind #B-13. Keep ~30 ft gap. (Individual texts only fire if your app loses data or an urgent HOLD occurs.)`,
              },
              {
                when: "If User Replies HELP / STOP",
                tag: "Mandatory Carrier Keywords",
                body: `HELP → "ParadeOne / SA Pride: Help line [TBD: (210) 555-XXXX] or noreply@paradeone.com."   |   STOP → "You are unsubscribed from ParadeOne alerts. Reply START to re-join."`,
              },
            ].map((msg) => (
              <div
                key={msg.when}
                className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs"
              >
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#002040]">{msg.when}</span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#0060f0] ring-1 ring-slate-200">
                    {msg.tag}
                  </span>
                </div>
                <div className="rounded-xl rounded-tl-xs bg-white px-3.5 py-2.5 leading-relaxed text-slate-700 shadow-2xs ring-1 ring-slate-200/80">
                  {msg.body}
                </div>
              </div>
            ))}

            <div className="pt-3 text-center">
              <Link
                href="/register/demo"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#002040] px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#003366]"
              >
                ← Return to Registration Form Demo
              </Link>
            </div>
          </div>

          {/* NEW Email #2: Officially Approved Email Preview */}
          <div className="border-t-2 border-dashed border-slate-200 bg-emerald-50/40 px-6 py-6 sm:px-8">
            <div className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-xs">
              <div className="border-b border-emerald-100 bg-emerald-50 px-5 py-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-extrabold uppercase tracking-wider text-emerald-800">
                    Email #2 • &ldquo;Approved&rdquo; Email (Sent When Organizer Clicks Approve in NOC)
                  </span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    Unlocks QR Packet Link
                  </span>
                </div>
                <p className="mt-1.5 text-slate-600">
                  <strong className="text-[#002040]">Subject:</strong> You&apos;re Officially Approved!
                  Access Your Registration Packet &amp; QR Codes ({referenceId})
                </p>
              </div>
              <div className="space-y-3 p-5 text-xs leading-relaxed text-slate-700">
                <p className="text-sm font-extrabold text-[#002040]">
                  Great news, {primaryName} — {entryName} is officially approved for the 2027 San
                  Antonio Pride Night Parade!
                </p>
                <p>
                  Your application, safety attestations, and fee status have been verified by Parade
                  Operations. Use the private link below to view your registration packet, download
                  your helper QR codes, and update your Day-Of Float Comms Lead anytime:
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab("printable-pass")}
                    className="rounded-lg bg-[#009040] px-4 py-2 font-bold text-white hover:bg-[#007a36]"
                  >
                    View My 2-Page Pass &amp; QR Codes →
                  </button>
                  <code className="text-[11px] font-semibold text-[#0060f0]">
                    https://www.paradeone.com/participant/{demoToken}
                  </code>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
