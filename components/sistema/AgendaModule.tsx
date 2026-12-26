"use client";

import { useEffect, useMemo, useState } from "react";
import {
  FiBell,
  FiCalendar,
  FiCheck,
  FiChevronLeft,
  FiChevronRight,
  FiClock,
  FiEdit2,
  FiPlus,
  FiSearch,
  FiTrash2,
  FiX,
} from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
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

function shortenServiceChip(name: string): string {
  return name
    .replace(/\s*\([^)]*\)/g, "")
    .replace(/\s*&\s*Tapizados/i, "")
    .replace(/\s*&\s*Piel/i, "")
    .replace(/\s*&\s*Cojinería/i, "")
    .replace(/^Limpieza Profunda de /i, "")
    .replace(/^Detallado Técnico de /i, "Detallado ")
    .replace(/\s*\+\s*/g, " y ")
    .trim();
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

  const [notifSupported, setNotifSupported] = useState(false);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>("default");
  const [pushActive, setPushActive] = useState(false);

  const [modalCitaOpen, setModalCitaOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [modalRecordatorio, setModalRecordatorio] = useState<Trabajo | null>(null);
  const [modalColaRecordatorios, setModalColaRecordatorios] = useState(false);

  const [fVehiculo, setFVehiculo] = useState("");
  const [fCliente, setFCliente] = useState("");
  const [fTelefono, setFTelefono] = useState("");
  const [fServicio, setFServicio] = useState("");
  const [fFecha, setFFecha] = useState(() => getTomorrowIso());
  const [fHora, setFHora] = useState("09:30");
  const [fEstado, setFEstado] = useState<EstadoTrabajo>("agendado");
  const [fNotas, setFNotas] = useState("");

  const quickServices = useMemo(
    () => (biz.servicios && biz.servicios.length > 0 ? biz.servicios : config.serviciosDemo),
    [biz.servicios, config.serviciosDemo]
  );

  const toggleQuickService = (srvNombre: string) => {
    const label = shortenServiceChip(srvNombre);
    const currentParts = fServicio
      .split("+")
      .map((s) => s.trim())
      .filter(Boolean);
    const exists = currentParts.some((p) => p.toLowerCase() === label.toLowerCase());
    if (exists) {
      setFServicio(
        currentParts.filter((p) => p.toLowerCase() !== label.toLowerCase()).join(" + ")
      );
    } else {
      setFServicio([...currentParts, label].join(" + "));
    }
  };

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
      onShowToast("En iPhone primero instalá la app: Compartir → Agregar a inicio.");
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
    if (perm !== "granted") {
      onShowToast("Habilitá las notificaciones en ajustes del navegador.");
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
          ? `Alertas activadas. Te avisaremos un día antes de cada ${config.terminoTurno.toLowerCase()}.`
          : "Alertas activadas en este dispositivo."
      );
    } catch {
      onShowToast("No se pudieron activar las notificaciones en este dispositivo.");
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
        const order: Record<string, number> = { agendado: 0, en_taller: 1, entregado: 2 };
        const diffState = (order[estadoDe(a)] ?? 1) - (order[estadoDe(b)] ?? 1);
        if (diffState !== 0) return diffState;
        return `${a.fecha}_${a.horaTurno || "99:99"}`.localeCompare(
          `${b.fecha}_${b.horaTurno || "99:99"}`
        );
      });
  }, [trabajos, filtroEstado, busqueda]);

  const buildMensajeRecordatorio = (t: Trabajo) => {
    const saludo = t.cliente ? `Hola ${t.cliente},` : "Hola,";
    const termino = config.terminoTurno.toLowerCase();
    const fraseAgendado =
      termino === "cita"
        ? "tenemos agendada la cita"
        : `tenemos agendado el ${termino}`;
    const cierre =
      country === "AR"
        ? "Por favor confirmame si venís en horario. Te esperamos!"
        : "Por favor confírmanos tu asistencia en horario. ¡Te esperamos!";
    return `${saludo} te recordamos que mañana ${formatFechaVisual(t.fecha)} a las *${
      t.horaTurno || "09:30"
    } hs* ${fraseAgendado} para tu *${t.vehiculo}* en *${biz.nombre}*.\n\n• *Servicio:* ${t.servicios.join(
      " + "
    )}\n• *Dirección:* ${biz.direccion || biz.ciudad}\n\n${cierre}`;
  };

  const buildMensajeListo = (t: Trabajo) => {
    const saludo = t.cliente ? `Hola ${t.cliente},` : "Hola,";
    return `${saludo} te avisamos de *${biz.nombre}* que tu *${t.vehiculo}* ya quedó terminado y listo para retirar. Te esperamos!`;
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
      onShowToast(
        `${config.terminoTurno} ${
          config.terminoTurno === "Cita" ? "actualizada" : "actualizado"
        }`
      );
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
    onShowToast(
      `${config.terminoTurno} ${
        config.terminoTurno === "Cita" ? "agendada" : "agendado"
      } para ${nuevo.vehiculo}`
    );
  };

  const cambiarEstado = (id: string, estado: EstadoTrabajo) => {
    onChangeTrabajos(
      trabajos.map((t) => (t.id === id ? { ...t, estadoTrabajo: estado } : t))
    );
    onShowToast("Estado actualizado");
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
    onShowToast('Marcado como avisado. Tocá "Deshacer" si fue por error.');
  };

  const deshacerRecordatorio = (id: string) => {
    onChangeTrabajos(
      trabajos.map((t) =>
        t.id === id
          ? { ...t, recordatorioEnviado: false, recordatorioEnviadoAt: undefined }
          : t
      )
    );
    onShowToast("Recordatorio nuevamente pendiente");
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
      {/* CABECERA MINIMALISTA */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-lg sm:text-xl font-semibold text-white tracking-tight">
            Agenda de {config.terminoTurnoPlural} del Taller
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Tocá cualquier día libre para agendar y recibí alertas en el celular un día antes.
          </p>
        </div>

        {notifSupported && (
          <button
            type="button"
            onClick={enablePush}
            className={`h-9 px-3.5 rounded-xl border transition-colors cursor-pointer flex items-center gap-2 shrink-0 text-xs font-medium ${
              notifPermission === "granted" && pushActive
                ? "bg-[#111113] border-white/[0.14] text-white"
                : "bg-white hover:bg-zinc-200 border-white text-zinc-950 font-semibold"
            }`}
            title="Activar o probar alertas en este celular"
          >
            <FiBell className="w-3.5 h-3.5" />
            <span>
              {notifPermission === "granted" && pushActive
                ? "Alertas activas"
                : "Activar alertas"}
            </span>
            {notifPermission === "granted" && pushActive && (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            )}
          </button>
        )}
      </div>

      {/* RECORDATORIOS DE MAÑANA */}
      {turnosManianaPendientes.length > 0 && (
        <div className="bg-[#111113] border border-white/[0.14] rounded-2xl p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-white/[0.06] border border-white/[0.1] flex items-center justify-center text-white shrink-0">
                <FiBell className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-semibold text-white text-sm">
                  {turnosManianaPendientes.length === 1
                    ? `1 ${config.terminoTurno.toLowerCase()} ${
                        config.terminoTurno === "Cita" ? "agendada" : "agendado"
                      } para mañana`
                    : `${turnosManianaPendientes.length} ${config.terminoTurnoPlural.toLowerCase()} ${
                        config.terminoTurno === "Cita" ? "agendadas" : "agendados"
                      } para mañana`}
                </h4>
                {turnosManianaPendientes.length === 1 && (
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {turnosManianaPendientes[0].cliente || "Cliente"} ·{" "}
                    <strong className="text-zinc-200">{turnosManianaPendientes[0].vehiculo}</strong> (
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
                  className="px-4 py-2 bg-white hover:bg-zinc-200 text-zinc-950 font-semibold text-xs rounded-xl cursor-pointer flex items-center gap-1.5"
                >
                  <FaWhatsapp className="text-sm text-emerald-600" />
                  <span>Enviar recordatorio</span>
                </button>
                <button
                  type="button"
                  onClick={() => marcarRecordatorioEnviado(turnosManianaPendientes[0].id)}
                  className="px-3.5 py-2 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-300 font-medium text-xs rounded-xl cursor-pointer"
                >
                  Ya avisé
                </button>
              </div>
            )}
          </div>

          {turnosManianaPendientes.length > 1 && (
            <div className="grid gap-2 pt-2 border-t border-white/[0.06]">
              {turnosManianaPendientes.map((t) => {
                const primerNombre = (t.cliente || t.vehiculo).split(/\s+/)[0];
                return (
                  <div
                    key={t.id}
                    className="bg-[#09090b] border border-white/[0.07] rounded-xl px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="text-xs">
                      <span className="font-mono text-zinc-400 mr-2">
                        {t.horaTurno || "09:30"}
                      </span>
                      <strong className="text-white font-semibold">{t.cliente || "Cliente"}</strong>
                      <span className="text-zinc-400"> · {t.vehiculo}</span>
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
                        className="px-3.5 py-1.5 bg-white hover:bg-zinc-200 text-zinc-950 font-semibold text-xs rounded-lg flex items-center gap-1.5"
                      >
                        <FaWhatsapp className="text-sm text-emerald-600" />
                        <span>Avisar a {primerNombre}</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => marcarRecordatorioEnviado(t.id)}
                        className="px-2.5 py-1.5 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-300 text-xs font-medium rounded-lg cursor-pointer"
                      >
                        Ya avisé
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
        <div className="bg-[#111113] border border-white/[0.08] rounded-xl px-4 py-2.5 flex items-center gap-2.5 text-xs text-zinc-300">
          <FiCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            {turnosManianaAvisados.length === 1
              ? "1 recordatorio enviado para mañana"
              : `${turnosManianaAvisados.length} recordatorios enviados para mañana`}{" "}
            <span className="text-zinc-500">
              (
              {turnosManianaAvisados
                .map(
                  (t) =>
                    `${t.cliente || t.vehiculo} (${formatHoraAviso(t.recordatorioEnviadoAt) || "ok"})`
                )
                .join(", ")}
              )
            </span>
          </span>
        </div>
      )}

      {/* PIZARRA SEMANAL */}
      <div className="bg-[#111113] border border-white/[0.07] rounded-2xl p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <FiCalendar className="w-4 h-4 text-zinc-400 shrink-0" />
            <span className="text-sm font-semibold text-white tracking-tight">
              Pizarra de la semana
            </span>
          </div>

          <div className="flex items-center gap-1">
            {weekOffset !== 0 && (
              <button
                type="button"
                onClick={() => setWeekOffset(0)}
                className="px-2.5 py-1 rounded-lg bg-white/[0.06] text-zinc-200 text-[11px] font-medium cursor-pointer mr-1"
              >
                Esta semana
              </button>
            )}
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w - 1)}
              className="p-1.5 rounded-lg bg-[#09090b] hover:bg-white/[0.06] border border-white/[0.07] text-zinc-400 hover:text-white cursor-pointer"
            >
              <FiChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-mono text-zinc-400 px-2.5">
              {pizarraDays[0]?.numeroDia} {pizarraDays[0]?.mesCorto} –{" "}
              {pizarraDays[pizarraDays.length - 1]?.numeroDia}{" "}
              {pizarraDays[pizarraDays.length - 1]?.mesCorto}
            </span>
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w + 1)}
              className="p-1.5 rounded-lg bg-[#09090b] hover:bg-white/[0.06] border border-white/[0.07] text-zinc-400 hover:text-white cursor-pointer"
            >
              <FiChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {pizarraDays.map((day) => (
            <div
              key={day.iso}
              className={`rounded-xl p-2.5 border flex flex-col justify-between min-h-[108px] transition-colors ${
                day.isToday
                  ? "bg-[#16161a] border-white/35"
                  : "bg-[#09090b] border-white/[0.06]"
              }`}
            >
              <div className="flex items-center justify-between gap-1 pb-1.5 mb-2 border-b border-white/[0.05]">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-[11px] font-medium uppercase text-zinc-500">
                    {day.diaCorto}
                  </span>
                  <span className="text-xs font-semibold text-white font-mono">
                    {day.numeroDia}
                  </span>
                  {day.isToday && (
                    <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-white text-zinc-950 leading-none">
                      HOY
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleAbrirNuevaCita(day.iso)}
                  className="w-5 h-5 rounded-md bg-white/[0.04] hover:bg-white hover:text-zinc-950 text-zinc-400 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <FiPlus className="w-3 h-3" />
                </button>
              </div>

              {day.items.length === 0 ? (
                <button
                  type="button"
                  onClick={() => handleAbrirNuevaCita(day.iso)}
                  className="flex-1 w-full rounded-lg border border-dashed border-white/[0.07] hover:border-white/25 text-[11px] text-zinc-600 hover:text-zinc-300 flex items-center justify-center py-2 cursor-pointer transition-colors"
                >
                  Disponible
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
                        className={`w-full text-left px-2 py-1.5 rounded-lg text-[11px] font-medium truncate border cursor-pointer transition-colors flex items-center gap-1.5 ${
                          isTurno
                            ? "bg-white/[0.04] hover:bg-white/[0.09] text-zinc-200 border-white/[0.08]"
                            : "bg-zinc-800/60 hover:bg-zinc-800 text-zinc-300 border-white/[0.06]"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            isTurno
                              ? item.recordatorioEnviado
                                ? "bg-emerald-400"
                                : "bg-white"
                              : "bg-zinc-400"
                          }`}
                        />
                        <span className="truncate">{getPizarraLabel(item)}</span>
                        {!isTurno && (
                          <span className="text-[10px] text-zinc-500 shrink-0">(taller)</span>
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
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {(
            [
              { id: "todos", label: `Todos (${trabajos.length})` },
              { id: "agendado", label: `${config.terminoTurnoPlural} (${conteoAgendados})` },
              { id: "en_taller", label: `En taller (${conteoEnTaller})` },
              { id: "entregado", label: "Entregados" },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFiltroEstado(f.id)}
              className={`px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${
                filtroEstado === f.id
                  ? "bg-white text-zinc-950 font-semibold"
                  : "bg-[#111113] text-zinc-400 hover:text-white border border-white/[0.07]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 w-3.5 h-3.5" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar cliente o auto..."
              className="w-full pl-8 pr-3 py-2 bg-[#111113] border border-white/[0.08] focus:border-white/30 rounded-xl text-xs text-white placeholder:text-zinc-600 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => handleAbrirNuevaCita()}
            className="px-4 py-2 bg-white hover:bg-zinc-200 text-zinc-950 font-semibold text-xs rounded-xl cursor-pointer flex items-center justify-center gap-1.5 shrink-0 transition-colors"
          >
            <FiPlus className="w-4 h-4" />
            <span>Agendar {config.terminoTurno.toLowerCase()}</span>
          </button>
        </div>
      </div>

      {/* LISTADO LIMPIO DE CITAS (CERO PLATA) */}
      <div className="space-y-2.5">
        {trabajosFiltrados.length === 0 ? (
          <div className="bg-[#111113] border border-white/[0.06] rounded-2xl p-10 text-center text-xs text-zinc-500">
            Sin {config.terminoTurnoPlural.toLowerCase()} en esta vista. Tocá &ldquo;Disponible&rdquo; en
            la pizarra para agendar.
          </div>
        ) : (
          trabajosFiltrados.map((t) => (
            <div
              key={t.id}
              className="bg-[#111113] border border-white/[0.07] hover:border-white/[0.14] rounded-2xl p-4 sm:p-5 space-y-3 transition-colors"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap text-xs">
                  <span className="font-mono text-zinc-300 px-2.5 py-1 rounded-lg bg-[#09090b] border border-white/[0.08]">
                    {t.fecha === todayIso
                      ? "Hoy · "
                      : t.fecha === tomorrowIso
                      ? "Mañana · "
                      : ""}
                    {formatFechaVisual(t.fecha)}
                  </span>
                  {t.horaTurno && (
                    <span className="font-mono text-zinc-300 px-2.5 py-1 rounded-lg bg-[#09090b] border border-white/[0.08] flex items-center gap-1">
                      <FiClock className="w-3 h-3 text-zinc-500" />
                      <span>{t.horaTurno}</span>
                    </span>
                  )}
                </div>

                <select
                  value={estadoDe(t)}
                  onChange={(e) => cambiarEstado(t.id, e.target.value as EstadoTrabajo)}
                  className="text-xs font-medium px-3 py-1.5 rounded-lg bg-[#09090b] text-zinc-200 border border-white/[0.1] cursor-pointer focus:outline-none"
                >
                  <option value="agendado">
                    {config.terminoTurno} {config.terminoTurno === "Cita" ? "agendada" : "agendado"}
                  </option>
                  <option value="en_taller">En taller</option>
                  <option value="entregado">Entregado</option>
                </select>
              </div>

              <div className="space-y-1">
                <h3 className="text-base font-semibold text-white tracking-tight">
                  {t.vehiculo}
                </h3>
                {t.cliente && (
                  <p className="text-xs text-zinc-400">
                    {t.cliente}
                    {t.telefono && (
                      <span className="ml-2 font-mono text-zinc-500">{t.telefono}</span>
                    )}
                  </p>
                )}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {t.servicios.map((s, idx) => (
                    <span
                      key={idx}
                      className="text-[11px] px-2.5 py-0.5 rounded-lg bg-[#09090b] text-zinc-300 border border-white/[0.06]"
                    >
                      {s}
                    </span>
                  ))}
                </div>
                {t.notas && <p className="text-xs text-zinc-500 pt-0.5">{t.notas}</p>}
              </div>

              <div className="pt-3 border-t border-white/[0.05] flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  {estadoDe(t) === "agendado" && !t.recordatorioEnviado && (
                    <button
                      type="button"
                      onClick={() => setModalRecordatorio(t)}
                      className="px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-zinc-200 border border-white/[0.08] text-xs font-medium cursor-pointer flex items-center gap-1.5 transition-colors"
                    >
                      <FaWhatsapp className="text-emerald-400" />
                      <span>Recordatorio de {config.terminoTurno.toLowerCase()}</span>
                    </button>
                  )}

                  {estadoDe(t) === "agendado" && t.recordatorioEnviado && (
                    <>
                      <span className="px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-medium flex items-center gap-1.5">
                        <FiCheck className="w-3.5 h-3.5" />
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
                        className="px-2.5 py-1.5 rounded-lg text-zinc-500 hover:text-white border border-white/[0.08] text-xs cursor-pointer"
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
                      className="px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-zinc-200 border border-white/[0.08] text-xs font-medium flex items-center gap-1.5 transition-colors"
                    >
                      <FaWhatsapp className="text-emerald-400" />
                      <span>Avisar vehículo listo</span>
                    </a>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleAbrirEditarCita(t)}
                    className="p-2 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] text-zinc-400 hover:text-white cursor-pointer"
                  >
                    <FiEdit2 className="w-3.5 h-3.5" />
                  </button>
                  {confirmDeleteId === t.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onChangeTrabajos(trabajos.filter((item) => item.id !== t.id));
                          setConfirmDeleteId(null);
                          onShowToast("Eliminado de la agenda");
                        }}
                        className="px-2.5 py-1 rounded-lg bg-red-500 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        Borrar
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1 rounded-lg bg-white/[0.06] text-zinc-300 text-[11px] cursor-pointer"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(t.id)}
                      className="p-2 rounded-lg bg-white/[0.03] hover:bg-red-500/15 text-zinc-500 hover:text-red-300 cursor-pointer"
                    >
                      <FiTrash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* MODAL AGENDAR CITA (CERO PLATA) */}
      {modalCitaOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleGuardarCita}
            className="bg-[#111113] border border-white/[0.12] rounded-2xl p-5 sm:p-6 w-full max-w-md space-y-3.5 shadow-2xl my-auto"
          >
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
              <h3 className="font-semibold text-white text-base">
                {editingId
                  ? `Editar ${config.terminoTurno.toLowerCase()}`
                  : `Agendar ${config.terminoTurno.toLowerCase()}`}
              </h3>
              <button
                type="button"
                onClick={() => setModalCitaOpen(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <FiX className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-medium text-zinc-400 mb-1">
                  {config.terminoVehiculo} *
                </label>
                <input
                  type="text"
                  required
                  value={fVehiculo}
                  onChange={(e) => setFVehiculo(e.target.value)}
                  placeholder="Ej: Toyota Hilux SRX"
                  className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-white/40"
                />
              </div>

              <div>
                <label className="block font-medium text-zinc-400 mb-1">Cliente</label>
                <input
                  type="text"
                  value={fCliente}
                  onChange={(e) => setFCliente(e.target.value)}
                  placeholder="Martín Gómez"
                  className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-white/40"
                />
              </div>

              <div>
                <label className="block font-medium text-zinc-400 mb-1">WhatsApp</label>
                <input
                  type="tel"
                  value={fTelefono}
                  onChange={(e) => setFTelefono(e.target.value)}
                  placeholder={config.placeholderTelefono}
                  className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-white/40"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 sm:col-span-2">
                <div>
                  <label className="block font-medium text-zinc-400 mb-1">Fecha</label>
                  <input
                    type="date"
                    value={fFecha}
                    onChange={(e) => setFFecha(e.target.value)}
                    className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-2.5 py-2.5 text-white [color-scheme:dark] outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-zinc-400 mb-1">Horario</label>
                  <input
                    type="time"
                    value={fHora}
                    onChange={(e) => setFHora(e.target.value)}
                    className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-2.5 py-2.5 text-white [color-scheme:dark] outline-none"
                  />
                </div>
              </div>

              <div className="sm:col-span-2 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block font-medium text-zinc-400">Trabajo a realizar</label>
                  <span className="text-[10px] text-zinc-500">Tocá para elegir</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {quickServices.map((srv) => {
                    const chipLabel = shortenServiceChip(srv.nombre);
                    const isSelected = fServicio
                      .split("+")
                      .map((s) => s.trim().toLowerCase())
                      .includes(chipLabel.toLowerCase());
                    return (
                      <button
                        key={srv.nombre}
                        type="button"
                        onClick={() => toggleQuickService(srv.nombre)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-all cursor-pointer border ${
                          isSelected
                            ? "bg-white text-zinc-950 border-white font-semibold"
                            : "bg-[#09090b] text-zinc-300 border-white/[0.08] hover:border-white/25 hover:text-white"
                        }`}
                      >
                        {isSelected ? `✓ ${chipLabel}` : `+ ${chipLabel}`}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={fServicio}
                  onChange={(e) => setFServicio(e.target.value)}
                  placeholder="O escribí otro servicio..."
                  className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3.5 py-2 text-white placeholder:text-zinc-600 focus:outline-none focus:border-white/40"
                />
              </div>

              {editingId && (
                <div className="sm:col-span-2">
                  <label className="block font-medium text-zinc-400 mb-1">Estado</label>
                  <select
                    value={fEstado}
                    onChange={(e) => setFEstado(e.target.value as EstadoTrabajo)}
                    className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3 py-2.5 text-white outline-none"
                  >
                    <option value="agendado">
                    {config.terminoTurno} {config.terminoTurno === "Cita" ? "agendada" : "agendado"}
                  </option>
                    <option value="en_taller">En taller</option>
                    <option value="entregado">Entregado</option>
                  </select>
                </div>
              )}

              <div className="sm:col-span-2">
                <label className="block font-medium text-zinc-400 mb-1">Nota (opcional)</label>
                <input
                  type="text"
                  value={fNotas}
                  onChange={(e) => setFNotas(e.target.value)}
                  placeholder="Ej: Retira a última hora"
                  className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-white/40"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalCitaOpen(false)}
                className="px-4 py-2 text-xs text-zinc-400 hover:text-white cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 bg-white hover:bg-zinc-200 text-zinc-950 font-semibold text-xs rounded-xl cursor-pointer transition-colors"
              >
                Guardar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL COLA DE RECORDATORIOS */}
      {modalColaRecordatorios && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#111113] border border-white/[0.14] rounded-2xl p-6 w-full max-w-lg space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
              <h3 className="font-semibold text-white text-base">
                {config.terminoTurnoPlural} de mañana
              </h3>
              <button
                type="button"
                onClick={() => setModalColaRecordatorios(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <FiX className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 max-h-[60vh] overflow-y-auto">
              {trabajos
                .filter((t) => t.fecha === tomorrowIso && estadoDe(t) === "agendado")
                .sort((a, b) => (a.horaTurno || "09:30").localeCompare(b.horaTurno || "09:30"))
                .map((t) => {
                  const nombreCorto = (t.cliente || t.vehiculo).split(/\s+/)[0];
                  return (
                    <div
                      key={t.id}
                      className="bg-[#09090b] border border-white/[0.08] rounded-xl p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">
                          <span className="font-mono text-zinc-400 mr-2">
                            {t.horaTurno || "09:30"}
                          </span>
                          {t.cliente || "Cliente"}
                        </div>
                        <div className="text-[11px] text-zinc-500 truncate">{t.vehiculo}</div>
                      </div>

                      {t.recordatorioEnviado ? (
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[11px] font-medium">
                            Avisado
                          </span>
                          <button
                            type="button"
                            onClick={() => deshacerRecordatorio(t.id)}
                            className="text-[11px] text-zinc-500 hover:text-white underline cursor-pointer"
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
                          className="px-3.5 py-2 rounded-lg bg-white hover:bg-zinc-200 text-zinc-950 font-semibold text-xs flex items-center gap-1.5 shrink-0"
                        >
                          <FaWhatsapp className="text-sm text-emerald-600" />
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
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#111113] border border-white/[0.14] rounded-2xl p-6 w-full max-w-md space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-white text-base">
                Recordatorio de {config.terminoTurno.toLowerCase()}
              </h3>
              <button
                type="button"
                onClick={() => setModalRecordatorio(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <FiX className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#09090b] border border-white/[0.08] text-zinc-200 rounded-xl p-3.5 text-xs leading-relaxed whitespace-pre-wrap">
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
                className="w-full py-3 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <FaWhatsapp className="text-base text-emerald-600" />
                <span>Abrir WhatsApp y enviar</span>
              </a>

              <button
                type="button"
                onClick={() => marcarRecordatorioEnviado(modalRecordatorio.id)}
                className="w-full py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-zinc-300 font-medium text-xs cursor-pointer"
              >
                Marcar como ya avisado
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
