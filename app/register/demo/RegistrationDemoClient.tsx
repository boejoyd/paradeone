"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import SignatureCanvas from "react-signature-canvas";
import {
  PRIDE_WAIVER_TEXT,
  downloadDemoWaiverPdf,
  type DemoWaiverPdfPayload,
} from "./prideWaiverPdf";

const WAIVER_VERSION = "v2027.1-draft";

type SubmittedDemoRecord = DemoWaiverPdfPayload & {
  vehicleType: string;
  hasNightLighting: boolean;
  demoToken: string;
};

const NON_MOTORIZED_VEHICLES = new Set(["walking_group", "bicycle"]);

const INPUT_CLASS =
  "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#002040] placeholder:text-slate-400 shadow-xs transition focus:border-[#0060f0] focus:ring-2 focus:ring-[#0060f0]/15 focus:outline-none";

function formatUsPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 10);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

function isTenDigitPhone(raw: string): boolean {
  const digits = raw.replace(/\D/g, "");
  // NANP 10-digit validation: area code (NPA) and central office (NXX) cannot start with 0 or 1
  return /^[2-9]\d{2}[2-9]\d{6}$/.test(digits);
}

function isValidEmail(raw: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.trim());
}

export default function RegistrationDemoClient() {
  const signatureRef = useRef<SignatureCanvas | null>(null);

  // Section 1: Entry, Vehicle & Operations Specs
  const [entryName, setEntryName] = useState("");
  const [entryCategory, setEntryCategory] = useState("");
  const [vehicleType, setVehicleType] = useState("");
  const [lengthFeet, setLengthFeet] = useState("");
  const [heightFeet, setHeightFeet] = useState("");
  const [widthFeet, setWidthFeet] = useState("8.5");
  const [participantCount, setParticipantCount] = useState("");
  const [hasLoudMusic, setHasLoudMusic] = useState(false);
  const [hasGenerator, setHasGenerator] = useState(false);
  const [hasNightLighting, setHasNightLighting] = useState(false);
  const [hasMinors, setHasMinors] = useState(false);
  const [minorsSupervisionAck, setMinorsSupervisionAck] = useState(false);
  const [entryNotes, setEntryNotes] = useState("");

  // Section 2: Two-Contact Split & Twilio 10DLC SMS Consent
  const [primaryName, setPrimaryName] = useState("");
  const [primaryEmail, setPrimaryEmail] = useState("");
  const [primaryPhone, setPrimaryPhone] = useState("");
  const [sameAsPrimary, setSameAsPrimary] = useState(false);
  const [commsName, setCommsName] = useState("");
  const [commsPhone, setCommsPhone] = useState("");
  const [smsConsent, setSmsConsent] = useState(false);

  // Section 3: City of San Antonio & SAFD Attestations
  const [noThrowingAck, setNoThrowingAck] = useState(false);
  const [safdExtinguisherAck, setSafdExtinguisherAck] = useState(false);
  const [safdGeneratorAck, setSafdGeneratorAck] = useState(false);
  const [txAutoInsuranceAck, setTxAutoInsuranceAck] = useState(false);

  // Section 4: Standalone Texas Fair Notice Waiver & E-Sign
  const [uetaConsent, setUetaConsent] = useState(false);
  const [signerName, setSignerName] = useState("");
  const [hasSignatureStroke, setHasSignatureStroke] = useState(false);
  const [acceptPlatformTerms, setAcceptPlatformTerms] = useState(false);

  // Form errors & submitted state
  const [errors, setErrors] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState<SubmittedDemoRecord | null>(null);

  // Post-Registration Readiness Checklist interactive demo state (Day-Of Phone swap + 10DLC reset)
  const [liveCommsName, setLiveCommsName] = useState("");
  const [liveCommsPhone, setLiveCommsPhone] = useState("");
  const [liveSmsOptIn, setLiveSmsOptIn] = useState(false);
  const [phoneChangedNeedsConsent, setPhoneChangedNeedsConsent] = useState(false);
  const [commsSaveBanner, setCommsSaveBanner] = useState("");
  const [showJsonPayload, setShowJsonPayload] = useState(false);

  const isMotorized = vehicleType !== "" && !NON_MOTORIZED_VEHICLES.has(vehicleType);
  const parsedHeight = Number.parseFloat(heightFeet);
  const parsedLength = Number.parseFloat(lengthFeet);
  const parsedParticipants = Number.parseInt(participantCount, 10);
  const heightCaution = Number.isFinite(parsedHeight) && parsedHeight > 13.5 && parsedHeight <= 14;
  const heightBlocked = Number.isFinite(parsedHeight) && parsedHeight > 14;

  // Live section readiness for dynamic step progress bar
  const section1Ready =
    entryName.trim().length > 0 &&
    entryCategory !== "" &&
    vehicleType !== "" &&
    Number.isFinite(parsedLength) &&
    parsedLength > 0 &&
    Number.isFinite(parsedHeight) &&
    parsedHeight > 0 &&
    parsedHeight <= 14 &&
    Number.isFinite(parsedParticipants) &&
    parsedParticipants > 0 &&
    (!hasMinors || minorsSupervisionAck);

  const section2Ready =
    primaryName.trim().length > 0 &&
    isValidEmail(primaryEmail) &&
    isTenDigitPhone(primaryPhone) &&
    (sameAsPrimary || (commsName.trim().length > 0 && isTenDigitPhone(commsPhone)));

  const section3Ready =
    noThrowingAck &&
    (!isMotorized || (safdExtinguisherAck && txAutoInsuranceAck)) &&
    (!hasGenerator || safdGeneratorAck);

  const section4Ready =
    uetaConsent &&
    signerName.trim().length >= 3 &&
    hasSignatureStroke &&
    acceptPlatformTerms;

  const completedSections =
    Number(section1Ready) +
    Number(section2Ready) +
    Number(section3Ready) +
    Number(section4Ready);
  const progressPct = Math.round((completedSections / 4) * 100);

  function autoFillSample() {
    setEntryName("Pride Center San Antonio — Illuminated Float");
    setEntryCategory("float");
    setVehicleType("float");
    setLengthFeet("40");
    setHeightFeet("13.8");
    setWidthFeet("8.5");
    setParticipantCount("32");
    setHasLoudMusic(true);
    setHasGenerator(true);
    setHasNightLighting(true);
    setHasMinors(false);
    setMinorsSupervisionAck(false);
    setEntryNotes(
      "Tow truck + 30ft illuminated flatbed trailer with rainbow LED arches, DJ deck, and live dance performers. Accessibility: rear step ramp for wheelchair-user riders."
    );
    setPrimaryName("Maria Gonzalez");
    setPrimaryEmail("events@pridecentersa.example.org");
    setPrimaryPhone("(210) 555-0142");
    setSameAsPrimary(false);
    setCommsName("Jordan Reyes (Float Helper)");
    setCommsPhone("(210) 555-0199");
    setSmsConsent(true);
    setNoThrowingAck(true);
    setSafdExtinguisherAck(true);
    setSafdGeneratorAck(true);
    setTxAutoInsuranceAck(true);
    setUetaConsent(true);
    setSignerName("Maria Gonzalez");
    setAcceptPlatformTerms(true);
    setErrors([]);
  }

  function handleClearSignature() {
    signatureRef.current?.clear();
    setHasSignatureStroke(false);
  }

  function validateForm(): string[] {
    const errs: string[] = [];

    if (!entryName.trim()) errs.push("Organization / Entry Name is required.");
    if (!entryCategory) errs.push("Please select an Entry Category.");
    if (!vehicleType) errs.push("Please select a Vehicle Type.");

    const len = Number.parseFloat(lengthFeet);
    if (!Number.isFinite(len) || len <= 0) {
      errs.push("Total Entry Length (feet) must be greater than 0.");
    } else if (len > 120) {
      errs.push("Total Entry Length over 120 ft requires special organizer pre-approval.");
    }

    const ht = Number.parseFloat(heightFeet);
    if (!Number.isFinite(ht) || ht <= 0) {
      errs.push("Total Entry Height (feet) is required.");
    } else if (ht > 14) {
      errs.push(
        "Entry height exceeds the 14.0 ft Texas legal maximum (Tx Transp. Code § 621.207) and cannot be staged on N. Main Ave."
      );
    }

    const ppl = Number.parseInt(participantCount, 10);
    if (!Number.isFinite(ppl) || ppl <= 0) {
      errs.push("Estimated Participant Count must be at least 1.");
    }

    if (hasMinors && !minorsSupervisionAck) {
      errs.push("Please confirm adult supervision and separate parent/guardian minor waivers.");
    }

    if (!primaryName.trim()) errs.push("Primary Organization Contact Name is required.");
    if (!isValidEmail(primaryEmail)) errs.push("Please enter a valid Primary Contact email address.");
    if (!isTenDigitPhone(primaryPhone)) {
      errs.push("Please enter a valid 10-digit US Primary Contact phone number.");
    }

    if (!sameAsPrimary) {
      if (!commsName.trim()) errs.push("Day-Of Float Comms Lead Name is required.");
      if (!isTenDigitPhone(commsPhone)) {
        errs.push("Please enter a valid 10-digit US Day-Of Float Comms Lead cell number.");
      }
    }

    if (!noThrowingAck) {
      errs.push("You must acknowledge the City of San Antonio Ch. 19 No-Throwing rule.");
    }
    if (isMotorized && !safdExtinguisherAck) {
      errs.push("Motorized entries must attest to SAFD fire-extinguisher and flame-retardancy rules.");
    }
    if (hasGenerator && !safdGeneratorAck) {
      errs.push("Entries with a generator must attest to the 2nd SAFD fire extinguisher and safe fueling.");
    }
    if (isMotorized && !txAutoInsuranceAck) {
      errs.push("Motorized entries must attest to Texas Ch. 601 liability insurance and licensed driver.");
    }

    if (!uetaConsent) {
      errs.push("Electronic Signature Consent (Texas UETA Ch. 322) is required.");
    }
    if (signerName.trim().length < 3) {
      errs.push("Please type the Full Legal Name of the authorized signer.");
    }
    if (!hasSignatureStroke || !signatureRef.current || signatureRef.current.isEmpty()) {
      errs.push("Please draw your signature in the signature box before submitting.");
    }
    if (!acceptPlatformTerms) {
      errs.push("Please accept the ParadeOne Platform Terms & Privacy Policy.");
    }

    return errs;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validateForm();
    if (errs.length > 0) {
      setErrors(errs);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const effectiveCommsName = sameAsPrimary ? primaryName.trim() : commsName.trim();
    const effectiveCommsPhone = sameAsPrimary ? primaryPhone : commsPhone;
    const signatureDataUrl = signatureRef.current?.toDataURL("image/png") ?? "";
    const randomToken = `demo_${Math.random().toString(36).slice(2, 10)}`;

    const payload: SubmittedDemoRecord = {
      referenceId: `SAP27-${Math.floor(1000 + Math.random() * 9000)}`,
      eventName: 'San Antonio "Pride Bigger Than Texas" Night Parade (2027)',
      entryName: entryName.trim(),
      entryCategory,
      vehicleType,
      vehicleLabel: vehicleType.replace(/_/g, " "),
      lengthFeet,
      heightFeet,
      widthFeet,
      participantCount,
      hasLoudMusic,
      hasGenerator,
      hasNightLighting,
      hasMinors,
      primaryName: primaryName.trim(),
      primaryEmail: primaryEmail.trim(),
      primaryPhone,
      commsName: effectiveCommsName,
      commsPhone: effectiveCommsPhone,
      smsOptIn: smsConsent,
      signerName: signerName.trim(),
      signatureDataUrl,
      signedAtIso: new Date().toISOString(),
      demoToken: randomToken,
    };

    setErrors([]);
    setSubmitted(payload);
    setLiveCommsName(effectiveCommsName);
    setLiveCommsPhone(effectiveCommsPhone);
    setLiveSmsOptIn(smsConsent);
    setPhoneChangedNeedsConsent(false);
    setCommsSaveBanner("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleLivePhoneChange(nextRaw: string) {
    const formatted = formatUsPhone(nextRaw);
    setLiveCommsPhone(formatted);
    if (submitted && formatted !== submitted.commsPhone) {
      setLiveSmsOptIn(false);
      setPhoneChangedNeedsConsent(true);
      setCommsSaveBanner("");
    }
  }

  function handleSaveLiveComms() {
    if (!submitted) return;
    if (!liveCommsName.trim() || !isTenDigitPhone(liveCommsPhone)) {
      setCommsSaveBanner("Enter a valid name and 10-digit US cell number before saving.");
      return;
    }
    setSubmitted({
      ...submitted,
      commsName: liveCommsName.trim(),
      commsPhone: liveCommsPhone,
      smsOptIn: liveSmsOptIn,
    });
    setPhoneChangedNeedsConsent(false);
    setCommsSaveBanner(
      liveSmsOptIn
        ? "Saved (demo): New Day-Of Comms Lead updated with fresh Twilio 10DLC SMS opt-in."
        : "Saved (demo): New Day-Of Comms Lead updated. SMS alerts paused until the new number opts in."
    );
  }

  // ================= POST-SUBMISSION INTERACTIVE VIEW =================
  if (submitted) {
    const nocPayloadPreview = {
      demo_reference_id: submitted.referenceId,
      entry_name: submitted.entryName,
      category: submitted.entryCategory,
      vehicle_type: submitted.vehicleType,
      dimensions_ft: {
        length: Number(submitted.lengthFeet),
        height: Number(submitted.heightFeet),
        width: Number(submitted.widthFeet || 8.5),
        tx_621_207_caution_flag: Number(submitted.heightFeet) > 13.5,
      },
      participant_count: Number(submitted.participantCount),
      entry_description_and_notes: entryNotes.trim() || null,
      ops_flags: {
        loud_music_pa: submitted.hasLoudMusic,
        onboard_generator: submitted.hasGenerator,
        night_lighting_confirmed: submitted.hasNightLighting,
        minors_present: submitted.hasMinors,
      },
      primary_contact: {
        name: submitted.primaryName,
        email: submitted.primaryEmail,
        phone: submitted.primaryPhone,
        editable_in_pwa: false,
      },
      day_of_comms_lead: {
        name: submitted.commsName,
        phone: submitted.commsPhone,
        sms_opt_in: submitted.smsOptIn,
        editable_in_pwa: true,
      },
      compliance: {
        city_ch19_no_throwing: true,
        safd_fire_attested: isMotorized ? true : "not_applicable_non_motorized",
        safd_generator_2nd_extinguisher: submitted.hasGenerator ? true : "not_applicable",
        tx_ch601_insurance_attested: isMotorized ? true : "not_applicable_non_motorized",
        texas_fair_notice_waiver_signed: true,
        waiver_signed_at: submitted.signedAtIso,
      },
    };

    return (
      <div className="space-y-6">
        {/* Success Banner */}
        <section className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm">
          <div
            className="h-1.5 w-full"
            style={{
              background:
                "linear-gradient(90deg, #009040 0%, #0060f0 55%, #6000f0 100%)",
            }}
          />
          <div className="p-6 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-700 ring-1 ring-emerald-200">
                  ✓ Demo Registration Complete
                </span>
                <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-[#002040]">
                  {submitted.entryName}
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Reference{" "}
                  <strong className="font-mono text-[#002040]">{submitted.referenceId}</strong>{" "}
                  • Signed by <strong className="text-[#002040]">{submitted.signerName}</strong>{" "}
                  under {WAIVER_VERSION}.
                </p>
              </div>

              <button
                type="button"
                onClick={() => downloadDemoWaiverPdf(submitted)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#002040] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#003366]"
              >
                Download Signed Waiver PDF
              </button>
            </div>
          </div>
        </section>

        {/* Simulated Resend Email Receipt */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-6 py-4">
            <div>
              <h3 className="text-sm font-bold text-[#002040]">
                Simulated Confirmation Email (Resend)
              </h3>
              <p className="text-xs text-slate-500">
                Preview of the automated receipt &amp; magic Parade Pass link sent to the Primary Contact
              </p>
            </div>
            <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
              Preview Only • Not Sent
            </span>
          </div>
          <div className="p-6 text-sm text-slate-700">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs leading-relaxed">
              <p>
                <strong className="text-[#002040]">To:</strong> {submitted.primaryEmail}
              </p>
              <p className="mt-0.5">
                <strong className="text-[#002040]">Subject:</strong> You&apos;re Registered! Your San
                Antonio Pride 2027 Parade Pass &amp; Signed Waiver ({submitted.referenceId})
              </p>
              <hr className="my-3 border-slate-200" />
              <p>Hi {submitted.primaryName},</p>
              <p className="mt-2">
                Thank you for registering <strong>{submitted.entryName}</strong>! Your signed Texas
                Parade Liability Waiver PDF is attached. Bookmark your private{" "}
                <strong>Parade Pass Readiness Link</strong> below — you&apos;ll use it to verify
                your staging division, update your Day-Of Float Comms Lead if needed, and check in
                via GPS on parade night:
              </p>
              <p className="mt-2.5 break-all rounded-lg border border-[#0060f0]/20 bg-[#0060f0]/5 px-3 py-2 font-mono text-xs font-semibold text-[#0060f0]">
                https://www.paradeone.com/participant/{submitted.demoToken}
              </p>
            </div>

            {/* Personalized Demo Artifact Links */}
            <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-bold text-[#002040]">
                Explore Sample Post-Registration Artifacts for {submitted.entryName}:
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2 text-xs">
                {[
                  { view: "confirmation", label: "Full Confirmation Email", cls: "bg-[#0060f0] text-white hover:bg-[#0050cc]" },
                  { view: "parade-pass", label: "Pass & Parking Email", cls: "bg-[#6000f0] text-white hover:bg-[#5000cc]" },
                  { view: "printable-pass", label: "Printable Windshield Pass", cls: "bg-[#009040] text-white hover:bg-[#007a36]" },
                  { view: "app-guide", label: "App & Check-In Guide", cls: "border border-slate-300 bg-white text-[#002040] hover:bg-slate-50" },
                  { view: "night-cockpit", label: "PWA Check-In & Cockpit", cls: "border border-slate-300 bg-white text-[#002040] hover:bg-slate-50" },
                  { view: "sms-timeline", label: "SMS Alert Timeline", cls: "border border-slate-300 bg-white text-[#002040] hover:bg-slate-50" },
                ].map((item) => {
                  const qs = new URLSearchParams({
                    view: item.view,
                    entry: submitted.entryName,
                    ref: submitted.referenceId,
                    primary: submitted.primaryName,
                    email: submitted.primaryEmail,
                    comms: submitted.commsName,
                    phone: submitted.commsPhone,
                    height: submitted.heightFeet,
                    length: submitted.lengthFeet,
                    token: submitted.demoToken,
                  });
                  return (
                    <Link
                      key={item.view}
                      href={`/register/demo/artifacts?${qs.toString()}`}
                      className={`rounded-lg px-3 py-1.5 font-bold shadow-2xs transition ${item.cls}`}
                    >
                      {item.label} →
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Post-Registration Readiness Checklist & Live Day-Of Phone Swap */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-6 py-4">
            <div>
              <h3 className="text-sm font-bold text-[#002040]">
                Interactive Preview: Parade Pass Readiness Checklist
              </h3>
              <p className="text-xs text-slate-500">
                What the float&apos;s private <code className="font-mono">/participant/&lt;token&gt;</code>{" "}
                page looks like before parade night
              </p>
            </div>
            <span className="rounded-full bg-[#6000f0]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#6000f0]">
              Interactive Sandbox
            </span>
          </div>

          <div className="space-y-5 p-6">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3 text-xs">
                <span className="font-medium text-slate-700">Texas Liability Waiver</span>
                <span className="font-bold text-emerald-700">Signed ✓</span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3 text-xs">
                <span className="font-medium text-slate-700">City &amp; SAFD Attestations</span>
                <span className="font-bold text-emerald-700">Complete ✓</span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3 text-xs">
                <span className="font-medium text-slate-700">Day-Of Float Comms Lead</span>
                <span className="font-bold text-emerald-700">Assigned ✓</span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs">
                <span className="font-medium text-slate-700">SAC Division &amp; Lineup #</span>
                <span className="font-semibold text-[#0060f0]">Assigned in June</span>
              </div>
            </div>

            {/* Live Day-Of Comms Lead Swap Box */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold text-[#002040]">
                  Test Day-Of Comms Lead Swap (PWA Self-Service)
                </p>
                <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                  Primary Contact Locked to NOC
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Try changing the cell number below — notice how Twilio 10DLC compliance automatically
                resets SMS opt-in to <strong>OFF</strong> until the new phone number gives fresh
                consent.
              </p>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-[#002040]">
                  Day-Of Float Comms Lead Name
                  <input
                    type="text"
                    value={liveCommsName}
                    onChange={(e) => setLiveCommsName(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>
                <label className="block text-xs font-semibold text-[#002040]">
                  Day-Of Float Comms Lead Cell
                  <input
                    type="tel"
                    value={liveCommsPhone}
                    onChange={(e) => handleLivePhoneChange(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>
              </div>

              {phoneChangedNeedsConsent && (
                <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
                  <strong>10DLC Safety Reset:</strong> Because the Day-Of cell number changed, SMS
                  opt-in was automatically cleared. Check the box below to record fresh consent for
                  the new number.
                </div>
              )}

              <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={liveSmsOptIn}
                  onChange={(e) => setLiveSmsOptIn(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded accent-[#0060f0]"
                />
                <span>
                  I authorize ParadeOne to send operational parade-day SMS alerts to{" "}
                  <strong>{liveCommsPhone || "this number"}</strong> (Msg &amp; data rates may
                  apply; reply STOP to opt out).
                </span>
              </label>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleSaveLiveComms}
                  className="rounded-lg bg-[#0060f0] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#0050cc]"
                >
                  Save Day-Of Comms Lead (Demo)
                </button>
                {commsSaveBanner && (
                  <span className="text-xs font-semibold text-emerald-700">{commsSaveBanner}</span>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Collapsible NOC JSON Data Payload */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <button
            type="button"
            onClick={() => setShowJsonPayload((prev) => !prev)}
            className="flex w-full items-center justify-between px-6 py-4 text-left text-sm font-bold text-[#002040] transition hover:bg-slate-50"
          >
            <span>Inspect NOC &amp; Supabase Data Payload (Developer / Joe View)</span>
            <span className="text-xs font-semibold text-[#0060f0]">
              {showJsonPayload ? "Hide JSON ▲" : "Show JSON ▼"}
            </span>
          </button>
          {showJsonPayload && (
            <div className="border-t border-slate-100 bg-slate-950 p-5">
              <pre className="overflow-x-auto text-xs leading-relaxed text-sky-200">
                {JSON.stringify(nocPayloadPreview, null, 2)}
              </pre>
            </div>
          )}
        </section>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              setSubmitted(null);
              setHasSignatureStroke(false);
              setErrors([]);
            }}
            className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-[#002040] shadow-xs transition hover:bg-slate-50"
          >
            ← Back to Edit Registration Form
          </button>
        </div>
      </div>
    );
  }

  // ================= MAIN REGISTRATION FORM =================
  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {/* Executive Progress & Quick-Fill Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-[#002040]">Application Progress</p>
            <p className="text-xs text-slate-500">
              Complete all 4 sections below (estimated time 4 minutes). Fields marked with{" "}
              <span className="font-bold text-[#f01030]">*</span> are required by law, City/SAFD
              rules, or parade operations.
            </p>
          </div>
          <button
            type="button"
            onClick={autoFillSample}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#002040] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#003366]"
          >
            Fill Sample Float Entry
          </button>
        </div>

        {/* Pride-Spectrum Progress Bar */}
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-500">Overall Readiness</span>
            <span className={completedSections === 4 ? "text-emerald-700" : "text-[#0060f0]"}>
              {completedSections} of 4 sections ready ({progressPct}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${progressPct}%`,
                background:
                  "linear-gradient(90deg, #f01030 0%, #f09000 35%, #009040 65%, #0060f0 85%, #6000f0 100%)",
              }}
            />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {[
              { id: "#sec-1", num: "1", label: "Entry & Specs", ready: section1Ready },
              { id: "#sec-2", num: "2", label: "Contacts & SMS", ready: section2Ready },
              { id: "#sec-3", num: "3", label: "City & SAFD", ready: section3Ready },
              { id: "#sec-4", num: "4", label: "Waiver & Sign", ready: section4Ready },
            ].map((step) => (
              <a
                key={step.id}
                href={step.id}
                className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                  step.ready
                    ? "border-emerald-200 bg-emerald-50/70 text-emerald-900 hover:bg-emerald-50"
                    : "border-slate-200 bg-slate-50/70 text-[#002040] hover:border-[#0060f0]/50 hover:bg-white"
                }`}
              >
                <span className="flex items-center gap-2">
                  <span
                    className={`inline-flex h-5 w-5 items-center justify-center rounded-md text-[11px] font-bold ${
                      step.ready
                        ? "bg-emerald-600 text-white"
                        : "bg-[#002040] text-white"
                    }`}
                  >
                    {step.ready ? "✓" : step.num}
                  </span>
                  <span>{step.label}</span>
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Validation Summary Banner */}
      {errors.length > 0 && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900 shadow-xs"
        >
          <p className="font-bold text-rose-800">
            Please fix {errors.length} item{errors.length === 1 ? "" : "s"} before submitting:
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-rose-800">
            {errors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* ================= SECTION 1: ENTRY, VEHICLE & OPERATIONS SPECS ================= */}
      <section
        id="sec-1"
        className="scroll-mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/80 px-6 py-4">
          <div className="flex items-center gap-3.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0060f0] text-sm font-extrabold text-white shadow-xs">
              1
            </span>
            <div>
              <h2 className="text-base font-bold text-[#002040]">
                Entry, Vehicle &amp; Operations Specs
              </h2>
              <p className="text-xs text-slate-500">
                Used by Parade Operations for SAC division placement, spacing, and overhead clearance.
              </p>
            </div>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-[11px] font-bold ${
              section1Ready
                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                : "bg-slate-200/70 text-slate-600"
            }`}
          >
            {section1Ready ? "✓ Ready" : "Step 1 of 4"}
          </span>
        </div>

        <div className="space-y-5 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-[#002040] sm:col-span-2">
              Organization / Entry Name <span className="text-[#f01030]">*</span>
              <input
                type="text"
                value={entryName}
                onChange={(e) => setEntryName(e.target.value)}
                placeholder="e.g., Pride Center San Antonio — Illuminated Float"
                className={INPUT_CLASS}
              />
            </label>

            <label className="block text-xs font-semibold text-[#002040]">
              Entry Category <span className="text-[#f01030]">*</span>
              <select
                value={entryCategory}
                onChange={(e) => setEntryCategory(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">Select category…</option>
                <option value="nonprofit">Nonprofit / Community Organization</option>
                <option value="corporate">Corporate Sponsor / Business</option>
                <option value="float">Illuminated Parade Float</option>
                <option value="marching_band">Marching Band / Dance Troupe</option>
                <option value="civic_emergency">Civic / First Responder / Fire Truck</option>
                <option value="political">Elected Official / Civic Campaign</option>
              </select>
            </label>

            <label className="block text-xs font-semibold text-[#002040]">
              Primary Vehicle Type <span className="text-[#f01030]">*</span>
              <select
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">Select vehicle type…</option>
                <option value="float">Tow Vehicle + Decorated Float Trailer</option>
                <option value="truck">Pickup Truck / SUV / Convertible</option>
                <option value="fire_truck">Fire Truck / Large Emergency Apparatus</option>
                <option value="motorcycle">Motorcycle / Scooter Group</option>
                <option value="walking_group">Walking / Marching Group Only (No Vehicle)</option>
                <option value="bicycle">Bicycle / Pedicab Group (Non-Motorized)</option>
              </select>
            </label>
          </div>

          {/* Physical Dimensions Grid */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Physical Dimensions &amp; Group Size
            </p>
            <div className="mt-3 grid gap-4 sm:grid-cols-4">
              <label className="block text-xs font-semibold text-[#002040]">
                Total Length (ft) <span className="text-[#f01030]">*</span>
                <input
                  type="number"
                  min={1}
                  max={120}
                  step="0.5"
                  value={lengthFeet}
                  onChange={(e) => setLengthFeet(e.target.value)}
                  placeholder="e.g. 40"
                  className={INPUT_CLASS}
                />
              </label>

              <label className="block text-xs font-semibold text-[#002040]">
                Max Height (ft) <span className="text-[#f01030]">*</span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  step="0.1"
                  value={heightFeet}
                  onChange={(e) => setHeightFeet(e.target.value)}
                  placeholder="Max 14.0"
                  className={INPUT_CLASS}
                />
              </label>

              <label className="block text-xs font-semibold text-[#002040]">
                Max Width (ft) <span className="font-normal text-slate-400">(Optional)</span>
                <input
                  type="number"
                  min={1}
                  max={12}
                  step="0.5"
                  value={widthFeet}
                  onChange={(e) => setWidthFeet(e.target.value)}
                  placeholder="8.5"
                  className={INPUT_CLASS}
                />
              </label>

              <label className="block text-xs font-semibold text-[#002040]">
                Participants <span className="text-[#f01030]">*</span>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={participantCount}
                  onChange={(e) => setParticipantCount(e.target.value)}
                  placeholder="e.g. 32"
                  className={INPUT_CLASS}
                />
              </label>
            </div>

            {heightCaution && (
              <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                <strong>Overhead Clearance Advisory (Tx Transp. Code § 621.207):</strong> Entries
                between <strong>13.6 ft and 14.0 ft</strong> will be flagged for N. Main Ave tree
                canopy and utility-line spotter review at staging.
              </div>
            )}

            {heightBlocked && (
              <div className="mt-3 rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900">
                <strong>Over Legal Height Limit (14.0 ft Max):</strong> Texas Transportation Code
                § 621.207 caps vehicle/float height at 14.0 ft. Please lower props/arches to 14.0 ft
                or less before registering.
              </div>
            )}
          </div>

          {/* Night Parade & NOC Operational Flags */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Parade-Night Operations Flags
              </p>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                Optional — Check all that apply
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Leave unchecked if none apply to your entry. Selecting{" "}
              <strong className="text-[#002040]">Generator</strong> or{" "}
              <strong className="text-[#002040]">Minors</strong> unlocks required safety
              confirmations.
            </p>
            <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-xs transition ${
                  hasLoudMusic
                    ? "border-[#0060f0]/50 bg-[#0060f0]/[0.04]"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <input
                  type="checkbox"
                  checked={hasLoudMusic}
                  onChange={(e) => setHasLoudMusic(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#0060f0]"
                />
                <span>
                  <strong className="block text-[#002040]">Loud DJ / Amplified PA System</strong>
                  <span className="text-slate-500">
                    Helps NOC separate loud sound systems from marching bands &amp; choirs.
                  </span>
                </span>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-xs transition ${
                  hasGenerator
                    ? "border-[#0060f0]/50 bg-[#0060f0]/[0.04]"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <input
                  type="checkbox"
                  checked={hasGenerator}
                  onChange={(e) => setHasGenerator(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#0060f0]"
                />
                <span>
                  <strong className="block text-[#002040]">Onboard Gas / Inverter Generator</strong>
                  <span className="text-slate-500">
                    Triggers SAFD 2nd fire-extinguisher &amp; exhaust safety attestation below.
                  </span>
                </span>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-xs transition ${
                  hasNightLighting
                    ? "border-[#0060f0]/50 bg-[#0060f0]/[0.04]"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <input
                  type="checkbox"
                  checked={hasNightLighting}
                  onChange={(e) => setHasNightLighting(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#0060f0]"
                />
                <span>
                  <strong className="block text-[#002040]">
                    Illuminated Night Lighting (9:00 PM Parade)
                  </strong>
                  <span className="text-slate-500">
                    Confirms float/walkers will carry visible LED or reflective night lighting.
                  </span>
                </span>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-xs transition ${
                  hasMinors
                    ? "border-amber-400 bg-amber-50/70"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <input
                  type="checkbox"
                  checked={hasMinors}
                  onChange={(e) => setHasMinors(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded accent-amber-600"
                />
                <span>
                  <strong className="block text-[#002040]">
                    Minors (Under 18) Riding or Marching
                  </strong>
                  <span className="text-slate-500">
                    Texas law requires individual parent/guardian minor waivers &amp; supervision.
                  </span>
                </span>
              </label>
            </div>

            {hasMinors && (
              <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
                <input
                  type="checkbox"
                  checked={minorsSupervisionAck}
                  onChange={(e) => setMinorsSupervisionAck(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded accent-amber-600"
                />
                <span>
                  <strong className="text-[#002040]">
                    Minor Safety &amp; Parent Waiver Confirmation{" "}
                    <span className="text-[#f01030]">*</span>
                  </strong>{" "}
                  — I confirm adult chaperones will supervise all minors on/around our entry and
                  that individual parent/guardian waivers will be collected separately prior to
                  staging (required under Texas law, <em>Munoz v. II Jaz Inc.</em>).
                </span>
              </label>
            )}
          </div>

          <label className="block text-xs font-semibold text-[#002040]">
            Float / Entry Description &amp; Staging Notes{" "}
            <span className="font-normal text-slate-400">(Optional)</span>
            <span className="mt-1 block font-normal text-slate-500">
              Help Parade Operations know what to expect — describe your float theme, setup, props,
              performers, or walking group. Please also note any special staging or accessibility
              needs (such as wheelchair lift access or extra turn radius).
            </span>
            <textarea
              rows={3}
              value={entryNotes}
              onChange={(e) => setEntryNotes(e.target.value)}
              placeholder="e.g., 30ft flatbed float with rainbow LED arches, DJ booth, and 20 walkers in matching shirts. Special needs: wheelchair ramp access and wide turn clearance for tow trailer."
              className={INPUT_CLASS}
            />
          </label>
        </div>
      </section>

      {/* ================= SECTION 2: TWO-CONTACT SPLIT & TWILIO 10DLC SMS ================= */}
      <section
        id="sec-2"
        className="scroll-mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/80 px-6 py-4">
          <div className="flex items-center gap-3.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#6000f0] text-sm font-extrabold text-white shadow-xs">
              2
            </span>
            <div>
              <h2 className="text-base font-bold text-[#002040]">
                Contacts &amp; Parade-Night Alerts
              </h2>
              <p className="text-xs text-slate-500">
                Separates your official org contact from the non-driving helper on the float.
              </p>
            </div>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-[11px] font-bold ${
              section2Ready
                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                : "bg-slate-200/70 text-slate-600"
            }`}
          >
            {section2Ready ? "✓ Ready" : "Step 2 of 4"}
          </span>
        </div>

        <div className="space-y-5 p-6">
          {/* Primary Contact */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Primary Organization Contact (Official Receipts &amp; Waivers)
              </p>
              <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-[#f01030]">
                Required
              </span>
            </div>
            <div className="mt-3 grid gap-4 sm:grid-cols-3">
              <label className="block text-xs font-semibold text-[#002040]">
                Full Name <span className="text-[#f01030]">*</span>
                <input
                  type="text"
                  value={primaryName}
                  onChange={(e) => setPrimaryName(e.target.value)}
                  placeholder="Maria Gonzalez"
                  className={INPUT_CLASS}
                />
              </label>

              <label className="block text-xs font-semibold text-[#002040]">
                Email Address <span className="text-[#f01030]">*</span>
                <input
                  type="email"
                  value={primaryEmail}
                  onChange={(e) => setPrimaryEmail(e.target.value)}
                  placeholder="events@org.org"
                  className={INPUT_CLASS}
                />
              </label>

              <label className="block text-xs font-semibold text-[#002040]">
                Phone Number <span className="text-[#f01030]">*</span>
                <input
                  type="tel"
                  value={primaryPhone}
                  onChange={(e) => setPrimaryPhone(formatUsPhone(e.target.value))}
                  placeholder="(210) 555-0142"
                  className={INPUT_CLASS}
                />
              </label>
            </div>
          </div>

          {/* Day-Of Float Comms Lead */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Day-Of Float Comms Lead (Non-Driving Helper on the Float)
                </p>
                <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-[#f01030]">
                  Required
                </span>
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#0060f0]">
                <input
                  type="checkbox"
                  checked={sameAsPrimary}
                  onChange={(e) => setSameAsPrimary(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#0060f0]"
                />
                Same person as Primary Contact
              </label>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              This person can be updated anytime before parade night inside your Parade Pass link
              without emailing organizers.
            </p>

            {!sameAsPrimary && (
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-[#002040]">
                  Day-Of Helper Name <span className="text-[#f01030]">*</span>
                  <input
                    type="text"
                    value={commsName}
                    onChange={(e) => setCommsName(e.target.value)}
                    placeholder="Jordan Reyes"
                    className={INPUT_CLASS}
                  />
                </label>

                <label className="block text-xs font-semibold text-[#002040]">
                  Day-Of Helper Cell Phone <span className="text-[#f01030]">*</span>
                  <input
                    type="tel"
                    value={commsPhone}
                    onChange={(e) => setCommsPhone(formatUsPhone(e.target.value))}
                    placeholder="(210) 555-0199"
                    className={INPUT_CLASS}
                  />
                </label>
              </div>
            )}
          </div>

          {/* Twilio A2P 10DLC Optional SMS Opt-In */}
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-700 transition hover:border-[#0060f0]/40">
            <input
              type="checkbox"
              checked={smsConsent}
              onChange={(e) => setSmsConsent(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 rounded accent-[#0060f0]"
            />
            <span>
              <span className="flex flex-wrap items-center gap-2">
                <strong className="text-[#002040]">
                  Opt in to Parade-Day Operational SMS Alerts (Twilio 10DLC Compliant)
                </strong>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                  Optional
                </span>
              </span>
              <span className="mt-1 block leading-relaxed text-slate-500">
                By checking this box, I agree to receive non-marketing parade staging, pacing, and
                safety SMS alerts from ParadeOne on behalf of San Antonio Pride. Msg frequency
                varies (event week &amp; parade night). Msg &amp; data rates may apply. Reply{" "}
                <strong>STOP</strong> to cancel, <strong>HELP</strong> for help. Consent is not
                required to register. See{" "}
                <Link href="/sms-terms" className="font-semibold text-[#0060f0] hover:underline">
                  SMS Terms
                </Link>{" "}
                &amp;{" "}
                <Link href="/privacy" className="font-semibold text-[#0060f0] hover:underline">
                  Privacy Policy
                </Link>
                .
              </span>
            </span>
          </label>
        </div>
      </section>

      {/* ================= SECTION 3: CITY OF SAN ANTONIO & SAFD SAFETY ================= */}
      <section
        id="sec-3"
        className="scroll-mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/80 px-6 py-4">
          <div className="flex items-center gap-3.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#009040] text-sm font-extrabold text-white shadow-xs">
              3
            </span>
            <div>
              <h2 className="text-base font-bold text-[#002040]">
                City of San Antonio &amp; SAFD Safety Rules
              </h2>
              <p className="text-xs text-slate-500">
                All attestations shown below are required by City of San Antonio ordinance, SAFD
                Fire Code, or Texas law.
              </p>
            </div>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-[11px] font-bold ${
              section3Ready
                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                : "bg-slate-200/70 text-slate-600"
            }`}
          >
            {section3Ready ? "✓ Ready" : "Step 3 of 4"}
          </span>
        </div>

        <div className="space-y-3.5 p-6 text-xs text-slate-700">
          <label
            className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
              noThrowingAck
                ? "border-emerald-300 bg-emerald-50/50"
                : "border-slate-200 bg-white hover:border-slate-300"
            }`}
          >
            <input
              type="checkbox"
              checked={noThrowingAck}
              onChange={(e) => setNoThrowingAck(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 rounded accent-[#009040]"
            />
            <span>
              <strong className="text-[#002040]">
                City of San Antonio Ch. 19 — No Throwing Objects{" "}
                <span className="text-[#f01030]">*</span>
              </strong>
              <span className="mt-0.5 block leading-relaxed text-slate-600">
                I acknowledge that throwing candy, beads, flyers, or objects from any float or
                vehicle into the crowd is strictly prohibited along the parade route. Hand-to-hand
                distribution by walkers at the curb only.
              </span>
            </span>
          </label>

          {isMotorized && (
            <>
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                  safdExtinguisherAck
                    ? "border-emerald-300 bg-emerald-50/50"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <input
                  type="checkbox"
                  checked={safdExtinguisherAck}
                  onChange={(e) => setSafdExtinguisherAck(e.target.checked)}
                  className="mt-0.5 h-5 w-5 shrink-0 rounded accent-[#009040]"
                />
                <span>
                  <strong className="text-[#002040]">
                    SAFD Fire Code — 2A:10B:C Extinguisher &amp; Flame Retardancy{" "}
                    <span className="text-[#f01030]">*</span>
                  </strong>
                  <span className="mt-0.5 block leading-relaxed text-slate-600">
                    I attest that our motorized entry will carry an inspected, accessible{" "}
                    <strong>2A:10B:C (minimum 5 lb) ABC fire extinguisher</strong>, that decorative
                    materials are flame-retardant, and that no open flames, pyrotechnics, or smoking
                    are permitted on the float.
                  </span>
                </span>
              </label>

              {hasGenerator && (
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                    safdGeneratorAck
                      ? "border-emerald-300 bg-emerald-50/50"
                      : "border-amber-300 bg-amber-50/60"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={safdGeneratorAck}
                    onChange={(e) => setSafdGeneratorAck(e.target.checked)}
                    className="mt-0.5 h-5 w-5 shrink-0 rounded accent-[#009040]"
                  />
                  <span>
                    <strong className="text-[#002040]">
                      SAFD Generator Safety — 2nd Extinguisher &amp; Exhaust Clearance{" "}
                      <span className="text-[#f01030]">*</span>
                    </strong>
                    <span className="mt-0.5 block leading-relaxed text-slate-600">
                      I attest that our onboard generator will have a{" "}
                      <strong>dedicated 2nd 2A:10B:C extinguisher</strong>, unobstructed exhaust
                      vented away from riders, and will not be refueled while hot or in staging.
                    </span>
                  </span>
                </label>
              )}

              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                  txAutoInsuranceAck
                    ? "border-emerald-300 bg-emerald-50/50"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <input
                  type="checkbox"
                  checked={txAutoInsuranceAck}
                  onChange={(e) => setTxAutoInsuranceAck(e.target.checked)}
                  className="mt-0.5 h-5 w-5 shrink-0 rounded accent-[#009040]"
                />
                <span>
                  <strong className="text-[#002040]">
                    Texas Ch. 601 Auto Liability Insurance &amp; Licensed Driver{" "}
                    <span className="text-[#f01030]">*</span>
                  </strong>
                  <span className="mt-0.5 block leading-relaxed text-slate-600">
                    I attest that the vehicle driver holds a valid driver&apos;s license and that
                    active Texas commercial/auto liability insurance covers parade operation.
                  </span>
                </span>
              </label>
            </>
          )}
        </div>
      </section>

      {/* ================= SECTION 4: TEXAS FAIR NOTICE WAIVER & E-SIGNATURE ================= */}
      <section
        id="sec-4"
        className="scroll-mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/80 px-6 py-4">
          <div className="flex items-center gap-3.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#f01030] text-sm font-extrabold text-white shadow-xs">
              4
            </span>
            <div>
              <h2 className="text-base font-bold text-[#002040]">
                Liability Waiver &amp; Electronic Signature
              </h2>
              <p className="text-xs text-slate-500">
                Standalone Texas Fair Notice release &amp; Texas UETA Ch. 322 e-signature.
              </p>
            </div>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-[11px] font-bold ${
              section4Ready
                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                : "bg-slate-200/70 text-slate-600"
            }`}
          >
            {section4Ready ? "✓ Ready" : "Step 4 of 4"}
          </span>
        </div>

        <div className="space-y-5 p-6">
          {/* Plain-English Quick Summary */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-5 text-[13px] leading-relaxed text-slate-700">
            <p className="font-bold text-[#002040]">
              Plain-English Summary (full Texas Fair Notice legal text below):
            </p>
            <ul className="mt-3 list-disc space-y-2.5 pl-5">
              <li>
                <strong className="text-[#002040]">Release &amp; Indemnification:</strong>{" "}
                Releases Pride San Antonio, City of San Antonio, and ParadeOne LLC from
                ordinary-negligence claims arising from your entry&apos;s participation.
              </li>
              <li>
                <strong className="text-[#002040]">Authority &amp; Minors:</strong>{" "}
                You confirm you are authorized to sign for your organization (parents or legal
                guardians of minors must sign individual minor waivers separately).
              </li>
              <li>
                <strong className="text-[#002040]">Texas UETA E-Sign:</strong>{" "}
                Your drawn signature and timestamp are embedded directly into a downloadable PDF
                receipt.
              </li>
            </ul>
          </div>

          {/* Conspicuous Texas Fair Notice Box */}
          <div className="max-h-60 overflow-y-auto rounded-xl border-2 border-amber-400 bg-amber-50/70 p-4 text-[#002040]">
            <pre className="whitespace-pre-wrap font-sans text-xs font-semibold leading-relaxed">
              {PRIDE_WAIVER_TEXT}
            </pre>
          </div>

          <label className="flex cursor-pointer items-start gap-3 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={uetaConsent}
              onChange={(e) => setUetaConsent(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 rounded accent-[#0060f0]"
            />
            <span>
              <strong className="text-[#002040]">
                Electronic Signature Consent (Texas UETA Ch. 322){" "}
                <span className="text-[#f01030]">*</span>
              </strong>
              <span className="mt-0.5 block text-slate-600">
                I agree to sign this waiver electronically and confirm that my electronic signature
                has the same legal effect as a handwritten ink signature.
              </span>
            </span>
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-[#002040]">
              Authorized Signer Full Legal Name <span className="text-[#f01030]">*</span>
              <input
                type="text"
                value={signerName}
                onChange={(e) => setSignerName(e.target.value)}
                placeholder="Type full legal name"
                className={INPUT_CLASS}
              />
            </label>

            <div className="sm:col-span-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#002040]">
                  Draw Signature Below <span className="text-[#f01030]">*</span>
                </span>
                <button
                  type="button"
                  onClick={handleClearSignature}
                  className="text-xs font-bold text-[#0060f0] hover:underline"
                >
                  Clear Signature
                </button>
              </div>
              <div className="relative mt-1.5 overflow-hidden rounded-xl border-2 border-slate-300 bg-white shadow-inner">
                <SignatureCanvas
                  ref={signatureRef}
                  penColor="#002040"
                  onEnd={() => setHasSignatureStroke(true)}
                  canvasProps={{ className: "h-44 w-full cursor-crosshair touch-none sm:h-40" }}
                />
                {!hasSignatureStroke && (
                  <div className="pointer-events-none absolute inset-x-6 bottom-6 border-b border-dashed border-slate-300 pb-1 text-center text-[11px] font-medium text-slate-400">
                    Sign here with mouse, trackpad, or finger
                  </div>
                )}
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                {hasSignatureStroke ? (
                  <span className="font-semibold text-emerald-700">
                    ✓ Signature captured — will be embedded directly into your downloadable Waiver
                    PDF.
                  </span>
                ) : (
                  "Draw your signature inside the white pad above."
                )}
              </p>
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-3 border-t border-slate-100 pt-4 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={acceptPlatformTerms}
              onChange={(e) => setAcceptPlatformTerms(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 rounded accent-[#0060f0]"
            />
            <span>
              I accept the ParadeOne{" "}
              <Link href="/terms" className="font-semibold text-[#0060f0] hover:underline">
                Platform Terms of Service
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="font-semibold text-[#0060f0] hover:underline">
                Privacy Policy
              </Link>{" "}
              <span className="text-[#f01030]">*</span>
            </span>
          </label>
        </div>
      </section>

      {/* Primary Submit Bar */}
      <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:px-6">
        <p className="text-xs text-slate-500">
          Sandbox Demo: Clicking submit generates a real signed Waiver PDF locally — no live records
          or emails are created.
        </p>
        <button
          type="submit"
          className="w-full shrink-0 rounded-xl bg-[#009040] px-7 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#007a36] sm:w-auto"
        >
          Complete Demo Registration →
        </button>
      </div>
    </form>
  );
}
