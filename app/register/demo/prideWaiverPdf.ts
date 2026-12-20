import { jsPDF } from "jspdf";

export type DemoWaiverPdfPayload = {
  referenceId: string;
  eventName: string;
  entryName: string;
  entryCategory: string;
  vehicleLabel: string;
  lengthFeet: string;
  heightFeet: string;
  widthFeet: string;
  participantCount: string;
  hasGenerator: boolean;
  hasLoudMusic: boolean;
  hasMinors: boolean;
  primaryName: string;
  primaryEmail: string;
  primaryPhone: string;
  commsName: string;
  commsPhone: string;
  smsOptIn: boolean;
  signerName: string;
  signedAtIso: string;
  signatureDataUrl: string;
};

export const PRIDE_WAIVER_TEXT = `RELEASE OF LIABILITY, ASSUMPTION OF RISK, AND INDEMNIFICATION AGREEMENT
[ATTORNEY REVIEW DRAFT — TEXAS FAIR NOTICE FORMAT]

READ CAREFULLY BEFORE SIGNING. THIS AGREEMENT AFFECTS YOUR LEGAL RIGHTS.

1. ASSUMPTION OF RISK: I, ON BEHALF OF MYSELF AND THE REGISTERED PARTICIPATING ORGANIZATION NAMED IN THIS REGISTRATION, ACKNOWLEDGE THAT PARTICIPATION IN THE SAN ANTONIO "PRIDE BIGGER THAN TEXAS" NIGHT PARADE INVOLVES INHERENT RISKS INCLUDING MOVING VEHICLES, TOWED FLOATS, NIGHTTIME VISIBILITY LIMITATIONS, GENERATORS, CROWD CONGESTION, HEAT, AND WEATHER.

2. EXPRESS NEGLIGENCE RELEASE: TO THE FULLEST EXTENT PERMITTED BY TEXAS LAW, I HEREBY RELEASE, WAIVE, AND DISCHARGE PRIDE SAN ANTONIO, PARADEONE, EVENT SPONSORS, AND THE CITY OF SAN ANTONIO, TOGETHER WITH THEIR OFFICERS, DIRECTORS, EMPLOYEES, AND AGENTS ("RELEASED PARTIES"), FROM ANY AND ALL CLAIMS, DEMANDS, OR LIABILITY FOR PERSONAL INJURY, PROPERTY DAMAGE, OR LOSS ARISING OUT OF PARTICIPATION IN THE PARADE, INCLUDING CLAIMS CAUSED IN WHOLE OR IN PART BY THE ORDINARY NEGLIGENCE OF THE RELEASED PARTIES.

3. INDEMNIFICATION: THE PARTICIPATING ORGANIZATION AGREES TO DEFEND, INDEMNIFY, AND HOLD HARMLESS PRIDE SAN ANTONIO AND THE CITY OF SAN ANTONIO FROM THIRD-PARTY CLAIMS ARISING FROM ITS FLOAT, VEHICLE, DRIVERS, PARTICIPANTS, OR FAILURE TO COMPLY WITH CITY OF SAN ANTONIO CHAPTER 19, SAFD FIRE CODE, OR TEXAS TRANSPORTATION CODE REQUIREMENTS.

4. ELECTRONIC SIGNATURE (TEXAS UETA, TEX. BUS. & COM. CODE CH. 322): BY SIGNING ELECTRONICALLY BELOW, I CONSENT TO TRANSACT ELECTRONICALLY AND ACKNOWLEDGE THAT MY ELECTRONIC SIGNATURE CARRIES THE SAME LEGAL FORCE AS A HANDWRITTEN SIGNATURE. A RETAINABLE PDF COPY WILL BE PROVIDED UPON SUBMISSION.`;

export function downloadDemoWaiverPdf(payload: DemoWaiverPdfPayload) {
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const margin = 44;
  const maxWidth = 612 - margin * 2;
  let y = 46;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("PRIDE SAN ANTONIO — PARADE REGISTRATION & LIABILITY WAIVER", margin, y);
  y += 16;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(90, 90, 90);
  doc.text(`DEMO COPY • Reference: ${payload.referenceId} • Event: ${payload.eventName}`, margin, y);
  doc.setTextColor(0, 0, 0);
  y += 18;

  doc.setDrawColor(200, 200, 200);
  doc.line(margin, y, 612 - margin, y);
  y += 16;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text("1. Entry & Operations Summary", margin, y);
  y += 14;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  const summaryLines = [
    `Entry / Organization: ${payload.entryName} (${payload.entryCategory})`,
    `Vehicle / Movement: ${payload.vehicleLabel} | Size: ${payload.lengthFeet} ft L x ${payload.widthFeet || "N/A"} ft W x ${payload.heightFeet} ft H`,
    `Est. Participants: ${payload.participantCount} | Generator: ${payload.hasGenerator ? "Yes (2x 2-A:10-B:C Required)" : "No"} | Loud DJ: ${payload.hasLoudMusic ? "Yes" : "No"} | Minors <18: ${payload.hasMinors ? "Yes" : "No"}`,
    `Primary Org Contact: ${payload.primaryName} | ${payload.primaryEmail} | ${payload.primaryPhone}`,
    `Day-Of Float Comms Lead: ${payload.commsName} | ${payload.commsPhone} | SMS Opt-In: ${payload.smsOptIn ? "Yes" : "No"}`,
  ];
  for (const line of summaryLines) {
    const wrapped = doc.splitTextToSize(line, maxWidth);
    doc.text(wrapped, margin, y);
    y += wrapped.length * 13;
  }

  y += 10;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text("2. Conspicuous Liability Release & Indemnification (Texas Fair Notice)", margin, y);
  y += 14;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  const waiverLines = doc.splitTextToSize(PRIDE_WAIVER_TEXT, maxWidth);
  doc.text(waiverLines, margin, y);
  y += waiverLines.length * 11 + 14;

  if (y > 620) {
    doc.addPage();
    y = 50;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text("3. Electronic Signature & UETA Audit Record", margin, y);
  y += 14;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text(`Signed By (Typed Legal Name): ${payload.signerName}`, margin, y);
  y += 13;
  doc.text(`Timestamp (UTC): ${payload.signedAtIso}`, margin, y);
  y += 13;
  doc.text("Consent: Electronic signature consented under Texas UETA (Tex. Bus. & Com. Code Ch. 322).", margin, y);
  y += 14;

  if (payload.signatureDataUrl) {
    doc.setDrawColor(160, 160, 160);
    doc.rect(margin, y, 260, 82);
    doc.addImage(payload.signatureDataUrl, "PNG", margin + 4, y + 4, 252, 74);
    y += 96;
  }

  const safeSlug = payload.entryName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "entry";
  doc.save(`pride-sa-waiver-demo-${safeSlug}.pdf`);
}
