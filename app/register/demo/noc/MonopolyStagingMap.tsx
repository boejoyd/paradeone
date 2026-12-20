"use client";

import { useState } from "react";
import {
  DIVISIONS,
  DIVISION_MAP,
  type DemoFloatEntry,
  type DivisionId,
  type VehicleType,
} from "./nocTypes";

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

const VEHICLE_EMOJI: Record<VehicleType, string> = {
  float: "🌈",
  fire_truck: "🚒",
  truck: "🛻",
  motorcycle: "🏍️",
  walking_group: "🚶",
};

/** Renders a cute top-down Monopoly-style vehicle scaled to its exact pixel width! */
function ScaledCartoonVehicle({
  entry,
  x,
  y,
  w,
  color,
  selected,
  readOnly,
  onClick,
  onDragStart,
}: {
  entry: DemoFloatEntry;
  x: number;
  y: number;
  w: number;
  color: string;
  selected: boolean;
  readOnly: boolean;
  onClick: () => void;
  onDragStart: () => void;
}) {
  const h = 28;
  const topY = y - h / 2;
  const clampedW = Math.max(30, w);

  return (
    <g
      transform={`translate(${x}, ${topY})`}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onMouseDown={() => {
        if (!readOnly) onDragStart();
      }}
      className={readOnly ? "cursor-pointer" : "cursor-grab active:cursor-grabbing"}
    >
      {/* Selection Halo */}
      {selected && (
        <rect
          x={-4}
          y={-4}
          width={clampedW + 8}
          height={h + 8}
          rx={8}
          fill="none"
          stroke="#facc15"
          strokeWidth={2.5}
        />
      )}

      {/* Soft Drop Shadow */}
      <rect x={2} y={3} width={clampedW} height={h} rx={6} fill="rgba(0,0,0,0.35)" />

      {entry.vehicleType === "float" && (
        <>
          {/* Tow cab on the right (facing front/east toward N. Main) */}
          <rect
            x={clampedW - 14}
            y={4}
            width={14}
            height={h - 8}
            rx={3}
            fill="#f8fafc"
            stroke="#0f172a"
            strokeWidth={1.2}
          />
          <rect x={clampedW - 5} y={6} width={3} height={h - 12} rx={1} fill="#38bdf8" />
          {/* Decorated flatbed trailer with rainbow trim */}
          <rect
            x={0}
            y={1}
            width={Math.max(18, clampedW - 15)}
            height={h - 2}
            rx={5}
            fill={color}
            stroke="#ffffff"
            strokeWidth={1.4}
          />
          <rect x={2} y={2} width={Math.max(14, clampedW - 19)} height={3} rx={1} fill="#f01030" />
          <rect x={2} y={h - 5} width={Math.max(14, clampedW - 19)} height={3} rx={1} fill="#f09000" />
        </>
      )}

      {entry.vehicleType === "fire_truck" && (
        <>
          <rect
            x={0}
            y={1}
            width={clampedW}
            height={h - 2}
            rx={5}
            fill="#dc2626"
            stroke="#ffffff"
            strokeWidth={1.5}
          />
          {/* Ladder bars */}
          <line x1={6} y1={10} x2={clampedW - 14} y2={10} stroke="#e2e8f0" strokeWidth={2} />
          <line x1={6} y1={18} x2={clampedW - 14} y2={18} stroke="#e2e8f0" strokeWidth={2} />
          <rect x={clampedW - 9} y={5} width={5} height={h - 10} rx={1} fill="#bae6fd" />
        </>
      )}

      {entry.vehicleType === "truck" && (
        <>
          <rect
            x={0}
            y={2}
            width={clampedW}
            height={h - 4}
            rx={5}
            fill={color}
            stroke="#ffffff"
            strokeWidth={1.4}
          />
          <rect x={4} y={5} width={Math.max(8, clampedW * 0.45)} height={h - 10} rx={2} fill="rgba(15,23,42,0.35)" />
          <rect x={clampedW - 11} y={5} width={5} height={h - 10} rx={1.5} fill="#e0f2fe" />
        </>
      )}

      {entry.vehicleType === "motorcycle" && (
        <>
          <rect
            x={0}
            y={2}
            width={clampedW}
            height={h - 4}
            rx={12}
            fill={color}
            fillOpacity={0.85}
            stroke="#ffffff"
            strokeDasharray="3 2"
            strokeWidth={1.3}
          />
          <circle cx={clampedW * 0.3} cy={9} r={3} fill="#ffffff" />
          <circle cx={clampedW * 0.7} cy={9} r={3} fill="#ffffff" />
          <circle cx={clampedW * 0.3} cy={19} r={3} fill="#ffffff" />
          <circle cx={clampedW * 0.7} cy={19} r={3} fill="#ffffff" />
        </>
      )}

      {entry.vehicleType === "walking_group" && (
        <>
          <rect
            x={0}
            y={2}
            width={clampedW}
            height={h - 4}
            rx={6}
            fill={color}
            fillOpacity={0.28}
            stroke="#ffffff"
            strokeDasharray="4 2"
            strokeWidth={1.4}
          />
          <circle cx={clampedW * 0.28} cy={10} r={2.5} fill="#fde047" />
          <circle cx={clampedW * 0.52} cy={10} r={2.5} fill="#f472b6" />
          <circle cx={clampedW * 0.74} cy={10} r={2.5} fill="#38bdf8" />
          <circle cx={clampedW * 0.36} cy={19} r={2.5} fill="#4ade80" />
          <circle cx={clampedW * 0.64} cy={19} r={2.5} fill="#fb923c" />
        </>
      )}

      {/* Parade Number + Length Label Pill */}
      <rect
        x={Math.max(2, clampedW / 2 - 22)}
        y={h / 2 - 7}
        width={44}
        height={14}
        rx={4}
        fill="rgba(2,6,23,0.86)"
      />
      <text
        x={clampedW / 2}
        y={h / 2 + 3}
        fill="#ffffff"
        fontSize={8.5}
        fontWeight="bold"
        textAnchor="middle"
      >
        {entry.paradeNumber}
      </text>

      {/* Length Tag below */}
      <text
        x={clampedW / 2}
        y={h + 9}
        fill="#cbd5e1"
        fontSize={7.5}
        fontWeight="bold"
        textAnchor="middle"
      >
        {entry.lengthFt} ft{entry.heightFt > 13.5 ? " ⚠️" : ""}
      </text>
    </g>
  );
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
  const [activeDiv, setActiveDiv] = useState<DivisionId>("B");
  const [gapFt, setGapFt] = useState<number>(10);
  const [showGates, setShowGates] = useState(true);
  const [showBarricades, setShowBarricades] = useState(true);
  const [showGeofences, setShowGeofences] = useState(true);
  const [draggingFloatId, setDraggingFloatId] = useState<string | null>(null);
  const [isMouseDragging, setIsMouseDragging] = useState(false);
  const [hoverLaneId, setHoverLaneId] = useState<DivisionId | null>(null);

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

  function handleLaneClickOrDrop(
    e: React.MouseEvent<SVGRectElement>,
    laneId: DivisionId
  ) {
    if (readOnly || !draggingFloatId) return;
    const lane = DIVISION_MAP[laneId];
    const svg = e.currentTarget.ownerSVGElement;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * 760;
    const draggedEntry = activeFloats.find((f) => f.id === draggingFloatId);
    const entryLen = draggedEntry?.lengthFt ?? 30;
    // Front of lane (offset 0) is on the RIGHT (closest to N. Main Ave step-off)
    const distFromRightPx = Math.max(0, lane.laneX + lane.laneWidthPx - clickX);
    const rawOffsetFt = (distFromRightPx / lane.laneWidthPx) * lane.capacityFt - entryLen / 2;
    const offsetFt = Math.max(0, Math.min(lane.capacityFt - 10, Math.round(rawOffsetFt)));
    onPlaceFloat(draggingFloatId, laneId, offsetFt);
    setDraggingFloatId(null);
    setIsMouseDragging(false);
    setHoverLaneId(null);
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-700 bg-slate-900 p-3.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-slate-300">Focus Division:</span>
          {DIVISIONS.map((d) => {
            const usage = computeLaneUsage(d.id);
            const active = activeDiv === d.id;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => setActiveDiv(d.id)}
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

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-300">
          <label className="flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={showGates}
              onChange={(e) => setShowGates(e.target.checked)}
              className="accent-emerald-500"
            />
            Green Gates
          </label>
          <label className="flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={showBarricades}
              onChange={(e) => setShowBarricades(e.target.checked)}
              className="accent-rose-500"
            />
            SAPD Barricades
          </label>
          <label className="flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={showGeofences}
              onChange={(e) => setShowGeofences(e.target.checked)}
              className="accent-sky-500"
            />
            175 ft GPS Geofences
          </label>
        </div>
      </div>

      {/* Main Split: Left Unplaced Float Tray (hidden in Read-Only) + Right True-to-Scale Street Map */}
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
                <span className="text-[11px] text-slate-400">Bumper Safety Gap:</span>
                <div className="flex gap-1">
                  {[5, 10, 15].map((g) => (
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

              {draggingFloatId && (
                <div className="rounded-lg border border-amber-400 bg-amber-950/70 p-2.5 text-[11px] font-bold text-amber-200">
                  Placement Mode Active: Click any street lane on the map to drop{" "}
                  <span className="underline">
                    {activeFloats.find((f) => f.id === draggingFloatId)?.paradeNumber}
                  </span>{" "}
                  at that exact spot!
                  <button
                    type="button"
                    onClick={() => {
                      setDraggingFloatId(null);
                      setIsMouseDragging(false);
                    }}
                    className="mt-1.5 block text-[10px] text-amber-300 underline"
                  >
                    Cancel placement
                  </button>
                </div>
              )}

              <div className="max-h-[290px] space-y-2 overflow-y-auto pr-1">
                {unplacedInDiv.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-700 p-3 text-center text-[11px] text-slate-400">
                    All Division {activeDiv} floats are placed on the map! Click any placed truck to
                    reposition it or inspect its auto-saved GPS spot.
                  </p>
                ) : (
                  unplacedInDiv.map((f) => (
                    <div
                      key={f.id}
                      onClick={() => {
                        setDraggingFloatId(f.id);
                        onSelectFloat(f.id);
                      }}
                      className={`cursor-pointer rounded-lg border p-2.5 transition ${
                        draggingFloatId === f.id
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
                        Click then tap a street lane to place
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-slate-800 pt-3">
              <button
                type="button"
                onClick={() => onClearDivision(activeDiv)}
                className="text-[11px] font-semibold text-rose-400 hover:underline"
              >
                Clear Div {activeDiv} Lane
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
        )}

        {/* Interactive True-to-Scale SAC Street Map Canvas */}
        <div className="overflow-hidden rounded-xl border border-slate-700 bg-[#0b1220] shadow-inner">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950 px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-white">
                San Antonio College (SAC) True-to-Scale Staging Map
              </span>
              <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-sky-300">
                1 px ≈ 0.39 ft • Auto-GPS Sync
              </span>
            </div>
            <span className="text-[11px] text-slate-400">
              {readOnly
                ? "Read-Only Review Mode — Click any float truck to inspect specs & GPS pin"
                : "Click any float truck to drag/move or inspect • Click ⚡ Auto-Pack to pack nose-to-tail"}
            </span>
          </div>

          <div className="overflow-x-auto p-3">
            <svg
              viewBox="0 0 760 450"
              className="mx-auto w-full min-w-[660px] rounded-lg border border-slate-800 bg-[#0d172a]"
              onMouseUp={() => {
                if (isMouseDragging && !hoverLaneId) {
                  setDraggingFloatId(null);
                  setIsMouseDragging(false);
                }
              }}
            >
              {/* Subtle Street Grid Background */}
              <defs>
                <pattern id="sacGrid" width="30" height="30" patternUnits="userSpaceOnUse">
                  <path
                    d="M 30 0 L 0 0 0 30"
                    fill="none"
                    stroke="rgba(148,163,184,0.08)"
                    strokeWidth="1"
                  />
                </pattern>
              </defs>
              <rect width="760" height="450" fill="url(#sacGrid)" />

              {/* Vertical Main Arteries: Belknap Pl (West) & N. Main Ave (East -> Parade Start) */}
              <rect x={44} y={10} width={34} height={430} fill="#1e293b" />
              <text
                x={61}
                y={230}
                fill="#94a3b8"
                fontSize={10}
                fontWeight="bold"
                textAnchor="middle"
                transform="rotate(-90 61 230)"
              >
                BELKNAP PL (LOAD-IN ENTRY)
              </text>

              <rect x={645} y={10} width={44} height={430} fill="#1e293b" />
              <line
                x1={667}
                y1={14}
                x2={667}
                y2={436}
                stroke="#facc15"
                strokeDasharray="8 6"
                strokeWidth={2}
              />
              <text
                x={667}
                y={230}
                fill="#fde047"
                fontSize={11}
                fontWeight="bold"
                textAnchor="middle"
                transform="rotate(90 667 230)"
              >
                N. MAIN AVE → PARADE STEP-OFF (9:00 PM SOUTHBOUND)
              </text>

              {/* Red SAPD Barricade on Ashby Pl */}
              {showBarricades && (
                <g>
                  <rect x={28} y={14} width={66} height={18} rx={4} fill="#dc2626" />
                  <text x={61} y={26} fill="#ffffff" fontSize={8.5} fontWeight="bold" textAnchor="middle">
                    ✕ ASHBY CLOSED
                  </text>
                  <rect x={636} y={14} width={62} height={18} rx={4} fill="#dc2626" />
                  <text x={667} y={26} fill="#ffffff" fontSize={8.5} fontWeight="bold" textAnchor="middle">
                    SAPD HOLD
                  </text>
                </g>
              )}

              {/* 6 Division Staging Lanes */}
              {DIVISIONS.map((lane) => {
                const usage = computeLaneUsage(lane.id);
                const laneFloats = activeFloats
                  .filter((f) => f.placedLaneId === lane.id)
                  .sort((a, b) => a.laneOffsetFt - b.laneOffsetFt);
                const pxPerFt = lane.laneWidthPx / lane.capacityFt;
                const isHovered = hoverLaneId === lane.id && draggingFloatId !== null;

                return (
                  <g key={lane.id}>
                    {/* Street Lane Strip */}
                    <rect
                      x={lane.laneX}
                      y={lane.laneY - 22}
                      width={lane.laneWidthPx}
                      height={44}
                      rx={8}
                      fill={
                        isHovered
                          ? "rgba(56,189,248,0.2)"
                          : usage.overflow
                            ? "rgba(220,38,38,0.16)"
                            : "rgba(30,41,59,0.9)"
                      }
                      stroke={
                        isHovered
                          ? "#38bdf8"
                          : usage.overflow
                            ? "#ef4444"
                            : activeDiv === lane.id
                              ? lane.color
                              : "#334155"
                      }
                      strokeWidth={activeDiv === lane.id || isHovered ? 2 : 1.2}
                      onMouseEnter={() => {
                        if (draggingFloatId) setHoverLaneId(lane.id);
                      }}
                      onMouseLeave={() => {
                        if (hoverLaneId === lane.id) setHoverLaneId(null);
                      }}
                      onClick={(e) => {
                        if (!isMouseDragging) handleLaneClickOrDrop(e, lane.id);
                      }}
                      onMouseUp={(e) => {
                        if (isMouseDragging) handleLaneClickOrDrop(e, lane.id);
                      }}
                      className={draggingFloatId && !readOnly ? "cursor-crosshair" : ""}
                    />

                    {/* Street Name + Capacity Header */}
                    <text
                      x={lane.laneX + 8}
                      y={lane.laneY - 26}
                      fill={lane.color}
                      fontSize={9.5}
                      fontWeight="bold"
                    >
                      DIV {lane.id} • {lane.streetName}
                    </text>
                    <text
                      x={lane.laneX + lane.laneWidthPx - 6}
                      y={lane.laneY - 26}
                      fill={usage.overflow ? "#f87171" : "#94a3b8"}
                      fontSize={9}
                      fontWeight="bold"
                      textAnchor="end"
                    >
                      {usage.overflow
                        ? `OVERFLOW! ${usage.usedFt} / ${lane.capacityFt} ft`
                        : `${usage.usedFt} / ${lane.capacityFt} ft (${lane.capacityFt - usage.usedFt} ft spare)`}
                    </text>

                    {/* Green Gate Pin */}
                    {showGates && (
                      <g>
                        <circle
                          cx={lane.laneX - 14}
                          cy={lane.laneY}
                          r={9}
                          fill="#009040"
                          stroke="#ffffff"
                          strokeWidth={1.5}
                        />
                        <text
                          x={lane.laneX - 14}
                          y={lane.laneY + 3}
                          fill="#ffffff"
                          fontSize={8}
                          fontWeight="bold"
                          textAnchor="middle"
                        >
                          G{lane.id}
                        </text>
                      </g>
                    )}

                    {/* Optional GPS Check-In Geofence Circle around lane */}
                    {showGeofences && laneFloats.length > 0 && (
                      <rect
                        x={lane.laneX + 4}
                        y={lane.laneY - 19}
                        width={Math.min(lane.laneWidthPx - 8, usage.usedFt * pxPerFt + 14)}
                        height={38}
                        rx={14}
                        fill="none"
                        stroke="#38bdf8"
                        strokeOpacity={0.45}
                        strokeDasharray="4 4"
                        strokeWidth={1.2}
                        pointerEvents="none"
                      />
                    )}

                    {/* True-to-Scale Placed Float Trucks */}
                    {laneFloats.map((f) => {
                      const truckW = f.lengthFt * pxPerFt;
                      // Place front-most float on the RIGHT (closest to N. Main Ave step-off!)
                      const truckX =
                        lane.laneX +
                        lane.laneWidthPx -
                        (f.laneOffsetFt + f.lengthFt) * pxPerFt;
                      const clampedX = Math.max(lane.laneX + 2, truckX);
                      return (
                        <ScaledCartoonVehicle
                          key={f.id}
                          entry={f}
                          x={clampedX}
                          y={lane.laneY}
                          w={truckW}
                          color={lane.color}
                          selected={selectedFloatId === f.id}
                          readOnly={readOnly}
                          onClick={() => onSelectFloat(f.id)}
                          onDragStart={() => {
                            setDraggingFloatId(f.id);
                            setIsMouseDragging(true);
                          }}
                        />
                      );
                    })}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
