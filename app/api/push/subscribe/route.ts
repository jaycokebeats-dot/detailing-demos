import { NextResponse } from "next/server";
import {
  StoredSub,
  isPushSlugAllowed,
  loadSubs,
  saveSubs,
} from "@/lib/push-server";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const slug = String(body?.slug || "");
    const sub = body?.subscription;

    if (!isPushSlugAllowed(slug)) {
      return NextResponse.json({ ok: false, error: "slug no permitido" }, { status: 403 });
    }
    if (!sub?.endpoint || !sub?.keys?.p256dh || !sub?.keys?.auth) {
      return NextResponse.json({ ok: false, error: "suscripción inválida" }, { status: 400 });
    }

    const bizNameRaw = String(body?.bizName || "").trim().slice(0, 60);

    const entry: StoredSub = {
      endpoint: String(sub.endpoint),
      keys: { p256dh: String(sub.keys.p256dh), auth: String(sub.keys.auth) },
      tz: String(body?.tz || "America/Argentina/Buenos_Aires"),
      country: String(body?.country || "AR"),
      path: String(body?.path || "/taller-caja-demo").startsWith("/")
        ? String(body?.path || "/taller-caja-demo")
        : "/taller-caja-demo",
      bizName: bizNameRaw || undefined,
      createdAt: new Date().toISOString(),
    };

    const subs = await loadSubs(slug);
    const next = [entry, ...subs.filter((s) => s.endpoint !== entry.endpoint)].slice(0, 20);
    await saveSubs(slug, next);

    return NextResponse.json({ ok: true, total: next.length });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 500 });
  }
}
