"use server";

import { revalidatePath } from "next/cache";
import { createOrReuseParticipantToken } from "@/lib/participantToken";
import { requireOrganizationRole } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function emailParticipantLink(eventId: string, entryId: string) {
  const supabase = await createServerSupabaseClient();
  const { data: event } = await supabase.from("events")
    .select("name, organization_id").eq("id", eventId).maybeSingle();
  if (!event) return { message: "Parade not found.", ok: false };
  await requireOrganizationRole(event.organization_id, ["owner", "admin", "staff"]);

  const { data: entry } = await supabase.from("entries")
    .select("contact_email").eq("id", entryId).eq("event_id", eventId).maybeSingle();
  const recipient = entry?.contact_email?.trim();
  if (!recipient) return { message: "Add a contact email to this entry first.", ok: false };

  const { RESEND_API_KEY, PARTICIPANT_EMAIL_FROM, PARADEONE_PUBLIC_URL } = process.env;
  if (!RESEND_API_KEY || !PARTICIPANT_EMAIL_FROM || !PARADEONE_PUBLIC_URL) {
    return { message: "Participant email has not been configured yet.", ok: false };
  }

  try {
    const origin = new URL(PARADEONE_PUBLIC_URL);
    if (origin.protocol !== "https:") throw new Error("HTTPS required");
    const access = await createOrReuseParticipantToken({ organizationId: event.organization_id, eventId, entryId });
    const link = new URL(`/participant/${encodeURIComponent(access.token)}`, origin);
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: PARTICIPANT_EMAIL_FROM,
        to: [recipient],
        subject: `Your participant link for ${event.name}`,
        text: `Open your parade page on your phone to see your staging assignment, check in, and chat with Parade Control.\n\n${link}\n\nThis link is specific to your parade entry. Keep it handy on parade day.`,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (response.ok) return { message: `Email submitted for delivery to ${recipient}.`, ok: true };
    return { message: "The email provider rejected the invitation.", ok: false };
  } catch {
    return { message: "Could not confirm that the invitation was sent.", ok: false };
  }
}

export async function assignStagingSpot(formData: FormData) {
  const slug = String(formData.get("slug") || "");
  const eventId = String(formData.get("eventId") || "");
  const entryId = String(formData.get("entryId") || "");
  const stagingSpotId = String(formData.get("stagingSpotId") || "");
  const supabase = await createServerSupabaseClient();

  const { data: event, error: eventError } = await supabase
    .from("events")
    .select("organization_id")
    .eq("id", eventId)
    .single();

  if (eventError || !event?.organization_id) {
    throw new Error(eventError?.message || "Parade not found.");
  }

  await requireOrganizationRole(event.organization_id, ["owner", "admin", "staff"]);

  const { error } = await supabase
    .from("entries")
    .update({
      staging_spot_id: stagingSpotId || null,
    })
    .eq("id", entryId)
    .eq("event_id", eventId);

  if (error) throw new Error(error.message);

  revalidatePath(
    `/organizations/${slug}/parades/${eventId}/entries/${entryId}`
  );
}
export async function deleteEntry(formData: FormData) {
  const slug = String(formData.get("slug") || "");
  const eventId = String(formData.get("eventId") || "");
  const entryId = String(formData.get("entryId") || "");
  const supabase = await createServerSupabaseClient();

  const { data: event, error: eventError } = await supabase
    .from("events")
    .select("organization_id")
    .eq("id", eventId)
    .single();

  if (eventError || !event?.organization_id) {
    throw new Error(eventError?.message || "Parade not found.");
  }

  await requireOrganizationRole(event.organization_id, ["owner", "admin", "staff"]);

  const { error } = await supabase
    .from("entries")
    .delete()
    .eq("id", entryId)
    .eq("event_id", eventId);

  if (error) throw new Error(error.message);

  revalidatePath(`/organizations/${slug}/parades/${eventId}/entries`);
}
