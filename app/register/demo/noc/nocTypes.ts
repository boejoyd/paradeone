export type DivisionId = "A" | "B" | "C" | "D" | "E" | "F";

export type VehicleType =
  | "police"
  | "fire_truck"
  | "float"
  | "truck"
  | "marching_band"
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
  // Staging Map Placement (Real GPS Street Offset)
  placedLaneId: DivisionId | null;
  laneOffsetFt: number; // feet back from head of staging lane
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
  // Real WGS84 endpoints [lng, lat] for the staging lane on San Antonio College streets:
  // frontCoord is closest to N. Main Ave step-off; backCoord is toward Belknap Pl / San Pedro load-in
  frontCoord: [number, number];
  backCoord: [number, number];
  headingDeg: number; // direction vehicles face when staged (0=N, 90=E, 180=S, 270=W)
  baseLat: number;
  baseLng: number;
};

// Real street-snapped San Antonio College (SAC) staging lanes west of N. Main Ave
export const DIVISIONS: DivisionMeta[] = [
  {
    id: "A",
    name: "Division A",
    gateName: "Gate A (Belknap & W. Dewey)",
    streetName: "W. Dewey Pl (SAC Head Staging)",
    color: "#0060f0",
    badgeBg: "bg-[#0060f0]",
    capacityFt: 480,
    frontCoord: [-98.49442, 29.447035],
    backCoord: [-98.49605, 29.447035],
    headingDeg: 90,
    baseLat: 29.447035,
    baseLng: -98.49442,
  },
  {
    id: "B",
    name: "Division B",
    gateName: "Gate B (Belknap & W. Locust)",
    streetName: "W. Locust St (SAC Staging)",
    color: "#009040",
    badgeBg: "bg-[#009040]",
    capacityFt: 480,
    frontCoord: [-98.49442, 29.446445],
    backCoord: [-98.49605, 29.446445],
    headingDeg: 90,
    baseLat: 29.446445,
    baseLng: -98.49442,
  },
  {
    id: "C",
    name: "Division C",
    gateName: "Gate C (Belknap & W. Courtland)",
    streetName: "W. Courtland Pl (SAC Staging)",
    color: "#6000f0",
    badgeBg: "bg-[#6000f0]",
    capacityFt: 480,
    frontCoord: [-98.49442, 29.44572],
    backCoord: [-98.49605, 29.44572],
    headingDeg: 90,
    baseLat: 29.44572,
    baseLng: -98.49442,
  },
  {
    id: "D",
    name: "Division D",
    gateName: "Gate D (Belknap & W. Park)",
    streetName: "W. Park Ave (SAC South)",
    color: "#f06000",
    badgeBg: "bg-[#f06000]",
    capacityFt: 480,
    frontCoord: [-98.49442, 29.444149],
    backCoord: [-98.49605, 29.444149],
    headingDeg: 90,
    baseLat: 29.444149,
    baseLng: -98.49442,
  },
  {
    id: "E",
    name: "Division E",
    gateName: "Gate E (Belknap & W. Myrtle)",
    streetName: "W. Myrtle St (Staging)",
    color: "#f01030",
    badgeBg: "bg-[#f01030]",
    capacityFt: 480,
    frontCoord: [-98.49442, 29.443414],
    backCoord: [-98.49605, 29.443414],
    headingDeg: 90,
    baseLat: 29.443414,
    baseLng: -98.49442,
  },
  {
    id: "F",
    name: "Division F",
    gateName: "Gate F (N. Main North of Dewey)",
    streetName: "N. Main Ave North (Overflow)",
    color: "#d97706",
    badgeBg: "bg-amber-600",
    capacityFt: 480,
    frontCoord: [-98.49423, 29.44722],
    backCoord: [-98.49423, 29.44865],
    headingDeg: 180,
    baseLat: 29.44722,
    baseLng: -98.49423,
  },
];

export const DIVISION_MAP: Record<DivisionId, DivisionMeta> = Object.fromEntries(
  DIVISIONS.map((d) => [d.id, d])
) as Record<DivisionId, DivisionMeta>;

// Real San Antonio Pride Parade Route Centerline (N. Main & Dewey -> Crockett Park -> Lexington -> Euclid & McCullough)
export const SA_PRIDE_ROUTE_COORDS: [number, number][] = [
  [-98.49423, 29.447035], // TW0: N. Main & Dewey Step-Off
  [-98.494222, 29.446445], // Locust
  [-98.494218, 29.44572], // Courtland
  [-98.494217, 29.444926], // TW1: Ashby
  [-98.494221, 29.444149], // Park Ave
  [-98.494221, 29.443414], // Myrtle St
  [-98.494218, 29.442881], // TW2: The Strip / Evergreen
  [-98.494211, 29.442321], // Maple
  [-98.494203, 29.441714], // Laurel
  [-98.494202, 29.441327], // TW3: Crockett Park
  [-98.4942, 29.440647], // Cypress
  [-98.494196, 29.43985], // Elmira
  [-98.49418, 29.43885], // Poplar
  [-98.494174, 29.43764], // TW4: Lexington Turn
  [-98.493469, 29.437641], // Lexington & Euclid
  [-98.492628, 29.43782], // Euclid Eastbound
  [-98.491837, 29.43805], // TW5: Euclid & McCullough Disband
];

export const ASHBY_BARRICADE_COORDS: [number, number][] = [
  [-98.49615, 29.444926],
  [-98.49435, 29.444926],
];

export const VIRTUAL_TRIPWIRES: { id: string; label: string; coord: [number, number] }[] = [
  { id: "TW0", label: "TW0: Step-Off (Dewey)", coord: [-98.49423, 29.447035] },
  { id: "TW1", label: "TW1: Ashby Barricade", coord: [-98.494217, 29.444926] },
  { id: "TW2", label: "TW2: The Strip (1500 N. Main)", coord: [-98.494218, 29.442881] },
  { id: "TW3", label: "TW3: Crockett Park", coord: [-98.494202, 29.441327] },
  { id: "TW4", label: "TW4: Lexington Turn", coord: [-98.494174, 29.43764] },
  { id: "TW5", label: "TW5: Euclid Disband (90s Dwell)", coord: [-98.491837, 29.43805] },
];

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

/** Computes exact [lng, lat] along a Division's real street staging lane given offsetFt back from front. */
export function getStagedCoord(laneId: DivisionId, offsetFt: number): [number, number] {
  const lane = DIVISION_MAP[laneId];
  const t = Math.max(0, Math.min(1.15, offsetFt / lane.capacityFt));
  const lng = lane.frontCoord[0] + (lane.backCoord[0] - lane.frontCoord[0]) * t;
  const lat = lane.frontCoord[1] + (lane.backCoord[1] - lane.frontCoord[1]) * t;
  return [lng, lat];
}

function haversineMeters(a: [number, number], b: [number, number]): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b[1] - a[1]);
  const dLon = toRad(b[0] - a[0]);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

const ROUTE_CUM_M: number[] = [0];
for (let i = 1; i < SA_PRIDE_ROUTE_COORDS.length; i++) {
  ROUTE_CUM_M.push(
    ROUTE_CUM_M[i - 1] + haversineMeters(SA_PRIDE_ROUTE_COORDS[i - 1], SA_PRIDE_ROUTE_COORDS[i])
  );
}
export const TOTAL_ROUTE_METERS = ROUTE_CUM_M[ROUTE_CUM_M.length - 1];

/** Computes exact [lng, lat] and compass headingDeg along the real N. Main Ave parade route for progress 0..100%. */
export function getRoutePointAndHeading(progressPct: number): {
  coord: [number, number];
  headingDeg: number;
} {
  const distM = (Math.max(0, Math.min(100, progressPct)) / 100) * TOTAL_ROUTE_METERS;
  let seg = 0;
  while (seg < ROUTE_CUM_M.length - 2 && ROUTE_CUM_M[seg + 1] < distM) seg++;
  const segLen = Math.max(1, ROUTE_CUM_M[seg + 1] - ROUTE_CUM_M[seg]);
  const frac = Math.max(0, Math.min(1, (distM - ROUTE_CUM_M[seg]) / segLen));
  const a = SA_PRIDE_ROUTE_COORDS[seg];
  const b = SA_PRIDE_ROUTE_COORDS[seg + 1];
  const lng = a[0] + (b[0] - a[0]) * frac;
  const lat = a[1] + (b[1] - a[1]) * frac;
  const dLng = (b[0] - a[0]) * Math.cos((lat * Math.PI) / 180);
  const dLat = b[1] - a[1];
  const headingDeg = ((Math.atan2(dLng, dLat) * 180) / Math.PI + 360) % 360;
  return { coord: [lng, lat], headingDeg };
}
