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
  FiEye,
  FiEyeOff,
  FiPlus,
  FiSearch,
  FiTrash2,
  FiX,
} from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import type { Business } from "@/data/business-helpers";
import {
  autoCapitalizarTexto,
  EstadoTrabajo,
  Gasto,
  GastoCategoria,
  Trabajo,
} from "@/lib/taller-sync";
import {
  cleanSuitePhone,
  formatSuiteMoney,
  SUITE_COUNTRIES,
  SuiteCountryCode,
} from "./sistema-config";

export interface AutopilotBoardModuleProps {
  biz: Business;
  country: SuiteCountryCode;
  trabajos: Trabajo[];
  gastos: Gasto[];
  onChangeTrabajos: (next: Trabajo[]) => void;
  onChangeGastos: (next: Gasto[]) => void;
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

function estadoDe(t: Trabajo): EstadoTrabajo {
  const e = t.estadoTrabajo || "en_taller";
  return e === "listo" ? "en_taller" : e;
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

function formatMesNombre(ym: string): string {
  if (!ym || !ym.includes("-")) return ym;
  const [y, m] = ym.split("-");
  const idx = parseInt(m, 10) - 1;
  return `${MESES_NOMBRES[idx] || m} ${y}`;
}

function shiftMonth(ym: string, delta: number): string {
  const [yStr, mStr] = ym.split("-");
  const d = new Date(parseInt(yStr, 10), parseInt(mStr, 10) - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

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
  return estadoDe(t) === "agendado" && t.horaTurno
    ? `${t.horaTurno} · ${baseName}`
    : baseName;
}

/** Detecta si un turno online tiene una transferencia pendiente de confirmar por el dueño */
function extractPendingTransferAmount(notas?: string): number | null {
  if (!notas) return null;
  const match = notas.match(/\[TRANSFERENCIA PENDIENTE:(\d+)\]/);
  if (!match) return null;
  return Number(match[1]) || null;
}

function cleanDisplayNotes(notas?: string): string {
  if (!notas) return "";
  return notas
    .replace(/\[TRANSFERENCIA PENDIENTE:\d+\]\s*Verificar comprobante por [^\s·]+(\s*·\s*)?/g, "")
    .replace(/\[ONLINE PAGADO\]\s*/g, "Online · ")
    .replace(/\[SOLICITUD ONLINE\]\s*/g, "Solicitud online · ")
    .replace(/\[RESERVA ONLINE\]\s*/g, "Reserva online · ")
    .trim();
}

const CATEGORIAS_GASTO: Record<GastoCategoria, string> = {
  insumos: "Insumos y químicos",
  polarizado_ppf: "Láminas, PPF y cerámicos",
  alquiler: "Alquiler / Local",
  luz: "Luz y servicios",
  internet: "Internet / Telefonía",
  proveedor: "Proveedores y herramientas",
  mantenimiento: "Mantenimiento",
  impuestos: "Impuestos / Contabilidad",
  otro: "Otros gastos",
};

export default function AutopilotBoardModule({
  biz,
  country,
  trabajos,
  gastos,
  onChangeTrabajos,
  onChangeGastos,
  onShowToast,
  externalOpenReminderTrigger,
  pushSlug,
}: AutopilotBoardModuleProps) {
  const config = SUITE_COUNTRIES[country];
  const [subView, setSubView] = useState<"agenda" | "gastos">("agenda");
  const [mesFiltro, setMesFiltro] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
  const [ocultarMontos, setOcultarMontos] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState<
    "todos" | EstadoTrabajo | "pendiente_pago"
  >("todos");
  const [weekOffset, setWeekOffset] = useState<number>(0);

  // Push Notifications
  const [notifSupported, setNotifSupported] = useState(false);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>("default");
  const [pushActive, setPushActive] = useState(false);

  // Modales limpios
  const [modalTrabajo, setModalTrabajo] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [modalGasto, setModalGasto] = useState(false);

  // Form Trabajo
  const [fVehiculo, setFVehiculo] = useState("");
  const [fCliente, setFCliente] = useState("");
  const [fTelefono, setFTelefono] = useState("");
  const [fServicio, setFServicio] = useState("");
  const [fMonto, setFMonto] = useState("");
  const [fSenia, setFSenia] = useState("");
  const [fFecha, setFFecha] = useState(() => getTomorrowIso());
  const [fHora, setFHora] = useState("09:00");
  const [fEstadoTrabajo, setFEstadoTrabajo] = useState<EstadoTrabajo>("agendado");
  const [fMedioPago, setFMedioPago] = useState<"efectivo" | "transferencia" | "tarjeta">(
    "transferencia"
  );
  const [fEstadoPago, setFEstadoPago] = useState<"cobrado" | "pendiente">("pendiente");

  // Form Gasto
  const [gCategoria, setGCategoria] = useState<GastoCategoria>("insumos");
  const [gConcepto, setGConcepto] = useState("");
  const [gMonto, setGMonto] = useState("");

  const quickServices = useMemo(
    () => (biz.servicios && biz.servicios.length > 0 ? biz.servicios : config.serviciosDemo),
    [biz.servicios, config.serviciosDemo]
  );

  const toggleQuickService = (srvNombre: string, srvPrecioRaw?: string) => {
    const label = shortenServiceChip(srvNombre);
    const currentParts = fServicio
      .split("+")
      .map((s) => s.trim())
      .filter(Boolean);
    const priceNum = parseInt((srvPrecioRaw || "").replace(/[^\d]/g, ""), 10) || 0;
    const currentMonto = parseInt((fMonto || "").replace(/[^\d]/g, ""), 10) || 0;

    const exists = currentParts.some((p) => p.toLowerCase() === label.toLowerCase());
    if (exists) {
      setFServicio(
        currentParts.filter((p) => p.toLowerCase() !== label.toLowerCase()).join(" + ")
      );
      if (priceNum > 0 && currentMonto >= priceNum) {
        const nextMonto = currentMonto - priceNum;
        setFMonto(nextMonto > 0 ? String(nextMonto) : "");
      }
    } else {
      setFServicio([...currentParts, label].join(" + "));
      if (priceNum > 0) {
        setFMonto(String(currentMonto + priceNum));
      }
    }
  };

  const todayIso = useMemo(() => toIsoDate(new Date()), []);
  const tomorrowIso = useMemo(() => getTomorrowIso(), []);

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

  const turnosManianaPendientes = useMemo(
    () =>
      trabajos.filter(
        (t) =>
          t.fecha === tomorrowIso &&
          t.estadoTrabajo === "agendado" &&
          !t.recordatorioEnviado
      ),
    [trabajos, tomorrowIso]
  );

  // Reservas con transferencia pendiente de verificar (1-clic del dueño)
  const transferenciasPorVerificar = useMemo(
    () =>
      trabajos.filter(
        (t) =>
          t.estadoTrabajo !== "entregado" &&
          extractPendingTransferAmount(t.notas) !== null
      ),
    [trabajos]
  );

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

  useEffect(() => {
    if (externalOpenReminderTrigger) {
      setSubView("agenda");
    }
  }, [externalOpenReminderTrigger]);

  const enablePush = async () => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      onShowToast("En iPhone instalá primero la app desde Compartir → Agregar a inicio.");
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
    if (perm !== "granted") {
      onShowToast("Habilitá las notificaciones en los ajustes del navegador.");
      return;
    }
    try {
      await navigator.serviceWorker.register("/sw-sistema.js");
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(
            VAPID_PUBLIC_KEY
          ) as unknown as BufferSource,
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
          ? "Alertas Push activadas. Te enviamos una notificación de prueba."
          : "Alertas activadas en este dispositivo."
      );
    } catch {
      onShowToast("No se pudieron activar las alertas en este navegador.");
    }
  };

  const trabajosMes = useMemo(
    () => trabajos.filter((t) => t.fecha.startsWith(mesFiltro)),
    [trabajos, mesFiltro]
  );

  const gastosMes = useMemo(
    () => gastos.filter((g) => g.fecha.startsWith(mesFiltro)),
    [gastos, mesFiltro]
  );

  const metricas = useMemo(() => {
    const totalCobrado = trabajosMes
      .filter((t) => t.estadoPago === "cobrado")
      .reduce((acc, t) => acc + (t.monto || 0), 0);

    const seniasPendientes = trabajosMes
      .filter((t) => t.estadoPago === "pendiente")
      .reduce((acc, t) => acc + (t.senia || 0), 0);

    const ingresosReales = totalCobrado + seniasPendientes;
    const totalPendiente = trabajosMes
      .filter((t) => t.estadoPago === "pendiente")
      .reduce((acc, t) => acc + Math.max(0, (t.monto || 0) - (t.senia || 0)), 0);
    const totalGastos = gastosMes.reduce((acc, g) => acc + (g.monto || 0), 0);
    const gananciaNeta = ingresosReales - totalGastos;

    return {
      ingresosReales,
      totalPendiente,
      totalGastos,
      gananciaNeta,
      cantPendientes: trabajosMes.filter((t) => t.estadoPago === "pendiente").length,
    };
  }, [trabajosMes, gastosMes]);

  const trabajosFiltrados = useMemo(() => {
    return trabajosMes.filter((t) => {
      if (filtroEstado === "pendiente_pago" && t.estadoPago !== "pendiente") return false;
      if (
        filtroEstado !== "todos" &&
        filtroEstado !== "pendiente_pago" &&
        estadoDe(t) !== filtroEstado
      ) {
        return false;
      }
      if (busqueda.trim()) {
        const q = busqueda.toLowerCase();
        const texto = `${t.vehiculo} ${t.cliente || ""} ${t.servicios.join(" ")}`.toLowerCase();
        if (!texto.includes(q)) return false;
      }
      return true;
    });
  }, [trabajosMes, filtroEstado, busqueda]);

  const buildMensajeRecordatorio = (t: Trabajo) => {
    const saludo = t.cliente ? `Hola ${t.cliente},` : "Hola,";
    const termino = config.terminoTurno.toLowerCase();
    const cierre =
      country === "AR"
        ? "Confirmame por favor tu asistencia."
        : "Confírmanos por favor tu asistencia.";
    return `${saludo} te recordamos tu ${termino} de mañana ${formatFechaVisual(
      t.fecha
    )} a las *${t.horaTurno || "09:00"} hs* para tu *${t.vehiculo}* en *${
      biz.nombre
    }*.\n\n• Servicio: ${t.servicios.join(" + ")}\n• Ubicación: ${
      biz.direccion || biz.ciudad
    }\n\n${cierre}`;
  };

  const buildMensajeListo = (t: Trabajo) => {
    const saludo = t.cliente ? `Hola ${t.cliente},` : "Hola,";
    const saldo = Math.max(0, (t.monto || 0) - (t.senia || 0));
    return `${saludo} te avisamos de *${biz.nombre}* que tu *${
      t.vehiculo
    }* ya está terminado y listo para entregar.${
      t.estadoPago === "pendiente" && saldo > 0
        ? `\n\n• Saldo restante al retirar: *${formatSuiteMoney(saldo, country)}*`
        : ""
    }\n\nTe esperamos.`;
  };

  const handleConfirmTransferDeposit = (t: Trabajo) => {
    const amount = extractPendingTransferAmount(t.notas) || 0;
    const cleanedNote = (t.notas || "").replace(
      /\[TRANSFERENCIA PENDIENTE:\d+\]\s*Verificar comprobante por [^\s·]+/,
      `[ONLINE PAGADO] Transferencia verificada (${formatSuiteMoney(amount, country)})`
    );
    onChangeTrabajos(
      trabajos.map((item) =>
        item.id === t.id
          ? {
              ...item,
              senia: amount > 0 ? amount : item.senia,
              estadoPago: amount >= item.monto && item.monto > 0 ? "cobrado" : "pendiente",
              notas: cleanedNote,
            }
          : item
      )
    );
    onShowToast(
      `${config.terminoSenia} ${
        config.esSeniaFemenino ? "confirmada e ingresada" : "confirmado e ingresado"
      } en Caja`
    );
  };

  const handleReleaseUnpaidSlot = (id: string) => {
    onChangeTrabajos(trabajos.filter((item) => item.id !== id));
    onShowToast("Horario liberado nuevamente en el link público");
  };

  const openNewTrabajo = (fechaPre?: string, modo: EstadoTrabajo = "agendado") => {
    setEditingId(null);
    setFVehiculo("");
    setFCliente("");
    setFTelefono("");
    setFServicio("");
    setFMonto("");
    setFSenia("");
    setFFecha(fechaPre || (modo === "en_taller" ? todayIso : tomorrowIso));
    setFHora("09:00");
    setFEstadoTrabajo(modo);
    setFMedioPago("transferencia");
    setFEstadoPago("pendiente");
    setModalTrabajo(true);
  };

  const openEditTrabajo = (t: Trabajo) => {
    setEditingId(t.id);
    setFVehiculo(t.vehiculo);
    setFCliente(t.cliente || "");
    setFTelefono(t.telefono || "");
    setFServicio(t.servicios.join(" + "));
    setFMonto(t.monto ? String(t.monto) : "");
    setFSenia(t.senia ? String(t.senia) : "");
    setFFecha(t.fecha || tomorrowIso);
    setFHora(t.horaTurno || "09:00");
    setFEstadoTrabajo(estadoDe(t));
    setFMedioPago(t.medioPago === "cheque" ? "transferencia" : t.medioPago);
    setFEstadoPago(t.estadoPago);
    setModalTrabajo(true);
  };

  const handleSaveTrabajo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fVehiculo.trim()) return;
    const montoNum = parseInt(fMonto.replace(/[^\d]/g, ""), 10) || 0;
    const seniaNum = parseInt(fSenia.replace(/[^\d]/g, ""), 10) || 0;

    if (editingId) {
      onChangeTrabajos(
        trabajos.map((t) =>
          t.id === editingId
            ? {
                ...t,
                fecha: fFecha || t.fecha,
                horaTurno: fEstadoTrabajo === "agendado" ? fHora || "09:00" : undefined,
                vehiculo: autoCapitalizarTexto(fVehiculo),
                cliente: fCliente.trim() ? autoCapitalizarTexto(fCliente) : undefined,
                telefono: fTelefono.trim() || undefined,
                servicios: [fServicio.trim() || "Detailing Automotriz"],
                monto: montoNum,
                senia: seniaNum > 0 ? seniaNum : undefined,
                medioPago: fMedioPago,
                estadoPago: fEstadoPago,
                estadoTrabajo: fEstadoTrabajo,
              }
            : t
        )
      );
      setModalTrabajo(false);
      setEditingId(null);
      onShowToast("Registro actualizado");
      return;
    }

    const nuevo: Trabajo = {
      id: `trab-${Date.now()}`,
      fecha: fFecha || todayIso,
      horaTurno: fEstadoTrabajo === "agendado" ? fHora || "09:00" : undefined,
      vehiculo: autoCapitalizarTexto(fVehiculo),
      cliente: fCliente.trim() ? autoCapitalizarTexto(fCliente) : undefined,
      telefono: fTelefono.trim() || undefined,
      servicios: [fServicio.trim() || "Detailing Automotriz"],
      monto: montoNum,
      senia: seniaNum > 0 ? seniaNum : undefined,
      medioPago: fMedioPago,
      estadoPago: fEstadoPago,
      estadoTrabajo: fEstadoTrabajo,
      recordatorioEnviado: false,
    };

    onChangeTrabajos([nuevo, ...trabajos]);
    const nuevoMes = nuevo.fecha.slice(0, 7);
    if (nuevoMes && nuevoMes !== mesFiltro) setMesFiltro(nuevoMes);
    setModalTrabajo(false);
    onShowToast(
      fEstadoTrabajo === "agendado"
        ? `${config.terminoTurno} ${
            config.terminoTurno === "Cita" ? "bloqueada" : "bloqueado"
          } en la agenda`
        : "Vehículo ingresado al taller"
    );
  };

  const handleSaveGasto = (e: React.FormEvent) => {
    e.preventDefault();
    const montoNum = parseInt(gMonto.replace(/[^\d]/g, ""), 10) || 0;
    if (!gConcepto.trim() || montoNum <= 0) return;

    const nuevo: Gasto = {
      id: `gasto-${Date.now()}`,
      fecha: `${mesFiltro}-${String(new Date().getDate()).padStart(2, "0")}`,
      categoria: gCategoria,
      concepto: gConcepto.trim(),
      monto: montoNum,
      medioPago: "transferencia",
    };
    onChangeGastos([nuevo, ...gastos]);
    setModalGasto(false);
    setGConcepto("");
    setGMonto("");
    onShowToast("Gasto descontado de caja");
  };

  const marcarRecordatorio = (id: string, enviado: boolean) => {
    onChangeTrabajos(
      trabajos.map((t) =>
        t.id === id
          ? {
              ...t,
              recordatorioEnviado: enviado,
              recordatorioEnviadoAt: enviado ? new Date().toISOString() : undefined,
            }
          : t
      )
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* FILA DE CONTROL: MES + PRIVACIDAD + NOTIFICACIONES PUSH */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold text-white tracking-tight">
            Agenda y Caja
          </h2>
          <p className="text-xs text-zinc-500">
            Sincronizado en vivo con tu link público de reservas
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Selector de Mes Minimalista */}
          <div className="flex items-center bg-[#111113] border border-white/[0.08] rounded-xl px-1.5 py-1 text-xs text-zinc-300">
            <button
              type="button"
              onClick={() => setMesFiltro((m) => shiftMonth(m, -1))}
              className="p-1.5 rounded-lg hover:bg-white/[0.06] text-zinc-400 hover:text-white cursor-pointer"
            >
              <FiChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-2.5 font-medium text-zinc-200 min-w-[105px] text-center">
              {formatMesNombre(mesFiltro)}
            </span>
            <button
              type="button"
              onClick={() => setMesFiltro((m) => shiftMonth(m, 1))}
              className="p-1.5 rounded-lg hover:bg-white/[0.06] text-zinc-400 hover:text-white cursor-pointer"
            >
              <FiChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {notifSupported && (
            <button
              type="button"
              onClick={enablePush}
              className={`h-9 px-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                notifPermission === "granted" && pushActive
                  ? "bg-[#111113] border-white/[0.12] text-white"
                  : "bg-[#111113] border-white/[0.08] text-zinc-400 hover:text-white"
              }`}
              title="Notificaciones Push en este dispositivo"
            >
              <FiBell className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {notifPermission === "granted" && pushActive ? "Alertas activas" : "Activar alertas"}
              </span>
              {notifPermission === "granted" && pushActive && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setOcultarMontos(!ocultarMontos)}
            className="w-9 h-9 rounded-xl bg-[#111113] hover:bg-white/[0.06] border border-white/[0.08] text-zinc-400 hover:text-white transition-colors cursor-pointer flex items-center justify-center"
            title={ocultarMontos ? "Mostrar montos" : "Modo privacidad"}
          >
            {ocultarMontos ? <FiEyeOff className="w-3.5 h-3.5" /> : <FiEye className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* KPIS DARK LUXURY (ESTILO LINEAR / STRIPE) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#111113] border border-white/[0.07] rounded-2xl p-4 space-y-1.5">
          <span className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider block">
            Ingresos cobrados
          </span>
          <p className="text-xl sm:text-2xl font-semibold text-white font-mono tracking-tight truncate">
            {formatSuiteMoney(metricas.ingresosReales, country, ocultarMontos)}
          </p>
          <span className="text-[11px] text-zinc-500 block">
            Incluye {config.terminoSeniaPlural.toLowerCase()}{" "}
            {config.esSeniaFemenino ? "recibidas" : "recibidos"}
          </span>
        </div>

        <div className="bg-[#111113] border border-white/[0.07] rounded-2xl p-4 space-y-1.5">
          <span className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider block">
            Gastos del mes
          </span>
          <p className="text-xl sm:text-2xl font-semibold text-zinc-200 font-mono tracking-tight truncate">
            {formatSuiteMoney(metricas.totalGastos, country, ocultarMontos)}
          </p>
          <span className="text-[11px] text-zinc-500 block">
            {gastosMes.length === 1 ? "1 movimiento" : `${gastosMes.length} movimientos`}
          </span>
        </div>

        <div className="bg-[#111113] border border-white/[0.07] rounded-2xl p-4 space-y-1.5">
          <span className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider block">
            Ganancia neta
          </span>
          <p className="text-xl sm:text-2xl font-semibold text-emerald-400 font-mono tracking-tight truncate">
            {formatSuiteMoney(metricas.gananciaNeta, country, ocultarMontos)}
          </p>
          <span className="text-[11px] text-zinc-500 block">
            Limpio en caja
          </span>
        </div>

        <div className="bg-[#111113] border border-white/[0.07] rounded-2xl p-4 space-y-1.5">
          <span className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider block">
            Saldo por cobrar
          </span>
          <p className="text-xl sm:text-2xl font-semibold text-zinc-200 font-mono tracking-tight truncate">
            {formatSuiteMoney(metricas.totalPendiente, country, ocultarMontos)}
          </p>
          <span className="text-[11px] text-zinc-500 block">
            {metricas.cantPendientes === 1
              ? "1 pendiente al entregar"
              : `${metricas.cantPendientes} pendientes al entregar`}
          </span>
        </div>
      </section>

      {/* BANDEJA DE 1 CLIC: TRANSFERENCIAS PENDIENTES DE VERIFICAR */}
      {transferenciasPorVerificar.length > 0 && (
        <div className="bg-[#111113] border border-amber-400/30 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              <span className="text-xs sm:text-sm font-semibold text-white">
                Transferencias pendientes de verificar ({transferenciasPorVerificar.length})
              </span>
            </div>
            <span className="text-[11px] text-zinc-400 hidden sm:inline">
              Horario pre-bloqueado hasta tu confirmación
            </span>
          </div>

          <div className="space-y-2">
            {transferenciasPorVerificar.map((t) => {
              const montoTransf = extractPendingTransferAmount(t.notas) || 0;
              return (
                <div
                  key={t.id}
                  className="bg-[#09090b] border border-white/[0.07] rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="text-xs space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-zinc-300 font-medium">
                        {formatFechaVisual(t.fecha)} · {t.horaTurno}
                      </span>
                      <span className="text-white font-semibold">{t.cliente}</span>
                      <span className="text-zinc-400">· {t.vehiculo}</span>
                    </div>
                    <span className="text-zinc-500 block">
                      {config.terminoSenia} {config.esSeniaFemenino ? "esperada" : "esperado"}:{" "}
                      <strong className="text-amber-300 font-mono">
                        {formatSuiteMoney(montoTransf, country)}
                      </strong>{" "}
                      ({t.servicios[0]})
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleConfirmTransferDeposit(t)}
                      className="px-3.5 py-1.5 rounded-lg bg-white hover:bg-zinc-200 text-zinc-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <FiCheck className="w-3.5 h-3.5" />
                      <span>Confirmar {config.terminoSenia.toLowerCase()}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReleaseUnpaidSlot(t.id)}
                      className="px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-red-500/15 text-zinc-400 hover:text-red-300 border border-white/[0.08] text-xs font-medium cursor-pointer transition-colors"
                    >
                      Liberar horario
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* BANDEJA RECORDATORIOS DE MAÑANA (CLEAN) */}
      {turnosManianaPendientes.length > 0 && (
        <div className="bg-[#111113] border border-white/[0.12] rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-white" />
              <span className="text-xs sm:text-sm font-semibold text-white">
                Recordatorios para mañana ({turnosManianaPendientes.length})
              </span>
            </div>
            <span className="text-[11px] text-zinc-500">Envío en 1 toque por WhatsApp</span>
          </div>

          <div className="grid gap-2">
            {turnosManianaPendientes.map((t) => {
              const primerNombre = (t.cliente || t.vehiculo).split(/\s+/)[0];
              return (
                <div
                  key={t.id}
                  className="bg-[#09090b] border border-white/[0.06] rounded-xl px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="text-xs">
                    <span className="font-mono text-zinc-400 mr-2">
                      {t.horaTurno || "09:00"}
                    </span>
                    <span className="font-semibold text-white">{t.cliente || "Cliente"}</span>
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
                      onClick={() => marcarRecordatorio(t.id, true)}
                      className="px-3.5 py-1.5 bg-white hover:bg-zinc-200 text-zinc-950 font-semibold text-xs rounded-lg flex items-center gap-1.5 transition-colors"
                    >
                      <FaWhatsapp className="text-sm text-emerald-600" />
                      <span>Recordar a {primerNombre}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => marcarRecordatorio(t.id, true)}
                      className="px-2.5 py-1.5 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-300 text-xs font-medium rounded-lg cursor-pointer"
                    >
                      Ya avisé
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PIZARRA SEMANAL MINIMALISTA */}
      <div className="bg-[#111113] border border-white/[0.07] rounded-2xl p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <FiCalendar className="w-4 h-4 text-zinc-400" />
            <span className="text-xs sm:text-sm font-semibold text-white tracking-tight">
              Pizarra semanal
            </span>
            <span className="text-[11px] text-zinc-500 hidden sm:inline">
              · Tocá + para bloquear un turno manual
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
            <span className="text-[11px] font-mono text-zinc-400 px-2">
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
              className={`rounded-xl p-2.5 border flex flex-col justify-between min-h-[104px] transition-colors ${
                day.isToday
                  ? "bg-[#16161a] border-white/35"
                  : "bg-[#09090b] border-white/[0.06]"
              }`}
            >
              <div className="flex items-center justify-between gap-1 pb-1.5 mb-2 border-b border-white/[0.05]">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-[11px] font-medium text-zinc-500 uppercase">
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
                  onClick={() => openNewTrabajo(day.iso, "agendado")}
                  className="w-5 h-5 rounded-md bg-white/[0.04] hover:bg-white hover:text-zinc-950 text-zinc-400 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  title="Agendar manual"
                >
                  <FiPlus className="w-3 h-3" />
                </button>
              </div>

              {day.items.length === 0 ? (
                <button
                  type="button"
                  onClick={() => openNewTrabajo(day.iso, "agendado")}
                  className="flex-1 w-full rounded-lg border border-dashed border-white/[0.06] hover:border-white/20 text-[11px] text-zinc-600 hover:text-zinc-300 flex items-center justify-center py-2 cursor-pointer transition-colors"
                >
                  Disponible
                </button>
              ) : (
                <div className="space-y-1">
                  {day.items.map((item) => {
                    const isTurno = estadoDe(item) === "agendado";
                    const isOnline = item.id.startsWith("online-");
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => openEditTrabajo(item)}
                        className={`w-full text-left px-2 py-1.5 rounded-lg text-[11px] font-medium truncate border cursor-pointer transition-colors flex items-center gap-1.5 ${
                          isTurno
                            ? "bg-white/[0.04] hover:bg-white/[0.09] text-zinc-200 border-white/[0.08]"
                            : "bg-zinc-800/60 hover:bg-zinc-800 text-zinc-300 border-white/[0.06]"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            isOnline
                              ? "bg-emerald-400"
                              : isTurno
                              ? "bg-white"
                              : "bg-zinc-400"
                          }`}
                        />
                        <span className="truncate">{getPizarraLabel(item)}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* BARRA DE SUB-VISTA (AGENDA vs GASTOS) + ACCIÓN PRINCIPAL */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div className="inline-flex items-center bg-[#111113] p-1 rounded-xl border border-white/[0.08] self-start">
          <button
            type="button"
            onClick={() => setSubView("agenda")}
            className={`px-4 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
              subView === "agenda"
                ? "bg-white text-zinc-950 font-semibold"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            Vehículos y {config.terminoTurnoPlural} ({trabajosMes.length})
          </button>
          <button
            type="button"
            onClick={() => setSubView("gastos")}
            className={`px-4 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
              subView === "gastos"
                ? "bg-white text-zinc-950 font-semibold"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            Gastos ({gastosMes.length})
          </button>
        </div>

        {subView === "agenda" ? (
          <button
            type="button"
            onClick={() => openNewTrabajo()}
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <FiPlus className="w-4 h-4" />
            <span>Agendar manual</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setModalGasto(true)}
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <FiPlus className="w-4 h-4" />
            <span>Registrar gasto</span>
          </button>
        )}
      </div>

      {/* SUB-VISTA 1: LISTA DE VEHÍCULOS Y RESERVAS */}
      {subView === "agenda" && (
        <div className="space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {(
                [
                  { id: "todos", label: "Todos" },
                  { id: "agendado", label: config.terminoTurnoPlural },
                  { id: "en_taller", label: "En taller" },
                  { id: "entregado", label: "Entregados" },
                  { id: "pendiente_pago", label: "Por cobrar" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFiltroEstado(f.id)}
                  className={`px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${
                    filtroEstado === f.id
                      ? "bg-white/[0.12] text-white font-medium border border-white/20"
                      : "bg-[#111113] text-zinc-400 hover:text-white border border-white/[0.06]"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 w-3.5 h-3.5" />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar cliente o auto..."
                className="w-full pl-8 pr-3 py-1.5 bg-[#111113] border border-white/[0.08] focus:border-white/30 rounded-lg text-xs text-white placeholder:text-zinc-600 outline-none"
              />
            </div>
          </div>

          {trabajosFiltrados.length === 0 ? (
            <div className="bg-[#111113] border border-white/[0.06] rounded-2xl p-10 text-center text-xs text-zinc-500">
              Sin registros para este filtro en {formatMesNombre(mesFiltro)}.
            </div>
          ) : (
            <div className="space-y-2.5">
              {trabajosFiltrados.map((t) => {
                const saldoRestante = Math.max(0, (t.monto || 0) - (t.senia || 0));
                const isOnline = t.id.startsWith("online-");
                const pendingTransfer = extractPendingTransferAmount(t.notas);
                const cleanNotes = cleanDisplayNotes(t.notas);

                return (
                  <div
                    key={t.id}
                    className="bg-[#111113] border border-white/[0.07] hover:border-white/[0.14] rounded-2xl p-4 sm:p-5 transition-colors space-y-3.5"
                  >
                    {/* Fila Superior: Fecha/Hora + Badges + Selector de Estado */}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap text-xs">
                        <span className="font-mono text-zinc-300 bg-[#09090b] border border-white/[0.08] px-2.5 py-1 rounded-lg">
                          {t.fecha === tomorrowIso ? "Mañana · " : ""}
                          {formatFechaVisual(t.fecha)}
                          {t.horaTurno ? ` · ${t.horaTurno}` : ""}
                        </span>

                        {isOnline && (
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 font-medium text-[11px]">
                            Autopilot 24/7
                          </span>
                        )}

                        {t.senia && t.senia > 0 && (
                          <span className="px-2.5 py-1 rounded-lg bg-white/[0.05] text-zinc-300 border border-white/[0.08] font-mono text-[11px]">
                            {config.terminoSenia}:{" "}
                            {formatSuiteMoney(t.senia, country, ocultarMontos)}
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            onChangeTrabajos(
                              trabajos.map((item) =>
                                item.id === t.id
                                  ? {
                                      ...item,
                                      estadoPago:
                                        item.estadoPago === "cobrado" ? "pendiente" : "cobrado",
                                    }
                                  : item
                              )
                            )
                          }
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer border transition-colors ${
                            t.estadoPago === "cobrado"
                              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/25"
                              : "bg-white/[0.03] text-zinc-400 border-white/[0.08] hover:text-white"
                          }`}
                        >
                          {t.estadoPago === "cobrado" ? "Pagado total" : "Saldo pendiente"}
                        </button>
                      </div>

                      <select
                        value={estadoDe(t)}
                        onChange={(e) =>
                          onChangeTrabajos(
                            trabajos.map((item) =>
                              item.id === t.id
                                ? { ...item, estadoTrabajo: e.target.value as EstadoTrabajo }
                                : item
                            )
                          )
                        }
                        className="text-xs font-medium px-3 py-1.5 rounded-lg bg-[#09090b] text-zinc-200 border border-white/[0.1] cursor-pointer outline-none"
                      >
                        <option value="agendado">
                          {config.terminoTurno}{" "}
                          {config.terminoTurno === "Cita" ? "agendada" : "agendado"}
                        </option>
                        <option value="en_taller">En taller</option>
                        <option value="entregado">Entregado</option>
                      </select>
                    </div>

                    {/* Cuerpo Principal: Auto, Cliente, Servicios y Monto */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <h3 className="text-base font-semibold text-white tracking-tight">
                          {t.vehiculo}
                        </h3>
                        {t.cliente && (
                          <p className="text-xs text-zinc-400">
                            {t.cliente}
                            {t.telefono && (
                              <span className="text-zinc-500 font-mono ml-2">{t.telefono}</span>
                            )}
                          </p>
                        )}
                        <p className="text-xs text-zinc-400 pt-0.5">
                          {t.servicios.join(" · ")}
                        </p>
                        {cleanNotes && (
                          <p className="text-[11px] text-zinc-500 pt-0.5">{cleanNotes}</p>
                        )}
                      </div>

                      <div className="text-left sm:text-right shrink-0">
                        <div className="text-lg font-semibold text-white font-mono">
                          {formatSuiteMoney(t.monto, country, ocultarMontos)}
                        </div>
                        {t.estadoPago === "pendiente" && saldoRestante > 0 && (
                          <div className="text-[11px] text-zinc-500 font-mono">
                            Resta cobrar:{" "}
                            {formatSuiteMoney(saldoRestante, country, ocultarMontos)}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Pie de Acciones Limpias */}
                    <div className="pt-3 border-t border-white/[0.05] flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap">
                        {pendingTransfer !== null && (
                          <button
                            type="button"
                            onClick={() => handleConfirmTransferDeposit(t)}
                            className="px-3 py-1.5 rounded-lg bg-white text-zinc-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                          >
                            <FiCheck className="w-3.5 h-3.5" />
                            <span>
                              Confirmar transferencia ({formatSuiteMoney(pendingTransfer, country)})
                            </span>
                          </button>
                        )}

                        {estadoDe(t) === "agendado" && t.telefono && (
                          <a
                            href={`https://wa.me/${cleanSuitePhone(
                              t.telefono,
                              country
                            )}?text=${encodeURIComponent(buildMensajeRecordatorio(t))}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => marcarRecordatorio(t.id, true)}
                            className="px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-zinc-200 text-xs font-medium flex items-center gap-1.5 transition-colors"
                          >
                            <FaWhatsapp className="text-emerald-400" />
                            <span>
                              {t.recordatorioEnviado ? "Recordatorio enviado" : "Enviar recordatorio"}
                            </span>
                          </a>
                        )}

                        {estadoDe(t) === "en_taller" && t.telefono && (
                          <a
                            href={`https://wa.me/${cleanSuitePhone(
                              t.telefono,
                              country
                            )}?text=${encodeURIComponent(buildMensajeListo(t))}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-zinc-200 text-xs font-medium flex items-center gap-1.5 transition-colors"
                          >
                            <FaWhatsapp className="text-emerald-400" />
                            <span>Avisar vehículo listo</span>
                          </a>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditTrabajo(t)}
                          className="p-2 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] text-zinc-400 hover:text-white cursor-pointer transition-colors"
                          title="Editar"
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
                                onShowToast("Registro eliminado");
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
                            className="p-2 rounded-lg bg-white/[0.03] hover:bg-red-500/15 text-zinc-500 hover:text-red-300 cursor-pointer transition-colors"
                            title="Eliminar"
                          >
                            <FiTrash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUB-VISTA 2: GASTOS DEL MES */}
      {subView === "gastos" && (
        <div className="space-y-2.5">
          {gastosMes.length === 0 ? (
            <div className="bg-[#111113] border border-white/[0.06] rounded-2xl p-10 text-center text-xs text-zinc-500">
              No registraste gastos en {formatMesNombre(mesFiltro)}.
            </div>
          ) : (
            gastosMes.map((g) => (
              <div
                key={g.id}
                className="bg-[#111113] border border-white/[0.07] rounded-2xl p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <span className="text-sm font-medium text-white block">{g.concepto}</span>
                  <span className="text-xs text-zinc-500">
                    {CATEGORIAS_GASTO[g.categoria] || "Gasto"} · {formatFechaVisual(g.fecha)}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-zinc-200 font-mono">
                    -{formatSuiteMoney(g.monto, country, ocultarMontos)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeGastos(gastos.filter((item) => item.id !== g.id))
                    }
                    className="p-2 rounded-lg bg-white/[0.03] hover:bg-red-500/15 text-zinc-500 hover:text-red-300 cursor-pointer"
                  >
                    <FiTrash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* MODAL AGENDAR / EDITAR VEHÍCULO */}
      {modalTrabajo && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#111113] border border-white/[0.12] rounded-2xl w-full max-w-md p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">
                {editingId ? "Editar registro" : `Agendar ${config.terminoTurno.toLowerCase()} manual`}
              </h3>
              <button
                type="button"
                onClick={() => setModalTrabajo(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
              >
                <FiX className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTrabajo} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-1.5 bg-[#09090b] p-1 rounded-xl border border-white/[0.07]">
                <button
                  type="button"
                  onClick={() => setFEstadoTrabajo("agendado")}
                  className={`py-2 rounded-lg font-medium cursor-pointer ${
                    fEstadoTrabajo === "agendado"
                      ? "bg-white text-zinc-950 font-semibold"
                      : "text-zinc-400"
                  }`}
                >
                  {config.terminoTurno} {config.terminoTurno === "Cita" ? "agendada" : "agendado"}
                </button>
                <button
                  type="button"
                  onClick={() => setFEstadoTrabajo("en_taller")}
                  className={`py-2 rounded-lg font-medium cursor-pointer ${
                    fEstadoTrabajo === "en_taller"
                      ? "bg-white text-zinc-950 font-semibold"
                      : "text-zinc-400"
                  }`}
                >
                  Ya en taller
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-zinc-400 block mb-1">Fecha</label>
                  <input
                    type="date"
                    value={fFecha}
                    onChange={(e) => setFFecha(e.target.value)}
                    className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3 py-2 text-white outline-none [color-scheme:dark]"
                  />
                </div>
                {fEstadoTrabajo === "agendado" && (
                  <div>
                    <label className="text-zinc-400 block mb-1 flex items-center gap-1">
                      <FiClock className="w-3 h-3" /> Hora (bloquea link)
                    </label>
                    <input
                      type="time"
                      value={fHora}
                      onChange={(e) => setFHora(e.target.value)}
                      className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3 py-2 text-white outline-none [color-scheme:dark]"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="text-zinc-400 block mb-1">{config.terminoVehiculo} *</label>
                <input
                  type="text"
                  required
                  value={fVehiculo}
                  onChange={(e) => setFVehiculo(e.target.value)}
                  placeholder="Ej: BMW 330i / Toyota Tacoma"
                  className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3 py-2.5 text-sm text-white outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-zinc-400 block mb-1">Cliente</label>
                  <input
                    type="text"
                    value={fCliente}
                    onChange={(e) => setFCliente(e.target.value)}
                    placeholder="Nombre"
                    className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3 py-2 text-white outline-none"
                  />
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">WhatsApp</label>
                  <input
                    type="tel"
                    value={fTelefono}
                    onChange={(e) => setFTelefono(e.target.value)}
                    placeholder={config.placeholderTelefono}
                    className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3 py-2 text-white outline-none"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-zinc-400 block">Servicio</label>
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
                        onClick={() => toggleQuickService(srv.nombre, srv.precio)}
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
                  placeholder="O escribí otro tratamiento..."
                  className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3 py-2 text-white placeholder:text-zinc-600 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-zinc-400 block mb-1">
                    Precio total ({config.monedaSimbolo})
                  </label>
                  <input
                    type="number"
                    value={fMonto}
                    onChange={(e) => setFMonto(e.target.value)}
                    placeholder="0"
                    className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3 py-2 text-white font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">
                    {config.terminoSenia} {config.esSeniaFemenino ? "recibida" : "recibido"}
                  </label>
                  <input
                    type="number"
                    value={fSenia}
                    onChange={(e) => setFSenia(e.target.value)}
                    placeholder="0"
                    className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3 py-2 text-white font-mono outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 font-semibold text-sm cursor-pointer transition-colors mt-2"
              >
                Guardar
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL REGISTRAR GASTO */}
      {modalGasto && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#111113] border border-white/[0.12] rounded-2xl w-full max-w-sm p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">Registrar gasto</h3>
              <button
                type="button"
                onClick={() => setModalGasto(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
              >
                <FiX className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveGasto} className="space-y-3 text-xs">
              <div>
                <label className="text-zinc-400 block mb-1">Categoría</label>
                <select
                  value={gCategoria}
                  onChange={(e) => setGCategoria(e.target.value as GastoCategoria)}
                  className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3 py-2.5 text-white outline-none"
                >
                  {Object.entries(CATEGORIAS_GASTO).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-zinc-400 block mb-1">Concepto *</label>
                <input
                  type="text"
                  required
                  value={gConcepto}
                  onChange={(e) => setGConcepto(e.target.value)}
                  placeholder="Ej: Compra de selladores y pads"
                  className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3 py-2.5 text-white outline-none"
                />
              </div>
              <div>
                <label className="text-zinc-400 block mb-1">
                  Monto ({config.monedaSimbolo}) *
                </label>
                <input
                  type="number"
                  required
                  value={gMonto}
                  onChange={(e) => setGMonto(e.target.value)}
                  placeholder="0"
                  className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3 py-2.5 text-white font-mono outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 font-semibold text-sm cursor-pointer transition-colors"
              >
                Guardar gasto
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
