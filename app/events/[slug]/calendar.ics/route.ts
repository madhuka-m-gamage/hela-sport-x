import { getEventBySlug } from "../../../../lib/events-jobs";
import { siteInfo } from "../../../../lib/site-info";

/* Update 28: download an event into the phone calendar (.ics file). */
function icsDate(iso: string) {
  return new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function escape(text: string) {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event || event.status !== "APPROVED") {
    return new Response("Event not found", { status: 404 });
  }
  const end = event.ends_at ?? new Date(new Date(event.starts_at).getTime() + 2 * 3600 * 1000).toISOString();
  const place = [event.venue_name, event.city, event.district, "Sri Lanka"].filter(Boolean).join(", ");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//HELASPORTX//Events//EN",
    "BEGIN:VEVENT",
    `UID:${event.id}@sportshub`,
    `DTSTAMP:${icsDate(new Date().toISOString())}`,
    `DTSTART:${icsDate(event.starts_at)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${escape(event.title)}`,
    `LOCATION:${escape(place)}`,
    `URL:${siteInfo.url}/events/${event.slug}`,
    `DESCRIPTION:${escape(`${event.description ?? ""}\n${siteInfo.url}/events/${event.slug}`.trim())}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return new Response(lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${event.slug}.ics"`,
    },
  });
}
