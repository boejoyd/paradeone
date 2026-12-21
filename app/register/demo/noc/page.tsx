import type { Metadata } from "next";
import NocDemoClient from "./NocDemoClient";

export const metadata: Metadata = {
  title: "ParadeOne NOC & Organizer Setup Demo | San Antonio Pride 2027",
  description:
    "Interactive preview of the ParadeOne Prep Mode Organizer Setup, True-to-Scale Monopoly Staging Map, Read-Only Board Review Link, and Parade Night NOC Command Center.",
};

type NocPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function NocDemoPage({ searchParams }: NocPageProps) {
  const params = await searchParams;
  const initialReadOnly = params.readonly === "1" || params.readonly === "true";
  const initialMode = params.mode === "live" ? "live" : "prep";
  const initialPrepTab =
    typeof params.tab === "string" ? params.tab : "staging";
  const initialLiveTab =
    params.livetab === "map" || params.livetab === "comms" ? params.livetab : "map";

  return (
    <NocDemoClient
      initialMode={initialMode}
      initialReadOnly={initialReadOnly}
      initialPrepTab={initialPrepTab}
      initialLiveTab={initialLiveTab}
    />
  );
}
