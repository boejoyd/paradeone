import { sendMissionControlMessage } from "@/lib/mission-control/communications";
import { getParticipantTokenPayload } from "@/lib/participantToken";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

async function getContext(request: Request) {
  const token = request.headers.get("authorization")?.match(/^Bearer ([\w-]+)$/)?.[1];
  const access = token ? await getParticipantTokenPayload(token) : null;
  const database = createAdminSupabaseClient();
  if (!access || !database) return null;

  const { data: entry } = await database.from("entries")
    .select("name, parade_number, events!inner(organization_id)")
    .eq("id", access.entryId)
    .eq("event_id", access.eventId)
    .eq("events.organization_id", access.organizationId)
    .maybeSingle();
  return entry ? { access, database, entry } : null;
}

export async function GET(request: Request) {
  const context = await getContext(request);
  if (!context) return Response.json({ error: "Invalid participant link." }, { status: 401 });

  const { access, database } = context;
  const { data, error } = await database.from("mission_control_messages")
    .select("id, sender_type, message_body")
    .eq("organization_id", access.organizationId)
    .eq("event_id", access.eventId)
    .or(`and(parade_unit_id.eq.${access.entryId},channel.eq.parade_units),and(parade_unit_id.is.null,unit_name.is.null,channel.in.(broadcast,parade_units),direction.eq.outbound,sender_type.eq.coc)`)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(100);

  if (error) return Response.json({ error: "Could not load chat." }, { status: 500 });
  return Response.json({ messages: data.reverse() }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const context = await getContext(request);
  if (!context) return Response.json({ error: "Invalid participant link." }, { status: 401 });

  const payload = await request.json().catch(() => null);
  const body = typeof payload?.body === "string" ? payload.body.trim() : "";
  if (!body || body.length > 1000) {
    return Response.json({ error: "Enter a message of up to 1,000 characters." }, { status: 400 });
  }

  const { access, database, entry } = context;
  try {
    const message = await sendMissionControlMessage({
      organizationId: access.organizationId,
      eventId: access.eventId,
      paradeUnitId: access.entryId,
      senderType: "parade_unit",
      senderName: entry.name,
      unitName: entry.name,
      entryNumber: entry.parade_number,
      channel: "parade_units",
      direction: "inbound",
      messageBody: body,
    }, database);
    return Response.json({ message: { id: message.id, sender_type: message.sender_type, message_body: message.message_body } });
  } catch {
    return Response.json({ error: "Could not send your message." }, { status: 500 });
  }
}
