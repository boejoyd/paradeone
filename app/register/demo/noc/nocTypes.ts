export type DivisionId = "A" | "B" | "C" | "D" | "E" | "F";

export type VehicleType =
  | "float"
  | "truck"
  | "fire_truck"
  | "motorcycle"
  | "walking_group";

export type FeeStatus = "paid" | "invoice_sent" | "unpaid" | "waived";
export type ApprovalStatus = "approved" | "pending";
export type CommandColor = "green" | "yellow" | "red";
export type CommandModifier = null | "slower" | "faster";
export type NumberingScheme = "div_prefix" | "hundreds" | "sequential";

export type DemoFloatEntry = {
  id: string;
  paradeNumber: string;
  division: DivisionId;
  plannedOrderIndex: number;
  actualOrderIndex: number;
  isReordered: boolean;
  isLockedVip?: boolean;
  entryName: string;
  category: string;
  vehicleType: VehicleType;
  lengthFt: number;
  heightFt: number;
  participants: number;
  hasLoudMusic: boolean;
  hasGenerator: boolean;
  hasMinors: boolean;
  feeStatus: FeeStatus;
  approvalStatus: ApprovalStatus;
  approvedEmailSent: boolean;
  waiverSigned: boolean;
  primaryName: string;
  primaryEmail: string;
  primaryPhone: string;
  commsName: string;
  commsPhone: string;
  smsOptIn: boolean;
  description: string;
  // Staging Map Placement (Monopoly Board)
  placedLaneId: DivisionId | null;
  laneOffsetFt: number; // feet from front of lane
  geofenceRadiusFt: number;
  // Parade Night Ops state
  checkedIn: boolean;
  gpsSource: "Traccar" | "PWA" | "LoRa";
  gpsAgeSec: number;
  batteryPct: number;
  commandColor: CommandColor;
  commandModifier: CommandModifier;
  acked: boolean;
  helpAlert: boolean;
  helpMessage?: string | null;
  routeProgressPct: number; // 0-100 along N. Main -> Crockett -> Lexington -> Euclid
  archived: boolean;
};

export type DivisionMeta = {
  id: DivisionId;
  name: string;
  gateName: string;
  streetName: string;
  color: string;
  badgeBg: string;
  capacityFt: number;
  // SVG layout coords on our 760x440 SAC Staging Map
  laneX: number;
  laneY: number;
  laneWidthPx: number;
  baseLat: number;
  baseLng: number;
};

export const DIVISIONS: DivisionMeta[] = [
  {
    id: "A",
    name: "Division A",
    gateName: "Gate A (N. Main & Dewey)",
    streetName: "N. Main Ave (Start Staging)",
    color: "#0060f0",
    badgeBg: "bg-[#0060f0]",
    capacityFt: 210,
    laneX: 90,
    laneY: 72,
    laneWidthPx: 540,
    baseLat: 29.4461,
    baseLng: -98.4945,
  },
  {
    id: "B",
    name: "Division B",
    gateName: "Gate B (Belknap & W. Dewey)",
    streetName: "W. Dewey Pl (Westbound)",
    color: "#009040",
    badgeBg: "bg-[#009040]",
    capacityFt: 210,
    laneX: 90,
    laneY: 138,
    laneWidthPx: 540,
    baseLat: 29.4452,
    baseLng: -98.4958,
  },
  {
    id: "C",
    name: "Division C",
    gateName: "Gate B (Belknap & W. Park)",
    streetName: "W. Park Ave (SAC Campus)",
    color: "#6000f0",
    badgeBg: "bg-[#6000f0]",
    capacityFt: 210,
    laneX: 90,
    laneY: 204,
    laneWidthPx: 540,
    baseLat: 29.4443,
    baseLng: -98.4961,
  },
  {
    id: "D",
    name: "Division D",
    gateName: "Gate C (San Pedro & Myrtle)",
    streetName: "W. Myrtle St (North Lot)",
    color: "#f06000",
    badgeBg: "bg-[#f06000]",
    capacityFt: 210,
    laneX: 90,
    laneY: 270,
    laneWidthPx: 540,
    baseLat: 29.4435,
    baseLng: -98.4964,
  },
  {
    id: "E",
    name: "Division E",
    gateName: "Gate C (Belknap North)",
    streetName: "Belknap Pl Staging Lane",
    color: "#f01030",
    badgeBg: "bg-[#f01030]",
    capacityFt: 210,
    laneX: 90,
    laneY: 336,
    laneWidthPx: 540,
    baseLat: 29.4426,
    baseLng: -98.4953,
  },
  {
    id: "F",
    name: "Division F",
    gateName: "Gate D (San Pedro & Courtland)",
    streetName: "W. Courtland Pl (Overflow)",
    color: "#d97706",
    badgeBg: "bg-amber-600",
    capacityFt: 210,
    laneX: 90,
    laneY: 402,
    laneWidthPx: 540,
    baseLat: 29.4418,
    baseLng: -98.4968,
  },
];

export const DIVISION_MAP: Record<DivisionId, DivisionMeta> = Object.fromEntries(
  DIVISIONS.map((d) => [d.id, d])
) as Record<DivisionId, DivisionMeta>;

export function formatParadeNumber(
  division: DivisionId,
  indexInDiv: number,
  globalIndex: number,
  scheme: NumberingScheme
): string {
  const divIdx = DIVISIONS.findIndex((d) => d.id === division) + 1;
  if (scheme === "div_prefix") {
    return `${division}-${String(indexInDiv + 1).padStart(2, "0")}`;
  }
  if (scheme === "hundreds") {
    return `${divIdx * 100 + indexInDiv + 1}`;
  }
  return `#${String(globalIndex + 1).padStart(3, "0")}`;
}
