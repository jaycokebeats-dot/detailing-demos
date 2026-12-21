"use client";

import { useEffect, useMemo, useState } from "react";
import {
  FaBell,
  FaCalendarAlt,
  FaCar,
  FaCheck,
  FaCheckCircle,
  FaChevronLeft,
  FaChevronRight,
  FaClock,
  FaEdit,
  FaPlus,
  FaSearch,
  FaTrash,
  FaWhatsapp,
} from "react-icons/fa";
import type { Business } from "@/data/business-helpers";
import type { EstadoTrabajo, Trabajo } from "@/lib/taller-sync";
import { autoCapitalizarTexto } from "@/lib/taller-sync";
import {
  SUITE_COUNTRIES,
  SuiteCountryCode,
  cleanSuitePhone,
} from "./sistema-config";

export interface AgendaModuleProps {
  biz: Business;
  country: SuiteCountryCode;
  trabajos: Trabajo[];
  onChangeTrabajos: (next: Trabajo[]) => void;
  onShowToast: (msg: string) => void;
  externalOpenReminderTrigger?: number;
  pushSlug?: string;
}

const VAPID_PUBLIC_KEY =
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ||
  "BE8SX88Qu_gfvYguK-V80-RwBOkHfnnv7rNTij2hF0UAUCmvGh66VWK0bWgnrHWY1zUJQKF4oi5cL-wqFdGbbDE";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; ++i) out[i] = raw.charCodeAt(i);
  return out;
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getTomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return toIsoDate(d);
}

function formatFechaVisual(iso: string): string {
  if (!iso || !iso.includes("-")) return iso;
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y.slice(-2)}`;
}

function formatHoraAviso(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function estadoDe(t: Trabajo): EstadoTrabajo {
  const e = t.estadoTrabajo || "agendado";
  return e === "listo" ? "en_taller" : e;
}

const MESES_NOMBRES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

const DIAS_CORTOS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

function getMondayOfWeek(offsetWeeks: number = 0): Date {
  const now = new Date();
  const day = now.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  return new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + diffToMonday + offsetWeeks * 7
  );
}

function getPizarraLabel(t: Trabajo): string {
  const baseName = (t.cliente || "").trim()
    ? (t.cliente || "").trim().split(/\s+/)[0]
    : (t.vehiculo || "Auto").trim().split(/\s+/)[0];
  return estadoDe(t) === "agendado" && t.horaTurno ? `${t.horaTurno} · ${baseName}` : baseName;
}

export default function AgendaModule({
  biz,
  country,
  trabajos,
  onChangeTrabajos,
  onShowToast,
  externalOpenReminderTrigger,
  pushSlug,
}: AgendaModuleProps) {
  const config = SUITE_COUNTRIES[country];
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState<"todos" | EstadoTrabajo>("todos");
  const [weekOffset, setWeekOffset] = useState<number>(0);

  // Notificaciones Push
  const [notifSupported, setNotifSupported] = useState(false);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>("default");
  const [pushActive, setPushActive] = useState(false);

  // Modales
  const [modalCitaOpen, setModalCitaOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [modalRecordatorio, setModalRecordatorio] = useState<Trabajo | null>(null);
  const [modalColaRecordatorios, setModalColaRecordatorios] = useState(false);

  // Campos súper limpios (CERO plata / caja)
  const [fVehiculo, setFVehiculo] = useState("");
  const [fCliente, setFCliente] = useState("");
  const [fTelefono, setFTelefono] = useState("");
  const [fServicio, setFServicio] = useState("");
  const [fFecha, setFFecha] = useState(() => getTomorrowIso());
  const [fHora, setFHora] = useState("09:30");
  const [fEstado, setFEstado] = useState<EstadoTrabajo>("agendado");
  const [fNotas, setFNotas] = useState("");

  const todayIso = useMemo(() => toIsoDate(new Date()), []);
  const tomorrowIso = useMemo(() => getTomorrowIso(), []);

  const turnosManianaPendientes = useMemo(
    () =>
      trabajos
        .filter(
          (t) =>
            t.fecha === tomorrowIso &&
            estadoDe(t) === "agendado" &&
            !t.recordatorioEnviado
        )
        .sort((a, b) => (a.horaTurno || "09:30").localeCompare(b.horaTurno || "09:30")),
    [trabajos, tomorrowIso]
  );

  const turnosManianaAvisados = useMemo(
    () =>
      trabajos.filter(
        (t) =>
          t.fecha === tomorrowIso &&
          estadoDe(t) === "agendado" &&
          t.recordatorioEnviado
      ),
    [trabajos, tomorrowIso]
  );

  const pizarraDays = useMemo(() => {
    const monday = getMondayOfWeek(weekOffset);
    const days: {
      iso: string;
      diaCorto: string;
      numeroDia: number;
      mesCorto: string;
      isToday: boolean;
      isTomorrow: boolean;
      items: Trabajo[];
    }[] = [];

    for (let i = 0; i < 7; i++) {
      const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
      const iso = toIsoDate(d);
      const items = trabajos
        .filter((t) => t.fecha === iso && estadoDe(t) !== "entregado")
        .sort((a, b) => (a.horaTurno || "99:99").localeCompare(b.horaTurno || "99:99"));

      if (i === 6 && items.length === 0) continue;

      days.push({
        iso,
        diaCorto: DIAS_CORTOS[d.getDay()],
        numeroDia: d.getDate(),
        mesCorto: MESES_NOMBRES[d.getMonth()].slice(0, 3),
        isToday: iso === todayIso,
        isTomorrow: iso === tomorrowIso,
        items,
      });
    }
    return days;
  }, [weekOffset, trabajos, todayIso, tomorrowIso]);

  const postSubscription = async (sub: PushSubscription) => {
    if (!pushSlug) return;
    try {
      await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: pushSlug,
          subscription: sub.toJSON(),
          tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
          country,
          path: window.location.pathname,
          bizName: biz.nombre,
        }),
      });
    } catch {}
  };

  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    setNotifSupported(true);
    setNotifPermission(Notification.permission);
    if (!("serviceWorker" in navigator)) return;

    navigator.serviceWorker
      .register("/sw-sistema.js")
      .then(async () => {
        if (!pushSlug || Notification.permission !== "granted" || !("PushManager" in window))
          return;
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
          setPushActive(true);
          await postSubscription(sub);
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const enablePush = async () => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      onShowToast("⚠️ En iPhone primero instalá la app: Compartir → Agregar a pantalla de inicio.");
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
    if (perm !== "granted") {
      onShowToast("⚠️ Habilitá las notificaciones en los ajustes del navegador.");
      return;
    }
    try {
      await navigator.serviceWorker.register("/sw-sistema.js");
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) as unknown as BufferSource,
        });
      }
      await postSubscription(sub);
      setPushActive(true);
      const res = await fetch("/api/push/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: pushSlug, endpoint: sub.endpoint }),
      });
      onShowToast(
        res.ok
          ? `🔔 ¡Alertas activadas! Te avisaremos un día antes de cada ${config.terminoTurno.toLowerCase()}.`
          : "⚠️ Activadas, probá nuevamente en un momento."
      );
    } catch {
      onShowToast("⚠️ No se pudieron activar las notificaciones en este dispositivo.");
    }
  };

  useEffect(() => {
    if (!externalOpenReminderTrigger) return;
    if (turnosManianaPendientes.length > 1) {
      setModalColaRecordatorios(true);
      return;
    }
    const primero = turnosManianaPendientes[0] || trabajos.find((t) => estadoDe(t) === "agendado");
    if (primero) setModalRecordatorio(primero);
  }, [externalOpenReminderTrigger, turnosManianaPendientes, trabajos]);

  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    const handler = (event: MessageEvent) => {
      if (event.data && event.data.type === "OPEN_REMINDER_MODAL") {
        if (turnosManianaPendientes.length > 1) {
          setModalColaRecordatorios(true);
          return;
        }
        const target =
          trabajos.find((t) => t.id === event.data.trabajoId) || turnosManianaPendientes[0];
        if (target) setModalRecordatorio(target);
      }
    };
    navigator.serviceWorker.addEventListener("message", handler);
    return () => navigator.serviceWorker.removeEventListener("message", handler);
  }, [trabajos, turnosManianaPendientes]);

  const trabajosFiltrados = useMemo(() => {
    return [...trabajos]
      .filter((t) => {
        if (filtroEstado !== "todos" && estadoDe(t) !== filtroEstado) return false;
        if (busqueda.trim()) {
          const q = busqueda.toLowerCase();
          const texto = `${t.vehiculo} ${t.cliente || ""} ${t.servicios.join(" ")}`.toLowerCase();
          if (!texto.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        // Primero agendados y en taller ordenados por fecha ascendente
        const order: Record<string, number> = { agendado: 0, en_taller: 1, entregado: 2 };
        const diffState = (order[estadoDe(a)] ?? 1) - (order[estadoDe(b)] ?? 1);
        if (diffState !== 0) return diffState;
        return `${a.fecha}_${a.horaTurno || "99:99"}`.localeCompare(
          `${b.fecha}_${b.horaTurno || "99:99"}`
        );
      });
  }, [trabajos, filtroEstado, busqueda]);

  const buildMensajeRecordatorio = (t: Trabajo) => {
    const saludo = t.cliente ? `¡Hola ${t.cliente}!` : "¡Hola!";
    const termino = config.terminoTurno.toLowerCase();
    return `${saludo} Te recordamos que mañana ${formatFechaVisual(t.fecha)} a las *${
      t.horaTurno || "09:30"
    } hs* tenemos agendada la ${termino === "cita" ? "cita" : "fecha de tu turno"} para tu *${
      t.vehiculo
    }* en *${biz.nombre}*.\n\n• *Servicio:* ${t.servicios.join(" + ")}\n• *Dirección:* ${
      biz.direccion || biz.ciudad
    }\n\nPor favor confirmame si venís en horario. ¡Te esperamos!`;
  };

  const buildMensajeListo = (t: Trabajo) => {
    const saludo = t.cliente ? `¡Hola ${t.cliente}!` : "¡Hola!";
    return `${saludo} Te avisamos de *${biz.nombre}* que tu *${t.vehiculo}* ya quedó terminado y listo para retirar 🚗✨. ¡Te esperamos!`;
  };

  const handleAbrirNuevaCita = (fechaPreseleccionada?: string) => {
    setEditingId(null);
    setFVehiculo("");
    setFCliente("");
    setFTelefono("");
    setFServicio("");
    setFFecha(fechaPreseleccionada || getTomorrowIso());
    setFHora("09:30");
    setFEstado("agendado");
    setFNotas("");
    setModalCitaOpen(true);
  };

  const handleAbrirEditarCita = (t: Trabajo) => {
    setEditingId(t.id);
    setFVehiculo(t.vehiculo);
    setFCliente(t.cliente || "");
    setFTelefono(t.telefono || "");
    setFServicio(t.servicios.join(" + "));
    setFFecha(t.fecha || getTomorrowIso());
    setFHora(t.horaTurno || "09:30");
    setFEstado(estadoDe(t));
    setFNotas(t.notas || "");
    setModalCitaOpen(true);
  };

  const handleGuardarCita = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fVehiculo.trim()) return;

    if (editingId) {
      onChangeTrabajos(
        trabajos.map((t) =>
          t.id === editingId
            ? {
                ...t,
                fecha: fFecha || t.fecha,
                horaTurno: fEstado === "agendado" ? fHora || "09:30" : t.horaTurno,
                vehiculo: autoCapitalizarTexto(fVehiculo),
                cliente: fCliente.trim() ? autoCapitalizarTexto(fCliente) : undefined,
                telefono: fTelefono.trim() || undefined,
                servicios: [fServicio.trim() || "Servicio agendado"],
                estadoTrabajo: fEstado,
                notas: fNotas.trim() || undefined,
              }
            : t
        )
      );
      setModalCitaOpen(false);
      setEditingId(null);
      onShowToast(`✏️ ${config.terminoTurno} actualizado`);
      return;
    }

    const nuevo: Trabajo = {
      id: `cita-${Date.now()}`,
      fecha: fFecha || tomorrowIso,
      horaTurno: fEstado === "agendado" ? fHora || "09:30" : undefined,
      vehiculo: autoCapitalizarTexto(fVehiculo),
      cliente: fCliente.trim() ? autoCapitalizarTexto(fCliente) : undefined,
      telefono: fTelefono.trim() || undefined,
      servicios: [fServicio.trim() || "Servicio agendado"],
      monto: 0,
      medioPago: "transferencia",
      estadoPago: "pendiente",
      estadoTrabajo: fEstado,
      notas: fNotas.trim() || undefined,
      recordatorioEnviado: false,
    };

    onChangeTrabajos([nuevo, ...trabajos]);
    setModalCitaOpen(false);
    onShowToast(`📅 ${config.terminoTurno} agendado para ${nuevo.vehiculo}`);
  };

  const cambiarEstado = (id: string, estado: EstadoTrabajo) => {
    onChangeTrabajos(
      trabajos.map((t) => (t.id === id ? { ...t, estadoTrabajo: estado } : t))
    );
    onShowToast("✓ Estado actualizado");
  };

  const marcarRecordatorioEnviado = (id: string) => {
    onChangeTrabajos(
      trabajos.map((t) =>
        t.id === id
          ? {
              ...t,
              recordatorioEnviado: true,
              recordatorioEnviadoAt: new Date().toISOString(),
            }
          : t
      )
    );
    setModalRecordatorio(null);
    onShowToast('✅ Marcado como avisado. Si fue sin querer, tocá "Deshacer".');
  };

  const deshacerRecordatorio = (id: string) => {
    onChangeTrabajos(
      trabajos.map((t) =>
        t.id === id
          ? { ...t, recordatorioEnviado: false, recordatorioEnviadoAt: undefined }
          : t
      )
    );
    onShowToast("↩️ Recordatorio otra vez pendiente");
  };

  const conteoAgendados = useMemo(
    () => trabajos.filter((t) => estadoDe(t) === "agendado").length,
    [trabajos]
  );
  const conteoEnTaller = useMemo(
    () => trabajos.filter((t) => estadoDe(t) === "en_taller").length,
    [trabajos]
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* CABECERA SIMPLE Y DIRECTA */}
      <div className="bg-[#111726] border border-sky-500/20 rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4 shadow-lg">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30">
            Pizarra Digital & Recordatorios
          </span>
          <h2 className="text-lg sm:text-xl font-extrabold text-white mt-1.5">
            Agenda de {config.terminoTurno}s del Taller
          </h2>
          <p className="text-xs text-slate-400">
            Tocá cualquier día libre para agendar y recibí alertas en el celular un día antes.
          </p>
        </div>

        {notifSupported && (
          <button
            type="button"
            onClick={enablePush}
            className={`p-2.5 px-3.5 rounded-xl border transition-all cursor-pointer flex items-center gap-2 shrink-0 relative text-xs font-bold ${
              notifPermission === "granted" && pushActive
                ? "bg-slate-900 hover:bg-slate-800 border-sky-500/35 text-sky-300"
                : "bg-sky-500 hover:bg-sky-400 border-sky-400 text-slate-950 font-black shadow-md"
            }`}
            title="Activar o probar alertas en este celular"
          >
            <FaBell className="size-3.5" />
            <span className="hidden sm:inline">
              {notifPermission === "granted" && pushActive
                ? "Alertas Activas"
                : "Activar Alertas"}
            </span>
            {notifPermission === "granted" && pushActive && (
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
            )}
          </button>
        )}
      </div>

      {/* ALERTA DE RECORDATORIOS PARA MAÑANA (1 O VARIOS EN FILA) */}
      {turnosManianaPendientes.length > 0 && (
        <div className="bg-gradient-to-r from-amber-950/70 via-[#241b0d] to-[#111726] border border-amber-400/40 rounded-2xl p-4 sm:p-5 shadow-xl space-y-3.5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="text-2xl">🔔</span>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="font-extrabold text-amber-200 text-sm sm:text-base">
                    {turnosManianaPendientes.length === 1
                      ? `1 ${config.terminoTurno.toLowerCase()} agendado para mañana`
                      : `${turnosManianaPendientes.length} ${config.terminoTurno.toLowerCase()}s agendados para mañana`}
                  </h4>
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30">
                    Recordatorio 24 hs antes
                  </span>
                </div>
                {turnosManianaPendientes.length === 1 && (
                  <p className="text-xs text-slate-200 mt-1">
                    {turnosManianaPendientes[0].cliente || "Cliente"} —{" "}
                    <strong>{turnosManianaPendientes[0].vehiculo}</strong> (
                    {turnosManianaPendientes[0].horaTurno || "09:30"} hs)
                  </p>
                )}
              </div>
            </div>

            {turnosManianaPendientes.length === 1 && (
              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <button
                  type="button"
                  onClick={() => setModalRecordatorio(turnosManianaPendientes[0])}
                  className="px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs rounded-xl shadow-lg cursor-pointer flex items-center gap-1.5"
                >
                  <FaWhatsapp className="size-4" />
                  <span>Enviar Recordatorio x WhatsApp</span>
                </button>
                <button
                  type="button"
                  onClick={() => marcarRecordatorioEnviado(turnosManianaPendientes[0].id)}
                  className="px-3.5 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs rounded-xl cursor-pointer flex items-center gap-1.5"
                >
                  <FaCheck className="size-3 text-emerald-400" />
                  <span>Ya le avisé</span>
                </button>
              </div>
            )}
          </div>

          {turnosManianaPendientes.length > 1 && (
            <div className="grid gap-2 pt-1 border-t border-amber-400/20">
              {turnosManianaPendientes.map((t) => {
                const primerNombre = (t.cliente || t.vehiculo).split(/\s+/)[0];
                return (
                  <div
                    key={t.id}
                    className="bg-[#0b101b]/85 border border-amber-400/25 rounded-xl px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="text-xs">
                      <span className="font-mono font-black text-amber-300 mr-2">
                        {t.horaTurno || "09:30"} hs
                      </span>
                      <strong className="text-white">{t.cliente || "Cliente"}</strong>
                      <span className="text-slate-300"> · {t.vehiculo}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={`https://wa.me/${cleanSuitePhone(
                          t.telefono || "",
                          country
                        )}?text=${encodeURIComponent(buildMensajeRecordatorio(t))}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => marcarRecordatorioEnviado(t.id)}
                        className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-lg flex items-center gap-1.5"
                      >
                        <FaWhatsapp className="size-3.5" />
                        <span>Avisar a {primerNombre}</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => marcarRecordatorioEnviado(t.id)}
                        className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        ✓ Ya avisé
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {turnosManianaPendientes.length === 0 && turnosManianaAvisados.length > 0 && (
        <div className="bg-emerald-950/30 border border-emerald-500/25 rounded-2xl px-4 py-3 flex items-center gap-2.5 text-xs text-emerald-200">
          <FaCheckCircle className="size-4 text-emerald-400 shrink-0" />
          <span>
            {turnosManianaAvisados.length === 1
              ? "1 recordatorio enviado para mañana"
              : `${turnosManianaAvisados.length} recordatorios enviados para mañana`}
            {" · "}
            <span className="text-emerald-300/80">
              {turnosManianaAvisados
                .map(
                  (t) =>
                    `${t.cliente || t.vehiculo} (${formatHoraAviso(t.recordatorioEnviadoAt) || "ok"})`
                )
                .join(", ")}
            </span>
          </span>
        </div>
      )}

      {/* PIZARRA SEMANAL PROTAGONISTA (LUN A SÁB) */}
      <div className="bg-[#111726] border border-sky-500/25 rounded-2xl p-4 space-y-3 shadow-lg">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <FaCalendarAlt className="size-4 text-sky-400 shrink-0" />
            <span className="text-sm font-extrabold text-white">Pizarra de la Semana</span>
          </div>

          <div className="flex items-center gap-1">
            {weekOffset !== 0 && (
              <button
                type="button"
                onClick={() => setWeekOffset(0)}
                className="px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-300 border border-sky-500/30 text-[11px] font-bold cursor-pointer mr-1"
              >
                Esta semana
              </button>
            )}
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w - 1)}
              className="p-1.5 rounded-lg bg-[#0b101b] hover:bg-slate-800 border border-white/10 text-slate-300 hover:text-white cursor-pointer"
              title="Semana anterior"
            >
              <FaChevronLeft className="size-2.5" />
            </button>
            <span className="text-xs font-bold text-slate-200 px-2.5">
              {pizarraDays[0]?.numeroDia} {pizarraDays[0]?.mesCorto} –{" "}
              {pizarraDays[pizarraDays.length - 1]?.numeroDia}{" "}
              {pizarraDays[pizarraDays.length - 1]?.mesCorto}
            </span>
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w + 1)}
              className="p-1.5 rounded-lg bg-[#0b101b] hover:bg-slate-800 border border-white/10 text-slate-300 hover:text-white cursor-pointer"
              title="Semana siguiente"
            >
              <FaChevronRight className="size-2.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {pizarraDays.map((day) => (
            <div
              key={day.iso}
              className={`rounded-xl p-2.5 border flex flex-col justify-between min-h-[108px] transition-colors ${
                day.isToday
                  ? "bg-sky-950/35 border-sky-400/50"
                  : day.isTomorrow
                  ? "bg-[#0d1526] border-amber-400/35"
                  : "bg-[#0b101b] border-white/10"
              }`}
            >
              <div className="flex items-center justify-between gap-1 pb-1.5 mb-1.5 border-b border-white/5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-[11px] font-extrabold uppercase text-slate-300">
                    {day.diaCorto}
                  </span>
                  <span className="text-xs font-black text-white">{day.numeroDia}</span>
                  {day.isToday && (
                    <span className="text-[9px] font-black px-1.5 py-0.2 rounded bg-sky-500 text-slate-950">
                      HOY
                    </span>
                  )}
                  {day.isTomorrow && (
                    <span className="text-[9px] font-black px-1.5 py-0.2 rounded bg-amber-400/20 text-amber-300">
                      MAÑ
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleAbrirNuevaCita(day.iso)}
                  className="w-5 h-5 rounded-md bg-white/5 hover:bg-sky-500 hover:text-slate-950 text-slate-300 flex items-center justify-center text-xs font-black transition-colors cursor-pointer shrink-0"
                  title={`Agendar ${config.terminoTurno.toLowerCase()} el ${day.diaCorto} ${day.numeroDia}`}
                >
                  +
                </button>
              </div>

              {day.items.length === 0 ? (
                <button
                  type="button"
                  onClick={() => handleAbrirNuevaCita(day.iso)}
                  className="flex-1 w-full rounded-lg border border-dashed border-emerald-500/20 hover:border-emerald-400/50 hover:bg-emerald-500/5 text-[11px] font-semibold text-emerald-400/80 hover:text-emerald-300 flex items-center justify-center py-2 cursor-pointer transition-colors"
                >
                  Libre
                </button>
              ) : (
                <div className="space-y-1">
                  {day.items.map((item) => {
                    const isTurno = estadoDe(item) === "agendado";
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleAbrirEditarCita(item)}
                        title={`${item.horaTurno ? item.horaTurno + " hs · " : ""}${
                          item.cliente || ""
                        } (${item.vehiculo})`}
                        className={`w-full text-left px-2 py-1 rounded-lg text-[11px] font-bold truncate border cursor-pointer transition-all flex items-center gap-1.5 ${
                          isTurno
                            ? "bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 border-sky-500/30"
                            : "bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-200 border-indigo-500/30"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            isTurno
                              ? item.recordatorioEnviado
                                ? "bg-emerald-400"
                                : "bg-amber-400"
                              : "bg-indigo-400"
                          }`}
                        />
                            <span className="truncate">{getPizarraLabel(item)}</span>
                            {!isTurno && (
                              <span className="text-[10px] font-semibold text-indigo-300/90 shrink-0">
                                (en taller)
                              </span>
                            )}
                          </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* BARRA DE BÚSQUEDA + BOTÓN AGENDAR */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 size-3.5" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por cliente, auto o servicio..."
            className="w-full pl-9 pr-4 py-2.5 bg-[#111726] border border-slate-800 rounded-xl text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
          />
        </div>

        <button
          type="button"
          onClick={() => handleAbrirNuevaCita()}
          className="px-5 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs sm:text-sm rounded-xl shadow-lg cursor-pointer flex items-center justify-center gap-2"
        >
          <FaPlus className="size-3.5" />
          <span>Agendar {config.terminoTurno}</span>
        </button>
      </div>

      {/* FILTROS SIMPLES DE AGENDA */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
        {(
          [
            { id: "todos", label: `Todos (${trabajos.length})` },
            { id: "agendado", label: `📅 ${config.terminoTurno}s (${conteoAgendados})` },
            { id: "en_taller", label: `🔧 En Taller (${conteoEnTaller})` },
            { id: "entregado", label: "✅ Entregados" },
          ] as const
        ).map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFiltroEstado(f.id)}
            className={`px-3.5 py-1.5 rounded-xl cursor-pointer ${
              filtroEstado === f.id
                ? "bg-sky-500 text-slate-950 font-extrabold"
                : "bg-[#111726] text-slate-300 border border-white/5 hover:text-white"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* LISTADO LIMPIO DE CITAS (SIN MONTOS NI CAJA) */}
      <div className="grid gap-3">
        {trabajosFiltrados.length === 0 ? (
          <div className="bg-[#111726] border border-dashed border-slate-700 rounded-2xl p-8 text-center text-xs sm:text-sm text-slate-400">
            No hay {config.terminoTurno.toLowerCase()}s en esta vista. Tocá{" "}
            <strong className="text-white">&ldquo;Libre&rdquo;</strong> en cualquier día de la pizarra para agendar.
          </div>
        ) : (
          trabajosFiltrados.map((t) => (
            <div
              key={t.id}
              className="bg-[#111726] border border-white/10 rounded-2xl p-4 space-y-2.5 shadow-md"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap border-b border-white/5 pb-2.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-mono font-bold text-sky-300 px-2.5 py-0.5 rounded-lg bg-sky-950/80 border border-sky-500/30">
                    {t.fecha === todayIso
                      ? "Hoy · "
                      : t.fecha === tomorrowIso
                      ? "Mañana · "
                      : ""}
                    {formatFechaVisual(t.fecha)}
                  </span>
                  {t.horaTurno && (
                    <span className="text-xs font-mono font-bold text-emerald-300 px-2 py-0.5 rounded-lg bg-emerald-950/80 border border-emerald-500/30 flex items-center gap-1">
                      <FaClock className="size-2.5" />
                      <span>{t.horaTurno} hs</span>
                    </span>
                  )}
                </div>

                <select
                  value={estadoDe(t)}
                  onChange={(e) => cambiarEstado(t.id, e.target.value as EstadoTrabajo)}
                  className="text-xs font-bold px-3 py-1.5 rounded-xl bg-[#0b101b] text-white border border-slate-700 cursor-pointer focus:outline-none"
                >
                  <option value="agendado">📅 {config.terminoTurno} Agendado</option>
                  <option value="en_taller">🔧 En Taller</option>
                  <option value="entregado">✅ Entregado</option>
                </select>
              </div>

              <div>
                <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                  <FaCar className="size-4 text-sky-400 shrink-0" />
                  <span>{t.vehiculo}</span>
                </h3>
                {t.cliente && (
                  <p className="text-xs text-slate-400 mt-0.5">
                    Cliente: <strong className="text-slate-200">{t.cliente}</strong>
                    {t.telefono && <span className="ml-1.5 font-mono">({t.telefono})</span>}
                  </p>
                )}
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {t.servicios.map((s, idx) => (
                    <span
                      key={idx}
                      className="text-[11px] font-medium px-2.5 py-1 rounded-xl bg-[#0b101b] text-slate-200 border border-slate-800"
                    >
                      {s}
                    </span>
                  ))}
                </div>
                {t.notas && (
                  <p className="text-xs text-slate-400 italic mt-1.5">Nota: {t.notas}</p>
                )}
              </div>

              <div className="pt-2 border-t border-white/5 flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  {estadoDe(t) === "agendado" && !t.recordatorioEnviado && (
                    <button
                      type="button"
                      onClick={() => setModalRecordatorio(t)}
                      className="px-3 py-1.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 border border-amber-400/30 text-xs font-bold cursor-pointer flex items-center gap-1.5"
                    >
                      <FaWhatsapp className="size-3.5" />
                      <span>Recordatorio de {config.terminoTurno}</span>
                    </button>
                  )}

                  {estadoDe(t) === "agendado" && t.recordatorioEnviado && (
                    <>
                      <span className="px-3 py-1.5 rounded-xl bg-sky-500/15 text-sky-300 border border-sky-400/30 text-xs font-bold flex items-center gap-1.5">
                        <FaCheck className="size-3" />
                        <span>
                          Avisado
                          {t.recordatorioEnviadoAt
                            ? ` ${formatHoraAviso(t.recordatorioEnviadoAt)}`
                            : ""}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => deshacerRecordatorio(t.id)}
                        className="px-2.5 py-1.5 rounded-xl text-slate-400 hover:text-white border border-slate-700 hover:border-slate-500 text-xs font-semibold cursor-pointer"
                      >
                        Deshacer
                      </button>
                    </>
                  )}

                  {estadoDe(t) === "en_taller" && (
                    <a
                      href={`https://wa.me/${cleanSuitePhone(
                        t.telefono || "",
                        country
                      )}?text=${encodeURIComponent(buildMensajeListo(t))}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5"
                    >
                      <FaWhatsapp className="size-3.5" />
                      <span>Avisar &ldquo;Auto Listo&rdquo;</span>
                    </a>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleAbrirEditarCita(t)}
                    className="text-slate-400 hover:text-sky-300 p-1.5 cursor-pointer"
                    title="Editar cita"
                  >
                    <FaEdit className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`¿Seguro que querés eliminar "${t.vehiculo}" de la agenda?`)) {
                        onChangeTrabajos(trabajos.filter((item) => item.id !== t.id));
                        onShowToast("🗑️ Eliminado de la agenda");
                      }
                    }}
                    className="text-slate-500 hover:text-red-400 p-1.5 cursor-pointer"
                    title="Eliminar cita"
                  >
                    <FaTrash className="size-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* MODAL ULTRA SIMPLE PARA AGENDAR CITA (CERO CAMPOS DE PLATA) */}
      {modalCitaOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleGuardarCita}
            className="bg-[#111726] border border-sky-500/30 rounded-3xl p-5 sm:p-6 w-full max-w-md space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-extrabold text-white text-base">
                {editingId
                  ? `Editar ${config.terminoTurno}`
                  : `📅 Agendar ${config.terminoTurno}`}
              </h3>
              <button
                type="button"
                onClick={() => setModalCitaOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-300 mb-1">
                  {config.terminoVehiculo} *
                </label>
                <input
                  type="text"
                  required
                  value={fVehiculo}
                  onChange={(e) => setFVehiculo(e.target.value)}
                  placeholder="Ej: Toyota Hilux SRX"
                  className="w-full bg-[#0b101b] border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-sky-400"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1">Cliente</label>
                <input
                  type="text"
                  value={fCliente}
                  onChange={(e) => setFCliente(e.target.value)}
                  placeholder="Ej: Martín Gómez"
                  className="w-full bg-[#0b101b] border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-sky-400"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1">WhatsApp</label>
                <input
                  type="tel"
                  value={fTelefono}
                  onChange={(e) => setFTelefono(e.target.value)}
                  placeholder={config.placeholderTelefono}
                  className="w-full bg-[#0b101b] border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-sky-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 sm:col-span-2">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Fecha</label>
                  <input
                    type="date"
                    value={fFecha}
                    onChange={(e) => setFFecha(e.target.value)}
                    className="w-full bg-[#0b101b] border border-slate-700 rounded-xl px-2.5 py-2.5 text-white [color-scheme:dark]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Horario</label>
                  <input
                    type="time"
                    value={fHora}
                    onChange={(e) => setFHora(e.target.value)}
                    className="w-full bg-[#0b101b] border border-slate-700 rounded-xl px-2.5 py-2.5 text-white [color-scheme:dark]"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-300 mb-1">Trabajo a realizar</label>
                <input
                  type="text"
                  value={fServicio}
                  onChange={(e) => setFServicio(e.target.value)}
                  placeholder="Ej: Tratamiento Cerámico 9H + Interior"
                  className="w-full bg-[#0b101b] border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-sky-400"
                />
              </div>

              {editingId && (
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-300 mb-1">Estado</label>
                  <select
                    value={fEstado}
                    onChange={(e) => setFEstado(e.target.value as EstadoTrabajo)}
                    className="w-full bg-[#0b101b] border border-slate-700 rounded-xl px-3 py-2.5 text-white"
                  >
                    <option value="agendado">📅 {config.terminoTurno} Agendado</option>
                    <option value="en_taller">🔧 En Taller</option>
                    <option value="entregado">✅ Entregado</option>
                  </select>
                </div>
              )}

              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-300 mb-1">Nota (opcional)</label>
                <input
                  type="text"
                  value={fNotas}
                  onChange={(e) => setFNotas(e.target.value)}
                  placeholder="Ej: Retira a última hora"
                  className="w-full bg-[#0b101b] border border-slate-700 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-sky-400"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalCitaOpen(false)}
                className="px-4 py-2 text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs rounded-xl cursor-pointer"
              >
                ✓ Guardar en Pizarra
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL COLA DE RECORDATORIOS MÚLTIPLES */}
      {modalColaRecordatorios && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#111726] border border-amber-400/40 rounded-3xl p-5 sm:p-6 w-full max-w-lg space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-extrabold text-white text-base">
                🔔 {config.terminoTurno}s de Mañana
              </h3>
              <button
                type="button"
                onClick={() => setModalColaRecordatorios(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2.5 max-h-[60vh] overflow-y-auto">
              {trabajos
                .filter((t) => t.fecha === tomorrowIso && estadoDe(t) === "agendado")
                .sort((a, b) => (a.horaTurno || "09:30").localeCompare(b.horaTurno || "09:30"))
                .map((t) => {
                  const nombreCorto = (t.cliente || t.vehiculo).split(/\s+/)[0];
                  return (
                    <div
                      key={t.id}
                      className="bg-[#0b101b] border border-white/10 rounded-2xl p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-white truncate">
                          <span className="font-mono text-amber-300 mr-1.5">
                            {t.horaTurno || "09:30"}
                          </span>
                          {t.cliente || "Cliente"}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">{t.vehiculo}</div>
                      </div>

                      {t.recordatorioEnviado ? (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-300 border border-sky-500/30 text-[11px] font-bold">
                            ✓ Avisado
                          </span>
                          <button
                            type="button"
                            onClick={() => deshacerRecordatorio(t.id)}
                            className="text-[11px] text-slate-400 hover:text-white underline cursor-pointer"
                          >
                            Deshacer
                          </button>
                        </div>
                      ) : (
                        <a
                          href={`https://wa.me/${cleanSuitePhone(
                            t.telefono || "",
                            country
                          )}?text=${encodeURIComponent(buildMensajeRecordatorio(t))}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => marcarRecordatorioEnviado(t.id)}
                          className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shrink-0"
                        >
                          <FaWhatsapp className="size-3.5" />
                          <span>Avisar a {nombreCorto}</span>
                        </a>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL RECORDATORIO INDIVIDUAL */}
      {modalRecordatorio && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#111726] border border-amber-400/40 rounded-3xl p-5 sm:p-6 w-full max-w-md space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-white text-base">
                🔔 Recordatorio de {config.terminoTurno}
              </h3>
              <button
                type="button"
                onClick={() => setModalRecordatorio(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="bg-[#005c4b] text-white rounded-2xl p-3.5 text-xs leading-relaxed whitespace-pre-wrap">
              {buildMensajeRecordatorio(modalRecordatorio)}
            </div>

            <div className="flex flex-col gap-2">
              <a
                href={`https://wa.me/${cleanSuitePhone(
                  modalRecordatorio.telefono || "",
                  country
                )}?text=${encodeURIComponent(buildMensajeRecordatorio(modalRecordatorio))}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => marcarRecordatorioEnviado(modalRecordatorio.id)}
                className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-2"
              >
                <FaWhatsapp className="size-4" />
                <span>Abrir WhatsApp y Enviar Recordatorio</span>
              </a>

              <button
                type="button"
                onClick={() => marcarRecordatorioEnviado(modalRecordatorio.id)}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs cursor-pointer"
              >
                ✓ Marcar como ya avisado
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
