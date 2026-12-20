import type { VehicleType } from "./nocTypes";

export const VEHICLE_LABELS: Record<VehicleType, string> = {
  police: "Police Escort Cruiser",
  fire_truck: "Fire Truck / Apparatus",
  float: "Illuminated Pride Float",
  truck: "Pickup / Sponsor Truck",
  marching_band: "Marching Band",
  motorcycle: "Motorcycle Group",
  walking_group: "Walking Group",
};

export const VEHICLE_EMOJI: Record<VehicleType, string> = {
  police: "🚓",
  fire_truck: "🚒",
  float: "🌈",
  truck: "🛻",
  marching_band: "🎺",
  motorcycle: "🏍️",
  walking_group: "🚶",
};

/**
 * Generates crisp, unmistakable top-down Monopoly-style vehicle SVG markup.
 * Oriented pointing RIGHT (+X = front of vehicle) so rotating by (headingDeg - 90)
 * aligns the nose of the vehicle dead-on with any street direction on Mapbox!
 */
export function buildMonopolyVehicleSvg(opts: {
  vehicleType: VehicleType;
  color: string;
  lengthPx: number;
  paradeNumber: string;
  selected?: boolean;
  statusRing?: string | null;
}): string {
  const w = Math.max(36, Math.round(opts.lengthPx));
  const h = 22;
  const pad = 4;
  const svgW = w + pad * 2;
  const svgH = h + pad * 2;

  let body = "";

  switch (opts.vehicleType) {
    case "police":
      // Classic SAPD Black-and-White Police Cruiser with red/blue roof lightbar
      body = `
        <rect x="0" y="2" width="${w}" height="${h - 4}" rx="6" fill="#0f172a" stroke="#ffffff" stroke-width="1.4"/>
        <rect x="${Math.round(w * 0.28)}" y="3" width="${Math.round(w * 0.42)}" height="${h - 6}" rx="2" fill="#f8fafc"/>
        <rect x="${Math.round(w * 0.68)}" y="4" width="${Math.max(4, Math.round(w * 0.14))}" height="${h - 8}" rx="1.5" fill="#7dd3fc"/>
        <rect x="${Math.round(w * 0.16)}" y="4" width="${Math.max(3, Math.round(w * 0.1))}" height="${h - 8}" rx="1.5" fill="#7dd3fc"/>
        <!-- Flashing Red/Blue Lightbar -->
        <rect x="${Math.round(w * 0.46)}" y="4" width="4" height="${(h - 8) / 2}" rx="1" fill="#ef4444"/>
        <rect x="${Math.round(w * 0.46)}" y="${h / 2}" width="4" height="${(h - 8) / 2}" rx="1" fill="#3b82f6"/>
        <!-- Headlights -->
        <circle cx="${w - 2}" cy="5" r="1.5" fill="#fef08a"/>
        <circle cx="${w - 2}" cy="${h - 5}" r="1.5" fill="#fef08a"/>
      `;
      break;

    case "fire_truck":
      // Bright Red SAFD Ladder Fire Truck with white front cab & silver aerial ladder
      body = `
        <rect x="0" y="1" width="${w}" height="${h - 2}" rx="4" fill="#dc2626" stroke="#ffffff" stroke-width="1.4"/>
        <rect x="${w - 13}" y="2" width="12" height="${h - 4}" rx="3" fill="#ffffff"/>
        <rect x="${w - 5}" y="4" width="3.5" height="${h - 8}" rx="1" fill="#38bdf8"/>
        <!-- Emergency strobe -->
        <rect x="${w - 11}" y="4" width="2.5" height="${h - 8}" rx="1" fill="#ef4444"/>
        <!-- Silver Extension Ladder -->
        <line x1="4" y1="7" x2="${w - 16}" y2="7" stroke="#e2e8f0" stroke-width="2"/>
        <line x1="4" y1="${h - 7}" x2="${w - 16}" y2="${h - 7}" stroke="#e2e8f0" stroke-width="2"/>
        <line x1="9" y1="7" x2="9" y2="${h - 7}" stroke="#e2e8f0" stroke-width="1.2"/>
        <line x1="${Math.round((w - 16) * 0.5)}" y1="7" x2="${Math.round((w - 16) * 0.5)}" y2="${h - 7}" stroke="#e2e8f0" stroke-width="1.2"/>
        <line x1="${w - 20}" y1="7" x2="${w - 20}" y2="${h - 7}" stroke="#e2e8f0" stroke-width="1.2"/>
      `;
      break;

    case "float":
      // Tow Cab + Hitched Decorated Rainbow Pride Flatbed Trailer
      body = `
        <!-- Trailer Deck -->
        <rect x="0" y="1" width="${Math.max(18, w - 15)}" height="${h - 2}" rx="4" fill="${opts.color}" stroke="#ffffff" stroke-width="1.4"/>
        <!-- Pride Rainbow Stripes along sides -->
        <rect x="2" y="2" width="${Math.max(14, w - 19)}" height="2.6" rx="1" fill="#f01030"/>
        <rect x="2" y="4.8" width="${Math.max(14, w - 19)}" height="2.2" rx="1" fill="#f09000"/>
        <rect x="2" y="${h - 7}" width="${Math.max(14, w - 19)}" height="2.2" rx="1" fill="#009040"/>
        <rect x="2" y="${h - 4.6}" width="${Math.max(14, w - 19)}" height="2.6" rx="1" fill="#6000f0"/>
        <!-- Trailer Hitch -->
        <line x1="${w - 15}" y1="${h / 2}" x2="${w - 11}" y2="${h / 2}" stroke="#cbd5e1" stroke-width="2"/>
        <!-- Tow Truck Cab -->
        <rect x="${w - 12}" y="3" width="12" height="${h - 6}" rx="3" fill="#f8fafc" stroke="#0f172a" stroke-width="1.2"/>
        <rect x="${w - 4.5}" y="5" width="3" height="${h - 10}" rx="1" fill="#38bdf8"/>
      `;
      break;

    case "truck":
      // Detailed Pickup Truck: Recessed Cargo Bed + Cab + Windshield
      body = `
        <rect x="0" y="2" width="${w}" height="${h - 4}" rx="5" fill="${opts.color}" stroke="#ffffff" stroke-width="1.4"/>
        <!-- Recessed Pickup Bed -->
        <rect x="3" y="4.5" width="${Math.round(w * 0.44)}" height="${h - 9}" rx="2" fill="rgba(15,23,42,0.45)" stroke="rgba(255,255,255,0.4)" stroke-width="0.8"/>
        <!-- Cab Roof -->
        <rect x="${Math.round(w * 0.5)}" y="4" width="${Math.round(w * 0.22)}" height="${h - 8}" rx="2" fill="rgba(255,255,255,0.22)"/>
        <!-- Windshield -->
        <rect x="${Math.round(w * 0.72)}" y="4.5" width="${Math.max(4, Math.round(w * 0.12))}" height="${h - 9}" rx="1.5" fill="#bae6fd"/>
        <circle cx="${w - 2}" cy="5.5" r="1.4" fill="#fef08a"/>
        <circle cx="${w - 2}" cy="${h - 5.5}" r="1.4" fill="#fef08a"/>
      `;
      break;

    case "marching_band":
      // Marching Band Block: Lead Banner + Golden Brass / Drum Uniform Rows
      body = `
        <rect x="0" y="1.5" width="${w}" height="${h - 3}" rx="5" fill="rgba(15,23,42,0.82)" stroke="${opts.color}" stroke-width="1.6"/>
        <!-- Lead Banner -->
        <rect x="${w - 5}" y="3" width="3" height="${h - 6}" rx="1" fill="#facc15"/>
        <!-- Uniform Band Ranks -->
        <circle cx="${Math.round(w * 0.22)}" cy="6.5" r="2.2" fill="#facc15"/>
        <circle cx="${Math.round(w * 0.22)}" cy="11" r="2.2" fill="#facc15"/>
        <circle cx="${Math.round(w * 0.22)}" cy="15.5" r="2.2" fill="#facc15"/>
        <circle cx="${Math.round(w * 0.48)}" cy="6.5" r="2.2" fill="#fb923c"/>
        <circle cx="${Math.round(w * 0.48)}" cy="11" r="2.2" fill="#fb923c"/>
        <circle cx="${Math.round(w * 0.48)}" cy="15.5" r="2.2" fill="#fb923c"/>
        <circle cx="${Math.round(w * 0.72)}" cy="6.5" r="2.2" fill="#38bdf8"/>
        <circle cx="${Math.round(w * 0.72)}" cy="11" r="2.2" fill="#38bdf8"/>
        <circle cx="${Math.round(w * 0.72)}" cy="15.5" r="2.2" fill="#38bdf8"/>
      `;
      break;

    case "motorcycle":
      // Staggered Motorcycle Pack with Handlebars & Headlights
      body = `
        <rect x="0" y="2" width="${w}" height="${h - 4}" rx="10" fill="rgba(15,23,42,0.75)" stroke="${opts.color}" stroke-dasharray="3 2" stroke-width="1.4"/>
        <rect x="${Math.round(w * 0.16)}" y="5" width="9" height="3.5" rx="1.5" fill="#e2e8f0"/>
        <rect x="${Math.round(w * 0.16)}" y="13.5" width="9" height="3.5" rx="1.5" fill="#e2e8f0"/>
        <rect x="${Math.round(w * 0.56)}" y="5" width="9" height="3.5" rx="1.5" fill="#f8fafc"/>
        <rect x="${Math.round(w * 0.56)}" y="13.5" width="9" height="3.5" rx="1.5" fill="#f8fafc"/>
        <circle cx="${Math.round(w * 0.56) + 10}" cy="6.8" r="1.4" fill="#fef08a"/>
        <circle cx="${Math.round(w * 0.56) + 10}" cy="15.2" r="1.4" fill="#fef08a"/>
      `;
      break;

    case "walking_group":
    default:
      // Rainbow Walking Group with Pride Lead Banner
      body = `
        <rect x="0" y="2" width="${w}" height="${h - 4}" rx="6" fill="rgba(15,23,42,0.72)" stroke="#ffffff" stroke-dasharray="4 2" stroke-width="1.3"/>
        <rect x="${w - 4.5}" y="3.5" width="2.5" height="${h - 7}" rx="1" fill="#ec4899"/>
        <circle cx="${Math.round(w * 0.24)}" cy="7" r="2.3" fill="#f01030"/>
        <circle cx="${Math.round(w * 0.24)}" cy="15" r="2.3" fill="#f09000"/>
        <circle cx="${Math.round(w * 0.5)}" cy="11" r="2.4" fill="#22c55e"/>
        <circle cx="${Math.round(w * 0.72)}" cy="7" r="2.3" fill="#38bdf8"/>
        <circle cx="${Math.round(w * 0.72)}" cy="15" r="2.3" fill="#a855f7"/>
      `;
      break;
  }

  const ringColor = opts.selected ? "#facc15" : opts.statusRing || null;
  const ring = ringColor
    ? `<rect x="1" y="1" width="${svgW - 2}" height="${svgH - 2}" rx="8" fill="none" stroke="${ringColor}" stroke-width="${opts.selected ? 2.5 : 2}"/>`
    : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}" style="overflow:visible;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.55));">
    ${ring}
    <g transform="translate(${pad},${pad})">${body}</g>
  </svg>`;
}

/** Mapbox GL fallback style using free OpenStreetMap / Esri tiles if NEXT_PUBLIC_MAPBOX_TOKEN is missing locally. */
export function buildMapStyle(mode: "streets" | "satellite" | "dark", hasMapboxToken: boolean) {
  if (hasMapboxToken) {
    if (mode === "satellite") return "mapbox://styles/mapbox/satellite-streets-v12";
    if (mode === "dark") return "mapbox://styles/mapbox/dark-v11";
    return "mapbox://styles/mapbox/streets-v12";
  }
  const tileUrl =
    mode === "satellite"
      ? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
      : mode === "dark"
        ? "https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png"
        : "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
  return {
    version: 8 as const,
    sources: {
      "fallback-raster": {
        type: "raster" as const,
        tiles: [tileUrl],
        tileSize: 256,
        attribution: mode === "satellite" ? "Esri World Imagery" : "OpenStreetMap / CARTO",
      },
    },
    layers: [
      {
        id: "fallback-raster-layer",
        type: "raster" as const,
        source: "fallback-raster",
      },
    ],
  };
}
