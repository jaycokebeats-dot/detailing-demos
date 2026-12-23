import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import {
  autoCapitalizarTexto,
  getTallerDbKey,
  TallerStoreData,
  Trabajo,
  TrabajoServicioDetalle,
} from "@/lib/taller-sync";
import {
  fetchAutopilotConfig,
  normalizeAutopilotCloudSlug,
} from "@/lib/autopilot-booking";
import {
  ensureWebPush,
  isPushSlugAllowed,
  loadSubs,
  saveSubs,
  sendPush,
} from "@/lib/push-server";
import { formatSuiteMoney, SuiteCountryCode } from "@/components/sistema/sistema-config";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const rawSlug = String(body?.tallerSlug || "autopilot-demo");
    const cloudSlug = normalizeAutopilotCloudSlug(rawSlug);

    const countryRaw = String(body?.country || "MX").toUpperCase();
    const country: SuiteCountryCode =
      countryRaw === "AR" || countryRaw === "MX" || countryRaw === "CO"
        ? (countryRaw as SuiteCountryCode)
        : "MX";

    const fecha = String(body?.fecha || "").trim();
    const horaTurno = String(body?.horaTurno || "").trim();
    const clienteRaw = String(body?.cliente || "").trim();
    const telefono = String(body?.telefono || "").trim();
    const vehiculoRaw = String(body?.vehiculo || "").trim();
    const sizeLabel = String(body?.sizeLabel || "").trim();
    const servicios: string[] = Array.isArray(body?.servicios)
      ? body.servicios.map((s: unknown) => String(s || "").trim()).filter(Boolean)
      : [];
    const serviciosDetalle: TrabajoServicioDetalle[] = Array.isArray(body?.serviciosDetalle)
      ? body.serviciosDetalle
      : [];

    const monto = Math.max(0, Number(body?.monto || 0));
    const senia = Math.max(0, Number(body?.senia || 0));
    const metodoPago =
      body?.metodoPago === "tarjeta" ? "tarjeta" : ("transferencia" as const);
    const bookingMode =
      body?.bookingMode === "manual_approval" ? "manual_approval" : "instant_deposit";
    const notasCliente = String(body?.notas || "").trim();

    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !/^\d{2}:\d{2}$/.test(horaTurno)) {
      return NextResponse.json(
        { ok: false, error: "Seleccioná una fecha y horario válidos." },
        { status: 400 }
      );
    }
    if (!clienteRaw || !telefono || !vehiculoRaw || servicios.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Completá tus datos y el vehículo para confirmar." },
        { status: 400 }
      );
    }

    const dbKey = getTallerDbKey(cloudSlug);
    const cfg = await fetchAutopilotConfig(cloudSlug, country);

    // 1. Leer estado actual del taller en Supabase
    const { data: existingRow } = await supabase
      .from("businesses")
      .select("data")
      .eq("slug", dbKey)
      .maybeSingle();

    const currentStore: TallerStoreData =
      existingRow?.data && Array.isArray((existingRow.data as TallerStoreData).trabajos)
        ? (existingRow.data as TallerStoreData)
        : {
            trabajos: [],
            gastos: [],
            presupuestos: [],
            clientes: [],
            version: 1,
          };

    // 2. Verificar que el horario siga libre según capacidadSimultanea
    const ocupadosEnHorario = (currentStore.trabajos || []).filter(
      (t) =>
        t.fecha === fecha &&
        t.horaTurno === horaTurno &&
        t.estadoTrabajo !== "entregado"
    ).length;

    const capacidad = Math.max(1, Number(cfg.capacidadSimultanea || 1));
    if (ocupadosEnHorario >= capacidad) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Ese horario acaba de ocuparse recién. Elegí otro horario libre por favor.",
        },
        { status: 409 }
      );
    }

    const cliente = autoCapitalizarTexto(clienteRaw);
    const vehiculo = autoCapitalizarTexto(
      sizeLabel && !vehiculoRaw.toLowerCase().includes(sizeLabel.toLowerCase().split(" ")[0])
        ? `${vehiculoRaw} (${sizeLabel.split("/")[0].trim()})`
        : vehiculoRaw
    );

    const isInstantPaid = bookingMode === "instant_deposit" && metodoPago === "tarjeta";
    const isTransferPending =
      bookingMode === "instant_deposit" && metodoPago === "transferencia" && senia > 0;
    // Si paga con tarjeta, la seña ya entra confirmada en Caja. Si es transferencia, queda pre-reservada hasta 1 clic del dueño.
    const seniaEfectiva = isInstantPaid ? senia : 0;

    const tagNota =
      bookingMode === "manual_approval"
        ? `[SOLICITUD ONLINE] Pendiente de confirmar horario`
        : isInstantPaid
        ? `[ONLINE PAGADO] Anticipo con tarjeta: ${formatSuiteMoney(seniaEfectiva, country)}`
        : isTransferPending
        ? `[TRANSFERENCIA PENDIENTE:${senia}] Verificar comprobante por ${formatSuiteMoney(senia, country)}`
        : `[RESERVA ONLINE]`;

    const notasFinal = [tagNota, notasCliente].filter(Boolean).join(" · ");

    const nuevoTrabajo: Trabajo = {
      id: `online-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      fecha,
      horaTurno,
      vehiculo,
      cliente,
      telefono,
      servicios,
      serviciosDetalle:
        serviciosDetalle.length > 0
          ? serviciosDetalle
          : servicios.map((nombre) => ({ nombre })),
      monto,
      senia: seniaEfectiva > 0 ? seniaEfectiva : undefined,
      medioPago: metodoPago,
      estadoPago: seniaEfectiva >= monto && monto > 0 ? "cobrado" : "pendiente",
      estadoTrabajo: "agendado",
      notas: notasFinal,
      recordatorioEnviado: false,
    };

    const nextStore: TallerStoreData = {
      ...currentStore,
      trabajos: [nuevoTrabajo, ...(currentStore.trabajos || [])],
      gastos: Array.isArray(currentStore.gastos) ? currentStore.gastos : [],
      presupuestos: Array.isArray(currentStore.presupuestos)
        ? currentStore.presupuestos
        : [],
      clientes: Array.isArray(currentStore.clientes) ? currentStore.clientes : [],
      version: 1,
    };

    const { error: upsertErr } = await supabase.from("businesses").upsert(
      {
        slug: dbKey,
        data: nextStore,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "slug" }
    );

    if (upsertErr) {
      return NextResponse.json(
        { ok: false, error: upsertErr.message },
        { status: 500 }
      );
    }

    // 3. Disparar Notificación Push REAL e instantánea al celular del dueño del taller
    let pushSent = 0;
    if (isPushSlugAllowed(cloudSlug) && ensureWebPush()) {
      try {
        const subs = await loadSubs(cloudSlug);
        if (subs.length > 0) {
          const [y, m, d] = fecha.split("-");
          const fechaCorta = `${d}/${m}`;
          const keep = [];
          for (const sub of subs) {
            const title = isInstantPaid
              ? `💸 ¡Nueva reserva señada! (${formatSuiteMoney(seniaEfectiva, country)})`
              : bookingMode === "manual_approval"
              ? `📩 Nueva solicitud de reserva — ${fechaCorta} ${horaTurno}`
              : `📅 Nueva reserva online — ${fechaCorta} ${horaTurno}`;

            const bodyText = `${cliente} · ${vehiculo} (${servicios[0]}). Ya quedó bloqueada en tu pizarra.`;

            const alive = await sendPush(sub, {
              title,
              body: bodyText,
              url: `${sub.path || "/autopilot-demo"}?tab=pizarra`,
              tag: `booking-${nuevoTrabajo.id}`,
              trabajoId: nuevoTrabajo.id,
            });
            if (alive) {
              keep.push(sub);
              pushSent++;
            }
          }
          if (keep.length !== subs.length) {
            await saveSubs(cloudSlug, keep);
          }
        }
      } catch (pushErr) {
        console.warn("[AutopilotBook] Error enviando push:", pushErr);
      }
    }

    return NextResponse.json({
      ok: true,
      trabajo: nuevoTrabajo,
      pushSent,
    });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || "Error procesando la reserva" },
      { status: 500 }
    );
  }
}
