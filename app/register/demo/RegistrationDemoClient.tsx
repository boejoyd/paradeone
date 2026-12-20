"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import SignatureCanvas from "react-signature-canvas";
import { VEHICLE_TYPE_OPTIONS, formatVehicleType } from "@/lib/entries/vehicleTypes";
import { PRIDE_WAIVER_TEXT, downloadDemoWaiverPdf, type DemoWaiverPdfPayload } from "./prideWaiverPdf";

const ENTRY_CATEGORIES = [
  { value: "float", label: "Illuminated Float / Trailer" },
  { value: "walking_group", label: "Walking Contingent / Community Group" },
  { value: "marching_band", label: "Marching Band / Drumline" },
  { value: "vehicle", label: "Decorated Vehicle / Car or Motorcycle Club" },
  { value: "civic_emergency", label: "Civic / Emergency Vehicle (e.g. Fire Truck)" },
  { value: "other", label: "Other Entry" },
] as const;

const NON_MOTORIZED_VEHICLES = new Set(["walking_group", "bicycle"]);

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

const ALLOWED_COI_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
]);
const MAX_COI_BYTES = 10 * 1024 * 1024; // 10 MB

function isValidEmail(raw: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.trim());
}

export default function RegistrationDemoClient() {
  const signatureRef = useRef<SignatureCanvas | null>(null);

  // Section 1: Entry & Operations Specs
  const [entryName, setEntryName] = useState("");
  const [entryCategory, setEntryCategory] = useState("float");
  const [vehicleType, setVehicleType] = useState("");
  const [lengthFeet, setLengthFeet] = useState("40");
  const [heightFeet, setHeightFeet] = useState("12.5");
  const [widthFeet, setWidthFeet] = useState("8.5");
  const [participantCount, setParticipantCount] = useState("25");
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
  const [sameAsPrimary, setSameAsPrimary] = useState(true);
  const [commsName, setCommsName] = useState("");
  const [commsPhone, setCommsPhone] = useState("");
  const [smsConsent, setSmsConsent] = useState(false);

  // Section 3: City of San Antonio & SAFD Attestations
  const [noThrowingAck, setNoThrowingAck] = useState(false);
  const [safdExtinguisherAck, setSafdExtinguisherAck] = useState(false);
  const [safdGeneratorAck, setSafdGeneratorAck] = useState(false);
  const [txAutoInsuranceAck, setTxAutoInsuranceAck] = useState(false);
  const [coiFileName, setCoiFileName] = useState("");
  const [coiError, setCoiError] = useState("");

  // Section 4: Standalone Texas Fair Notice Waiver & E-Sign
  const [uetaConsent, setUetaConsent] = useState(false);
  const [signerName, setSignerName] = useState("");
  const [hasSignatureStroke, setHasSignatureStroke] = useState(false);
  const [acceptPlatformTerms, setAcceptPlatformTerms] = useState(false);

  // Form errors & submitted state
  const [errors, setErrors] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState<DemoWaiverPdfPayload | null>(null);

  // Post-Registration Readiness Checklist interactive demo state (Day-Of Phone swap + 10DLC reset!)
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

  function handleCoiFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setCoiError("");
    if (!file) {
      setCoiFileName("");
      return;
    }
    if (!ALLOWED_COI_TYPES.has(file.type)) {
      setCoiFileName("");
      setCoiError("Unsupported file type. Please upload a PDF, PNG, JPEG, or WebP file.");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_COI_BYTES) {
      setCoiFileName("");
      setCoiError("File exceeds the 10 MB limit. Please upload a smaller PDF or image.");
      e.target.value = "";
      return;
    }
    setCoiFileName(file.name);
  }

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
    setHasMinors(true);
    setMinorsSupervisionAck(true);
    setEntryNotes("Neon LED arch float with 20 walking dancers behind flatbed.");
    setPrimaryName("Jordan Morales");
    setPrimaryEmail("jordan@pridecentersa.example");
    setPrimaryPhone("(210) 555-0142");
    setSameAsPrimary(false);
    setCommsName("Alex Rivera (Front Passenger Spotter)");
    setCommsPhone("(210) 555-0199");
    setSmsConsent(true);
    setNoThrowingAck(true);
    setSafdExtinguisherAck(true);
    setSafdGeneratorAck(true);
    setTxAutoInsuranceAck(true);
    setCoiFileName("PrideCenterSA_COI_2027_1M_CitySA.pdf");
    setUetaConsent(true);
    setSignerName("Jordan Morales");
    setAcceptPlatformTerms(true);
    setErrors([]);
  }

  function handleClearSignature() {
    signatureRef.current?.clear();
    setHasSignatureStroke(false);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs: string[] = [];

    if (!entryName.trim()) errs.push("Organization / Entry Name is required.");
    if (!vehicleType) errs.push("Primary Vehicle / Movement Type is required (used for lineup spacing & Neighbor Card).");

    const lenNum = Number.parseFloat(lengthFeet);
    if (!Number.isFinite(lenNum) || lenNum <= 0 || lenNum > 120) {
      errs.push("Estimated Length must be between 1 and 120 feet.");
    }
    if (!Number.isFinite(parsedHeight) || parsedHeight <= 0) {
      errs.push("Estimated Height (ft) is required.");
    } else if (parsedHeight > 14) {
      errs.push("Height exceeds the Texas Transportation Code § 621.207 14-foot legal maximum without a TxDMV oversize permit.");
    }
    const countNum = Number.parseInt(participantCount, 10);
    if (!Number.isFinite(countNum) || countNum < 1) {
      errs.push("Estimated participant / walker count must be at least 1.");
    }
    if (!hasNightLighting) {
      errs.push("Nighttime illumination confirmation is required for the 9:00 PM night parade.");
    }
    if (hasMinors && !minorsSupervisionAck) {
      errs.push("Please confirm the adult supervision & rider safety rules for minors under 18.");
    }

    if (!primaryName.trim()) errs.push("Primary Organization Contact name is required.");
    if (!isValidEmail(primaryEmail)) errs.push("Please enter a valid Primary Contact email address.");
    if (!isTenDigitPhone(primaryPhone)) errs.push("Please enter a valid 10-digit Primary Contact phone number.");

    if (!sameAsPrimary) {
      if (!commsName.trim()) errs.push("Day-Of Float Comms Lead name is required.");
      if (!isTenDigitPhone(commsPhone)) errs.push("Please enter a valid 10-digit Day-Of Float Comms Lead cell number.");
    }

    if (!noThrowingAck) {
      errs.push("City of San Antonio Chapter 19 no-throwing safety pledge is required.");
    }
    if (isMotorized) {
      if (!safdExtinguisherAck) {
        errs.push("SAFD Fire Code attestation (2-A:10-B:C extinguisher, flame-retardant decor, exhaust & wiring) is required for motorized entries.");
      }
      if (hasGenerator && !safdGeneratorAck) {
        errs.push("Additional SAFD generator safety attestation (2nd 2-A:10-B:C extinguisher & zero spare fuel cans) is required.");
      }
      if (!txAutoInsuranceAck) {
        errs.push("Licensed driver & Texas Ch. 601 auto/commercial liability insurance attestation is required for motorized entries.");
      }
    }

    if (!uetaConsent) errs.push("Please consent to sign the liability waiver electronically (Texas UETA).");
    if (!signerName.trim()) errs.push("Typed full legal name is required for the waiver signature.");
    if (!signatureRef.current || signatureRef.current.isEmpty()) {
      errs.push("Please draw your signature in the signature box before submitting.");
    }
    if (!acceptPlatformTerms) errs.push("Please accept ParadeOne platform Terms & Privacy Policy.");

    if (errs.length > 0) {
      setErrors(errs);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const sigDataUrl = signatureRef.current ? signatureRef.current.toDataURL("image/png") : "";
    const resolvedCommsName = sameAsPrimary ? primaryName.trim() : commsName.trim();
    const resolvedCommsPhone = sameAsPrimary ? primaryPhone : commsPhone;
    const refId = `PO-2027-DEMO-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

    const payload: DemoWaiverPdfPayload = {
      referenceId: refId,
      eventName: "Pride Bigger Than Texas Night Parade 2027",
      entryName: entryName.trim(),
      entryCategory: ENTRY_CATEGORIES.find((c) => c.value === entryCategory)?.label || entryCategory,
      vehicleLabel: formatVehicleType(vehicleType),
      lengthFeet,
      heightFeet,
      widthFeet,
      participantCount,
      hasGenerator,
      hasLoudMusic,
      hasMinors,
      primaryName: primaryName.trim(),
      primaryEmail: primaryEmail.trim(),
      primaryPhone,
      commsName: resolvedCommsName,
      commsPhone: resolvedCommsPhone,
      smsOptIn: smsConsent,
      signerName: signerName.trim(),
      signedAtIso: new Date().toISOString(),
      signatureDataUrl: sigDataUrl,
    };

    setErrors([]);
    setSubmitted(payload);
    setLiveCommsName(resolvedCommsName);
    setLiveCommsPhone(resolvedCommsPhone);
    setLiveSmsOptIn(smsConsent);
    setPhoneChangedNeedsConsent(false);
    setCommsSaveBanner("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleLivePhoneChange(nextVal: string) {
    const formatted = formatUsPhone(nextVal);
    setLiveCommsPhone(formatted);
    if (submitted && formatted !== submitted.commsPhone) {
      // Twilio A2P 10DLC compliance: swapping to a NEW phone number MUST reset sms_opt_in to false!
      setLiveSmsOptIn(false);
      setPhoneChangedNeedsConsent(true);
      setCommsSaveBanner("");
    }
  }

  function handleSaveLiveComms(e: React.FormEvent) {
    e.preventDefault();
    if (!submitted) return;
    if (!liveCommsName.trim() || !isTenDigitPhone(liveCommsPhone)) {
      setCommsSaveBanner("Please enter a valid helper name and 10-digit cell number.");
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
        ? `Saved! Simulated confirmation SMS sent to ${liveCommsPhone}: "ParadeOne [${submitted.referenceId}]: Linked as Float Comms Lead. Reply STOP to opt out."`
        : `Saved! Helper updated to ${liveCommsName.trim()} (${liveCommsPhone}) with SMS opted-out (in-app PWA alerts only).`
    );
  }

  // ================= POST-SUBMISSION CONFIRMATION & READINESS CHECKLIST PREVIEW =================
  if (submitted) {
    const nocPayloadPreview = {
      reference_id: submitted.referenceId,
      status: "submitted",
      fee_status: "unpaid",
      entry_name: submitted.entryName,
      entry_type: entryCategory,
      vehicle_type: vehicleType,
      estimated_length_feet: Number(submitted.lengthFeet),
      estimated_height_feet: Number(submitted.heightFeet),
      estimated_width_feet: Number(submitted.widthFeet) || null,
      estimated_participant_count: Number(submitted.participantCount),
      has_loud_music_dj: submitted.hasLoudMusic,
      has_generator: submitted.hasGenerator,
      has_night_lighting_confirmed: true,
      has_minors_under_18: submitted.hasMinors,
      height_clearance_warning: Number(submitted.heightFeet) > 13.5,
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
        coi_uploaded: coiFileName || null,
        texas_fair_notice_waiver_signed: true,
        waiver_signed_at: submitted.signedAtIso,
      },
    };

    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-emerald-600/60 bg-emerald-950/35 p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                Demo Submission Complete (No Database Write)
              </p>
              <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
                Registration Received — {submitted.referenceId}
              </h1>
              <p className="mt-2 text-sm text-slate-200">
                Thank you, <strong>{submitted.primaryName}</strong>! Your entry for{" "}
                <strong>{submitted.entryName}</strong> has been validated with all City of San Antonio,
                SAFD fire-safety, and Texas Fair Notice e-signature records.
              </p>
            </div>
            <button
              type="button"
              onClick={() => downloadDemoWaiverPdf(submitted)}
              className="rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 shadow hover:bg-emerald-400"
            >
              Download Signed Waiver PDF
            </button>
          </div>
        </div>

        {/* Simulated Instant Resend Confirmation Email */}
        <div className="rounded-2xl border border-slate-700 bg-slate-900 p-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-sky-300">
              Preview: Instant Resend Confirmation Email (Sent Automatically on Submit)
            </h2>
            <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
              To: {submitted.primaryEmail}
            </span>
          </div>
          <div className="mt-3 space-y-2 text-sm text-slate-300">
            <p>
              <strong>Subject:</strong> Pride San Antonio 2027 Registration Received ({submitted.referenceId}) + Signed Waiver PDF
            </p>
            <p>
              Hi {submitted.primaryName}, we received <strong>{submitted.entryName}</strong>. Your
              signed Texas Liability Waiver PDF is attached for your records (Texas UETA compliant).
              Use your private Parade Pass link below anytime to check readiness, upload insurance,
              or update your Day-Of Float Comms Lead before June:
            </p>
            <p className="rounded-lg bg-slate-950 px-3 py-2 font-mono text-xs text-sky-300">
              https://www.paradeone.com/participant/demo_pat_{submitted.referenceId.slice(-5).toLowerCase()}
            </p>
          </div>
        </div>

        {/* Interactive Post-Registration Self-Service Readiness Checklist (/participant/<token>) */}
        <div className="rounded-2xl border border-indigo-500/40 bg-slate-900 p-6">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-300">
            Preview: Post-Registration Self-Service Readiness Checklist (/participant/&lt;token&gt;)
          </p>
          <h2 className="mt-1 text-xl font-bold text-white">
            How Organizations Self-Manage Before Parade Week (Zero Emails to Joe)
          </h2>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-xl border border-emerald-700/50 bg-emerald-950/30 px-3.5 py-2.5 text-sm">
              <span>1. Registration &amp; Specs</span>
              <span className="font-bold text-emerald-300">Complete ✓</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-emerald-700/50 bg-emerald-950/30 px-3.5 py-2.5 text-sm">
              <span>2. Texas Pride Liability Waiver</span>
              <span className="font-bold text-emerald-300">Signed PDF ✓</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-amber-700/50 bg-amber-950/30 px-3.5 py-2.5 text-sm">
              <span>3. Entry Fee Status</span>
              <span className="font-bold text-amber-300">Unpaid (Organizer Updates)</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm">
              <span>4. COI / Auto Insurance</span>
              <span className={coiFileName ? "font-bold text-emerald-300" : "font-bold text-amber-300"}>
                {coiFileName ? "Attached ✓" : "Upload Optional / Pending"}
              </span>
            </div>
          </div>

          {/* Interactive Test of Two-Contact Split + Twilio 10DLC Reset */}
          <form onSubmit={handleSaveLiveComms} className="mt-5 rounded-xl border border-slate-700 bg-slate-950 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white">
                Try It: Swap Day-Of Float Comms Lead (Tests Twilio 10DLC Consent Reset!)
              </h3>
              <span className="text-[11px] text-slate-400">
                Primary Org Contact ({submitted.primaryEmail}) stays locked
              </span>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="block text-xs text-slate-300">
                Day-Of Helper Name
                <input
                  type="text"
                  value={liveCommsName}
                  onChange={(e) => setLiveCommsName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                />
              </label>
              <label className="block text-xs text-slate-300">
                Day-Of Helper Cell # (try editing this number!)
                <input
                  type="tel"
                  value={liveCommsPhone}
                  onChange={(e) => handleLivePhoneChange(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                />
              </label>
            </div>

            {phoneChangedNeedsConsent && (
              <div className="mt-3 rounded-lg border border-amber-500/50 bg-amber-950/40 px-3 py-2 text-xs text-amber-200">
                <strong>Twilio 10DLC Compliance Triggered:</strong> Because the phone number changed,
                SMS opt-in automatically reset to <code>unchecked</code> until this new helper consents below.
              </div>
            )}

            <label className="mt-3 flex items-start gap-2.5 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={liveSmsOptIn}
                onChange={(e) => setLiveSmsOptIn(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-600"
              />
              <span>
                Opt this Day-Of Float Comms Lead into ParadeOne operational SMS alerts (optional;
                msg &amp; data rates may apply; reply STOP to opt out).
              </span>
            </label>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                className="rounded-lg bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400"
              >
                Save Day-Of Comms Lead
              </button>
              {commsSaveBanner && <span className="text-xs text-emerald-300">{commsSaveBanner}</span>}
            </div>
          </form>
        </div>

        {/* Collapsible NOC Data Payload Preview */}
        <div className="rounded-2xl border border-slate-700 bg-slate-900 p-5">
          <button
            type="button"
            onClick={() => setShowJsonPayload((prev) => !prev)}
            className="flex w-full items-center justify-between text-left text-sm font-bold text-slate-200"
          >
            <span>Inspect NOC / Database Payload Generated by This Form</span>
            <span className="text-xs text-sky-400">{showJsonPayload ? "Hide JSON ▲" : "Show JSON ▼"}</span>
          </button>
          {showJsonPayload && (
            <pre className="mt-3 overflow-x-auto rounded-xl bg-slate-950 p-4 text-xs text-emerald-300">
              {JSON.stringify(nocPayloadPreview, null, 2)}
            </pre>
          )}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              setSubmitted(null);
              setHasSignatureStroke(false);
              setErrors([]);
            }}
            className="rounded-xl border border-slate-600 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            ← Back to Edit Registration Form
          </button>
        </div>
      </div>
    );
  }

  // ================= MAIN REGISTRATION FORM =================
  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {/* Intro & Quick-Fill Toolbar */}
      <div className="rounded-2xl border border-slate-700 bg-slate-900 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-xl">
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Pride Bigger Than Texas — 2027 Entry Registration
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              Takes under 3 minutes. Collects all City of San Antonio (Ch. 19), SAFD Fire Code,
              Texas height/insurance, and NOC staging details in one pass.
            </p>
          </div>
          <button
            type="button"
            onClick={autoFillSample}
            className="rounded-xl border border-sky-500/60 bg-sky-500/15 px-3.5 py-2 text-xs font-bold text-sky-200 hover:bg-sky-500/25"
          >
            ⚡ Auto-Fill Sample Float
          </button>
        </div>

        {/* Live Step Progress Bar & Interactive Jump Pills */}
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-slate-400">
            <span>Registration Readiness</span>
            <span className={completedSections === 4 ? "text-emerald-300" : "text-sky-300"}>
              {completedSections} of 4 sections ready ({progressPct}%)
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-semibold sm:grid-cols-4">
            {[
              { id: "#sec-1", label: "1. Entry & Specs", ready: section1Ready },
              { id: "#sec-2", label: "2. Contacts & SMS", ready: section2Ready },
              { id: "#sec-3", label: "3. City & SAFD Safety", ready: section3Ready },
              { id: "#sec-4", label: "4. Texas Waiver & Sign", ready: section4Ready },
            ].map((step) => (
              <a
                key={step.id}
                href={step.id}
                className={`flex items-center justify-between rounded-lg border px-3 py-2.5 transition ${
                  step.ready
                    ? "border-emerald-500/60 bg-emerald-950/30 text-emerald-200 hover:bg-emerald-950/50"
                    : "border-slate-700 bg-slate-950 text-slate-200 hover:border-sky-500/60 hover:text-white"
                }`}
              >
                <span>{step.label}</span>
                {step.ready && <span className="ml-1 text-emerald-400">✓</span>}
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Validation Summary Banner */}
      {errors.length > 0 && (
        <div
          role="alert"
          className="rounded-2xl border border-red-500/70 bg-red-950/50 p-5 text-sm text-red-100"
        >
          <p className="font-bold text-red-200">Please fix the following before submitting:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs sm:text-sm">
            {errors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* SECTION 1: ENTRY & VEHICLE SPECS */}
      <fieldset id="sec-1" className="scroll-mt-6 rounded-2xl border border-slate-700 bg-slate-900 p-5 sm:p-6">
        <legend className="px-2 text-xs font-bold uppercase tracking-widest text-sky-300">
          Section 1 of 4 • Entry, Vehicle &amp; Operations Specs
        </legend>

        <div className="mt-2 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-slate-200 sm:col-span-2">
            Organization / Entry Name <span className="text-red-400">*</span>
            <input
              type="text"
              required
              value={entryName}
              onChange={(e) => setEntryName(e.target.value)}
              placeholder="e.g. Pride Center San Antonio"
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </label>

          <label className="block text-sm font-medium text-slate-200">
            Entry Category <span className="text-red-400">*</span>
            <select
              value={entryCategory}
              onChange={(e) => setEntryCategory(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
            >
              {ENTRY_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-medium text-slate-200">
            Primary Vehicle / Movement Type <span className="text-red-400">*</span>
            <select
              required
              value={vehicleType}
              onChange={(e) => setVehicleType(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
            >
              <option value="">Select vehicle or movement type...</option>
              {VEHICLE_TYPE_OPTIONS.map((v) => (
                <option key={v.value} value={v.value}>
                  {v.label}
                </option>
              ))}
            </select>
            <span className="mt-1 block text-xs text-slate-400">
              Shown on neighboring floats&apos; Staging Cards so units line up visually with 0 volunteers.
            </span>
          </label>

          <div className="grid grid-cols-3 gap-3 sm:col-span-2">
            <label className="block text-sm font-medium text-slate-200">
              Length (ft) <span className="text-red-400">*</span>
              <input
                type="number"
                min="4"
                max="120"
                step="1"
                value={lengthFeet}
                onChange={(e) => setLengthFeet(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </label>
            <label className="block text-sm font-medium text-slate-200">
              Height (ft) <span className="text-red-400">*</span>
              <input
                type="number"
                min="4"
                max="20"
                step="0.5"
                value={heightFeet}
                onChange={(e) => setHeightFeet(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </label>
            <label className="block text-sm font-medium text-slate-200">
              Width (ft)
              <input
                type="number"
                min="2"
                max="16"
                step="0.5"
                value={widthFeet}
                onChange={(e) => setWidthFeet(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </label>
          </div>

          {heightCaution && (
            <div className="rounded-xl border border-amber-500/60 bg-amber-950/40 px-4 py-3 text-xs text-amber-100 sm:col-span-2">
              <strong>Texas Transportation Code § 621.207(b) Clearance Notice ({heightFeet} ft):</strong>{" "}
              Any entry above <strong>13 ft 6 in</strong> places an affirmative duty on the operator
              to clear all low Tobin Hill oak branches, traffic signals, and overhead lines along N. Main Ave.
            </div>
          )}

          {heightBlocked && (
            <div className="rounded-xl border border-red-500/70 bg-red-950/50 px-4 py-3 text-xs text-red-100 sm:col-span-2">
              <strong>Exceeds Legal 14-Foot Maximum (Tx. Transp. Code § 621.207(a)):</strong>{" "}
              Entries over 14 feet cannot operate on public streets without a TxDMV oversize permit.
              Please lower your float design to 14 ft or less.
            </div>
          )}

          <label className="block text-sm font-medium text-slate-200">
            Estimated Participants / Walkers <span className="text-red-400">*</span>
            <input
              type="number"
              min="1"
              max="500"
              value={participantCount}
              onChange={(e) => setParticipantCount(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
            />
          </label>

          <label className="block text-sm font-medium text-slate-200">
            Short Operational / Visual Description
            <input
              type="text"
              value={entryNotes}
              onChange={(e) => setEntryNotes(e.target.value)}
              placeholder="e.g. Rainbow LED arch + 20 dancers"
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </label>
        </div>

        {/* Operational & Night Parade Flags */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-700 bg-slate-950 p-3 text-xs text-slate-200 hover:border-slate-500">
            <input
              type="checkbox"
              checked={hasLoudMusic}
              onChange={(e) => setHasLoudMusic(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded"
            />
            <span>
              <strong className="block text-sm text-white">Loud Music / Amplified DJ</strong>
              Helps organizers avoid placing two bass-heavy floats back-to-back.
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-700 bg-slate-950 p-3 text-xs text-slate-200 hover:border-slate-500">
            <input
              type="checkbox"
              checked={hasGenerator}
              onChange={(e) => setHasGenerator(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded"
            />
            <span>
              <strong className="block text-sm text-white">Gasoline Generator On Float</strong>
              Triggers SAFD Fire Code 2nd fire extinguisher &amp; fuel rules below.
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-700 bg-slate-950 p-3 text-xs text-slate-200 hover:border-slate-500">
            <input
              type="checkbox"
              checked={hasNightLighting}
              onChange={(e) => setHasNightLighting(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded"
            />
            <span>
              <strong className="block text-sm text-white">
                Nighttime Illumination Confirmed <span className="text-red-400">*</span>
              </strong>
              Required by Pride San Antonio for the 9:00 PM night parade.
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-700 bg-slate-950 p-3 text-xs text-slate-200 hover:border-slate-500">
            <input
              type="checkbox"
              checked={hasMinors}
              onChange={(e) => setHasMinors(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded"
            />
            <span>
              <strong className="block text-sm text-white">Minors (Under 18) Participating</strong>
              Flags youth contingents for adult supervision &amp; Texas rider safety rules.
            </span>
          </label>
        </div>

        {hasMinors && (
          <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-xl border border-purple-500/50 bg-purple-950/30 p-3.5 text-xs text-purple-100">
            <input
              type="checkbox"
              checked={minorsSupervisionAck}
              onChange={(e) => setMinorsSupervisionAck(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded"
            />
            <span>
              <strong>Youth Safety &amp; Supervision Acknowledgment (Texas Law Note):</strong> Under
              Texas law (<em>Munoz v. II Jaz Inc.</em>), parental pre-injury waivers cannot waive a
              minor&apos;s own claim. We confirm dedicated adult chaperones will supervise all minors
              and no minor will sit on open trailer edges or board/exit moving floats.
            </span>
          </label>
        )}
      </fieldset>

      {/* SECTION 2: TWO-CONTACT SPLIT & TWILIO 10DLC SMS CONSENT */}
      <fieldset id="sec-2" className="scroll-mt-6 rounded-2xl border border-slate-700 bg-slate-900 p-5 sm:p-6">
        <legend className="px-2 text-xs font-bold uppercase tracking-widest text-sky-300">
          Section 2 of 4 • Contacts &amp; Parade-Night Alerts
        </legend>

        <p className="mt-1 text-xs text-slate-400">
          <strong>Primary Org Contact</strong> receives official receipts, waivers, and billing notices.{" "}
          <strong>Day-Of Float Comms Lead</strong> is the non-driving helper physically on the float
          who receives live staging &amp; pacing alerts on parade night.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <label className="block text-sm font-medium text-slate-200">
            Primary Contact Name <span className="text-red-400">*</span>
            <input
              type="text"
              required
              value={primaryName}
              onChange={(e) => setPrimaryName(e.target.value)}
              placeholder="Full name"
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
            />
          </label>

          <label className="block text-sm font-medium text-slate-200">
            Primary Email <span className="text-red-400">*</span>
            <input
              type="email"
              required
              value={primaryEmail}
              onChange={(e) => setPrimaryEmail(e.target.value)}
              placeholder="name@org.org"
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
            />
          </label>

          <label className="block text-sm font-medium text-slate-200">
            Primary Phone <span className="text-red-400">*</span>
            <input
              type="tel"
              required
              value={primaryPhone}
              onChange={(e) => setPrimaryPhone(formatUsPhone(e.target.value))}
              placeholder="(210) 555-0142"
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
            />
          </label>
        </div>

        <div className="mt-4 rounded-xl border border-slate-700 bg-slate-950 p-4">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-white">
            <input
              type="checkbox"
              checked={sameAsPrimary}
              onChange={(e) => setSameAsPrimary(e.target.checked)}
              className="h-4 w-4 rounded"
            />
            <span>
              Day-Of Float Comms Lead is the same person for now (can be updated anytime before June
              in our Parade Pass)
            </span>
          </label>

          {!sameAsPrimary && (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-medium text-slate-300">
                Day-Of Float Comms Lead Name (Non-Driving Helper) <span className="text-red-400">*</span>
                <input
                  type="text"
                  value={commsName}
                  onChange={(e) => setCommsName(e.target.value)}
                  placeholder="Passenger or lead walker"
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                />
              </label>
              <label className="block text-xs font-medium text-slate-300">
                Day-Of Float Comms Lead Cell # <span className="text-red-400">*</span>
                <input
                  type="tel"
                  value={commsPhone}
                  onChange={(e) => setCommsPhone(formatUsPhone(e.target.value))}
                  placeholder="(210) 555-0199"
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                />
              </label>
            </div>
          )}
        </div>

        {/* Twilio A2P 10DLC Compliant Optional SMS Opt-In */}
        <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-slate-700 bg-slate-950 p-3.5 text-xs text-slate-300">
          <input
            type="checkbox"
            checked={smsConsent}
            onChange={(e) => setSmsConsent(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded"
          />
          <span>
            <strong className="text-white">Optional: Receive ParadeOne SMS Operational Alerts</strong>{" "}
            — By checking this box, you agree to receive parade-day staging, check-in, and emergency
            hold text messages from <strong>ParadeOne</strong>. Message frequency varies. Message and
            data rates may apply. Reply <strong>STOP</strong> to opt out or <strong>HELP</strong> for
            help. View our{" "}
            <Link href="/privacy" target="_blank" className="text-sky-400 underline">
              Privacy Policy
            </Link>{" "}
            and{" "}
            <Link href="/sms-terms" target="_blank" className="text-sky-400 underline">
              SMS Terms
            </Link>
            .
          </span>
        </label>
      </fieldset>

      {/* SECTION 3: CITY OF SAN ANTONIO & SAFD SAFETY ATTESTATIONS */}
      <fieldset id="sec-3" className="scroll-mt-6 rounded-2xl border border-slate-700 bg-slate-900 p-5 sm:p-6">
        <legend className="px-2 text-xs font-bold uppercase tracking-widest text-sky-300">
          Section 3 of 4 • City of San Antonio &amp; SAFD Safety Rules
        </legend>

        <div className="mt-2 space-y-3 text-xs text-slate-200">
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-700 bg-slate-950 p-3.5">
            <input
              type="checkbox"
              checked={noThrowingAck}
              onChange={(e) => setNoThrowingAck(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded"
            />
            <span>
              <strong className="text-sm text-white">
                City of San Antonio Parade Rules (Chapter 19, Art. XVII) <span className="text-red-400">*</span>
              </strong>
              <br />
              We agree that NO candy, beads, or giveaways may be thrown from any moving float or
              vehicle (hand-to-hand distribution by sidewalk walkers only), and acknowledge SAPD has
              authority to remove non-compliant units from the route immediately.
            </span>
          </label>

          {isMotorized && (
            <>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-amber-600/50 bg-amber-950/25 p-3.5">
                <input
                  type="checkbox"
                  checked={safdExtinguisherAck}
                  onChange={(e) => setSafdExtinguisherAck(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded"
                />
                <span>
                  <strong className="text-sm text-amber-100">
                    SAFD Fire Code Compliance (Motorized / Towed Entries) <span className="text-red-400">*</span>
                  </strong>
                  <br />
                  We confirm this unit will carry at least <strong>one (1) 2-A:10-B:C dry-chemical fire extinguisher</strong>{" "}
                  (current annual tag or new purchase receipt, accessible to driver), use only
                  noncombustible/UL flame-retardant decor, route exhaust past the float perimeter,
                  and secure all night-lighting cords safely.
                </span>
              </label>

              {hasGenerator && (
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-amber-500/70 bg-amber-950/40 p-3.5">
                  <input
                    type="checkbox"
                    checked={safdGeneratorAck}
                    onChange={(e) => setSafdGeneratorAck(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded"
                  />
                  <span>
                    <strong className="text-sm text-amber-100">
                      SAFD Generator Safety Attestation <span className="text-red-400">*</span>
                    </strong>
                    <br />
                    We confirm an <strong>additional 2-A:10-B:C fire extinguisher</strong> dedicated
                    to the generator, rigid ventilated mounting away from riders/decor, and{" "}
                    <strong>ZERO spare/reserve gasoline cans</strong> carried on the float or tow vehicle.
                  </span>
                </label>
              )}

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-700 bg-slate-950 p-3.5">
                <input
                  type="checkbox"
                  checked={txAutoInsuranceAck}
                  onChange={(e) => setTxAutoInsuranceAck(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded"
                />
                <span>
                  <strong className="text-sm text-white">
                    Licensed Driver &amp; Texas Ch. 601 Liability Insurance <span className="text-red-400">*</span>
                  </strong>
                  <br />
                  We confirm the vehicle operator holds a valid driver&apos;s license and active
                  auto/commercial liability insurance covering parade operation (note: personal auto
                  policies often exclude modified floats).
                </span>
              </label>

              <div className="rounded-xl border border-slate-700 bg-slate-950 p-3.5">
                <label className="block text-sm font-semibold text-white">
                  Optional: Certificate of Insurance (COI) Upload
                  <span className="ml-2 text-xs font-normal text-slate-400">
                    (Or upload later in your Parade Pass Readiness Checklist)
                  </span>
                  <input
                    type="file"
                    accept="application/pdf,image/png,image/jpeg,image/webp"
                    onChange={handleCoiFileChange}
                    className="mt-2 block w-full text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-800 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-slate-700"
                  />
                </label>
                {coiError && (
                  <p className="mt-1.5 text-xs font-semibold text-red-300">{coiError}</p>
                )}
                {coiFileName && (
                  <p className="mt-1.5 text-xs text-emerald-300">Selected (demo only): {coiFileName}</p>
                )}
              </div>
            </>
          )}
        </div>
      </fieldset>

      {/* SECTION 4: STANDALONE TEXAS FAIR NOTICE WAIVER & E-SIGNATURE */}
      <fieldset id="sec-4" className="scroll-mt-6 rounded-2xl border border-slate-700 bg-slate-900 p-5 sm:p-6">
        <legend className="px-2 text-xs font-bold uppercase tracking-widest text-sky-300">
          Section 4 of 4 • Liability Waiver &amp; Electronic Signature
        </legend>

        {/* Plain-English Quick Summary */}
        <div className="mt-2 rounded-xl border border-slate-700 bg-slate-950/70 p-3.5 text-xs text-slate-300">
          <p className="font-semibold text-white">Plain-English Summary (full legal text below):</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4">
            <li>
              <strong>Release &amp; Indemnification:</strong> Releases Pride San Antonio, City of San Antonio,
              and ParadeOne LLC from ordinary-negligence claims arising from your entry&apos;s participation.
            </li>
            <li>
              <strong>Minors &amp; Authority:</strong> You confirm you are authorized to sign for your
              organization (note: parents/guardians of minors must sign individual minor waivers separately).
            </li>
            <li>
              <strong>Texas UETA E-Sign:</strong> Your drawn signature and timestamp are embedded into a
              downloadable PDF receipt.
            </li>
          </ul>
        </div>

        {/* Conspicuous Texas Fair Notice Box */}
        <div className="mt-3 max-h-60 overflow-y-auto rounded-xl border-2 border-amber-400/70 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-amber-50">
          <pre className="whitespace-pre-wrap font-sans text-xs font-semibold leading-relaxed">
            {PRIDE_WAIVER_TEXT}
          </pre>
        </div>

        <label className="mt-4 flex cursor-pointer items-start gap-3 text-xs text-slate-200">
          <input
            type="checkbox"
            checked={uetaConsent}
            onChange={(e) => setUetaConsent(e.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 rounded"
          />
          <span>
            <strong className="text-white">
              Electronic Signature Consent (Texas UETA Ch. 322) <span className="text-red-400">*</span>
            </strong>{" "}
            — I have read the bolded Liability Release &amp; Indemnification above, agree to sign
            electronically, and understand a retainable PDF copy will be provided upon submission.
          </span>
        </label>

        <div className="mt-4 grid gap-4">
          <label className="block text-sm font-medium text-slate-200">
            Authorized Signer Full Legal Name <span className="text-red-400">*</span>
            <input
              type="text"
              required
              value={signerName}
              onChange={(e) => setSignerName(e.target.value)}
              placeholder="Type your full legal name"
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
            />
          </label>

          <div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-200">
                Draw Signature Below <span className="text-red-400">*</span>
              </span>
              <button
                type="button"
                onClick={handleClearSignature}
                className="text-xs font-semibold text-sky-400 hover:underline"
              >
                Clear Signature
              </button>
            </div>
            <div className="mt-1.5 overflow-hidden rounded-xl border-2 border-slate-500 bg-white shadow-inner">
              <SignatureCanvas
                ref={signatureRef}
                penColor="#0f172a"
                onEnd={() => setHasSignatureStroke(true)}
                canvasProps={{ className: "h-48 w-full cursor-crosshair touch-none sm:h-44" }}
              />
            </div>
            <p className="mt-1 text-xs text-slate-400">
              {hasSignatureStroke
                ? "✓ Signature captured — will be embedded directly into your downloadable Waiver PDF."
                : "Sign inside the white box above with your finger, mouse, or trackpad."}
            </p>
          </div>
        </div>

        <label className="mt-4 flex cursor-pointer items-start gap-3 border-t border-slate-800 pt-4 text-xs text-slate-300">
          <input
            type="checkbox"
            checked={acceptPlatformTerms}
            onChange={(e) => setAcceptPlatformTerms(e.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 rounded"
          />
          <span>
            I agree to ParadeOne&apos;s platform{" "}
            <Link href="/terms" target="_blank" className="text-sky-400 underline">
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link href="/privacy" target="_blank" className="text-sky-400 underline">
              Privacy Policy
            </Link>
            . <span className="text-red-400">*</span>
          </span>
        </label>
      </fieldset>

      <div className="flex flex-wrap items-center justify-between gap-4 pb-8">
        <p className="text-xs text-slate-400">
          Demo Mode: Submitting validates every field &amp; builds your real signed PDF locally.
        </p>
        <button
          type="submit"
          className="rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-sky-500/20 hover:from-sky-400 hover:to-indigo-400"
        >
          Submit Registration &amp; Generate Signed Waiver PDF →
        </button>
      </div>
    </form>
  );
}
