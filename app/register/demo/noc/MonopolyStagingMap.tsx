"use client";

import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import {
  ASHBY_BARRICADE_COORDS,
  DIVISIONS,
  DIVISION_MAP,
  SA_PRIDE_ROUTE_COORDS,
  getStagedCoord,
  type DemoFloatEntry,
  type DivisionId,
} from "./nocTypes";
import {
  VEHICLE_EMOJI,
  VEHICLE_LABELS,
  buildMapStyle,
  buildMonopolyVehicleSvg,
} from "./vehicleSprites";

type Props = {
  floats: DemoFloatEntry[];
  selectedFloatId: string | null;
  onSelectFloat: (id: string) => void;
  onPlaceFloat: (floatId: string, laneId: DivisionId, offsetFt: number) => void;
  onUnplaceFloat: (floatId: string) => void;
  onAutoPackDivision: (laneId: DivisionId, gapFt: number) => void;
  onAutoPackAll: (gapFt: number) => void;
  onClearDivision: (laneId: DivisionId) => void;
  readOnly?: boolean;
};

/** Snaps any dropped [lng, lat] on the map to the nearest SAC staging street lane & offsetFt. */
function snapLngLatToNearestLane(lng: number, lat: number): { laneId: DivisionId; offsetFt: number } {
  let bestLane: DivisionId = "A";
  let bestDistSq = Infinity;
  let bestT = 0;

  for (const lane of DIVISIONS) {
    const ax = lane.frontCoord[0];
    const ay = lane.frontCoord[1];
    const bx = lane.backCoord[0];
    const by = lane.backCoord[1];
    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy || 1e-12;
    const t = Math.max(0, Math.min(1, ((lng - ax) * dx + (lat - ay) * dy) / lenSq));
    const px = ax + t * dx;
    const py = ay + t * dy;
    const distSq = (lng - px) ** 2 + (lat - py) ** 2;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      bestLane = lane.id;
      bestT = t;
    }
  }

  const offsetFt = Math.round(bestT * DIVISION_MAP[bestLane].capacityFt);
  return { laneId: bestLane, offsetFt };
}

/** Computes realistic pixel length for a vehicle at a given Mapbox zoom level near 29.445°N. */
function feetToMapPixels(lengthFt: number, zoom: number): number {
  const meters = lengthFt * 0.3048;
  const metersPerPx = (156543.03392 * Math.cos((29.445 * Math.PI) / 180)) / Math.pow(2, zoom);
  return Math.max(38, Math.min(130, meters / metersPerPx));
}

export default function MonopolyStagingMap({
  floats,
  selectedFloatId,
  onSelectFloat,
  onPlaceFloat,
  onUnplaceFloat,
  onAutoPackDivision,
  onAutoPackAll,
  onClearDivision,
  readOnly = false,
}: Props) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<Map<string, mapboxgl.Marker>>(new Map());
  const gateMarkersRef = useRef<mapboxgl.Marker[]>([]);

  const [activeDiv, setActiveDiv] = useState<DivisionId>("A");
  const [gapFt, setGapFt] = useState<number>(12);
  const [mapStyleMode, setMapStyleMode] = useState<"streets" | "satellite" | "dark">("streets");
  const [pitch3D, setPitch3D] = useState(false);
  const [showGates, setShowGates] = useState(true);
  const [showBarricades, setShowBarricades] = useState(true);
  const [showGeofences, setShowGeofences] = useState(true);
  const [placingFloatId, setPlacingFloatId] = useState<string | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(17.1);

  const placingFloatIdRef = useRef<string | null>(null);
  const onPlaceFloatRef = useRef(onPlaceFloat);
  const onSelectFloatRef = useRef(onSelectFloat);
  const readOnlyRef = useRef(readOnly);

  useEffect(() => {
    placingFloatIdRef.current = placingFloatId;
    onPlaceFloatRef.current = onPlaceFloat;
    onSelectFloatRef.current = onSelectFloat;
    readOnlyRef.current = readOnly;
  }, [placingFloatId, onPlaceFloat, onSelectFloat, readOnly]);

  const activeFloats = floats.filter((f) => !f.archived);
  const unplacedInDiv = activeFloats.filter(
    (f) => f.placedLaneId === null && f.division === activeDiv
  );
  const allUnplacedCount = activeFloats.filter((f) => f.placedLaneId === null).length;

  function computeLaneUsage(laneId: DivisionId) {
    const laneFloats = activeFloats.filter((f) => f.placedLaneId === laneId);
    if (laneFloats.length === 0) return { usedFt: 0, count: 0, overflow: false };
    const totalLength = laneFloats.reduce((sum, f) => sum + f.lengthFt, 0);
    const totalWithGaps = totalLength + Math.max(0, laneFloats.length - 1) * gapFt;
    const maxEnd = Math.max(...laneFloats.map((f) => f.laneOffsetFt + f.lengthFt));
    const usedFt = Math.max(totalWithGaps, maxEnd);
    const cap = DIVISION_MAP[laneId].capacityFt;
    return { usedFt: Math.round(usedFt), count: laneFloats.length, overflow: usedFt > cap };
  }

  function addStreetOverlays(map: mapboxgl.Map) {
    // 1. Parade Step-Off Route Line (N. Main Ave Southbound)
    if (!map.getSource("sa-route-line")) {
      map.addSource("sa-route-line", {
        type: "geojson",
        data: {
          type: "Feature",
          properties: {},
          geometry: { type: "LineString", coordinates: SA_PRIDE_ROUTE_COORDS },
        },
      });
      map.addLayer({
        id: "sa-route-line-layer",
        type: "line",
        source: "sa-route-line",
        paint: {
          "line-color": "#facc15",
          "line-width": 5,
          "line-dasharray": [2, 1.5],
          "line-opacity": 0.85,
        },
      });
    }

    // 2. Color-Coded SAC Staging Lanes (Div A-F)
    if (!map.getSource("sac-staging-lanes")) {
      map.addSource("sac-staging-lanes", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: DIVISIONS.map((d) => ({
            type: "Feature" as const,
            properties: {
              id: d.id,
              color: d.color,
              label: `DIV ${d.id} • ${d.streetName}`,
            },
            geometry: {
              type: "LineString" as const,
              coordinates: [d.backCoord, d.frontCoord],
            },
          })),
        },
      });
      map.addLayer({
        id: "sac-staging-lanes-halo",
        type: "line",
        source: "sac-staging-lanes",
        paint: {
          "line-color": ["get", "color"],
          "line-width": 16,
          "line-opacity": 0.24,
        },
        layout: { "line-cap": "round" },
      });
      map.addLayer({
        id: "sac-staging-lanes-core",
        type: "line",
        source: "sac-staging-lanes",
        paint: {
          "line-color": ["get", "color"],
          "line-width": 4,
          "line-opacity": 0.9,
        },
        layout: { "line-cap": "round" },
      });
    }

    // 3. Dashed 175 ft GPS Check-In Geofence Corridors
    if (!map.getSource("sac-geofences")) {
      map.addSource("sac-geofences", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: DIVISIONS.map((d) => ({
            type: "Feature" as const,
            properties: { id: d.id },
            geometry: {
              type: "LineString" as const,
              coordinates: [d.backCoord, d.frontCoord],
            },
          })),
        },
      });
      map.addLayer({
        id: "sac-geofences-layer",
        type: "line",
        source: "sac-geofences",
        paint: {
          "line-color": "#38bdf8",
          "line-width": 26,
          "line-opacity": 0.14,
          "line-dasharray": [1.5, 1.5],
        },
        layout: { "line-cap": "round" },
      });
    }

    // 4. Red SAPD Barricade across W. Ashby Pl
    if (!map.getSource("sapd-barricade")) {
      map.addSource("sapd-barricade", {
        type: "geojson",
        data: {
          type: "Feature",
          properties: {},
          geometry: { type: "LineString", coordinates: ASHBY_BARRICADE_COORDS },
        },
      });
      map.addLayer({
        id: "sapd-barricade-layer",
        type: "line",
        source: "sapd-barricade",
        paint: {
          "line-color": "#ef4444",
          "line-width": 7,
          "line-dasharray": [1.2, 1],
          "line-opacity": 0.95,
        },
      });
    }
  }

  // Initialize Mapbox GL JS once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;
    const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || "";
    const hasToken = token.trim().length > 0;
    if (hasToken) {
      mapboxgl.accessToken = token;
    }

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: buildMapStyle("streets", hasToken) as mapboxgl.StyleSpecification | string,
      center: [-98.4951, 29.4457],
      zoom: 17.1,
      pitch: 0,
      bearing: 0,
      attributionControl: true,
    });

    map.addControl(new mapboxgl.NavigationControl({ visualizePitch: true }), "top-right");

    map.on("style.load", () => {
      addStreetOverlays(map);
    });

    map.on("zoom", () => {
      setZoomLevel(map.getZoom());
    });

    map.on("click", (e) => {
      if (readOnlyRef.current || !placingFloatIdRef.current) return;
      const snapped = snapLngLatToNearestLane(e.lngLat.lng, e.lngLat.lat);
      onPlaceFloatRef.current(placingFloatIdRef.current, snapped.laneId, snapped.offsetFt);
      setPlacingFloatId(null);
    });

    mapRef.current = map;
    const markersMap = markersRef.current;
    return () => {
      markersMap.forEach((m) => m.remove());
      markersMap.clear();
      gateMarkersRef.current.forEach((m) => m.remove());
      gateMarkersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, []);

  const didInitStyleRef = useRef(false);
  // Switch map style (Detailed Streets / Satellite Aerial / Night Ops Dark)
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

  // Toggle 3D Street Tilt
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({ pitch: pitch3D ? 48 : 0, duration: 500 });
  }, [pitch3D]);

  // Toggle Overlay Layer visibility (Barricades & Geofences)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    if (map.getLayer("sapd-barricade-layer")) {
      map.setLayoutProperty(
        "sapd-barricade-layer",
        "visibility",
        showBarricades ? "visible" : "none"
      );
    }
    if (map.getLayer("sac-geofences-layer")) {
      map.setLayoutProperty(
        "sac-geofences-layer",
        "visibility",
        showGeofences ? "visible" : "none"
      );
    }
  }, [showBarricades, showGeofences, mapStyleMode]);

  // Render Green Gate Markers + Red Ashby Barricade Label
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    gateMarkersRef.current.forEach((m) => m.remove());
    gateMarkersRef.current = [];

    if (showGates) {
      for (const lane of DIVISIONS) {
        const el = document.createElement("div");
        el.className =
          "pointer-events-none rounded-full border-2 border-white bg-[#009040] px-2 py-0.5 text-[10px] font-black text-white shadow-md";
        el.textContent = `GATE ${lane.id}`;
        const m = new mapboxgl.Marker({ element: el, anchor: "center" })
          .setLngLat(lane.backCoord)
          .addTo(map);
        gateMarkersRef.current.push(m);
      }
    }

    if (showBarricades) {
      const el = document.createElement("div");
      el.className =
        "pointer-events-none rounded bg-red-600 px-2 py-0.5 text-[10px] font-black text-white shadow-md ring-1 ring-white";
      el.textContent = "✕ W. ASHBY CLOSED (SAPD)";
      const m = new mapboxgl.Marker({ element: el, anchor: "center" })
        .setLngLat([-98.49525, 29.444926])
        .addTo(map);
      gateMarkersRef.current.push(m);
    }
  }, [showGates, showBarricades]);

  // Render & Sync True-to-Scale Representative Monopoly Vehicle Markers on the Real Streets!
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const placed = floats.filter((f) => !f.archived && f.placedLaneId !== null);
    const activeIds = new Set(placed.map((f) => f.id));

    // Remove markers no longer placed
    markersRef.current.forEach((marker, id) => {
      if (!activeIds.has(id)) {
        marker.remove();
        markersRef.current.delete(id);
      }
    });

    for (const f of placed) {
      const laneId = f.placedLaneId!;
      const lane = DIVISION_MAP[laneId];
      const coord = getStagedCoord(laneId, f.laneOffsetFt);
      const lengthPx = feetToMapPixels(f.lengthFt, zoomLevel);
      const rotDeg = lane.headingDeg - 90; // SVG points East (+X = 90°)
      const isSelected = selectedFloatId === f.id;

      const wrap = document.createElement("div");
      wrap.style.display = "flex";
      wrap.style.flexDirection = "column";
      wrap.style.alignItems = "center";
      wrap.style.cursor = readOnly ? "pointer" : "grab";
      wrap.title = `${f.paradeNumber} • ${f.entryName} (${VEHICLE_LABELS[f.vehicleType]}, ${f.lengthFt} ft)`;

      const badge = document.createElement("div");
      badge.style.cssText =
        "background:rgba(2,6,23,0.92);color:#fff;font-size:9px;font-weight:800;padding:1px 5px;border-radius:4px;white-space:nowrap;margin-bottom:2px;border:1px solid rgba(255,255,255,0.28);line-height:1.2;";
      badge.textContent = `${f.paradeNumber} • ${f.lengthFt}'${f.heightFt > 13.5 ? " ⚠️" : ""}`;

      const spriteHolder = document.createElement("div");
      spriteHolder.style.transform = `rotate(${rotDeg}deg)`;
      spriteHolder.style.transformOrigin = "center center";
      spriteHolder.innerHTML = buildMonopolyVehicleSvg({
        vehicleType: f.vehicleType,
        color: lane.color,
        lengthPx,
        paradeNumber: f.paradeNumber,
        selected: isSelected,
      });

      wrap.appendChild(badge);
      wrap.appendChild(spriteHolder);

      wrap.addEventListener("click", (ev) => {
        ev.stopPropagation();
        onSelectFloatRef.current(f.id);
      });

      const existing = markersRef.current.get(f.id);
      if (existing) {
        existing.remove();
      }

      const marker = new mapboxgl.Marker({
        element: wrap,
        anchor: "center",
        draggable: !readOnly,
      })
        .setLngLat(coord)
        .addTo(map);

      if (!readOnly) {
        marker.on("dragend", () => {
          const pos = marker.getLngLat();
          const snapped = snapLngLatToNearestLane(pos.lng, pos.lat);
          onPlaceFloatRef.current(f.id, snapped.laneId, snapped.offsetFt);
        });
      }

      markersRef.current.set(f.id, marker);
    }
  }, [floats, selectedFloatId, zoomLevel, readOnly]);

  function flyToDivision(laneId: DivisionId) {
    setActiveDiv(laneId);
    const lane = DIVISION_MAP[laneId];
    mapRef.current?.flyTo({
      center: [
        (lane.frontCoord[0] + lane.backCoord[0]) / 2,
        (lane.frontCoord[1] + lane.backCoord[1]) / 2,
      ],
      zoom: 17.8,
      duration: 650,
    });
  }

  return (
    <div className="space-y-4">
      {/* Top Toolbar: Division Capacity Pills + Real Map Style Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-700 bg-slate-900 p-3.5 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 font-bold text-slate-300">Zoom to Div:</span>
          {DIVISIONS.map((d) => {
            const usage = computeLaneUsage(d.id);
            const active = activeDiv === d.id;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => flyToDivision(d.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-bold transition ${
                  active
                    ? "bg-white text-slate-950 shadow-xs"
                    : "border border-slate-700 bg-slate-950 text-slate-200 hover:border-slate-500"
                }`}
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: d.color }} />
                Div {d.id}
                <span
                  className={`rounded px-1 text-[10px] ${
                    usage.overflow
                      ? "bg-rose-600 text-white"
                      : active
                        ? "bg-slate-200 text-slate-800"
                        : "bg-slate-800 text-slate-400"
                  }`}
                >
                  {usage.usedFt}/{d.capacityFt}ft
                </span>
              </button>
            );
          })}
        </div>

        {/* Map View Mode Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-slate-700 bg-slate-950 p-0.5 text-[11px] font-bold">
            {(
              [
                ["streets", "Street Detail"],
                ["satellite", "Satellite Aerial"],
                ["dark", "Night Dark"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setMapStyleMode(id)}
                className={`rounded-md px-2.5 py-1 transition ${
                  mapStyleMode === id
                    ? "bg-sky-600 text-white"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setPitch3D((p) => !p)}
            className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
              pitch3D
                ? "bg-purple-600 text-white"
                : "border border-slate-700 bg-slate-950 text-slate-300 hover:text-white"
            }`}
          >
            {pitch3D ? "3D Tilt ON" : "3D Tilt"}
          </button>
        </div>
      </div>

      {/* Main Split: Unplaced Float Tray (hidden in Read-Only) + Real Mapbox SAC Staging Map */}
      <div className={readOnly ? "grid gap-4" : "grid gap-4 lg:grid-cols-[270px_1fr]"}>
        {!readOnly && (
          <div className="flex flex-col justify-between rounded-xl border border-slate-700 bg-slate-900 p-4 text-xs">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="font-bold text-white">
                  Unplaced in Div {activeDiv} ({unplacedInDiv.length})
                </p>
                <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300">
                  Total unplaced: {allUnplacedCount}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-2">
                <span className="text-[11px] text-slate-400">Bumper Gap:</span>
                <div className="flex gap-1">
                  {[8, 12, 18].map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGapFt(g)}
                      className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                        gapFt === g
                          ? "bg-sky-600 text-white"
                          : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                      }`}
                    >
                      {g}ft
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onAutoPackDivision(activeDiv, gapFt)}
                  className="rounded-lg bg-emerald-600 px-2.5 py-2 text-[11px] font-extrabold text-white transition hover:bg-emerald-500"
                >
                  ⚡ Auto-Pack Div {activeDiv}
                </button>
                <button
                  type="button"
                  onClick={() => onAutoPackAll(gapFt)}
                  className="rounded-lg bg-sky-600 px-2.5 py-2 text-[11px] font-extrabold text-white transition hover:bg-sky-500"
                >
                  ⚡ Auto-Pack ALL
                </button>
              </div>

              {placingFloatId && (
                <div className="rounded-lg border border-amber-400 bg-amber-950/70 p-2.5 text-[11px] font-bold text-amber-200">
                  Click any SAC street on the map to drop{" "}
                  <span className="underline">
                    {activeFloats.find((f) => f.id === placingFloatId)?.paradeNumber}
                  </span>{" "}
                  — it snaps automatically to the curb &amp; saves GPS!
                  <button
                    type="button"
                    onClick={() => setPlacingFloatId(null)}
                    className="mt-1.5 block text-[10px] text-amber-300 underline"
                  >
                    Cancel placement
                  </button>
                </div>
              )}

              <div className="max-h-[300px] space-y-2 overflow-y-auto pr-1">
                {unplacedInDiv.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-700 p-3 text-center text-[11px] text-slate-400">
                    All Division {activeDiv} vehicles are staged on real streets! Drag any vehicle
                    marker on the map to reposition it.
                  </p>
                ) : (
                  unplacedInDiv.map((f) => (
                    <div
                      key={f.id}
                      onClick={() => {
                        setPlacingFloatId(f.id);
                        onSelectFloat(f.id);
                      }}
                      className={`cursor-pointer rounded-lg border p-2.5 transition ${
                        placingFloatId === f.id
                          ? "border-amber-400 bg-amber-950/40"
                          : "border-slate-700 bg-slate-950 hover:border-sky-500"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-white">
                          {VEHICLE_EMOJI[f.vehicleType]} {f.paradeNumber}
                        </span>
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-300">
                          {f.lengthFt} ft
                        </span>
                      </div>
                      <p className="mt-1 truncate text-[11px] text-slate-300">{f.entryName}</p>
                      <p className="mt-0.5 text-[10px] text-slate-500">
                        {VEHICLE_LABELS[f.vehicleType]} • Click then tap street
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="mt-3 space-y-2 border-t border-slate-800 pt-3">
              <div className="flex flex-wrap gap-3 text-[11px] text-slate-300">
                <label className="flex cursor-pointer items-center gap-1">
                  <input
                    type="checkbox"
                    checked={showGates}
                    onChange={(e) => setShowGates(e.target.checked)}
                    className="accent-emerald-500"
                  />
                  Gates
                </label>
                <label className="flex cursor-pointer items-center gap-1">
                  <input
                    type="checkbox"
                    checked={showBarricades}
                    onChange={(e) => setShowBarricades(e.target.checked)}
                    className="accent-rose-500"
                  />
                  Barricades
                </label>
                <label className="flex cursor-pointer items-center gap-1">
                  <input
                    type="checkbox"
                    checked={showGeofences}
                    onChange={(e) => setShowGeofences(e.target.checked)}
                    className="accent-sky-500"
                  />
                  Geofences
                </label>
              </div>
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => onClearDivision(activeDiv)}
                  className="text-[11px] font-semibold text-rose-400 hover:underline"
                >
                  Clear Div {activeDiv}
                </button>
                {selectedFloatId &&
                  activeFloats.find((f) => f.id === selectedFloatId)?.placedLaneId && (
                    <button
                      type="button"
                      onClick={() => onUnplaceFloat(selectedFloatId)}
                      className="text-[11px] font-semibold text-amber-300 hover:underline"
                    >
                      Pull Selected Off Map
                    </button>
                  )}
              </div>
            </div>
          </div>
        )}

        {/* Real Mapbox GL JS Map Canvas */}
        <div className="overflow-hidden rounded-xl border border-slate-700 bg-slate-950 shadow-inner">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950 px-4 py-2 text-xs">
            <span className="font-extrabold text-white">
              San Antonio College (SAC) Real Street Staging Map — Zoom {zoomLevel.toFixed(1)}
            </span>
            <span className="text-[11px] text-slate-400">
              {readOnly
                ? "Read-Only Review — Pan/zoom real streets & click any Monopoly vehicle to inspect"
                : "Drag any Monopoly vehicle directly along real SAC streets — snaps to curb & auto-saves GPS"}
            </span>
          </div>

          <div ref={mapContainerRef} className="h-[510px] w-full" />

          {/* Representative Monopoly Vehicle Legend */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-900 px-4 py-2.5 text-[11px] text-slate-300">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-bold text-white">Vehicle Types:</span>
              <span>🚓 Police Cruiser</span>
              <span>🚒 Fire Ladder Truck</span>
              <span>🌈 Pride Float + Tow</span>
              <span>🛻 Pickup Truck</span>
              <span>🎺 Marching Band</span>
              <span>🏍️ Motorcycles</span>
              <span>🚶 Walkers</span>
            </div>
            <span className="font-mono text-[10px] text-sky-300">
              Scaled to real feet • Snap-to-curb GPS
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
