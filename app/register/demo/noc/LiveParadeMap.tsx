"use client";

import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import {
  ASHBY_BARRICADE_COORDS,
  DIVISION_MAP,
  SA_PRIDE_ROUTE_COORDS,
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

function feetToLivePixels(lengthFt: number, zoom: number): number {
  const meters = lengthFt * 0.3048;
  const metersPerPx = (156543.03392 * Math.cos((29.442 * Math.PI) / 180)) / Math.pow(2, zoom);
  return Math.max(36, Math.min(110, meters / metersPerPx));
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
  const tripwireMarkersRef = useRef<mapboxgl.Marker[]>([]);

  const [mapStyleMode, setMapStyleMode] = useState<"dark" | "streets" | "satellite">("dark");
  const [simPlaying, setSimPlaying] = useState(true);
  const [simSpeed, setSimSpeed] = useState<1 | 3>(1);
  const [zoomLevel, setZoomLevel] = useState<number>(15.4);
  const [progressMap, setProgressMap] = useState<Record<string, number>>(() =>
    Object.fromEntries(floats.map((f) => [f.id, f.routeProgressPct]))
  );

  const onSelectFloatRef = useRef(onSelectFloat);
  useEffect(() => {
    onSelectFloatRef.current = onSelectFloat;
  }, [onSelectFloat]);

  const activeFloats = floats.filter((f) => !f.archived);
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
            next[f.id] = curr; // Held or broken down -> stays stopped on pavement!
          } else {
            const baseStep =
              f.commandModifier === "faster"
                ? 0.42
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

  function addRouteLayers(map: mapboxgl.Map) {
    if (!map.getSource("live-route")) {
      map.addSource("live-route", {
        type: "geojson",
        data: {
          type: "Feature",
          properties: {},
          geometry: { type: "LineString", coordinates: SA_PRIDE_ROUTE_COORDS },
        },
      });
      map.addLayer({
        id: "live-route-glow",
        type: "line",
        source: "live-route",
        paint: {
          "line-color": "#38bdf8",
          "line-width": 14,
          "line-opacity": 0.2,
        },
        layout: { "line-cap": "round", "line-join": "round" },
      });
      map.addLayer({
        id: "live-route-core",
        type: "line",
        source: "live-route",
        paint: {
          "line-color": "#38bdf8",
          "line-width": 4,
          "line-dasharray": [2, 1.5],
          "line-opacity": 0.9,
        },
      });
    }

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
      center: [-98.4937, 29.4424],
      zoom: 15.4,
      pitch: 20,
    });

    map.addControl(new mapboxgl.NavigationControl({ visualizePitch: true }), "top-right");

    map.on("style.load", () => {
      addRouteLayers(map);
    });

    map.on("zoom", () => {
      setZoomLevel(map.getZoom());
    });

    // Place Virtual Tripwire pills right on the real intersections
    for (const tw of VIRTUAL_TRIPWIRES) {
      const el = document.createElement("div");
      el.style.cssText =
        "background:rgba(15,23,42,0.88);color:#7dd3fc;border:1px solid rgba(56,189,248,0.6);border-radius:999px;padding:2px 7px;font-size:9px;font-weight:800;white-space:nowrap;pointer-events:none;";
      el.textContent = tw.label;
      const m = new mapboxgl.Marker({ element: el, anchor: "left", offset: [18, 0] })
        .setLngLat(tw.coord)
        .addTo(map);
      tripwireMarkersRef.current.push(m);
    }

    mapRef.current = map;
    const markersMap = markersRef.current;
    return () => {
      markersMap.forEach((m) => m.remove());
      markersMap.clear();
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

  // Update real-time Monopoly vehicle markers on the live route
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

      const wrap = document.createElement("div");
      wrap.style.cssText =
        "display:flex;flex-direction:column;align-items:center;cursor:pointer;";
      wrap.title = `${f.paradeNumber} • ${f.entryName} (${VEHICLE_LABELS[f.vehicleType]}) • GPS: ${f.gpsSource}`;

      const pill = document.createElement("div");
      pill.style.cssText = `display:flex;align-items:center;gap:4px;background:${
        f.helpAlert ? "#be123c" : "rgba(2,6,23,0.92)"
      };color:#fff;font-size:9px;font-weight:800;padding:1px 5px;border-radius:4px;border:1px solid ${statusRing};margin-bottom:2px;white-space:nowrap;`;
      pill.innerHTML = `<span style="width:6px;height:6px;border-radius:999px;background:${gpsDotColor};display:inline-block;"></span>${f.paradeNumber}${f.helpAlert ? " HELP!" : ""}`;

      const spriteHolder = document.createElement("div");
      spriteHolder.style.transform = `rotate(${rotDeg}deg)`;
      spriteHolder.style.transformOrigin = "center center";
      spriteHolder.innerHTML = buildMonopolyVehicleSvg({
        vehicleType: f.vehicleType,
        color: lane.color,
        lengthPx,
        paradeNumber: f.paradeNumber,
        selected: isSelected,
        statusRing,
      });

      const existing = markersRef.current.get(f.id);
      if (existing) {
        const el = existing.getElement();
        el.innerHTML = "";
        el.appendChild(pill);
        el.appendChild(spriteHolder);
        existing.setLngLat(coord);
      } else {
        wrap.appendChild(pill);
        wrap.appendChild(spriteHolder);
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
  }, [activeFloats, progressMap, selectedFloatId, zoomLevel]);

  function flyToFloat(entry: DemoFloatEntry) {
    onSelectFloat(entry.id);
    const prog = progressMap[entry.id] ?? entry.routeProgressPct;
    const { coord } = getRoutePointAndHeading(prog);
    mapRef.current?.flyTo({ center: coord, zoom: 17.5, duration: 600 });
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
      {/* Real-Time Mapbox Live Route Panel */}
      <div className="overflow-hidden rounded-xl border border-slate-700 bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950 px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-extrabold text-white">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              Live Parade GPS Feed (PWA + Traccar + LoRa)
            </span>
            <button
              type="button"
              onClick={() => setSimPlaying((p) => !p)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-bold ${
                simPlaying
                  ? "bg-amber-500 text-slate-950 hover:bg-amber-400"
                  : "bg-emerald-600 text-white hover:bg-emerald-500"
              }`}
            >
              {simPlaying ? "⏸ Pause Sim" : "▶ Play Live GPS"}
            </button>
            <button
              type="button"
              onClick={() => setSimSpeed((s) => (s === 1 ? 3 : 1))}
              className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-bold text-sky-300"
            >
              {simSpeed}x Speed
            </button>
            <button
              type="button"
              onClick={() =>
                mapRef.current?.flyTo({ center: [-98.4937, 29.4424], zoom: 15.4, pitch: 20 })
              }
              className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-semibold text-slate-300 hover:text-white"
            >
              Fit Route
            </button>
          </div>

          <div className="flex rounded-lg border border-slate-700 bg-slate-900 p-0.5 text-[11px] font-bold">
            {(
              [
                ["dark", "Night Ops"],
                ["streets", "Street Detail"],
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

        <div ref={mapContainerRef} className="h-[540px] w-full" />

        {/* Live Telemetry Legend */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-950 px-4 py-2 text-[11px] text-slate-300">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-bold text-white">GPS Source Dots:</span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> Traccar Native GPS
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-sky-400" /> PWA Browser GPS
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-purple-400" /> Off-Grid LoRa Bridge
            </span>
          </div>
          <span className="text-[10px] text-slate-400">
            Click any moving Monopoly vehicle to command HOLD / GO live!
          </span>
        </div>
      </div>

      {/* Right Rail: Selected Live Vehicle Command Card + Manage-by-Exception Rail */}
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
              <strong className="text-emerald-400">{selectedFloat.gpsSource}</strong> ({selectedFloat.gpsAgeSec}s ago)
            </p>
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

        <p className="font-extrabold uppercase tracking-wider text-rose-400">
          Manage-by-Exception Rail
        </p>
        <div className="max-h-[380px] space-y-2 overflow-y-auto pr-1">
          {activeFloats
            .filter((f) => f.helpAlert || f.commandColor === "red" || !f.acked || !f.checkedIn)
            .map((f) => (
              <div
                key={f.id}
                onClick={() => flyToFloat(f)}
                className="cursor-pointer rounded-lg border border-slate-700 bg-slate-950 p-3 transition hover:border-sky-400"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-white">
                    {f.paradeNumber} • {f.entryName}
                  </span>
                  <span className="shrink-0 rounded bg-rose-600/25 px-1.5 py-0.5 text-[10px] font-bold text-rose-300">
                    {f.helpAlert
                      ? "NEED HELP"
                      : f.commandColor === "red"
                        ? "HELD"
                        : !f.checkedIn
                          ? "UNCHECKED"
                          : "UNACKED"}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  {f.helpMessage || `Helper: ${f.commsName} • Tap to zoom & command`}
                </p>
              </div>
            ))}
        </div>
      </aside>
    </div>
  );
}
