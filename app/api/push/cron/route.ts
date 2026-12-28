import { NextResponse } from "next/server";
import {
  buildReminderPayload,
  ensureWebPush,
  listActivePushSlugs,
  loadSubs,
  loadTallerData,
  pendingForDate,
  saveSubs,
  sendPush,
  tomorrowInTz,
} from "@/lib/push-server";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

// Cron diario (Vercel): avisa por push los turnos de mañana en todas las cuentas activas
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization");
  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  if (!ensureWebPush()) {
    return NextResponse.json({ ok: false, error: "VAPID no configurado" }, { status: 500 });
  }

  const summary: Record<string, { subs: number; sent: number; removed: number; turnos: number }> =
    {};

  const slugs = await listActivePushSlugs();

  for (const slug of slugs) {
    const subs = await loadSubs(slug);
    if (subs.length === 0) continue;
    const data = await loadTallerData(slug);
    const keep = [];
    let sent = 0;
    let removed = 0;
    let turnosCount = 0;

    for (const sub of subs) {
      const turnos = pendingForDate(data, tomorrowInTz(sub.tz));
      turnosCount = Math.max(turnosCount, turnos.length);
      if (turnos.length === 0) {
        keep.push(sub);
        continue;
      }
      const alive = await sendPush(sub, buildReminderPayload(turnos, sub, "Apex Detail Studio", slug));
      if (alive) {
        keep.push(sub);
        sent++;
      } else {
        removed++;
      }
    }

    if (removed > 0) await saveSubs(slug, keep);
    summary[slug] = { subs: subs.length, sent, removed, turnos: turnosCount };
  }

  return NextResponse.json({ ok: true, summary });
}
