"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import {
  ASHBY_BARRICADE_COORDS,
  DIVISION_MAP,
  SA_PRIDE_ROUTE_COORDS,
  TOTAL_ROUTE_METERS,
  VIRTUAL_TRIPWIRES,
  getRoutePointAndHeading,
  type CommandColor,
  type CommandModifier,
  type DemoFloatEntry,
} from "./nocTypes";
import { VEHICLE_LABELS, buildMapStyle, buildMonopolyVehicleSvg } from "./vehicleSprites";

type Props = {
  floats: DemoFloatEntry[];
  selectedFloatId: string | null;
  onSelectFloat: (id: string) => void;
  onSendCommand: (ids: string[], color: CommandColor, modifier: CommandModifier) => void;
};

type SpacingAlert = {
  id: string;
  kind: "gap" | "tight";
  gapFt: number;
  leadFloat: DemoFloatEntry;
  trailingFloat: DemoFloatEntry;
  midCoord: [number, number];
  leadCoord: [number, number];
  trailingCoord: [number, number];
};

const GAP_THRESHOLD_FT = 180;
const TIGHT_THRESHOLD_FT = 28;

function feetToLivePixels(lengthFt: number, zoom: number): number {
  const meters = lengthFt * 0.3048;
  const metersPerPx = (156543.03392 * Math.cos((29.442 * Math.PI) / 180)) / Math.pow(2, zoom);
  return Math.max(36, Math.min(110, meters / metersPerPx));
}

function shortFloatName(name: string, maxLen = 19): string {
  const clean = name.replace(/\s+/g, " ").trim();
  return clean.length > maxLen ? `${clean.slice(0, maxLen - 1)}…` : clean;
}

export default function LiveParadeMap({
  floats,
  selectedFloatId,
  onSelectFloat,
  onSendCommand,
}: Props) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<Map<string, mapboxgl.Marker>>(new Map());
  const spacingMarkersRef = useRef<mapboxgl.Marker[]>([]);
  const tripwireMarkersRef = useRef<mapboxgl.Marker[]>([]);

  const [mapStyleMode, setMapStyleMode] = useState<"dark" | "streets" | "satellite">("dark");
  const [simPlaying, setSimPlaying] = useState(true);
  const [simSpeed, setSimSpeed] = useState<1 | 3>(1);
  const [showNames, setShowNames] = useState(true);
  const [showSpacing, setShowSpacing] = useState(true);
  const [zoomLevel, setZoomLevel] = useState<number>(15.6);

  // Seed initial route positions so there is immediately 1 visible Large Gap and 1 Tight Space to inspect!
  const [progressMap, setProgressMap] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    const sorted = floats.filter((f) => !f.archived);
    let cursor = 92;
    for (let i = 0; i < sorted.length; i++) {
      init[sorted[i].id] = Math.max(4, cursor);
      if (i === 2) {
        cursor -= 1.25; // Tight space (~18 ft) right near the front
      } else if (i === 5) {
        cursor -= 8.8; // Large gap (~260 ft) right behind the held/help float!
      } else {
        cursor -= 3.2; // Healthy smooth spacing (~90 ft)
      }
    }
    return init;
  });

  const onSelectFloatRef = useRef(onSelectFloat);
  useEffect(() => {
    onSelectFloatRef.current = onSelectFloat;
  }, [onSelectFloat]);

  const activeFloats = useMemo(
    () => floats.filter((f) => !f.archived),
    [floats]
  );
  const selectedFloat = activeFloats.find((f) => f.id === selectedFloatId) ?? null;

  // Simulated 1 Hz real-time PWA / Traccar / LoRa GPS movement along real N. Main Ave
  useEffect(() => {
    if (!simPlaying) return;
    const timer = setInterval(() => {
      setProgressMap((prev) => {
        const next = { ...prev };
        for (const f of activeFloats) {
          const curr = prev[f.id] ?? f.routeProgressPct;
          if (f.commandColor === "red" || f.helpAlert) {
            next[f.id] = curr;
          } else {
            const baseStep =
              f.commandModifier === "faster"
                ? 0.48
                : f.commandModifier === "slower"
                  ? 0.14
                  : 0.26;
            const advanced = curr + baseStep * simSpeed;
            next[f.id] = advanced > 99 ? 2 : advanced;
          }
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [simPlaying, simSpeed, activeFloats]);

  // Real-time Gap & Tight-Space Auto-Detection between consecutive floats on N. Main Ave
  const { spacingAlerts, avgPaceMph } = useMemo(() => {
    const positioned = activeFloats
      .map((f) => ({ f, prog: progressMap[f.id] ?? f.routeProgressPct }))
      .sort((a, b) => b.prog - a.prog); // Front-most (highest progress %) first

    const alerts: SpacingAlert[] = [];
    for (let i = 0; i < positioned.length - 1; i++) {
      const lead = positioned[i];
      const trail = positioned[i + 1];
      const distMeters = ((lead.prog - trail.prog) / 100) * TOTAL_ROUTE_METERS;
      const bumperGapFt = Math.max(0, Math.round(distMeters * 3.28084 - lead.f.lengthFt));

      if (bumperGapFt > GAP_THRESHOLD_FT || bumperGapFt < TIGHT_THRESHOLD_FT) {
        const leadPt = getRoutePointAndHeading(lead.prog).coord;
        const trailPt = getRoutePointAndHeading(trail.prog).coord;
        const midPt = getRoutePointAndHeading((lead.prog + trail.prog) / 2).coord;
        alerts.push({
          id: `${lead.f.id}-${trail.f.id}`,
          kind: bumperGapFt > GAP_THRESHOLD_FT ? "gap" : "tight",
          gapFt: bumperGapFt,
          leadFloat: lead.f,
          trailingFloat: trail.f,
          midCoord: midPt,
          leadCoord: leadPt,
          trailingCoord: trailPt,
        });
      }
    }

    const movingCount = activeFloats.filter((f) => f.commandColor !== "red" && !f.helpAlert).length;
    const pace = activeFloats.length
      ? ((movingCount / activeFloats.length) * 3.1).toFixed(1)
      : "0.0";
    return { spacingAlerts: alerts, avgPaceMph: pace };
  }, [activeFloats, progressMap]);

  const gapCount = spacingAlerts.filter((a) => a.kind === "gap").length;
  const tightCount = spacingAlerts.filter((a) => a.kind === "tight").length;

  function addRouteLayers(map: mapboxgl.Map) {
    // 1. High-Visibility Highlighted Parade Route Corridor
    if (!map.getSource("live-route")) {
      map.addSource("live-route", {
        type: "geojson",
        data: {
          type: "Feature",
          properties: {},
          geometry: { type: "LineString", coordinates: SA_PRIDE_ROUTE_COORDS },
        },
      });
      // Outer Pride Violet/Sky Glow
      map.addLayer({
        id: "live-route-outer-glow",
        type: "line",
        source: "live-route",
        paint: {
          "line-color": "#6000f0",
          "line-width": 24,
          "line-blur": 8,
          "line-opacity": 0.4,
        },
        layout: { "line-cap": "round", "line-join": "round" },
      });
      // Solid Bright Parade Corridor Roadway Highlight
      map.addLayer({
        id: "live-route-corridor",
        type: "line",
        source: "live-route",
        paint: {
          "line-color": "#0060f0",
          "line-width": 12,
          "line-opacity": 0.55,
        },
        layout: { "line-cap": "round", "line-join": "round" },
      });
      // Crisp Flowing Centerline
      map.addLayer({
        id: "live-route-core",
        type: "line",
        source: "live-route",
        paint: {
          "line-color": "#38bdf8",
          "line-width": 3.5,
          "line-dasharray": [2.5, 1.8],
          "line-opacity": 0.95,
        },
      });
    }

    // 2. Live Gap & Tight-Space Highlight Segments Source
    if (!map.getSource("spacing-segments")) {
      map.addSource("spacing-segments", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "spacing-segments-layer",
        type: "line",
        source: "spacing-segments",
        paint: {
          "line-color": ["get", "color"],
          "line-width": 8,
          "line-opacity": 0.85,
          "line-dasharray": [1.2, 1],
        },
        layout: { "line-cap": "round" },
      });
    }

    // 3. Red SAPD Barricade on Ashby Pl
    if (!map.getSource("live-ashby-barricade")) {
      map.addSource("live-ashby-barricade", {
        type: "geojson",
        data: {
          type: "Feature",
          properties: {},
          geometry: { type: "LineString", coordinates: ASHBY_BARRICADE_COORDS },
        },
      });
      map.addLayer({
        id: "live-ashby-barricade-layer",
        type: "line",
        source: "live-ashby-barricade",
        paint: { "line-color": "#ef4444", "line-width": 6, "line-opacity": 0.9 },
      });
    }
  }

  // Initialize Mapbox GL JS spanning N. Main Ave -> Crockett Park -> Lexington -> Euclid
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;
    const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || "";
    const hasToken = token.trim().length > 0;
    if (hasToken) {
      mapboxgl.accessToken = token;
    }

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: buildMapStyle("dark", hasToken) as mapboxgl.StyleSpecification | string,
      center: [-98.4937, 29.4426],
      zoom: 15.6,
      pitch: 18,
    });

    map.addControl(new mapboxgl.NavigationControl({ visualizePitch: true }), "top-right");

    map.on("style.load", () => {
      addRouteLayers(map);
    });

    map.on("zoom", () => {
      setZoomLevel(map.getZoom());
    });

    // Place Virtual Tripwire pills to the WEST of N. Main Ave so EAST side stays open for Float Names!
    for (const tw of VIRTUAL_TRIPWIRES) {
      const el = document.createElement("div");
      el.style.cssText =
        "background:rgba(15,23,42,0.88);color:#7dd3fc;border:1px solid rgba(56,189,248,0.55);border-radius:999px;padding:2px 7px;font-size:9px;font-weight:800;white-space:nowrap;pointer-events:none;";
      el.textContent = tw.label;
      const m = new mapboxgl.Marker({ element: el, anchor: "right", offset: [-20, 0] })
        .setLngLat(tw.coord)
        .addTo(map);
      tripwireMarkersRef.current.push(m);
    }

    mapRef.current = map;
    const markersMap = markersRef.current;
    return () => {
      markersMap.forEach((m) => m.remove());
      markersMap.clear();
      spacingMarkersRef.current.forEach((m) => m.remove());
      spacingMarkersRef.current = [];
      tripwireMarkersRef.current.forEach((m) => m.remove());
      tripwireMarkersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, []);

  const didInitStyleRef = useRef(false);
  useEffect(() => {
    if (!didInitStyleRef.current) {
      didInitStyleRef.current = true;
      return;
    }
    const map = mapRef.current;
    if (!map) return;
    const hasToken = Boolean(process.env.NEXT_PUBLIC_MAPBOX_TOKEN?.trim());
    map.setStyle(buildMapStyle(mapStyleMode, hasToken) as mapboxgl.StyleSpecification | string);
  }, [mapStyleMode]);

  // Update Gap & Tight-Space Pavement Connectors + Floating Badges
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    spacingMarkersRef.current.forEach((m) => m.remove());
    spacingMarkersRef.current = [];

    const src = map.getSource("spacing-segments") as mapboxgl.GeoJSONSource | undefined;
    if (src) {
      src.setData({
        type: "FeatureCollection",
        features: showSpacing
          ? spacingAlerts.map((a) => ({
              type: "Feature" as const,
              properties: { color: a.kind === "gap" ? "#f59e0b" : "#f43f5e" },
              geometry: {
                type: "LineString" as const,
                coordinates: [a.trailingCoord, a.leadCoord],
              },
            }))
          : [],
      });
    }

    if (!showSpacing) return;

    for (const a of spacingAlerts) {
      const el = document.createElement("div");
      el.style.cssText = `pointer-events:none;border-radius:999px;padding:2px 8px;font-size:9px;font-weight:900;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.5);border:1.5px solid #fff;background:${
        a.kind === "gap" ? "#d97706" : "#e11d48"
      };color:#fff;`;
      el.textContent =
        a.kind === "gap" ? `⚠️ GAP ${a.gapFt} ft` : `🔴 TIGHT ${a.gapFt} ft`;
      const m = new mapboxgl.Marker({ element: el, anchor: "right", offset: [-16, 0] })
        .setLngLat(a.midCoord)
        .addTo(map);
      spacingMarkersRef.current.push(m);
    }
  }, [spacingAlerts, showSpacing, mapStyleMode]);

  // Update real-time Monopoly vehicle markers + Float Name Labels in-place (zero flicker)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const visibleIds = new Set(activeFloats.map((f) => f.id));
    markersRef.current.forEach((m, id) => {
      if (!visibleIds.has(id)) {
        m.remove();
        markersRef.current.delete(id);
      }
    });

    for (const f of activeFloats) {
      const prog = progressMap[f.id] ?? f.routeProgressPct;
      const { coord, headingDeg } = getRoutePointAndHeading(prog);
      const lane = DIVISION_MAP[f.division];
      const lengthPx = feetToLivePixels(f.lengthFt, zoomLevel);
      const rotDeg = headingDeg - 90;
      const isSelected = selectedFloatId === f.id;

      const statusRing = f.helpAlert
        ? "#f43f5e"
        : f.commandColor === "red"
          ? "#ef4444"
          : f.commandModifier === "slower"
            ? "#f59e0b"
            : "#22c55e";

      const gpsDotColor =
        f.gpsSource === "Traccar"
          ? "#10b981"
          : f.gpsSource === "LoRa"
            ? "#a855f7"
            : "#38bdf8";

      const rad = (rotDeg * Math.PI) / 180;
      const halfVisualW =
        (Math.abs(Math.cos(rad)) * (lengthPx + 8) + Math.abs(Math.sin(rad)) * 30) / 2;

      const stage = document.createElement("div");
      stage.style.cssText = "position:relative;width:0;height:0;overflow:visible;";

      const spriteHolder = document.createElement("div");
      spriteHolder.style.cssText = `position:absolute;left:0;top:0;transform:translate(-50%,-50%) rotate(${rotDeg}deg);transform-origin:center center;line-height:0;`;
      spriteHolder.innerHTML = buildMonopolyVehicleSvg({
        vehicleType: f.vehicleType,
        color: lane.color,
        lengthPx,
        paradeNumber: f.paradeNumber,
        selected: isSelected,
        statusRing,
      });

      // Tightly anchored connector + Float Name Pill glued right to the vehicle's visual edge
      const labelRow = document.createElement("div");
      labelRow.style.cssText = `position:absolute;left:${Math.round(halfVisualW) + 1}px;top:0;transform:translateY(-50%);display:flex;align-items:center;pointer-events:auto;`;

      const stem = document.createElement("span");
      stem.style.cssText = `display:inline-block;width:8px;height:2px;background:${statusRing};flex-shrink:0;`;

      const nameTag = document.createElement("div");
      nameTag.style.cssText = `display:flex;align-items:center;gap:4px;background:${
        f.helpAlert ? "#be123c" : isSelected ? "#0060f0" : "rgba(2,6,23,0.92)"
      };color:#fff;font-size:10px;font-weight:800;padding:2px 7px;border-radius:6px;border:1px solid ${statusRing};white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.45);`;
      const displayName = showNames
        ? ` ${shortFloatName(f.entryName, zoomLevel >= 16.5 ? 26 : 17)}`
        : "";
      nameTag.innerHTML = `<span style="width:6px;height:6px;border-radius:999px;background:${gpsDotColor};display:inline-block;flex-shrink:0;"></span><span>${f.paradeNumber}${displayName}${f.helpAlert ? " 🚨" : ""}</span>`;

      labelRow.appendChild(stem);
      labelRow.appendChild(nameTag);
      stage.appendChild(spriteHolder);
      stage.appendChild(labelRow);

      const existing = markersRef.current.get(f.id);
      if (existing) {
        const el = existing.getElement();
        el.innerHTML = "";
        el.appendChild(stage);
        existing.setLngLat(coord);
      } else {
        const wrap = document.createElement("div");
        wrap.style.cssText = "width:0;height:0;overflow:visible;cursor:pointer;";
        wrap.title = `${f.paradeNumber} • ${f.entryName} (${VEHICLE_LABELS[f.vehicleType]}) • GPS: ${f.gpsSource}`;
        wrap.appendChild(stage);
        wrap.addEventListener("click", (ev) => {
          ev.stopPropagation();
          onSelectFloatRef.current(f.id);
        });
        const marker = new mapboxgl.Marker({ element: wrap, anchor: "center" })
          .setLngLat(coord)
          .addTo(map);
        markersRef.current.set(f.id, marker);
      }
    }
  }, [activeFloats, progressMap, selectedFloatId, zoomLevel, showNames]);

  function flyToFloat(entry: DemoFloatEntry) {
    onSelectFloat(entry.id);
    const prog = progressMap[entry.id] ?? entry.routeProgressPct;
    const { coord } = getRoutePointAndHeading(prog);
    mapRef.current?.flyTo({ center: coord, zoom: 17.5, duration: 600 });
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
      {/* Real-Time Mapbox Live Route Panel */}
      <div className="overflow-hidden rounded-xl border border-slate-700 bg-slate-900">
        {/* Top Controls + Live Traffic Flow Health Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950 px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-extrabold text-white">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              Live Route Flow
            </span>
            <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-emerald-300">
              Avg {avgPaceMph} mph
            </span>
            <span
              className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                gapCount > 0 ? "bg-amber-500/20 text-amber-300" : "bg-slate-800 text-slate-400"
              }`}
            >
              Gaps (&gt;{GAP_THRESHOLD_FT}&apos;): {gapCount}
            </span>
            <span
              className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                tightCount > 0 ? "bg-rose-500/25 text-rose-300" : "bg-slate-800 text-slate-400"
              }`}
            >
              Tight (&lt;{TIGHT_THRESHOLD_FT}&apos;): {tightCount}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSimPlaying((p) => !p)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-bold ${
                simPlaying
                  ? "bg-amber-500 text-slate-950 hover:bg-amber-400"
                  : "bg-emerald-600 text-white hover:bg-emerald-500"
              }`}
            >
              {simPlaying ? "⏸ Pause" : "▶ Play GPS"}
            </button>
            <button
              type="button"
              onClick={() => setSimSpeed((s) => (s === 1 ? 3 : 1))}
              className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-bold text-sky-300"
            >
              {simSpeed}x
            </button>
            <label className="flex cursor-pointer items-center gap-1 text-[11px] text-slate-300">
              <input
                type="checkbox"
                checked={showNames}
                onChange={(e) => setShowNames(e.target.checked)}
                className="accent-sky-500"
              />
              Names
            </label>
            <label className="flex cursor-pointer items-center gap-1 text-[11px] text-slate-300">
              <input
                type="checkbox"
                checked={showSpacing}
                onChange={(e) => setShowSpacing(e.target.checked)}
                className="accent-amber-500"
              />
              Gaps/Tight
            </label>
            <div className="flex rounded-lg border border-slate-700 bg-slate-900 p-0.5 text-[11px] font-bold">
              {(
                [
                  ["dark", "Night"],
                  ["streets", "Streets"],
                  ["satellite", "Satellite"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMapStyleMode(id)}
                  className={`rounded px-2 py-0.5 transition ${
                    mapStyleMode === id
                      ? "bg-sky-600 text-white"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div ref={mapContainerRef} className="h-[620px] w-full" />

        {/* Live Telemetry Legend */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-950 px-4 py-2 text-[11px] text-slate-300">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> Traccar
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-sky-400" /> PWA GPS
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-purple-400" /> LoRa
            </span>
            <span className="text-amber-300">⚠️ Orange Dashed = Gap &gt;{GAP_THRESHOLD_FT} ft</span>
            <span className="text-rose-300">🔴 Rose Dashed = Tight &lt;{TIGHT_THRESHOLD_FT} ft</span>
          </div>
          <button
            type="button"
            onClick={() =>
              mapRef.current?.flyTo({ center: [-98.4937, 29.4426], zoom: 15.6, pitch: 18 })
            }
            className="font-bold text-sky-400 hover:underline"
          >
            Reset Route View
          </button>
        </div>
      </div>

      {/* Right Rail: Selected Live Vehicle + Auto-Detected Spacing & Exception Rail */}
      <aside className="space-y-3 rounded-xl border border-slate-800 bg-slate-900 p-4 text-xs">
        {selectedFloat && (
          <div className="rounded-xl border border-sky-500/50 bg-slate-950 p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
              Selected Live Vehicle
            </p>
            <p className="mt-1 text-sm font-extrabold text-white">
              {selectedFloat.paradeNumber} • {selectedFloat.entryName}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              {VEHICLE_LABELS[selectedFloat.vehicleType]} • {selectedFloat.lengthFt} ft • GPS:{" "}
              <strong className="text-emerald-400">{selectedFloat.gpsSource}</strong> ({selectedFloat.gpsAgeSec}s • {selectedFloat.batteryPct}% batt)
            </p>

            {/* Driver / Primary Contact & Day-Of Helper Contacts */}
            <div className="mt-2.5 space-y-1.5 rounded-lg border border-slate-800 bg-slate-900/90 p-2.5 text-[11px]">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Day-Of Float Helper
                  </span>
                  <p className="font-bold text-white">{selectedFloat.commsName}</p>
                </div>
                <span
                  className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold ${
                    selectedFloat.smsOptIn
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-amber-500/20 text-amber-300"
                  }`}
                >
                  {selectedFloat.smsOptIn ? "SMS ✓" : "PWA Only"}
                </span>
              </div>
              <a
                href={`tel:${selectedFloat.commsPhone.replace(/\D/g, "")}`}
                className="inline-block font-mono font-bold text-sky-400 hover:underline"
              >
                📞 {selectedFloat.commsPhone}
              </a>

              <div className="border-t border-slate-800 pt-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Primary / Driver Contact
                </span>
                <p className="font-semibold text-slate-200">{selectedFloat.primaryName}</p>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px]">
                  <a
                    href={`tel:${selectedFloat.primaryPhone.replace(/\D/g, "")}`}
                    className="font-mono font-bold text-sky-400 hover:underline"
                  >
                    📞 {selectedFloat.primaryPhone}
                  </a>
                  <span className="truncate text-slate-400">{selectedFloat.primaryEmail}</span>
                </div>
              </div>
            </div>

            <div className="mt-2.5 grid grid-cols-4 gap-1">
              <button
                type="button"
                onClick={() => onSendCommand([selectedFloat.id], "green", null)}
                className="rounded bg-emerald-600 py-1.5 font-black text-white hover:bg-emerald-500"
              >
                GO
              </button>
              <button
                type="button"
                onClick={() => onSendCommand([selectedFloat.id], "yellow", "slower")}
                className="rounded bg-amber-400 py-1.5 font-black text-slate-950 hover:bg-amber-300"
              >
                SLW
              </button>
              <button
                type="button"
                onClick={() => onSendCommand([selectedFloat.id], "green", "faster")}
                className="rounded bg-sky-600 py-1.5 font-black text-white hover:bg-sky-500"
              >
                FST
              </button>
              <button
                type="button"
                onClick={() => onSendCommand([selectedFloat.id], "red", null)}
                className="rounded bg-red-600 py-1.5 font-black text-white hover:bg-red-500"
              >
                HOLD
              </button>
            </div>
          </div>
        )}

        {/* Auto-Detected Traffic Spacing Alerts (Gaps & Tight Spaces) */}
        <div className="space-y-2">
          <p className="font-extrabold uppercase tracking-wider text-amber-400">
            Auto-Detected Traffic Spacing ({spacingAlerts.length})
          </p>
          {spacingAlerts.length === 0 ? (
            <p className="rounded-lg border border-emerald-500/30 bg-emerald-950/30 p-2.5 text-[11px] text-emerald-300">
              ✓ Smooth flow across N. Main Ave — no gaps or tight bunching detected!
            </p>
          ) : (
            <div className="max-h-[210px] space-y-2 overflow-y-auto pr-1">
              {spacingAlerts.map((a) => (
                <div
                  key={a.id}
                  onClick={() =>
                    mapRef.current?.flyTo({ center: a.midCoord, zoom: 17.6, duration: 550 })
                  }
                  className={`cursor-pointer rounded-lg border p-2.5 transition ${
                    a.kind === "gap"
                      ? "border-amber-500/50 bg-amber-950/30 hover:border-amber-400"
                      : "border-rose-500/50 bg-rose-950/35 hover:border-rose-400"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-white">
                      {a.kind === "gap" ? `⚠️ GAP: ${a.gapFt} ft` : `🔴 TIGHT: ${a.gapFt} ft`}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSendCommand(
                          [a.trailingFloat.id],
                          a.kind === "gap" ? "green" : "yellow",
                          a.kind === "gap" ? "faster" : "slower"
                        );
                      }}
                      className={`rounded px-2 py-0.5 text-[10px] font-black ${
                        a.kind === "gap"
                          ? "bg-sky-600 text-white hover:bg-sky-500"
                          : "bg-amber-400 text-slate-950 hover:bg-amber-300"
                      }`}
                    >
                      {a.kind === "gap"
                        ? `Speed Up ${a.trailingFloat.paradeNumber}`
                        : `Slow ${a.trailingFloat.paradeNumber}`}
                    </button>
                  </div>
                  <p className="mt-1 text-[10px] text-slate-300">
                    Between <strong>{a.leadFloat.paradeNumber}</strong> &amp;{" "}
                    <strong>{a.trailingFloat.paradeNumber}</strong> ({shortFloatName(a.trailingFloat.entryName, 22)})
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Fleet Exception Alerts */}
        <div className="space-y-2 border-t border-slate-800 pt-3">
          <p className="font-extrabold uppercase tracking-wider text-rose-400">
            Active Fleet Exceptions
          </p>
          <div className="max-h-[210px] space-y-2 overflow-y-auto pr-1">
            {activeFloats
              .filter((f) => f.helpAlert || f.commandColor === "red" || !f.acked || !f.checkedIn)
              .map((f) => (
                <div
                  key={f.id}
                  onClick={() => flyToFloat(f)}
                  className="cursor-pointer rounded-lg border border-slate-700 bg-slate-950 p-2.5 transition hover:border-sky-400"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-white">
                      {f.paradeNumber} • {shortFloatName(f.entryName, 18)}
                    </span>
                    <span className="shrink-0 rounded bg-rose-600/25 px-1.5 py-0.5 text-[10px] font-bold text-rose-300">
                      {f.helpAlert
                        ? "HELP"
                        : f.commandColor === "red"
                          ? "HELD"
                          : !f.checkedIn
                            ? "UNCHECKED"
                            : "UNACKED"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10px] text-slate-400">
                    {f.helpMessage || `Helper: ${f.commsName} • Tap to locate`}
                  </p>
                </div>
              ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
