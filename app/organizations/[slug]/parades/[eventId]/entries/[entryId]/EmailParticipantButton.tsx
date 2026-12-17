"use client";

import { useActionState } from "react";
import { emailParticipantLink } from "./actions";

export function EmailParticipantButton({ eventId, entryId, disabled }: {
  eventId: string;
  entryId: string;
  disabled: boolean;
}) {
  const [result, send, pending] = useActionState(async () => {
    try {
      return await emailParticipantLink(eventId, entryId);
    } catch {
      return { message: "Unable to email this participant.", ok: false };
    }
  }, null);

  return (
    <form action={send} className="mt-4">
      <button disabled={disabled || pending}
        className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white disabled:opacity-50">
        {pending ? "Sending…" : "Email Participant Link"}
      </button>
      {result && <p role="status" className={result.ok ? "mt-2 text-green-300" : "mt-2 text-red-300"}>{result.message}</p>}
    </form>
  );
}
