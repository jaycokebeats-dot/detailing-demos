import * as webpushNs from "web-push";
import { supabase } from "@/lib/supabase";
import { getTallerDbKey } from "@/lib/taller-sync";
import type { TallerStoreData, Trabajo } from "@/lib/taller-sync";

const webpush: typeof webpushNs =
  (webpushNs as unknown as { default?: typeof webpushNs }).default || webpushNs;

export function isPushSlugAllowed(slug: string): boolean {
  return /^(am-centro-de-estetica-vehicular|mc-detail-detailing|sistema-demo|taller-caja-demo|agenda-demo|autopilot-demo|(?:sistema-|agenda-|autopilot-)?cuenta-[a-z0-9-]{2,40}|(?:sistema-|agenda-|autopilot-)?visitante-[a-z0-9-]{4,36})$/.test(
    slug
  );
}

export type StoredSub = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  tz: string;
  country: string;
  path: string;
  bizName?: string;
  createdAt: string;
};

export function getPushDbKey(slug: string): string {
  return `push_${slug}`;
}

let configured = false;
export function ensureWebPush(): boolean {
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;
  if (!configured) {
    webpush.setVapidDetails(
      process.env.VAPID_SUBJECT || "mailto:jaycokebeats3@gmail.com",
      pub,
      priv
    );
    configured = true;
  }
  return true;
}

export async function listActivePushSlugs(): Promise<string[]> {
  const { data } = await supabase
    .from("businesses")
    .select("slug")
    .like("slug", "push_%")
    .limit(200);
  if (!Array.isArray(data)) return ["taller-caja-demo"];
  const slugs = data
    .map((row) => String(row.slug || "").replace(/^push_/, ""))
    .filter((s) => isPushSlugAllowed(s));
  return slugs.length > 0 ? slugs : ["taller-caja-demo"];
}

export async function loadSubs(slug: string): Promise<StoredSub[]> {
  const { data } = await supabase
    .from("businesses")
    .select("data")
    .eq("slug", getPushDbKey(slug))
    .maybeSingle();
  const subs = (data?.data as { subs?: StoredSub[] } | null)?.subs;
  return Array.isArray(subs) ? subs : [];
}

export async function saveSubs(slug: string, subs: StoredSub[]): Promise<void> {
  await supabase.from("businesses").upsert(
    {
      slug: getPushDbKey(slug),
      data: { subs },
      updated_at: new Date().toISOString(),
    },
    { onConflict: "slug" }
  );
}

export async function loadTallerData(slug: string): Promise<TallerStoreData | null> {
  const { data } = await supabase
    .from("businesses")
    .select("data")
    .eq("slug", getTallerDbKey(slug))
    .maybeSingle();
  const payload = data?.data as TallerStoreData | null;
  if (!payload || !Array.isArray(payload.trabajos)) return null;
  return payload;
}

/** Fecha de "mañana" (YYYY-MM-DD) en la zona horaria del dispositivo */
export function tomorrowInTz(tz: string): string {
  const target = new Date(Date.now() + 24 * 60 * 60 * 1000);
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(target);
  } catch {
    return target.toISOString().slice(0, 10);
  }
}

export function pendingForDate(data: TallerStoreData | null, date: string): Trabajo[] {
  if (!data) return [];
  return data.trabajos.filter(
    (t) => t.fecha === date && t.estadoTrabajo === "agendado" && !t.recordatorioEnviado
  );
}

export type PushPayload = {
  title: string;
  body: string;
  url: string;
  icon?: string;
  badge?: string;
  tag?: string;
  trabajoId?: string | null;
};

/** Envía un push. Devuelve false si la suscripción ya no existe (hay que borrarla). */
export async function sendPush(sub: StoredSub, payload: PushPayload): Promise<boolean> {
  try {
    await webpush.sendNotification(
      { endpoint: sub.endpoint, keys: sub.keys },
      JSON.stringify(payload),
      { TTL: 60 * 60 * 12, urgency: "high" }
    );
    return true;
  } catch (err: unknown) {
    const status = (err as { statusCode?: number })?.statusCode;
    if (status === 404 || status === 410) return false;
    console.error("[push] error enviando:", status, (err as Error)?.message);
    return true;
  }
}

export function getPushIconForSlug(slug?: string): string | undefined {
  if (!slug) return undefined;
  if (slug === "mc-detail-detailing" || slug.includes("mc-detail")) {
    return "/favicon-mcdetail-192.png";
  }
  if (slug === "am-centro-de-estetica-vehicular" || slug.includes("am-centro-de-estetica")) {
    return "/favicon-am-192.png";
  }
  if (slug.includes("fechi")) {
    return "/icon-fechi-192.png";
  }
  return undefined;
}

export function buildReminderPayload(
  turnos: Trabajo[],
  sub: StoredSub,
  fallbackBizName: string = "Apex Detail Studio",
  slug?: string
): PushPayload {
  const bizName = (sub.bizName || "").trim() || fallbackBizName;
  const url = `${sub.path || "/taller-caja-demo"}?tab=taller&recordatorio=1`;
  const customIcon = getPushIconForSlug(slug);
  const iconFields = customIcon ? { icon: customIcon, badge: customIcon } : {};
  if (turnos.length === 1) {
    const t = turnos[0];
    return {
      title: `⏰ Turno mañana ${t.horaTurno || ""} hs — ${bizName}`.replace("  ", " "),
      body: `${t.cliente || "Cliente"} · ${t.vehiculo}. Tocá para enviarle el recordatorio por WhatsApp.`,
      url,
      ...iconFields,
      tag: `turno-${t.id}`,
      trabajoId: t.id,
    };
  }
  return {
    title: `⏰ ${turnos.length} turnos mañana — ${bizName}`,
    body: `${turnos
      .map((t) => `${t.horaTurno || ""} ${t.cliente || t.vehiculo}`.trim())
      .join(" · ")}. Tocá para avisarles por WhatsApp.`,
    url,
    ...iconFields,
    tag: "turnos-manana",
    trabajoId: turnos[0].id,
  };
}
