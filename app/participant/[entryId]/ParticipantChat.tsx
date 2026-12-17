"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

type Message = { id: string; sender_type: string; message_body: string };
const endpoint = "/api/participant/chat";

function isParticipantMessage(message: Message) {
  return message.sender_type === "parade_unit" || message.sender_type === "float";
}

export function ParticipantChat({ token }: { token: string }) {
  const previousMessages = useRef<{ token: string; ids: Set<string> } | null>(null);
  const [unread, setUnread] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [loadingError, setLoadingError] = useState("");
  const [sendError, setSendError] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (sending) return;
    const controller = new AbortController();
    let timer: number | undefined;
    async function refresh() {
      try {
        const response = await fetch(endpoint, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) throw new Error();
        const data: { messages: Message[] } = await response.json();
        if (controller.signal.aborted) return;
        const previous = previousMessages.current;
        if (previous?.token === token) {
          const hasNewMessage = data.messages.some(
            message => !isParticipantMessage(message) && !previous.ids.has(message.id),
          );
          if (hasNewMessage) setUnread(true);
        }
        previousMessages.current = { token, ids: new Set(data.messages.map(message => message.id)) };
        setMessages(data.messages);
        setLoadingError("");
      } catch {
        if (!controller.signal.aborted) setLoadingError("Could not refresh chat. Retrying…");
      } finally {
        if (!controller.signal.aborted) timer = window.setTimeout(refresh, 4000);
      }
    }
    void refresh();
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [sending, token]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending || !draft.trim()) return;
    setSending(true);
    setSendError("");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ body: draft }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setMessages(current => [...current.filter(message => message.id !== data.message.id), data.message]);
      setDraft("");
    } catch (error) {
      setSendError(error instanceof Error ? error.message : "Could not send your message.");
    } finally {
      setSending(false);
    }
  }

  return (
    <details className="rounded-2xl border border-slate-700 bg-slate-900 p-4">
      <summary className="cursor-pointer font-semibold" onClick={() => setUnread(false)}>
        <span className={unread ? "rounded bg-amber-300 px-1 text-slate-950 motion-safe:animate-pulse" : undefined}>
          Chat with Parade Control
        </span>
        <span role="status" className="ml-2 text-sm text-amber-300">
          {unread && "New message"}
        </span>
      </summary>
      <div role="log" aria-label="Parade messages" className="my-3 max-h-56 space-y-2 overflow-y-auto text-sm">
        {[...messages].reverse().map(message => (
          <p key={message.id} className="break-words rounded-lg bg-slate-800 p-2">
            <strong>{isParticipantMessage(message) ? "You" : "Parade Control"}</strong>
            {" · "}{message.message_body}
          </p>
        ))}
        {!messages.length && <p className="text-slate-300">Messages will appear here.</p>}
      </div>
      <form onSubmit={send} className="flex gap-2">
        <input aria-label="Message" value={draft} onChange={event => setDraft(event.target.value)}
          placeholder="Write a message" maxLength={1000} disabled={sending}
          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2" />
        <button disabled={sending || !draft.trim()}
          className="rounded-lg bg-blue-600 px-3 py-2 font-semibold disabled:opacity-50">
          {sending ? "Sending…" : "Send"}
        </button>
      </form>
      {(sendError || loadingError) && <p role="status" className="mt-2 text-sm text-red-300">{sendError || loadingError}</p>}
    </details>
  );
}
