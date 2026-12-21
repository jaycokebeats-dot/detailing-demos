import { NextResponse } from "next/server";
import {
  PUSH_ALLOWED_SLUGS,
  ensureWebPush,
  loadSubs,
  saveSubs,
  sendPush,
} from "@/lib/push-server";

export const dynamic = "force-dynamic";

// Manda una alerta de prueba SOLO al dispositivo que acaba de activar las notificaciones
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const slug = String(body?.slug || "");
    const endpoint = String(body?.endpoint || "");

    if (!PUSH_ALLOWED_SLUGS.includes(slug)) {
      return NextResponse.json({ ok: false, error: "slug no permitido" }, { status: 403 });
    }
    if (!ensureWebPush()) {
      return NextResponse.json({ ok: false, error: "VAPID no configurado" }, { status: 500 });
    }

    const subs = await loadSubs(slug);
    const sub = subs.find((s) => s.endpoint === endpoint);
    if (!sub) {
      return NextResponse.json({ ok: false, error: "suscripción no encontrada" }, { status: 404 });
    }

    const alive = await sendPush(sub, {
      title: "🔔 Notificaciones activadas",
      body: "Listo. Cada día te avisamos los turnos de mañana para que les mandes el recordatorio por WhatsApp.",
      url: `${sub.path}?tab=taller`,
      tag: "push-test",
    });

    if (!alive) {
      await saveSubs(
        slug,
        subs.filter((s) => s.endpoint !== endpoint)
      );
      return NextResponse.json({ ok: false, error: "suscripción vencida" }, { status: 410 });
    }

    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 500 });
  }
}
