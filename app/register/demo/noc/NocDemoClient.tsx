"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { INITIAL_DEMO_FLOATS } from "./mockFloatsData";
import LiveParadeMap from "./LiveParadeMap";
import MonopolyStagingMap from "./MonopolyStagingMap";
import {
  DIVISIONS,
  DIVISION_MAP,
  formatParadeNumber,
  getStagedCoord,
  type CommandColor,
  type CommandModifier,
  type DemoFloatEntry,
  type DivisionId,
  type FeeStatus,
  type NumberingScheme,
  type VehicleType,
} from "./nocTypes";

type PrepTab = "event" | "intake" | "lineup" | "staging" | "dispatch";
type LiveTab = "floats" | "map" | "comms";

type Props = {
  initialMode: "prep" | "live";
  initialReadOnly: boolean;
  initialPrepTab: string;
  initialLiveTab?: LiveTab;
};

const VALID_PREP_TABS = new Set<string>(["event", "intake", "lineup", "staging", "dispatch"]);

const SAMPLE_CSV = `entryName,division,vehicleType,lengthFt,heightFt,participants,primaryName,primaryEmail,commsName,commsPhone
Alamo Pride Choir Bus,E,float,36,12.2,40,Elena Cruz,elena@alamochoir.org,Carlos Diaz,(210) 555-0181
Pearl District Bikes,F,motorcycle,22,6.0,16,Sam Patel,sam@pearlbikes.org,Tessa Kim,(210) 555-0182
HEB Community Walkers,E,walking_group,20,6.0,45,Maya Lin,maya@hebpride.org,Devon Ortiz,(210) 555-0183`;

export default function NocDemoClient({
  initialMode,
  initialReadOnly,
  initialPrepTab,
  initialLiveTab = "map",
}: Props) {
  const [floats, setFloats] = useState<DemoFloatEntry[]>(INITIAL_DEMO_FLOATS);
  const [mode, setMode] = useState<"prep" | "live">(initialMode);
  const [readOnly, setReadOnly] = useState<boolean>(initialReadOnly);
  const [prepTab, setPrepTab] = useState<PrepTab>(
    (VALID_PREP_TABS.has(initialPrepTab) ? initialPrepTab : "staging") as PrepTab
  );
  const [liveTab, setLiveTab] = useState<LiveTab>(initialLiveTab);

  // Numbering & Filters
  const [numberingScheme, setNumberingScheme] = useState<NumberingScheme>("div_prefix");
  const [divFilter, setDivFilter] = useState<DivisionId | "ALL">("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showArchived, setShowArchived] = useState(false);

  // Selection & Resort Mode
  const [selectedFloatId, setSelectedFloatId] = useState<string | null>("f-05");
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());
  const [resortMode, setResortMode] = useState(false);
  const [dragRowId, setDragRowId] = useState<string | null>(null);

  // Global Hold 2-tap confirm, Toasts & Undo
  const [confirmGlobalHold, setConfirmGlobalHold] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [undoArchiveId, setUndoArchiveId] = useState<string | null>(null);

  // Manual Entry + CSV Import state
  const [manualName, setManualName] = useState("");
  const [manualDiv, setManualDiv] = useState<DivisionId>("A");
  const [manualVehicle, setManualVehicle] = useState<VehicleType>("fire_truck");
  const [manualLen, setManualLen] = useState("34");
  const [csvText, setCsvText] = useState("");

  // Comms Speakerphone Broadcast state
  const [broadcastTarget, setBroadcastTarget] = useState<string>("ALL");
  const [broadcastDraft, setBroadcastDraft] = useState<string>("");
  const [broadcastIncludeSms, setBroadcastIncludeSms] = useState<boolean>(false);
  const [broadcastLog, setBroadcastLog] = useState<
    { id: string; time: string; target: string; text: string; pwaPush: boolean; smsSent: boolean; recipients: string }[]
  >([
    {
      id: "b-2",
      time: "8:30 PM",
      target: "All Active Floats",
      text: "HOLD ALL FLOATS: 8:30 PM High Heel Race is starting on N. Main Ave. Stay parked until your screen turns GREEN at 9:00 PM.",
      pwaPush: true,
      smsSent: true,
      recipients: "24 PWA Push + 18 Opted-In SMS",
    },
    {
      id: "b-1",
      time: "8:15 PM",
      target: "All Active Floats",
      text: "T-45 Automated Roll-Call: Confirm extinguisher tagged, night lights ON & non-driving helper holding phone.",
      pwaPush: true,
      smsSent: false,
      recipients: "24 PWA Push (Broadcast Log)",
    },
  ]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 5000);
  }

  const activeFloats = useMemo(
    () => floats.filter((f) => !f.archived).sort((a, b) => a.actualOrderIndex - b.actualOrderIndex),
    [floats]
  );
  const archivedFloats = useMemo(() => floats.filter((f) => f.archived), [floats]);

  const selectedFloat = useMemo(
    () => floats.find((f) => f.id === selectedFloatId) ?? null,
    [floats, selectedFloatId]
  );

  // Live counters
  const stats = useMemo(() => {
    const total = activeFloats.length;
    const checkedIn = activeFloats.filter((f) => f.checkedIn).length;
    const held = activeFloats.filter((f) => f.commandColor === "red").length;
    const help = activeFloats.filter((f) => f.helpAlert).length;
    const unacked = activeFloats.filter((f) => !f.acked).length;
    const approved = activeFloats.filter((f) => f.approvalStatus === "approved").length;
    const placed = activeFloats.filter((f) => f.placedLaneId !== null).length;
    const unpaid = activeFloats.filter((f) => f.feeStatus === "unpaid").length;
    return { total, checkedIn, held, help, unacked, approved, placed, unpaid };
  }, [activeFloats]);

  // Apply numbering scheme across all active floats
  function applyNumberingScheme(scheme: NumberingScheme) {
    setNumberingScheme(scheme);
    setFloats((prev) => {
      const divCounters: Record<DivisionId, number> = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 };
      const sorted = [...prev].sort((a, b) => a.actualOrderIndex - b.actualOrderIndex);
      let globalIdx = 0;
      const numberMap = new Map<string, string>();
      for (const f of sorted) {
        if (f.archived) continue;
        const idxInDiv = divCounters[f.division]++;
        numberMap.set(f.id, formatParadeNumber(f.division, idxInDiv, globalIdx++, scheme));
      }
      return prev.map((f) =>
        numberMap.has(f.id) ? { ...f, paradeNumber: numberMap.get(f.id)! } : f
      );
    });
    showToast(`Applied "${scheme.replace("_", " ")}" numbering scheme across all divisions.`);
  }

  function updateFloat(id: string, patch: Partial<DemoFloatEntry>) {
    setFloats((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  }

  function handleApproveAndSendEmail(entry: DemoFloatEntry) {
    updateFloat(entry.id, { approvalStatus: "approved", approvedEmailSent: true });
    showToast(
      `Approved ${entry.paradeNumber} (${entry.entryName}) & sent Email #2 ("Approved" + QR Packet link) to ${entry.primaryEmail}.`
    );
  }

  function handleArchiveFloat(entry: DemoFloatEntry) {
    updateFloat(entry.id, { archived: true, placedLaneId: null });
    setUndoArchiveId(entry.id);
    if (selectedFloatId === entry.id) setSelectedFloatId(null);
    showToast(
      `Archived ${entry.paradeNumber} as Cancelled / No-Show. Neighbors #N-1 / #N+1 updated automatically.`
    );
  }

  function handleRestoreFloat(id: string) {
    updateFloat(id, { archived: false });
    if (undoArchiveId === id) setUndoArchiveId(null);
    showToast("Restored float back to active lineup.");
  }

  // Staging Map Actions
  function handlePlaceFloat(floatId: string, laneId: DivisionId, offsetFt: number) {
    updateFloat(floatId, {
      placedLaneId: laneId,
      division: laneId,
      laneOffsetFt: offsetFt,
    });
    const f = floats.find((x) => x.id === floatId);
    if (f) {
      showToast(
        `Placed ${f.paradeNumber} on Div ${laneId} (${DIVISION_MAP[laneId].streetName}) • GPS Check-In pin auto-saved!`
      );
    }
  }

  function handleAutoPackDivision(laneId: DivisionId, gapFt: number) {
    setFloats((prev) => {
      const divFloats = prev
        .filter((f) => !f.archived && f.division === laneId)
        .sort((a, b) => a.actualOrderIndex - b.actualOrderIndex);
      let cursor = 6;
      const offsets = new Map<string, number>();
      for (const f of divFloats) {
        offsets.set(f.id, cursor);
        cursor += f.lengthFt + gapFt;
      }
      return prev.map((f) =>
        offsets.has(f.id)
          ? { ...f, placedLaneId: laneId, laneOffsetFt: offsets.get(f.id)! }
          : f
      );
    });
    showToast(`Auto-packed Division ${laneId} nose-to-tail with ${gapFt} ft safety gaps.`);
  }

  function handleAutoPackAll(gapFt: number) {
    setFloats((prev) => {
      const cursors: Record<DivisionId, number> = { A: 6, B: 6, C: 6, D: 6, E: 6, F: 6 };
      const sorted = [...prev]
        .filter((f) => !f.archived)
        .sort((a, b) => a.actualOrderIndex - b.actualOrderIndex);
      const updates = new Map<string, { lane: DivisionId; offset: number }>();
      for (const f of sorted) {
        updates.set(f.id, { lane: f.division, offset: cursors[f.division] });
        cursors[f.division] += f.lengthFt + gapFt;
      }
      return prev.map((f) => {
        const u = updates.get(f.id);
        return u ? { ...f, placedLaneId: u.lane, laneOffsetFt: u.offset } : f;
      });
    });
    showToast(`Auto-packed all 6 divisions onto SAC streets with ${gapFt} ft gaps!`);
  }

  function handleClearDivision(laneId: DivisionId) {
    setFloats((prev) =>
      prev.map((f) => (f.placedLaneId === laneId ? { ...f, placedLaneId: null } : f))
    );
    showToast(`Cleared placed trucks from Division ${laneId} lane.`);
  }

  // Reorder (Lineup Builder OR Live Resort Mode)
  function handleDropReorder(targetId: string, markOutOfOrder: boolean) {
    if (!dragRowId || dragRowId === targetId) return;
    setFloats((prev) => {
      const sorted = [...prev].sort((a, b) => a.actualOrderIndex - b.actualOrderIndex);
      const fromIdx = sorted.findIndex((f) => f.id === dragRowId);
      const toIdx = sorted.findIndex((f) => f.id === targetId);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const [moved] = sorted.splice(fromIdx, 1);
      const movedUpdated: DemoFloatEntry = {
        ...moved,
        division: sorted[Math.min(toIdx, sorted.length - 1)]?.division ?? moved.division,
        isReordered: markOutOfOrder ? true : moved.isReordered,
      };
      sorted.splice(toIdx, 0, movedUpdated);
      return sorted.map((f, idx) => ({
        ...f,
        actualOrderIndex: idx,
        plannedOrderIndex: markOutOfOrder ? f.plannedOrderIndex : idx,
      }));
    });
    const movedEntry = floats.find((f) => f.id === dragRowId);
    setDragRowId(null);
    if (movedEntry) {
      showToast(
        markOutOfOrder
          ? `Re-ordered ${movedEntry.paradeNumber} (marked ⇄ OUT OF ORDER). Affected neighbors notified!`
          : `Moved ${movedEntry.paradeNumber} in planned show order.`
      );
    }
  }

  // Batch / Single Commands
  function sendCommand(ids: string[], color: CommandColor, modifier: CommandModifier) {
    if (ids.length === 0) return;
    const idSet = new Set(ids);
    setFloats((prev) =>
      prev.map((f) =>
        idSet.has(f.id)
          ? {
              ...f,
              commandColor: color,
              commandModifier: color === "red" ? null : modifier,
              acked: false,
            }
          : f
      )
    );
    const label =
      color === "red"
        ? "HOLD / STOP"
        : modifier === "slower"
          ? "SLOWER"
          : modifier === "faster"
            ? "FASTER"
            : "GO / MOVE";
    showToast(`Sent "${label}" order to ${ids.length} float${ids.length === 1 ? "" : "s"} (PWA + 20s SMS fallback).`);
  }

  function handleGlobalHold() {
    if (!confirmGlobalHold) {
      setConfirmGlobalHold(true);
      setTimeout(() => setConfirmGlobalHold(false), 5000);
      return;
    }
    sendCommand(
      activeFloats.map((f) => f.id),
      "red",
      null
    );
    setConfirmGlobalHold(false);
  }

  function handleAddManualEntry(e: React.FormEvent) {
    e.preventDefault();
    if (!manualName.trim()) return;
    const nextIdx = floats.length;
    const divCount = activeFloats.filter((f) => f.division === manualDiv).length;
    const newEntry: DemoFloatEntry = {
      id: `manual-${Date.now()}`,
      paradeNumber: formatParadeNumber(manualDiv, divCount, activeFloats.length, numberingScheme),
      division: manualDiv,
      plannedOrderIndex: nextIdx,
      actualOrderIndex: nextIdx,
      isReordered: false,
      entryName: manualName.trim(),
      category: "civic_emergency",
      vehicleType: manualVehicle,
      lengthFt: Math.max(14, Math.min(55, Number(manualLen) || 30)),
      heightFt: 11.2,
      participants: 15,
      hasLoudMusic: false,
      hasGenerator: false,
      hasMinors: false,
      feeStatus: "waived",
      approvalStatus: "approved",
      approvedEmailSent: true,
      waiverSigned: true,
      primaryName: "Organizer Added VIP",
      primaryEmail: "vip@pridesanantonio.example.org",
      primaryPhone: "(210) 555-0190",
      commsName: "VIP Escort Lead",
      commsPhone: "(210) 555-0191",
      smsOptIn: true,
      description: "Manually added VIP / civic entry by Parade Organizer.",
      placedLaneId: null,
      laneOffsetFt: 0,
      geofenceRadiusFt: 175,
      checkedIn: false,
      gpsSource: "PWA",
      gpsAgeSec: 8,
      batteryPct: 95,
      commandColor: "green",
      commandModifier: null,
      acked: true,
      helpAlert: false,
      routeProgressPct: 10,
      archived: false,
    };
    setFloats((prev) => [...prev, newEntry]);
    setManualName("");
    setSelectedFloatId(newEntry.id);
    showToast(`Added manual entry ${newEntry.paradeNumber} (${newEntry.entryName}) to Division ${manualDiv}.`);
  }

  function handleImportCsv() {
    const src = csvText.trim() || SAMPLE_CSV;
    const lines = src.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) return;
    const added: DemoFloatEntry[] = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",").map((c) => c.trim());
      if (cols.length < 5) continue;
      const div = (["A", "B", "C", "D", "E", "F"].includes(cols[1]) ? cols[1] : "E") as DivisionId;
      const vtype = (
        ["police", "fire_truck", "float", "truck", "marching_band", "motorcycle", "walking_group"].includes(cols[2])
          ? cols[2]
          : "float"
      ) as VehicleType;
      const idx = floats.length + added.length;
      added.push({
        id: `csv-${Date.now()}-${i}`,
        paradeNumber: formatParadeNumber(div, 4 + i, activeFloats.length + added.length, numberingScheme),
        division: div,
        plannedOrderIndex: idx,
        actualOrderIndex: idx,
        isReordered: false,
        entryName: cols[0] || `CSV Float ${i}`,
        category: "corporate",
        vehicleType: vtype,
        lengthFt: Math.max(14, Math.min(55, Number(cols[3]) || 28)),
        heightFt: Math.min(14, Number(cols[4]) || 10),
        participants: Number(cols[5]) || 25,
        hasLoudMusic: false,
        hasGenerator: false,
        hasMinors: false,
        feeStatus: "paid",
        approvalStatus: "approved",
        approvedEmailSent: false,
        waiverSigned: true,
        primaryName: cols[6] || "Sponsor Contact",
        primaryEmail: cols[7] || "sponsor@example.org",
        primaryPhone: "(210) 555-0180",
        commsName: cols[8] || "Float Helper",
        commsPhone: cols[9] || "(210) 555-0189",
        smsOptIn: true,
        description: "Imported via Bulk CSV Upload.",
        placedLaneId: null,
        laneOffsetFt: 0,
        geofenceRadiusFt: 175,
        checkedIn: false,
        gpsSource: "PWA",
        gpsAgeSec: 12,
        batteryPct: 90,
        commandColor: "green",
        commandModifier: null,
        acked: true,
        helpAlert: false,
        routeProgressPct: 8,
        archived: false,
      });
    }
    if (added.length > 0) {
      setFloats((prev) => [...prev, ...added]);
      setCsvText("");
      showToast(`Imported ${added.length} entries from CSV! Ready to place on the Monopoly Staging Map.`);
    }
  }

  function handleCopyShareLink() {
    const shareUrl = `${window.location.origin}/register/demo/noc?readonly=1`;
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    showToast(`Copied Read-Only Board/SAPD Review Link: ${shareUrl}`);
  }

  function getBroadcastRecipients() {
    const targeted = activeFloats.filter((f) => {
      if (broadcastTarget === "ALL") return true;
      if (broadcastTarget === "UNCHECKED") return !f.checkedIn;
      if (broadcastTarget === "HELD") return f.commandColor === "red";
      return f.division === broadcastTarget;
    });
    const smsEligible = targeted.filter((f) => f.smsOptIn).length;
    return { total: targeted.length, smsEligible };
  }

  function handleSendSpeakerphoneBroadcast(e: React.FormEvent) {
    e.preventDefault();
    const clean = broadcastDraft.trim();
    if (!clean) return;
    const { total, smsEligible } = getBroadcastRecipients();
    const targetLabel =
      broadcastTarget === "ALL"
        ? "All Active Floats"
        : broadcastTarget === "UNCHECKED"
          ? "Unchecked-In Floats Only"
          : broadcastTarget === "HELD"
            ? "Held Floats Only"
            : `Division ${broadcastTarget}`;
    const timeStr = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    setBroadcastLog((prev) => [
      {
        id: `b-${Date.now()}`,
        time: timeStr,
        target: targetLabel,
        text: clean,
        pwaPush: true,
        smsSent: broadcastIncludeSms,
        recipients: broadcastIncludeSms
          ? `${total} PWA Push + ${smsEligible} Opted-In SMS`
          : `${total} PWA Push (Broadcast Log)`,
      },
      ...prev,
    ]);
    setBroadcastDraft("");
    showToast(
      broadcastIncludeSms
        ? `📣 Speakerphone sent to ${targetLabel}: ${total} PWA Push + ${smsEligible} Twilio SMS!`
        : `📣 Speakerphone pushed to ${targetLabel} (${total} PWA Push Notifications + Broadcast Log).`
    );
  }

  // Filtered rows for tables
  const filteredFloats = useMemo(() => {
    const source = showArchived ? archivedFloats : activeFloats;
    return source.filter((f) => {
      if (divFilter !== "ALL" && f.division !== divFilter) return false;
      if (statusFilter === "pending" && f.approvalStatus !== "pending") return false;
      if (statusFilter === "unpaid" && f.feeStatus !== "unpaid") return false;
      if (statusFilter === "not_checked_in" && f.checkedIn) return false;
      if (statusFilter === "held" && f.commandColor !== "red") return false;
      if (statusFilter === "help" && !f.helpAlert) return false;
      if (statusFilter === "reordered" && !f.isReordered) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        if (
          !f.entryName.toLowerCase().includes(q) &&
          !f.paradeNumber.toLowerCase().includes(q) &&
          !f.commsName.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [activeFloats, archivedFloats, showArchived, divFilter, statusFilter, searchQuery]);

  // Helper to compute exact real-world GPS lat/lng for a placed float
  function getAutoGps(entry: DemoFloatEntry): string {
    if (!entry.placedLaneId) return "Not placed on map yet";
    const [lng, lat] = getStagedCoord(entry.placedLaneId, entry.laneOffsetFt);
    return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  }

  // Neighbor lookup
  function getNeighbors(entry: DemoFloatEntry) {
    const idx = activeFloats.findIndex((f) => f.id === entry.id);
    return {
      ahead: idx > 0 ? activeFloats[idx - 1] : null,
      behind: idx >= 0 && idx < activeFloats.length - 1 ? activeFloats[idx + 1] : null,
    };
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 antialiased">
      {/* Top Pride Accent Bar */}
      <div
        className="h-1 w-full print:hidden"
        style={{
          background:
            "linear-gradient(90deg, #f01030 0%, #f06000 20%, #f09000 40%, #009040 60%, #0060f0 80%, #6000f0 100%)",
        }}
      />

      {/* TOP MISSION BAR */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/95 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex items-center gap-3">
            <Link href="/register/demo" className="shrink-0">
              <Image
                src="/paradeone-mark.png"
                alt="ParadeOne"
                width={34}
                height={34}
                className="rounded-lg bg-white p-0.5"
              />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-extrabold tracking-tight text-white">
                  ParadeOne NOC
                </span>
                <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-sky-300">
                  SA Pride 2027 Interactive Demo
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                {readOnly
                  ? "Read-Only Review Mode (SAPD / SAFD / Pride Board)"
                  : mode === "prep"
                    ? `${stats.approved}/${stats.total} Approved • ${stats.placed}/${stats.total} Staged on Map • ${stats.unpaid} Unpaid`
                    : `${stats.checkedIn}/${stats.total} Checked In • ${stats.held} Held • ${stats.help} Help Alert • ${stats.unacked} Unacked`}
              </p>
            </div>
          </div>

          {/* Center Mode Switcher (hidden in Read-Only) */}
          {!readOnly && (
            <div className="flex items-center rounded-xl border border-slate-700 bg-slate-900 p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setMode("prep")}
                className={`rounded-lg px-3 py-1.5 transition ${
                  mode === "prep"
                    ? "bg-[#0060f0] text-white shadow-xs"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Prep Mode (Organizer Setup)
              </button>
              <button
                type="button"
                onClick={() => setMode("live")}
                className={`rounded-lg px-3 py-1.5 transition ${
                  mode === "live"
                    ? "bg-[#009040] text-white shadow-xs"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Parade Night Mode (Live NOC)
              </button>
            </div>
          )}

          {/* Right Action Controls */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-bold text-sky-300 transition hover:border-sky-500 hover:text-white"
            >
              Share Read-Only Link
            </button>
            <button
              type="button"
              onClick={() => setReadOnly((r) => !r)}
              className={`rounded-lg px-3 py-1.5 font-bold transition ${
                readOnly
                  ? "bg-amber-500 text-slate-950 hover:bg-amber-400"
                  : "border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
              }`}
            >
              {readOnly ? "Exit Read-Only Preview" : "Preview Board View"}
            </button>

            {!readOnly && mode === "live" && (
              <button
                type="button"
                onClick={handleGlobalHold}
                className={`rounded-lg px-3 py-1.5 font-black uppercase tracking-wide text-white transition ${
                  confirmGlobalHold
                    ? "animate-pulse bg-red-600 ring-2 ring-red-300"
                    : "bg-rose-700 hover:bg-rose-600"
                }`}
              >
                {confirmGlobalHold ? "CLICK AGAIN: HOLD ALL" : "Global Hold All"}
              </button>
            )}

            <Link
              href="/register/demo"
              className="rounded-lg border border-slate-700 px-2.5 py-1.5 font-semibold text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              ← Form Demo
            </Link>
          </div>
        </div>
      </header>

      {/* Toast Notification Bar */}
      {toast && (
        <div className="fixed right-5 bottom-5 z-50 flex max-w-md items-center gap-3 rounded-xl border border-emerald-500/60 bg-slate-900 px-4 py-3 text-xs font-semibold text-emerald-200 shadow-2xl print:hidden">
          <span>{toast}</span>
          {undoArchiveId && (
            <button
              type="button"
              onClick={() => handleRestoreFloat(undoArchiveId)}
              className="shrink-0 rounded bg-amber-400 px-2.5 py-1 font-extrabold text-slate-950 hover:bg-amber-300"
            >
              UNDO
            </button>
          )}
        </div>
      )}

      {/* MAIN WORKSPACE */}
      <main className="mx-auto max-w-[1440px] px-4 py-5 print:max-w-none print:bg-white print:text-black">
        {/* ================= READ-ONLY BOARD / SAPD REVIEW MODE ================= */}
        {readOnly ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-500/40 bg-sky-950/40 p-4 print:hidden">
              <div>
                <p className="text-sm font-extrabold text-white">
                  Read-Only Staging Map &amp; Master Lineup Review
                </p>
                <p className="text-xs text-sky-200/90">
                  Shared securely by San Antonio Pride Operations for SAPD, SAFD Fire Marshal, and
                  Pride Board review. Editing and live parade commands are disabled.
                </p>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
              >
                Print Master Lineup Sheet
              </button>
            </div>

            <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
              <MonopolyStagingMap
                floats={floats}
                selectedFloatId={selectedFloatId}
                onSelectFloat={setSelectedFloatId}
                onPlaceFloat={handlePlaceFloat}
                onUnplaceFloat={(id) => updateFloat(id, { placedLaneId: null })}
                onAutoPackDivision={handleAutoPackDivision}
                onAutoPackAll={handleAutoPackAll}
                onClearDivision={handleClearDivision}
                readOnly
              />

              {/* Read-Only Float Details Panel */}
              <div className="rounded-xl border border-slate-700 bg-slate-900 p-4 text-xs print:hidden">
                <p className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                  Selected Entry Details (Read-Only)
                </p>
                {selectedFloat ? (
                  <div className="mt-3 space-y-2.5">
                    <p className="text-base font-extrabold text-white">
                      {selectedFloat.paradeNumber} • {selectedFloat.entryName}
                    </p>
                    <p className="text-slate-300">{selectedFloat.description}</p>
                    <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-950 p-3">
                      <p><strong>Division:</strong> Div {selectedFloat.division}</p>
                      <p><strong>Dimensions:</strong> {selectedFloat.lengthFt} ft L × {selectedFloat.heightFt} ft H</p>
                      <p><strong>Participants:</strong> {selectedFloat.participants}</p>
                      <p><strong>GPS Pin:</strong> <span className="font-mono text-[10px]">{getAutoGps(selectedFloat)}</span></p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedFloat.heightFt > 13.5 && (
                        <span className="rounded bg-amber-500/20 px-2 py-0.5 font-bold text-amber-300">
                          ⚠️ Height {selectedFloat.heightFt} ft (Spotter)
                        </span>
                      )}
                      {selectedFloat.hasGenerator && (
                        <span className="rounded bg-orange-500/20 px-2 py-0.5 font-bold text-orange-300">
                          🔥 Generator (2 Extinguishers)
                        </span>
                      )}
                      {selectedFloat.hasLoudMusic && (
                        <span className="rounded bg-purple-500/20 px-2 py-0.5 font-bold text-purple-300">
                          🔊 Loud DJ / PA
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 text-slate-400">
                    Click any float truck on the staging map to view its specs and GPS spot.
                  </p>
                )}
              </div>
            </div>

            {/* Master Lineup Table (also prints cleanly for SAPD / SAFD!) */}
            <div className="overflow-hidden rounded-xl border border-slate-700 bg-slate-900 print:border-slate-300 print:bg-white">
              <div className="border-b border-slate-800 px-4 py-3 print:border-slate-300">
                <h2 className="text-sm font-extrabold text-white print:text-black">
                  San Antonio Pride 2027 — Master Lineup &amp; Staging Sheet ({activeFloats.length} Active Entries)
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-[11px] uppercase text-slate-400 print:bg-slate-100 print:text-black">
                    <tr>
                      <th className="px-3 py-2">#</th>
                      <th className="px-3 py-2">Div / Gate</th>
                      <th className="px-3 py-2">Entry Name</th>
                      <th className="px-3 py-2">Size (L × H)</th>
                      <th className="px-3 py-2">Safety Flags</th>
                      <th className="px-3 py-2">Staging GPS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 print:divide-slate-200">
                    {activeFloats.map((f) => (
                      <tr key={f.id} className="hover:bg-slate-800/40">
                        <td className="px-3 py-2 font-mono font-bold text-white print:text-black">
                          {f.paradeNumber}
                        </td>
                        <td className="px-3 py-2">
                          Div {f.division} ({DIVISION_MAP[f.division].gateName.split(" ")[0]}{" "}
                          {DIVISION_MAP[f.division].gateName.split(" ")[1]})
                        </td>
                        <td className="px-3 py-2 font-semibold text-white print:text-black">
                          {f.entryName}
                        </td>
                        <td className="px-3 py-2 font-mono">
                          {f.lengthFt} ft × {f.heightFt} ft
                        </td>
                        <td className="px-3 py-2">
                          {[
                            f.heightFt > 13.5 ? "HEIGHT >13.5'" : null,
                            f.hasGenerator ? "GEN (2 EXT)" : null,
                            f.hasLoudMusic ? "DJ/PA" : null,
                            f.hasMinors ? "MINORS" : null,
                          ]
                            .filter(Boolean)
                            .join(" • ") || "Standard"}
                        </td>
                        <td className="px-3 py-2 font-mono text-[11px] text-slate-400 print:text-black">
                          {getAutoGps(f)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : mode === "prep" ? (
          /* ================= PREP MODE (5-STAGE PARADE ORGANIZER SETUP) ================= */
          <div className="space-y-5">
            {/* 5-Stage Pipeline Stepper */}
            <nav className="grid grid-cols-2 gap-2 sm:grid-cols-5 print:hidden">
              {[
                { id: "event", label: "1. Event & Numbering", sub: "Scheme, CSV & Manual" },
                { id: "intake", label: "2. Intake & Approval", sub: `${stats.approved}/${stats.total} Approved` },
                { id: "lineup", label: "3. Lineup Builder", sub: "Sortable + Sound Clashes" },
                { id: "staging", label: "4. Monopoly Staging Map", sub: `${stats.placed}/${stats.total} Placed` },
                { id: "dispatch", label: "5. Lock & Dispatch", sub: "Email #3 + Print Sheet" },
              ].map((t) => {
                const active = prepTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setPrepTab(t.id as PrepTab)}
                    className={`rounded-xl border px-3.5 py-2.5 text-left transition ${
                      active
                        ? "border-[#0060f0] bg-[#0060f0]/15 text-white shadow-xs"
                        : "border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600"
                    }`}
                  >
                    <p className="text-xs font-extrabold">{t.label}</p>
                    <p className="mt-0.5 text-[10px] text-slate-400">{t.sub}</p>
                  </button>
                );
              })}
            </nav>

            <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
              {/* Left Main Area */}
              <div className="min-w-0 space-y-4">
                {/* PREP STAGE 1: EVENT, NUMBERING, MANUAL ENTRY & CSV */}
                {prepTab === "event" && (
                  <div className="grid gap-4 lg:grid-cols-2">
                    <div className="rounded-xl border border-slate-700 bg-slate-900 p-5 text-xs">
                      <h2 className="text-sm font-extrabold text-white">
                        Numbering System Configurator
                      </h2>
                      <p className="mt-1 text-slate-400">
                        Pick how ParadeOne assigns lineup numbers across Divisions A–F — updates
                        all 24 floats and the staging map instantly.
                      </p>
                      <div className="mt-4 space-y-2">
                        {[
                          {
                            id: "div_prefix",
                            title: "Division Prefix (A-01, A-02 … B-01)",
                            desc: "Easiest for SAPD gate officers & windshield placards.",
                          },
                          {
                            id: "hundreds",
                            title: "Hundreds by Division (101–199, 201–299)",
                            desc: "Classic municipal parade numbering (Div A = 100s, Div B = 200s).",
                          },
                          {
                            id: "sequential",
                            title: "Simple Sequential (#001 – #160)",
                            desc: "One continuous lineup sequence front-to-back.",
                          },
                        ].map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => applyNumberingScheme(opt.id as NumberingScheme)}
                            className={`block w-full rounded-xl border p-3 text-left transition ${
                              numberingScheme === opt.id
                                ? "border-sky-400 bg-sky-950/50 text-white"
                                : "border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500"
                            }`}
                          >
                            <p className="font-bold">{opt.title}</p>
                            <p className="mt-0.5 text-[11px] text-slate-400">{opt.desc}</p>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-4">
                      {/* Manual VIP / Fire Truck Entry */}
                      <form
                        onSubmit={handleAddManualEntry}
                        className="rounded-xl border border-slate-700 bg-slate-900 p-5 text-xs"
                      >
                        <h2 className="text-sm font-extrabold text-white">
                          + Add Manual Entry (VIP / Grand Marshal / SAPD)
                        </h2>
                        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                          <input
                            type="text"
                            value={manualName}
                            onChange={(e) => setManualName(e.target.value)}
                            placeholder="e.g., Grand Marshal Convertible"
                            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white sm:col-span-2"
                          />
                          <select
                            value={manualDiv}
                            onChange={(e) => setManualDiv(e.target.value as DivisionId)}
                            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                          >
                            {DIVISIONS.map((d) => (
                              <option key={d.id} value={d.id}>
                                {d.name}
                              </option>
                            ))}
                          </select>
                          <select
                            value={manualVehicle}
                            onChange={(e) => setManualVehicle(e.target.value as VehicleType)}
                            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                          >
                            <option value="police">Police Escort Cruiser</option>
                            <option value="fire_truck">Fire Truck / Apparatus</option>
                            <option value="float">Illuminated Pride Float</option>
                            <option value="truck">Pickup / Convertible</option>
                            <option value="marching_band">Marching Band</option>
                            <option value="motorcycle">Motorcycle Group</option>
                            <option value="walking_group">Walking Group</option>
                          </select>
                          <input
                            type="number"
                            value={manualLen}
                            onChange={(e) => setManualLen(e.target.value)}
                            placeholder="Length (ft)"
                            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                          />
                          <button
                            type="submit"
                            className="rounded-lg bg-emerald-600 px-3 py-2 font-bold text-white hover:bg-emerald-500"
                          >
                            Add to Division {manualDiv}
                          </button>
                        </div>
                      </form>

                      {/* Bulk CSV Import */}
                      <div className="rounded-xl border border-slate-700 bg-slate-900 p-5 text-xs">
                        <h2 className="text-sm font-extrabold text-white">Bulk CSV Import</h2>
                        <p className="mt-1 text-slate-400">
                          Paste pre-registered sponsor/community CSV rows, or click below to test
                          importing a sample 3-entry batch.
                        </p>
                        <textarea
                          rows={3}
                          value={csvText}
                          onChange={(e) => setCsvText(e.target.value)}
                          placeholder="Leave blank and click Import Sample CSV Batch to test..."
                          className="mt-2.5 w-full rounded-lg border border-slate-700 bg-slate-950 p-2.5 font-mono text-[11px] text-slate-200"
                        />
                        <button
                          type="button"
                          onClick={handleImportCsv}
                          className="mt-2.5 rounded-lg bg-[#6000f0] px-4 py-2 font-bold text-white hover:bg-[#5000cc]"
                        >
                          {csvText.trim() ? "Import Pasted CSV" : "Import Sample 3-Entry CSV Batch"}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* PREP STAGE 2: INTAKE, PAYMENT & APPROVAL QUEUE */}
                {prepTab === "intake" && (
                  <div className="space-y-3 rounded-xl border border-slate-700 bg-slate-900 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { id: "all", label: `All (${activeFloats.length})` },
                          {
                            id: "pending",
                            label: `Pending Approval (${activeFloats.filter((f) => f.approvalStatus === "pending").length})`,
                          },
                          { id: "unpaid", label: `Unpaid (${stats.unpaid})` },
                        ].map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setStatusFilter(f.id)}
                            className={`rounded-lg px-3 py-1.5 font-bold ${
                              statusFilter === f.id
                                ? "bg-sky-600 text-white"
                                : "bg-slate-950 text-slate-300 hover:bg-slate-800"
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search entry or contact..."
                        className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                      />
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-800 text-[11px] uppercase text-slate-400">
                          <tr>
                            <th className="px-3 py-2">#</th>
                            <th className="px-3 py-2">Entry</th>
                            <th className="px-3 py-2">Size / Flags</th>
                            <th className="px-3 py-2">Fee</th>
                            <th className="px-3 py-2">Approval &amp; Email #2</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                          {filteredFloats.map((f) => (
                            <tr
                              key={f.id}
                              onClick={() => setSelectedFloatId(f.id)}
                              className={`cursor-pointer transition ${
                                selectedFloatId === f.id
                                  ? "bg-sky-950/40"
                                  : "hover:bg-slate-800/50"
                              }`}
                            >
                              <td className="px-3 py-2.5 font-mono font-bold text-white">
                                {f.paradeNumber}
                              </td>
                              <td className="px-3 py-2.5">
                                <p className="font-bold text-white">{f.entryName}</p>
                                <p className="text-[11px] text-slate-400">{f.primaryName}</p>
                              </td>
                              <td className="px-3 py-2.5 text-[11px]">
                                <span className="font-mono text-slate-200">
                                  {f.lengthFt}&apos; × {f.heightFt}&apos;
                                </span>
                                <div className="mt-0.5 flex flex-wrap gap-1">
                                  {f.heightFt > 13.5 && (
                                    <span className="rounded bg-amber-500/20 px-1.5 text-[10px] font-bold text-amber-300">
                                      Height ⚠️
                                    </span>
                                  )}
                                  {f.hasGenerator && (
                                    <span className="rounded bg-orange-500/20 px-1.5 text-[10px] font-bold text-orange-300">
                                      Gen
                                    </span>
                                  )}
                                  {f.hasLoudMusic && (
                                    <span className="rounded bg-purple-500/20 px-1.5 text-[10px] font-bold text-purple-300">
                                      DJ
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="px-3 py-2.5">
                                <select
                                  value={f.feeStatus}
                                  onClick={(e) => e.stopPropagation()}
                                  onChange={(e) =>
                                    updateFloat(f.id, { feeStatus: e.target.value as FeeStatus })
                                  }
                                  className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] font-bold text-white"
                                >
                                  <option value="paid">Paid ✓</option>
                                  <option value="invoice_sent">Invoice Sent</option>
                                  <option value="unpaid">Unpaid</option>
                                  <option value="waived">Waived</option>
                                </select>
                              </td>
                              <td className="px-3 py-2.5">
                                {f.approvalStatus === "approved" ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                                    ✓ Approved {f.approvedEmailSent ? "(Email #2 Sent)" : ""}
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleApproveAndSendEmail(f);
                                    }}
                                    className="rounded-lg bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-emerald-500"
                                  >
                                    Approve &amp; Send Email #2
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* PREP STAGE 3: SORTABLE LINEUP BUILDER WITH SOUND CLASH WARNINGS */}
                {prepTab === "lineup" && (
                  <div className="space-y-3 rounded-xl border border-slate-700 bg-slate-900 p-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-extrabold text-white">
                          Drag-and-Drop Show Order &amp; Conflict Check
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Drag any row to rearrange show order. ParadeOne automatically flags loud
                          DJs placed next to live marching bands.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => applyNumberingScheme(numberingScheme)}
                        className="rounded-lg bg-sky-600 px-3 py-1.5 font-bold text-white hover:bg-sky-500"
                      >
                        Re-Number All Cleanly
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      {activeFloats.map((f, idx) => {
                        const prev = idx > 0 ? activeFloats[idx - 1] : null;
                        const soundClash =
                          prev &&
                          prev.division === f.division &&
                          ((prev.hasLoudMusic && f.category === "marching_band") ||
                            (f.hasLoudMusic && prev.category === "marching_band"));

                        return (
                          <div key={f.id}>
                            {soundClash && (
                              <div className="my-1 rounded-lg border border-amber-500/60 bg-amber-950/60 px-3 py-1.5 text-[11px] font-bold text-amber-200">
                                ⚠️ Sound Clash Advisory: {prev.paradeNumber} &amp; {f.paradeNumber}{" "}
                                pair a loud DJ/PA right next to a marching band — drag a buffer
                                float between them!
                              </div>
                            )}
                            <div
                              draggable
                              onDragStart={() => setDragRowId(f.id)}
                              onDragOver={(e) => e.preventDefault()}
                              onDrop={() => handleDropReorder(f.id, false)}
                              onClick={() => setSelectedFloatId(f.id)}
                              className={`flex cursor-grab items-center justify-between gap-3 rounded-lg border px-3 py-2 transition active:cursor-grabbing ${
                                selectedFloatId === f.id
                                  ? "border-sky-400 bg-sky-950/40"
                                  : "border-slate-800 bg-slate-950 hover:border-slate-600"
                              }`}
                            >
                              <div className="flex items-center gap-2.5">
                                <span className="text-slate-500">⋮⋮</span>
                                <span
                                  className="rounded px-2 py-0.5 font-mono font-extrabold text-white"
                                  style={{ backgroundColor: DIVISION_MAP[f.division].color }}
                                >
                                  {f.paradeNumber}
                                </span>
                                <span className="font-bold text-white">{f.entryName}</span>
                              </div>
                              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                                <span>{f.lengthFt} ft</span>
                                {f.hasLoudMusic && <span className="text-purple-300">🔊 DJ</span>}
                                {f.category === "marching_band" && (
                                  <span className="text-sky-300">🎺 Band</span>
                                )}
                                {f.hasGenerator && <span className="text-orange-300">🔥 Gen</span>}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* PREP STAGE 4: MONOPOLY BOARD TRUE-TO-SCALE STAGING MAP */}
                {prepTab === "staging" && (
                  <MonopolyStagingMap
                    floats={floats}
                    selectedFloatId={selectedFloatId}
                    onSelectFloat={setSelectedFloatId}
                    onPlaceFloat={handlePlaceFloat}
                    onUnplaceFloat={(id) => updateFloat(id, { placedLaneId: null })}
                    onAutoPackDivision={handleAutoPackDivision}
                    onAutoPackAll={handleAutoPackAll}
                    onClearDivision={handleClearDivision}
                  />
                )}

                {/* PREP STAGE 5: PRE-FLIGHT AUDIT & PACKET DISPATCH */}
                {prepTab === "dispatch" && (
                  <div className="space-y-4 rounded-xl border border-slate-700 bg-slate-900 p-5 text-xs">
                    <h2 className="text-base font-extrabold text-white">
                      Pre-Flight Readiness Audit &amp; Packet Dispatch (June 15 → Parade Week)
                    </h2>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="rounded-xl border border-slate-700 bg-slate-950 p-4">
                        <p className="text-slate-400">Placed on Staging Map</p>
                        <p className="mt-1 text-2xl font-black text-white">
                          {stats.placed} / {stats.total}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-700 bg-slate-950 p-4">
                        <p className="text-slate-400">Approved Entries</p>
                        <p className="mt-1 text-2xl font-black text-emerald-400">
                          {stats.approved} / {stats.total}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-700 bg-slate-950 p-4">
                        <p className="text-slate-400">Unpaid Invoices</p>
                        <p className="mt-1 text-2xl font-black text-amber-400">{stats.unpaid}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={() =>
                          showToast(
                            `Locked lineup & dispatched Email #3 (2-Page Windshield Placard + Glovebox QR Packet) to ${stats.approved} approved entries (demo).`
                          )
                        }
                        className="rounded-xl bg-[#009040] px-4 py-2.5 font-extrabold text-white hover:bg-[#007a36]"
                      >
                        Lock Lineup &amp; Send Email #3 (2-Page Print Packet)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          showToast(
                            `Sent T-48h Test SMS Ping via Twilio 10DLC to opted-in Day-Of Helpers (demo).`
                          )
                        }
                        className="rounded-xl bg-[#0060f0] px-4 py-2.5 font-extrabold text-white hover:bg-[#0050cc]"
                      >
                        Send T-48h Test SMS Ping
                      </button>
                      <button
                        type="button"
                        onClick={() => setReadOnly(true)}
                        className="rounded-xl border border-slate-600 bg-slate-950 px-4 py-2.5 font-bold text-sky-300 hover:bg-slate-800"
                      >
                        Open Printable SAPD / Board Review Sheet
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* RIGHT SLIDE-OVER PROFILE & GPS INSPECTOR (Prep Mode) */}
              <aside className="rounded-xl border border-slate-700 bg-slate-900 p-4 text-xs print:hidden">
                <p className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                  Float Profile &amp; GPS Inspector
                </p>
                {selectedFloat ? (
                  <div className="mt-3 space-y-3">
                    <div className="flex items-center justify-between">
                      <span
                        className="rounded-md px-2.5 py-1 font-mono text-sm font-black text-white"
                        style={{ backgroundColor: DIVISION_MAP[selectedFloat.division].color }}
                      >
                        {selectedFloat.paradeNumber}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {selectedFloat.approvalStatus === "approved" ? "✓ Approved" : "⏳ Pending"}
                      </span>
                    </div>

                    <label className="block font-semibold text-slate-300">
                      Entry Name
                      <input
                        type="text"
                        value={selectedFloat.entryName}
                        onChange={(e) => updateFloat(selectedFloat.id, { entryName: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-white"
                      />
                    </label>

                    <div className="grid grid-cols-3 gap-2">
                      <label className="block font-semibold text-slate-300">
                        Length (ft)
                        <input
                          type="number"
                          min={10}
                          max={60}
                          value={selectedFloat.lengthFt}
                          onChange={(e) =>
                            updateFloat(selectedFloat.id, {
                              lengthFt: Math.max(10, Number(e.target.value) || 20),
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 font-mono text-white"
                        />
                      </label>
                      <label className="block font-semibold text-slate-300">
                        Height (ft)
                        <input
                          type="number"
                          step="0.1"
                          max={14}
                          value={selectedFloat.heightFt}
                          onChange={(e) =>
                            updateFloat(selectedFloat.id, {
                              heightFt: Number(e.target.value) || 10,
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 font-mono text-white"
                        />
                      </label>
                      <label className="block font-semibold text-slate-300">
                        Division
                        <select
                          value={selectedFloat.division}
                          onChange={(e) =>
                            updateFloat(selectedFloat.id, {
                              division: e.target.value as DivisionId,
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-white"
                        >
                          {DIVISIONS.map((d) => (
                            <option key={d.id} value={d.id}>
                              Div {d.id}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <label className="block font-semibold text-slate-300">
                      Float Description &amp; Notes
                      <textarea
                        rows={2}
                        value={selectedFloat.description}
                        onChange={(e) =>
                          updateFloat(selectedFloat.id, { description: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 p-2 text-slate-200"
                      />
                    </label>

                    {/* Auto-Saved Check-In GPS Box */}
                    <div className="rounded-lg border border-slate-700 bg-slate-950 p-3">
                      <p className="font-bold text-sky-300">Auto-Saved Check-In GPS Spot</p>
                      <p className="mt-1 font-mono text-[11px] text-white">
                        {getAutoGps(selectedFloat)}
                      </p>
                      <label className="mt-2 block text-[11px] text-slate-400">
                        Geofence Radius: <strong className="text-white">{selectedFloat.geofenceRadiusFt} ft</strong>
                        <input
                          type="range"
                          min={125}
                          max={250}
                          step={25}
                          value={selectedFloat.geofenceRadiusFt}
                          onChange={(e) =>
                            updateFloat(selectedFloat.id, {
                              geofenceRadiusFt: Number(e.target.value),
                            })
                          }
                          className="mt-1 w-full accent-sky-500"
                        />
                      </label>
                    </div>

                    {/* Contacts */}
                    <div className="space-y-1.5 rounded-lg border border-slate-800 bg-slate-950 p-3 text-[11px]">
                      <p>
                        <strong className="text-slate-400">Primary:</strong> {selectedFloat.primaryName} ({selectedFloat.primaryPhone})
                      </p>
                      <p>
                        <strong className="text-slate-400">Day-Of Helper:</strong> {selectedFloat.commsName} ({selectedFloat.commsPhone}){" "}
                        <span className={selectedFloat.smsOptIn ? "text-emerald-400" : "text-amber-400"}>
                          {selectedFloat.smsOptIn ? "SMS ✓" : "SMS Off"}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      {selectedFloat.approvalStatus !== "approved" && (
                        <button
                          type="button"
                          onClick={() => handleApproveAndSendEmail(selectedFloat)}
                          className="flex-1 rounded-lg bg-emerald-600 px-3 py-2 font-bold text-white hover:bg-emerald-500"
                        >
                          Approve + Email #2
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleArchiveFloat(selectedFloat)}
                        className="rounded-lg border border-rose-500/50 bg-rose-950/40 px-3 py-2 font-bold text-rose-300 hover:bg-rose-950"
                      >
                        Cancel / No-Show
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 text-slate-400">
                    Click any float row or Monopoly float truck to edit its profile &amp; GPS pin.
                  </p>
                )}
              </aside>
            </div>
          </div>
        ) : (
          /* ================= PARADE NIGHT MODE (3-TAB UNIFIED LIVE NOC) ================= */
          <div className="space-y-4">
            {/* 3-Tab Shell Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="flex gap-2 text-xs font-extrabold">
                {[
                  { id: "floats", label: `1. Master Floats (${stats.total})` },
                  { id: "map", label: `2. Live Route Map (${stats.help} Alerts)` },
                  { id: "comms", label: "3. Comms & Broadcasts" },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setLiveTab(t.id as LiveTab)}
                    className={`rounded-xl px-4 py-2 transition ${
                      liveTab === t.id
                        ? "bg-white text-slate-950 shadow-xs"
                        : "border border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <span className="font-mono text-xs font-bold text-emerald-400">
                8:48 PM • T-12m to 9:00 PM Step-Off • N. Main Ave
              </span>
            </div>

            {/* LIVE TAB 1: MASTER FLOATS COMMAND DESK */}
            {liveTab === "floats" && (
              <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
                <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900 p-4 text-xs">
                  {/* Filters + Resort Mode Toggle */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setDivFilter("ALL")}
                        className={`rounded-lg px-2.5 py-1 font-bold ${
                          divFilter === "ALL" ? "bg-sky-600 text-white" : "bg-slate-950 text-slate-300"
                        }`}
                      >
                        All Divs
                      </button>
                      {DIVISIONS.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => setDivFilter(d.id)}
                          className={`rounded-lg px-2.5 py-1 font-bold ${
                            divFilter === d.id
                              ? "bg-white text-slate-950"
                              : "bg-slate-950 text-slate-300"
                          }`}
                        >
                          {d.id}
                        </button>
                      ))}
                      <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="ml-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 font-semibold text-white"
                      >
                        <option value="all">Status: All</option>
                        <option value="not_checked_in">Not Checked In</option>
                        <option value="held">Held (RED)</option>
                        <option value="help">Help Alerts</option>
                        <option value="reordered">Out of Order (⇄)</option>
                      </select>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setResortMode((r) => !r)}
                        className={`rounded-lg px-3 py-1.5 font-extrabold transition ${
                          resortMode
                            ? "bg-amber-400 text-slate-950 ring-2 ring-amber-200"
                            : "border border-slate-700 bg-slate-950 text-slate-200 hover:border-amber-400"
                        }`}
                      >
                        {resortMode ? "↕ Resort Mode: UNLOCKED (Drag Rows)" : "🔒 Resort Mode: Locked"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowArchived((s) => !s)}
                        className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-400 hover:text-white"
                      >
                        {showArchived ? "Back to Active" : `Archived (${archivedFloats.length})`}
                      </button>
                    </div>
                  </div>

                  {/* Multi-Select Batch Command Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950 px-3 py-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-400">
                        Selected: <strong className="text-white">{checkedIds.size}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => setCheckedIds(new Set(filteredFloats.map((f) => f.id)))}
                        className="text-sky-400 hover:underline"
                      >
                        Select Visible ({filteredFloats.length})
                      </button>
                      {checkedIds.size > 0 && (
                        <button
                          type="button"
                          onClick={() => setCheckedIds(new Set())}
                          className="text-slate-400 hover:underline"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] text-slate-400">Batch Order:</span>
                      <button
                        type="button"
                        disabled={checkedIds.size === 0}
                        onClick={() => sendCommand(Array.from(checkedIds), "green", null)}
                        className="rounded bg-emerald-600 px-2.5 py-1 font-bold text-white disabled:opacity-35"
                      >
                        GO
                      </button>
                      <button
                        type="button"
                        disabled={checkedIds.size === 0}
                        onClick={() => sendCommand(Array.from(checkedIds), "yellow", "slower")}
                        className="rounded bg-amber-500 px-2.5 py-1 font-bold text-slate-950 disabled:opacity-35"
                      >
                        SLOWER
                      </button>
                      <button
                        type="button"
                        disabled={checkedIds.size === 0}
                        onClick={() => sendCommand(Array.from(checkedIds), "green", "faster")}
                        className="rounded bg-sky-600 px-2.5 py-1 font-bold text-white disabled:opacity-35"
                      >
                        FASTER
                      </button>
                      <button
                        type="button"
                        disabled={checkedIds.size === 0}
                        onClick={() => sendCommand(Array.from(checkedIds), "red", null)}
                        className="rounded bg-red-600 px-2.5 py-1 font-bold text-white disabled:opacity-35"
                      >
                        HOLD
                      </button>
                    </div>
                  </div>

                  {/* Floats Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-800 text-[10px] uppercase text-slate-400">
                        <tr>
                          <th className="px-2 py-2">Sel</th>
                          <th className="px-2 py-2">#</th>
                          <th className="px-2 py-2">Entry</th>
                          <th className="px-2 py-2">Check-In / GPS</th>
                          <th className="px-2 py-2">Order &amp; ACK</th>
                          <th className="px-2 py-2 text-right">Quick Signal</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800">
                        {filteredFloats.map((f) => {
                          const isChecked = checkedIds.has(f.id);
                          return (
                            <tr
                              key={f.id}
                              draggable={resortMode && !showArchived}
                              onDragStart={() => setDragRowId(f.id)}
                              onDragOver={(e) => e.preventDefault()}
                              onDrop={() => {
                                if (resortMode) handleDropReorder(f.id, true);
                              }}
                              onClick={() => setSelectedFloatId(f.id)}
                              className={`cursor-pointer transition ${
                                selectedFloatId === f.id
                                  ? "bg-sky-950/40"
                                  : f.helpAlert
                                    ? "bg-rose-950/35"
                                    : "hover:bg-slate-800/50"
                              }`}
                            >
                              <td className="px-2 py-2" onClick={(e) => e.stopPropagation()}>
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={(e) => {
                                    const next = new Set(checkedIds);
                                    if (e.target.checked) next.add(f.id);
                                    else next.delete(f.id);
                                    setCheckedIds(next);
                                  }}
                                  className="h-4 w-4 accent-sky-500"
                                />
                              </td>
                              <td className="px-2 py-2 font-mono font-extrabold text-white">
                                {resortMode && <span className="mr-1 text-amber-400">⋮⋮</span>}
                                {f.paradeNumber}
                                {f.isReordered && (
                                  <span
                                    title="Known Out of Order"
                                    className="ml-1 rounded bg-amber-500/20 px-1 text-[10px] text-amber-300"
                                  >
                                    ⇄
                                  </span>
                                )}
                              </td>
                              <td className="px-2 py-2">
                                <p className="font-bold text-white">
                                  {f.entryName}
                                  {f.helpAlert && (
                                    <span className="ml-1.5 rounded bg-rose-600 px-1.5 py-0.5 text-[9px] font-black text-white">
                                      HELP
                                    </span>
                                  )}
                                </p>
                                <p className="text-[10px] text-slate-400">
                                  {f.commsName} • {f.commsPhone}
                                </p>
                              </td>
                              <td className="px-2 py-2 text-[11px]">
                                <span
                                  className={
                                    f.checkedIn ? "font-bold text-emerald-400" : "font-bold text-amber-400"
                                  }
                                >
                                  {f.checkedIn ? "Checked In ✓" : "Not Checked In"}
                                </span>
                                <p className="text-[10px] text-slate-400">
                                  {f.gpsSource} • {f.gpsAgeSec}s ago
                                </p>
                              </td>
                              <td className="px-2 py-2">
                                <span
                                  className={`inline-block rounded px-2 py-0.5 text-[10px] font-black uppercase ${
                                    f.commandColor === "red"
                                      ? "bg-red-600 text-white"
                                      : f.commandModifier === "slower"
                                        ? "bg-amber-400 text-slate-950"
                                        : f.commandModifier === "faster"
                                          ? "bg-sky-500 text-white"
                                          : "bg-emerald-600 text-white"
                                  }`}
                                >
                                  {f.commandColor === "red"
                                    ? "HOLD"
                                    : f.commandModifier === "slower"
                                      ? "SLOWER"
                                      : f.commandModifier === "faster"
                                        ? "FASTER"
                                        : "GO"}
                                </span>
                                <span className="ml-1.5 text-[10px] text-slate-400">
                                  {f.acked ? "✓ ACK" : "⏳ Wait"}
                                </span>
                              </td>
                              <td
                                className="px-2 py-2 text-right"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {showArchived ? (
                                  <button
                                    type="button"
                                    onClick={() => handleRestoreFloat(f.id)}
                                    className="rounded bg-emerald-600 px-2.5 py-1 font-bold text-white"
                                  >
                                    Restore
                                  </button>
                                ) : (
                                  <div className="inline-flex gap-1">
                                    <button
                                      type="button"
                                      onClick={() => sendCommand([f.id], "green", null)}
                                      className="rounded bg-emerald-700 px-2 py-1 font-black text-white hover:bg-emerald-600"
                                    >
                                      G
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => sendCommand([f.id], "yellow", "slower")}
                                      className="rounded bg-amber-500 px-2 py-1 font-black text-slate-950 hover:bg-amber-400"
                                    >
                                      S
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => sendCommand([f.id], "green", "faster")}
                                      className="rounded bg-sky-600 px-2 py-1 font-black text-white hover:bg-sky-500"
                                    >
                                      F
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => sendCommand([f.id], "red", null)}
                                      className="rounded bg-red-600 px-2 py-1 font-black text-white hover:bg-red-500"
                                    >
                                      H
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Live Ops Slide-Over Inspector */}
                <aside className="rounded-xl border border-slate-800 bg-slate-900 p-4 text-xs">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                    Live Ops Float Inspector
                  </p>
                  {selectedFloat ? (
                    <div className="mt-3 space-y-3">
                      <div>
                        <p className="text-base font-extrabold text-white">
                          {selectedFloat.paradeNumber} • {selectedFloat.entryName}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Neighbors: Ahead{" "}
                          <strong className="text-white">
                            {getNeighbors(selectedFloat).ahead?.paradeNumber ?? "Lead"}
                          </strong>{" "}
                          • Behind{" "}
                          <strong className="text-white">
                            {getNeighbors(selectedFloat).behind?.paradeNumber ?? "Tail"}
                          </strong>
                        </p>
                      </div>

                      {selectedFloat.helpAlert && (
                        <div className="rounded-lg border border-rose-500 bg-rose-950/70 p-3 text-rose-100">
                          <p className="font-black">🚨 ACTIVE HELP ALERT</p>
                          <p className="mt-1">{selectedFloat.helpMessage}</p>
                          <button
                            type="button"
                            onClick={() =>
                              updateFloat(selectedFloat.id, { helpAlert: false, helpMessage: undefined })
                            }
                            className="mt-2 rounded bg-white px-2.5 py-1 text-[11px] font-bold text-slate-950"
                          >
                            Resolve Help Alert
                          </button>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => sendCommand([selectedFloat.id], "green", null)}
                          className="rounded-lg bg-emerald-600 py-2 font-black text-white"
                        >
                          GO / MOVE
                        </button>
                        <button
                          type="button"
                          onClick={() => sendCommand([selectedFloat.id], "red", null)}
                          className="rounded-lg bg-red-600 py-2 font-black text-white"
                        >
                          HOLD / STOP
                        </button>
                        <button
                          type="button"
                          onClick={() => sendCommand([selectedFloat.id], "yellow", "slower")}
                          className="rounded-lg bg-amber-400 py-2 font-black text-slate-950"
                        >
                          SLOWER
                        </button>
                        <button
                          type="button"
                          onClick={() => sendCommand([selectedFloat.id], "green", "faster")}
                          className="rounded-lg bg-sky-600 py-2 font-black text-white"
                        >
                          FASTER
                        </button>
                      </div>

                      <div className="space-y-1 rounded-lg bg-slate-950 p-3 text-[11px]">
                        <p><strong>Helper:</strong> {selectedFloat.commsName} ({selectedFloat.commsPhone})</p>
                        <p><strong>GPS:</strong> {selectedFloat.gpsSource} • {selectedFloat.gpsAgeSec}s ago • {selectedFloat.batteryPct}% batt</p>
                        <p><strong>Size:</strong> {selectedFloat.lengthFt} ft L × {selectedFloat.heightFt} ft H</p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            showToast(`Re-issued QR Token for ${selectedFloat.paradeNumber}; old link revoked.`)
                          }
                          className="flex-1 rounded-lg border border-slate-700 bg-slate-950 py-2 font-bold text-sky-300 hover:bg-slate-800"
                        >
                          Re-Issue QR Token
                        </button>
                        <button
                          type="button"
                          onClick={() => handleArchiveFloat(selectedFloat)}
                          className="rounded-lg border border-rose-500/50 bg-rose-950/40 px-3 py-2 font-bold text-rose-300 hover:bg-rose-950"
                        >
                          No-Show
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-3 text-slate-400">Select a float to inspect or command.</p>
                  )}
                </aside>
              </div>
            )}

            {/* LIVE TAB 2: REAL MAPBOX LIVE ROUTE MAP + REAL-TIME MOVING MONOPOLY TRUCKS */}
            {liveTab === "map" && (
              <LiveParadeMap
                floats={floats}
                selectedFloatId={selectedFloatId}
                onSelectFloat={setSelectedFloatId}
                onSendCommand={sendCommand}
              />
            )}

            {/* LIVE TAB 3: SPEAKERPHONE COMMS & LIVE BROADCAST LOG */}
            {liveTab === "comms" && (
              <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
                {/* Left: Live Speakerphone Composer */}
                <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-extrabold text-white">
                        📣 NOC Speakerphone Broadcast System
                      </h2>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        Sends an instant <strong>PWA Push Notification</strong> + updates every
                        targeted float&apos;s <strong>Broadcast Log</strong> tab by default ($0).
                      </p>
                    </div>
                    <select
                      value={broadcastTarget}
                      onChange={(e) => setBroadcastTarget(e.target.value)}
                      className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-bold text-white"
                    >
                      <option value="ALL">Target: All Active Floats</option>
                      <option value="UNCHECKED">Unchecked-In Only</option>
                      <option value="HELD">Held Floats Only</option>
                      {DIVISIONS.map((d) => (
                        <option key={d.id} value={d.id}>
                          Division {d.id} Only
                        </option>
                      ))}
                    </select>
                  </div>

                  <form onSubmit={handleSendSpeakerphoneBroadcast} className="space-y-3">
                    <textarea
                      rows={3}
                      value={broadcastDraft}
                      onChange={(e) => setBroadcastDraft(e.target.value)}
                      placeholder="Type a live announcement for the parade fleet (e.g., 'Heads up Div B — 5 minutes to step-off! Check lights and keep 30 ft spacing.')..."
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-xs text-white placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
                    />

                    {/* Default PWA Push + Optional Twilio SMS Checkbox */}
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 font-bold text-emerald-400">
                          <span>🔔 PWA Push + Broadcast Log</span>
                          <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px]">
                            Default ON ({getBroadcastRecipients().total} devices)
                          </span>
                        </div>
                        <label className="flex cursor-pointer items-center gap-2 font-semibold text-slate-200">
                          <input
                            type="checkbox"
                            checked={broadcastIncludeSms}
                            onChange={(e) => setBroadcastIncludeSms(e.target.checked)}
                            className="h-4 w-4 rounded accent-amber-500"
                          />
                          <span>
                            Also send via <strong>Twilio SMS</strong>{" "}
                            <span className="text-slate-400">
                              (+{getBroadcastRecipients().smsEligible} opted-in phones • for urgent alerts)
                            </span>
                          </span>
                        </label>
                      </div>

                      <button
                        type="submit"
                        disabled={!broadcastDraft.trim()}
                        className="rounded-xl bg-[#009040] px-5 py-2.5 text-xs font-black text-white shadow-xs transition hover:bg-[#007a36] disabled:opacity-40"
                      >
                        📣 Broadcast Now
                      </button>
                    </div>
                  </form>

                  {/* Quick-Fill Preset Chips */}
                  <div className="space-y-2 border-t border-slate-800 pt-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Quick-Fill Presets (Click to load into speakerphone):
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {[
                        [
                          "8:15 PM T-45 Roll-Call",
                          "T-45 Roll-Call: Verify fire extinguisher, night lights ON & helper holding phone.",
                        ],
                        [
                          "8:30 PM High Heel Race Hold",
                          "HOLD ALL FLOATS: 8:30 PM High Heel Race starting on N. Main Ave. Await green at 9:00 PM.",
                        ],
                        [
                          "9:00 PM Parade Step-Off",
                          "PARADE STEP-OFF! Proceed behind your lead neighbor at steady walking pace (~30 ft gap).",
                        ],
                        [
                          "Euclid Keep Rolling",
                          "Approaching Euclid & McCullough disband: keep rolling through turn lane — do NOT stop.",
                        ],
                      ].map(([title, body]) => (
                        <button
                          key={title}
                          type="button"
                          onClick={() => setBroadcastDraft(body)}
                          className="rounded-lg border border-slate-700 bg-slate-950 p-2.5 text-left transition hover:border-sky-500"
                        >
                          <p className="font-bold text-sky-300">{title}</p>
                          <p className="mt-0.5 line-clamp-2 text-[10px] text-slate-400">{body}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right: Live Broadcast Log */}
                <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900 p-5 text-xs">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-extrabold text-white">
                      Live Fleet Broadcast Log ({broadcastLog.length})
                    </h2>
                    <span className="text-[10px] font-semibold text-sky-300">
                      Mirrored to every float&apos;s PWA Log tab
                    </span>
                  </div>
                  <div className="max-h-[430px] space-y-2.5 overflow-y-auto pr-1">
                    {broadcastLog.map((b) => (
                      <div key={b.id} className="rounded-xl border border-slate-800 bg-slate-950 p-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                          <span className="font-extrabold text-emerald-400">📣 {b.target}</span>
                          <span className="font-mono text-slate-400">{b.time}</span>
                        </div>
                        <p className="mt-1.5 leading-relaxed text-slate-100">{b.text}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px]">
                          {b.pwaPush && (
                            <span className="rounded bg-sky-500/20 px-2 py-0.5 font-bold text-sky-300">
                              🔔 PWA Push ✓
                            </span>
                          )}
                          {b.smsSent && (
                            <span className="rounded bg-amber-500/20 px-2 py-0.5 font-bold text-amber-300">
                              💬 Twilio SMS ✓
                            </span>
                          )}
                          <span className="text-slate-500">{b.recipients}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
