"use client";

import { useEffect, useMemo, useState } from "react";
import {
  FaArrowDown,
  FaBell,
  FaCalendarAlt,
  FaCalendarCheck,
  FaCar,
  FaCheck,
  FaCheckCircle,
  FaChevronLeft,
  FaChevronRight,
  FaClock,
  FaEdit,
  FaEye,
  FaEyeSlash,
  FaFileInvoiceDollar,
  FaPlus,
  FaSearch,
  FaTrash,
  FaWhatsapp,
} from "react-icons/fa";
import type { Business } from "@/data/business-helpers";
import type {
  EstadoTrabajo,
  Gasto,
  GastoCategoria,
  PresupuestoGuardado,
  Trabajo,
} from "@/lib/taller-sync";
import { autoCapitalizarTexto } from "@/lib/taller-sync";
import {
  SUITE_COUNTRIES,
  SuiteCountryCode,
  cleanSuitePhone,
  formatSuiteMoney,
} from "./sistema-config";

type MedioPagoLimpio = "efectivo" | "transferencia" | "tarjeta";

export interface TallerModuleProps {
  biz: Business;
  country: SuiteCountryCode;
  trabajos: Trabajo[];
  gastos: Gasto[];
  presupuestos: PresupuestoGuardado[];
  onChangeTrabajos: (next: Trabajo[]) => void;
  onChangeGastos: (next: Gasto[]) => void;
  onChangePresupuestos: (next: PresupuestoGuardado[]) => void;
  onShowToast: (msg: string) => void;
  externalOpenReminderTrigger?: number;
  /** Si se pasa, activa notificaciones push reales (con la app cerrada) para este taller */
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

// "Listo para retirar" ya no es un estado: se considera "En taller" (con botón de aviso)
function estadoDe(t: Trabajo): EstadoTrabajo {
  const e = t.estadoTrabajo || "en_taller";
  return e === "listo" ? "en_taller" : e;
}

function formatHoraAviso(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

const CATEGORIAS_GASTO: Record<GastoCategoria, { label: string; icon: string }> = {
  insumos: { label: "Insumos & Químicos", icon: "🧽" },
  polarizado_ppf: { label: "Láminas, PPF & Cerámicos", icon: "🛡️" },
  alquiler: { label: "Alquiler / Local", icon: "🏢" },
  luz: { label: "Luz & Servicios", icon: "⚡" },
  internet: { label: "Internet / Celular", icon: "🌐" },
  proveedor: { label: "Proveedores & Herramientas", icon: "📦" },
  mantenimiento: { label: "Mantenimiento Taller", icon: "🔧" },
  impuestos: { label: "Impuestos / Contador", icon: "🏛️" },
  otro: { label: "Otros Gastos", icon: "🏷️" },
};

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
  const day = now.getDay(); // 0 Dom .. 6 Sab
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday + offsetWeeks * 7);
  return monday;
}

function getPizarraLabel(t: Trabajo): string {
  const baseName = (t.cliente || "").trim()
    ? (t.cliente || "").trim().split(/\s+/)[0]
    : (t.vehiculo || "Auto").trim().split(/\s+/)[0];
  return estadoDe(t) === "agendado" && t.horaTurno ? `${t.horaTurno} · ${baseName}` : baseName;
}

export default function TallerModule({
  biz,
  country,
  trabajos,
  gastos,
  presupuestos,
  onChangeTrabajos,
  onChangeGastos,
  onChangePresupuestos,
  onShowToast,
  externalOpenReminderTrigger,
  pushSlug,
}: TallerModuleProps) {
  const config = SUITE_COUNTRIES[country];
  const [activeTab, setActiveTab] = useState<
    "trabajos" | "presupuestos" | "gastos" | "balance"
  >("trabajos");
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
  const [modalColaRecordatorios, setModalColaRecordatorios] = useState<boolean>(false);

  // Permiso de notificaciones nativas del celular / navegador
  const [notifSupported, setNotifSupported] = useState(false);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>("default");
  const [pushActive, setPushActive] = useState(false);

  // Modales
  const [modalNuevoTrabajo, setModalNuevoTrabajo] = useState(false);
  const [editingTrabajoId, setEditingTrabajoId] = useState<string | null>(null);
  const [modalNuevoGasto, setModalNuevoGasto] = useState(false);
  const [editingGastoId, setEditingGastoId] = useState<string | null>(null);
  const [modalEditarPres, setModalEditarPres] = useState<PresupuestoGuardado | null>(null);
  const [isCreatingPres, setIsCreatingPres] = useState<boolean>(false);
  const [modalAgendarPres, setModalAgendarPres] = useState<PresupuestoGuardado | null>(null);
  const [modalRecordatorioWsp, setModalRecordatorioWsp] = useState<Trabajo | null>(null);

  // Form Editar Presupuesto
  const [pCliente, setPCliente] = useState("");
  const [pTelefono, setPTelefono] = useState("");
  const [pVehiculo, setPVehiculo] = useState("");
  const [pServicios, setPServicios] = useState("");
  const [pMonto, setPMonto] = useState("");

  // Form Nuevo Trabajo / Turno
  const [fVehiculo, setFVehiculo] = useState("");
  const [fCliente, setFCliente] = useState("");
  const [fTelefono, setFTelefono] = useState("");
  const [fServicio, setFServicio] = useState("");
  const [fMonto, setFMonto] = useState("");
  const [fSenia, setFSenia] = useState("");
  const [fFecha, setFFecha] = useState(() => getTomorrowIso());
  const [fHora, setFHora] = useState("09:30");
  const [fEstadoTrabajo, setFEstadoTrabajo] = useState<EstadoTrabajo>("agendado");
  const [fMedioPago, setFMedioPago] = useState<MedioPagoLimpio>("transferencia");
  const [fEstadoPago, setFEstadoPago] = useState<"cobrado" | "pendiente">("pendiente");

  // Form Agendar desde Presupuesto
  const [agFecha, setAgFecha] = useState(() => getTomorrowIso());
  const [agHora, setAgHora] = useState("09:30");
  const [agSenia, setAgSenia] = useState("");

  // Form Nuevo Gasto (Sin Cheques)
  const [gCategoria, setGCategoria] = useState<GastoCategoria>("insumos");
  const [gConcepto, setGConcepto] = useState("");
  const [gMonto, setGMonto] = useState("");
  const [gMedio, setGMedio] = useState<"efectivo" | "transferencia" | "tarjeta">("transferencia");

  const todayIso = useMemo(() => toIsoDate(new Date()), []);
  const tomorrowIso = useMemo(() => getTomorrowIso(), []);

  // Días de la Pizarra Semanal (Lun a Sáb, y Dom solo si hay algo agendado ese domingo)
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

      // Domingo (i === 6) solo se muestra si tiene algún turno cargado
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

  const turnosManianaAvisados = useMemo(
    () =>
      trabajos.filter(
        (t) =>
          t.fecha === tomorrowIso && t.estadoTrabajo === "agendado" && t.recordatorioEnviado
      ),
    [trabajos, tomorrowIso]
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

  // Registrar Service Worker, leer permisos y re-sincronizar la suscripción push
  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    setNotifSupported(true);
    setNotifPermission(Notification.permission);
    if (!("serviceWorker" in navigator)) return;

    navigator.serviceWorker
      .register("/sw-sistema.js")
      .then(async () => {
        if (!pushSlug || Notification.permission !== "granted" || !("PushManager" in window)) return;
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

  // Activar push REAL (llega con la app cerrada y el celu bloqueado)
  const enablePush = async () => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      onShowToast("⚠️ En iPhone primero instalá la app: Compartir → Agregar a pantalla de inicio.");
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
    if (perm !== "granted") {
      onShowToast("⚠️ Permiso denegado. Habilitá las notificaciones en los ajustes del navegador.");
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
          ? "🔔 ¡Listo! Te mandé una alerta de prueba. Desde ahora te avisamos los turnos de mañana."
          : "⚠️ Quedó activado, pero falló la alerta de prueba. Probá de nuevo en un momento."
      );
    } catch (err) {
      console.error(err);
      onShowToast("⚠️ No se pudieron activar las notificaciones en este dispositivo.");
    }
  };

  // Si tocan la notificación nativa del celular, abrir directo el recordatorio de WhatsApp (o la cola si hay 2+)
  useEffect(() => {
    if (!externalOpenReminderTrigger) return;
    setActiveTab("trabajos");
    if (turnosManianaPendientes.length > 1) {
      setModalColaRecordatorios(true);
      return;
    }
    const primero = turnosManianaPendientes[0] || trabajos.find((t) => t.estadoTrabajo === "agendado");
    if (primero) {
      setModalRecordatorioWsp(primero);
    }
  }, [externalOpenReminderTrigger, turnosManianaPendientes, trabajos]);

  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    const handler = (event: MessageEvent) => {
      if (event.data && event.data.type === "OPEN_REMINDER_MODAL") {
        setActiveTab("trabajos");
        if (turnosManianaPendientes.length > 1) {
          setModalColaRecordatorios(true);
          return;
        }
        const target =
          trabajos.find((t) => t.id === event.data.trabajoId) || turnosManianaPendientes[0];
        if (target) {
          setModalRecordatorioWsp(target);
        }
      }
    };
    navigator.serviceWorker.addEventListener("message", handler);
    return () => navigator.serviceWorker.removeEventListener("message", handler);
  }, [trabajos, turnosManianaPendientes]);

  // Disparar notificación real en celular / escritorio
  const sendDeviceNotification = async (trabajo?: Trabajo, isManualTest: boolean = false) => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      onShowToast("⚠️ Tu navegador no soporta notificaciones nativas.");
      return;
    }

    let perm = Notification.permission;
    if (perm !== "granted") {
      perm = await Notification.requestPermission();
      setNotifPermission(perm);
    }

    if (perm !== "granted") {
      onShowToast("⚠️ Habilitá el permiso de notificaciones en el navegador para recibir alertas.");
      return;
    }

    const target: Trabajo =
      trabajo ||
      turnosManianaPendientes[0] || {
        id: "demo-test",
        fecha: tomorrowIso,
        horaTurno: "09:30",
        vehiculo: "Toyota Hilux SRX",
        cliente: "Martín Gómez",
        servicios: ["Tratamiento Cerámico 9H"],
        monto: 220000,
        medioPago: "transferencia",
        estadoPago: "pendiente",
      };

    const title = `⏰ ${config.terminoTurno} mañana ${target.horaTurno || "09:30"} hs — ${biz.nombre}`;
    const body = `${target.cliente || "Cliente"} · ${target.vehiculo} (${
      target.servicios[0] || "Servicio agendado"
    }). Tocá para enviarle el recordatorio por WhatsApp.`;

    try {
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        const activeReg = reg || (await navigator.serviceWorker.ready);
        if (activeReg && typeof activeReg.showNotification === "function") {
          await activeReg.showNotification(title, {
            body,
            icon: "/icon-taller.png",
            badge: "/icon-taller.png",
            tag: isManualTest ? `turno-test-${Date.now()}` : `turno-${target.id}`,
            data: {
              url: `${window.location.pathname}?tab=taller&recordatorio=1`,
              trabajoId: target.id,
            },
          });
          onShowToast("🔔 ¡Notificación enviada a tu dispositivo!");
          return;
        }
      }
    } catch {}

    // Fallback directo Notification API
    const n = new Notification(title, {
      body,
      icon: "/icon-taller.png",
    });
    n.onclick = () => {
      window.focus();
      setActiveTab("trabajos");
      setModalRecordatorioWsp(target as Trabajo);
      n.close();
    };
    onShowToast("🔔 ¡Notificación enviada a tu dispositivo!");
  };

  // Auto-aviso 1 vez por sesión si ya tiene permisos activados y hay turnos mañana
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      !pushSlug &&
      notifPermission === "granted" &&
      turnosManianaPendientes.length > 0
    ) {
      const key = `apex_notif_auto_${tomorrowIso}`;
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, "1");
        sendDeviceNotification(turnosManianaPendientes[0], false);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notifPermission, tomorrowIso]);

  const trabajosMes = useMemo(
    () => trabajos.filter((t) => t.fecha.startsWith(mesFiltro)),
    [trabajos, mesFiltro]
  );

  const gastosMes = useMemo(
    () => gastos.filter((g) => g.fecha.startsWith(mesFiltro)),
    [gastos, mesFiltro]
  );

  const turnosOtrosMeses = useMemo(
    () =>
      trabajos.filter(
        (t) => t.estadoTrabajo === "agendado" && !t.fecha.startsWith(mesFiltro)
      ),
    [trabajos, mesFiltro]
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

    const totalFacturado = trabajosMes.reduce((acc, t) => acc + (t.monto || 0), 0);
    const totalGastos = gastosMes.reduce((acc, g) => acc + (g.monto || 0), 0);
    const gananciaNeta = ingresosReales - totalGastos;
    const margen =
      ingresosReales > 0 ? Math.max(0, Math.round((gananciaNeta / ingresosReales) * 100)) : 0;

    return {
      ingresosReales,
      totalFacturado,
      totalPendiente,
      totalGastos,
      gananciaNeta,
      margen,
      cantCobrados: trabajosMes.filter((t) => t.estadoPago === "cobrado").length,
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

  const presupuestosPendientes = useMemo(
    () => presupuestos.filter((p) => p.estado === "pendiente"),
    [presupuestos]
  );

  const buildMensajeRecordatorio = (t: Trabajo) => {
    const saludo = t.cliente ? `¡Hola ${t.cliente}!` : "¡Hola!";
    const termino = config.terminoTurno.toLowerCase();
    return `${saludo} Te recordamos que mañana ${formatFechaVisual(t.fecha)} a las *${
      t.horaTurno || "09:30"
    } hs* tenemos agendado el ${termino} para tu *${t.vehiculo}* en *${biz.nombre}*.\n\n• *Servicio:* ${t.servicios.join(
      " + "
    )}\n• *Dirección:* ${biz.direccion || biz.ciudad}\n\nPor favor confirmame si venís en horario. ¡Te esperamos!`;
  };

  const buildMensajeListo = (t: Trabajo) => {
    const saludo = t.cliente ? `¡Hola ${t.cliente}!` : "¡Hola!";
    const saldo = Math.max(0, (t.monto || 0) - (t.senia || 0));
    return `${saludo} Te avisamos de *${biz.nombre}* que tu *${
      t.vehiculo
    }* ya quedó terminado y listo para retirar 🚗✨.\n${
      t.estadoPago === "pendiente" && saldo > 0
        ? `\n• *Saldo pendiente al retirar:* ${formatSuiteMoney(saldo, country)}\n`
        : ""
    }\n¡Te esperamos!`;
  };

  const handleAbrirNuevoTrabajo = (fechaPreseleccionada?: string, modoInicial: EstadoTrabajo = "agendado") => {
    setEditingTrabajoId(null);
    setFVehiculo("");
    setFCliente("");
    setFTelefono("");
    setFServicio("");
    setFMonto("");
    setFSenia("");
    setFFecha(
      typeof fechaPreseleccionada === "string" && fechaPreseleccionada
        ? fechaPreseleccionada
        : modoInicial === "en_taller"
        ? todayIso
        : getTomorrowIso()
    );
    setFHora("09:30");
    setFEstadoTrabajo(modoInicial);
    setFMedioPago("transferencia");
    setFEstadoPago("pendiente");
    setModalNuevoTrabajo(true);
  };

  const handleAbrirEditarTrabajo = (t: Trabajo) => {
    setEditingTrabajoId(t.id);
    setFVehiculo(t.vehiculo);
    setFCliente(t.cliente || "");
    setFTelefono(t.telefono || "");
    setFServicio(t.servicios.join(" + "));
    setFMonto(t.monto ? String(t.monto) : "");
    setFSenia(t.senia ? String(t.senia) : "");
    setFFecha(t.fecha || getTomorrowIso());
    setFHora(t.horaTurno || "09:30");
    setFEstadoTrabajo(estadoDe(t));
    setFMedioPago(t.medioPago === "cheque" ? "transferencia" : t.medioPago);
    setFEstadoPago(t.estadoPago);
    setModalNuevoTrabajo(true);
  };

  const handleGuardarTrabajo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fVehiculo.trim()) return;
    const montoNum = parseInt(fMonto.replace(/[^\d]/g, ""), 10) || 0;
    const seniaNum = parseInt(fSenia.replace(/[^\d]/g, ""), 10) || 0;

    if (editingTrabajoId) {
      const actualizados = trabajos.map((t) =>
        t.id === editingTrabajoId
          ? {
              ...t,
              fecha: fFecha || t.fecha,
              horaTurno: fEstadoTrabajo === "agendado" ? fHora || "09:30" : undefined,
              vehiculo: autoCapitalizarTexto(fVehiculo),
              cliente: fCliente.trim() ? autoCapitalizarTexto(fCliente) : undefined,
              telefono: fTelefono.trim() || undefined,
              servicios: [fServicio.trim() || "Tratamiento de Estética Vehicular"],
              monto: montoNum,
              senia: seniaNum > 0 ? seniaNum : undefined,
              medioPago: fMedioPago,
              estadoPago: fEstadoPago,
              estadoTrabajo: fEstadoTrabajo,
            }
          : t
      );
      onChangeTrabajos(actualizados);
      const nuevoMes = (fFecha || "").slice(0, 7);
      if (nuevoMes && nuevoMes !== mesFiltro) setMesFiltro(nuevoMes);
      setModalNuevoTrabajo(false);
      setEditingTrabajoId(null);
      onShowToast("✏️ Datos del vehículo actualizados");
      return;
    }

    const nuevo: Trabajo = {
      id: `trab-${Date.now()}`,
      fecha: fFecha || toIsoDate(new Date()),
      horaTurno: fEstadoTrabajo === "agendado" ? fHora || "09:30" : undefined,
      vehiculo: autoCapitalizarTexto(fVehiculo),
      cliente: fCliente.trim() ? autoCapitalizarTexto(fCliente) : undefined,
      telefono: fTelefono.trim() || undefined,
      servicios: [fServicio.trim() || "Tratamiento de Estética Vehicular"],
      monto: montoNum,
      senia: seniaNum > 0 ? seniaNum : undefined,
      medioPago: fMedioPago,
      estadoPago: fEstadoPago,
      estadoTrabajo: fEstadoTrabajo,
      recordatorioEnviado: false,
    };

    onChangeTrabajos([nuevo, ...trabajos]);
    const nuevoMes = nuevo.fecha.slice(0, 7);
    if (nuevoMes !== mesFiltro) setMesFiltro(nuevoMes);
    setModalNuevoTrabajo(false);
    setFVehiculo("");
    setFCliente("");
    setFTelefono("");
    setFServicio("");
    setFMonto("");
    setFSenia("");
    onShowToast(
      fEstadoTrabajo === "agendado"
        ? `📅 ${config.terminoTurno} agendado para ${nuevo.vehiculo}`
        : `🚗 ${nuevo.vehiculo} registrado en el taller`
    );

    if (nuevo.fecha === tomorrowIso && notifPermission === "granted") {
      sendDeviceNotification(nuevo, true);
    }
  };

  const handleConfirmarAgendarPresupuesto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalAgendarPres) return;
    const seniaNum = parseInt(agSenia.replace(/[^\d]/g, ""), 10) || 0;

    const nuevo: Trabajo = {
      id: `trab-pres-${Date.now()}`,
      fecha: agFecha || tomorrowIso,
      horaTurno: agHora || "09:30",
      vehiculo: modalAgendarPres.vehiculo,
      cliente: modalAgendarPres.cliente,
      telefono: modalAgendarPres.telefono,
      servicios: modalAgendarPres.servicios,
      monto: modalAgendarPres.monto,
      senia: seniaNum > 0 ? seniaNum : undefined,
      medioPago: "transferencia",
      estadoPago: "pendiente",
      estadoTrabajo: "agendado",
      presupuestoId: modalAgendarPres.id,
      recordatorioEnviado: false,
    };

    onChangeTrabajos([nuevo, ...trabajos]);
    const nuevoMes = nuevo.fecha.slice(0, 7);
    if (nuevoMes !== mesFiltro) setMesFiltro(nuevoMes);
    onChangePresupuestos(
      presupuestos.map((p) =>
        p.id === modalAgendarPres.id ? { ...p, estado: "agendado", trabajoId: nuevo.id } : p
      )
    );
    setModalAgendarPres(null);
    setAgSenia("");
    setActiveTab("trabajos");
    onShowToast(`📅 ¡${config.terminoTurno} agendado desde el presupuesto!`);
  };

  const handleAbrirNuevoGasto = () => {
    setEditingGastoId(null);
    setGCategoria("insumos");
    setGConcepto("");
    setGMonto("");
    setGMedio("transferencia");
    setModalNuevoGasto(true);
  };

  const handleAbrirEditarGasto = (g: Gasto) => {
    setEditingGastoId(g.id);
    setGCategoria(g.categoria);
    setGConcepto(g.concepto);
    setGMonto(String(g.monto || ""));
    setGMedio(g.medioPago === "cheque" ? "transferencia" : g.medioPago);
    setModalNuevoGasto(true);
  };

  const handleGuardarGasto = (e: React.FormEvent) => {
    e.preventDefault();
    const montoNum = parseInt(gMonto.replace(/[^\d]/g, ""), 10) || 0;
    if (!gConcepto.trim() || montoNum <= 0) return;

    if (editingGastoId) {
      onChangeGastos(
        gastos.map((g) =>
          g.id === editingGastoId
            ? {
                ...g,
                categoria: gCategoria,
                concepto: gConcepto.trim(),
                monto: montoNum,
                medioPago: gMedio === "tarjeta" ? "transferencia" : gMedio,
              }
            : g
        )
      );
      setModalNuevoGasto(false);
      setEditingGastoId(null);
      onShowToast("✏️ Gasto actualizado");
      return;
    }

    const nuevo: Gasto = {
      id: `gasto-${Date.now()}`,
      fecha: `${mesFiltro}-${String(new Date().getDate()).padStart(2, "0")}`,
      categoria: gCategoria,
      concepto: gConcepto.trim(),
      monto: montoNum,
      medioPago: gMedio === "tarjeta" ? "transferencia" : gMedio,
    };
    onChangeGastos([nuevo, ...gastos]);
    setModalNuevoGasto(false);
    setGConcepto("");
    setGMonto("");
    onShowToast("📦 Gasto registrado en caja");
  };

  const handleAbrirNuevoPresupuesto = () => {
    setIsCreatingPres(true);
    setModalEditarPres({
      id: `pres-${Date.now()}`,
      fechaCreacion: new Date().toISOString(),
      cliente: "",
      telefono: "",
      vehiculo: "",
      servicios: [],
      monto: 0,
      estado: "pendiente",
    });
    setPCliente("");
    setPTelefono("");
    setPVehiculo("");
    setPServicios("");
    setPMonto("");
  };

  const handleAbrirEditarPresupuesto = (p: PresupuestoGuardado) => {
    setIsCreatingPres(false);
    setModalEditarPres(p);
    setPCliente(p.cliente);
    setPTelefono(p.telefono || "");
    setPVehiculo(p.vehiculo);
    setPServicios(p.servicios.join(" · "));
    setPMonto(String(p.monto || ""));
  };

  const handleGuardarEditarPresupuesto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalEditarPres || !pVehiculo.trim()) return;
    const montoNum = parseInt(pMonto.replace(/[^\d]/g, ""), 10) || 0;
    const serviciosArr = pServicios
      .split("·")
      .map((s) => s.trim())
      .filter(Boolean);

    if (isCreatingPres) {
      const nuevo: PresupuestoGuardado = {
        id: modalEditarPres.id,
        fechaCreacion: new Date().toISOString(),
        cliente: pCliente.trim() ? autoCapitalizarTexto(pCliente) : "Cliente",
        telefono: pTelefono.trim(),
        vehiculo: autoCapitalizarTexto(pVehiculo),
        servicios: serviciosArr.length > 0 ? serviciosArr : ["Servicio presupuestado"],
        monto: montoNum,
        estado: "pendiente",
      };
      onChangePresupuestos([nuevo, ...presupuestos]);
      setModalEditarPres(null);
      setIsCreatingPres(false);
      onShowToast(`📋 ${config.terminoCotizacion} anotado`);
      return;
    }

    onChangePresupuestos(
      presupuestos.map((p) =>
        p.id === modalEditarPres.id
          ? {
              ...p,
              cliente: pCliente.trim() ? autoCapitalizarTexto(pCliente) : "Cliente",
              telefono: pTelefono.trim(),
              vehiculo: autoCapitalizarTexto(pVehiculo),
              servicios: serviciosArr.length > 0 ? serviciosArr : p.servicios,
              monto: montoNum,
            }
          : p
      )
    );
    setModalEditarPres(null);
    onShowToast("✏️ Presupuesto actualizado");
  };

  const togglePago = (id: string) => {
    onChangeTrabajos(
      trabajos.map((t) =>
        t.id === id
          ? { ...t, estadoPago: t.estadoPago === "cobrado" ? "pendiente" : "cobrado" }
          : t
      )
    );
  };

  const cambiarEstadoTrabajo = (id: string, estado: EstadoTrabajo) => {
    onChangeTrabajos(
      trabajos.map((t) => (t.id === id ? { ...t, estadoTrabajo: estado } : t))
    );
    onShowToast("✓ Estado del vehículo actualizado");
  };

  const marcarRecordatorioEnviado = (id: string) => {
    onChangeTrabajos(
      trabajos.map((t) =>
        t.id === id
          ? { ...t, recordatorioEnviado: true, recordatorioEnviadoAt: new Date().toISOString() }
          : t
      )
    );
    setModalRecordatorioWsp(null);
    onShowToast("✅ Marcado como avisado. Si fue sin querer, tocá \"Deshacer\" en la tarjeta.");
  };

  const deshacerRecordatorio = (id: string) => {
    onChangeTrabajos(
      trabajos.map((t) =>
        t.id === id ? { ...t, recordatorioEnviado: false, recordatorioEnviadoAt: undefined } : t
      )
    );
    onShowToast("↩️ Recordatorio otra vez pendiente");
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* BARRA SUPERIOR DEL MÓDULO + ALERTAS PUSH AL CELULAR */}
      <div className="bg-[#111726] border border-sky-500/20 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              Módulo 2 · Control de Taller, Agenda & Caja
            </span>
            <span className="text-xs text-slate-400">
              Moneda activa: <strong className="text-slate-200">{config.monedaCodigo}</strong>
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold text-white mt-1">
            Agenda de {config.terminoTurno}s, Recordatorios & Caja Real
          </h2>
          <p className="text-xs text-slate-400">
            Recibí notificaciones en el celular antes de cada {config.terminoTurno.toLowerCase()} y llevá ingresos, gastos y ganancia limpia del mes.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
          {/* Icono discreto de Alertas al Celular */}
          {notifSupported && (
            <button
              type="button"
              onClick={() =>
                pushSlug ? enablePush() : sendDeviceNotification(turnosManianaPendientes[0], true)
              }
              className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-center relative ${
                notifPermission === "granted"
                  ? "bg-slate-900 hover:bg-slate-800 border-sky-500/35 text-sky-400"
                  : "bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300 hover:text-white"
              }`}
              title={
                notifPermission === "granted"
                  ? "Notificaciones activas (tocar para probar alerta)"
                  : "Activar notificaciones de turnos en el celular"
              }
            >
              <FaBell className="size-3.5" />
              {notifPermission === "granted" && (!pushSlug || pushActive) && (
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-emerald-400" />
              )}
            </button>
          )}

          {/* Icono discreto de Privacidad */}
          <button
            type="button"
            onClick={() => setOcultarMontos(!ocultarMontos)}
            className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white transition-all cursor-pointer flex items-center justify-center"
            title={ocultarMontos ? "Mostrar montos" : "Ocultar montos (modo privacidad)"}
          >
            {ocultarMontos ? <FaEyeSlash className="size-3.5 text-amber-300" /> : <FaEye className="size-3.5" />}
          </button>
        </div>
      </div>

      {/* KPIS LIMPIOS (SIN CHEQUES) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-[#111726] border border-sky-500/25 rounded-2xl p-4 shadow-md">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400 uppercase mb-1">
            <span>Ingresos ({formatMesNombre(mesFiltro).split(" ")[0]})</span>
            <span className="px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 text-[10px] font-bold">
              {metricas.cantCobrados}/{trabajosMes.length} autos
            </span>
          </div>
          <p className="text-lg sm:text-2xl font-black text-white font-mono truncate">
            {formatSuiteMoney(metricas.ingresosReales, country, ocultarMontos)}
          </p>
          <span className="text-[11px] text-sky-400/80 block mt-0.5 truncate">
            Facturado total: {formatSuiteMoney(metricas.totalFacturado, country, ocultarMontos)}
          </span>
        </div>

        <div className="bg-[#111726] border border-red-500/20 rounded-2xl p-4 shadow-md">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400 uppercase mb-1">
            <span>Gastos & Insumos</span>
            <span className="w-5 h-5 rounded-md bg-red-500/15 text-red-400 flex items-center justify-center">
              <FaArrowDown className="size-2.5" />
            </span>
          </div>
          <p className="text-lg sm:text-2xl font-black text-red-200 font-mono truncate">
            {formatSuiteMoney(metricas.totalGastos, country, ocultarMontos)}
          </p>
          <span className="text-[11px] text-red-400/80 block mt-0.5">
            {gastosMes.length} gastos en {formatMesNombre(mesFiltro).split(" ")[0].toLowerCase()}
          </span>
        </div>

        <div className="bg-[#111726] border border-emerald-500/30 rounded-2xl p-4 shadow-md">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400 uppercase mb-1">
            <span>Ganancia Limpia</span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
              {metricas.margen}% margen
            </span>
          </div>
          <p className="text-lg sm:text-2xl font-black text-emerald-400 font-mono truncate">
            {formatSuiteMoney(metricas.gananciaNeta, country, ocultarMontos)}
          </p>
          <span className="text-[11px] text-emerald-400/80 block mt-0.5">
            En caja descontando gastos
          </span>
        </div>

        <div className="bg-[#111726] border border-amber-500/25 rounded-2xl p-4 shadow-md">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400 uppercase mb-1">
            <span>Falta Cobrar</span>
            <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold">
              {metricas.cantPendientes} pendiente(s)
            </span>
          </div>
          <p className="text-lg sm:text-2xl font-black text-amber-300 font-mono truncate">
            {formatSuiteMoney(metricas.totalPendiente, country, ocultarMontos)}
          </p>
          <span className="text-[11px] text-amber-300/80 block mt-0.5">
            Saldos al entregar vehículos
          </span>
        </div>
      </section>

      {/* ALERTA INTELIGENTE: TURNOS PARA MAÑANA (SOPORTA 1 O VARIOS EN FILA) */}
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
                  onClick={() => setModalRecordatorioWsp(turnosManianaPendientes[0])}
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

          {/* Si hay 2 o más turnos mañana, mostrar lista directa uno por uno */}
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

      {/* RESUMEN DISCRETO: recordatorios de mañana ya enviados */}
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
                .map((t) => `${t.cliente || t.vehiculo} (${formatHoraAviso(t.recordatorioEnviadoAt) || "ok"})`)
                .join(", ")}
            </span>
          </span>
        </div>
      )}

      {/* ALERTA DE PRESUPUESTOS PENDIENTES DE AGENDAR */}
      {presupuestosPendientes.length > 0 && activeTab === "trabajos" && (
        <div className="bg-gradient-to-r from-emerald-950/70 via-[#0b221c] to-[#111726] border border-emerald-500/30 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-2xl">📥</span>
            <div>
              <h4 className="font-extrabold text-white text-sm">
                {presupuestosPendientes.length} {config.terminoCotizacion.toLowerCase()} pendiente de agendar {config.terminoTurno.toLowerCase()}
              </h4>
              <p className="text-xs text-slate-300">
                {presupuestosPendientes[0].cliente} ·{" "}
                <strong>{presupuestosPendientes[0].vehiculo}</strong> (
                {formatSuiteMoney(presupuestosPendientes[0].monto, country, ocultarMontos)})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setModalAgendarPres(presupuestosPendientes[0])}
            className="px-4 py-2 bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-xs rounded-xl cursor-pointer flex items-center gap-1.5 self-start sm:self-auto shrink-0"
          >
            <FaCalendarCheck className="size-3.5" />
            <span>Agendar {config.terminoTurno}</span>
          </button>
        </div>
      )}

      {/* SOLAPAS INTERNAS + SELECTOR DE MES DISCRETO A LA DERECHA */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 border-b border-white/10 pb-3">
        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("trabajos")}
            className={`px-3 sm:px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 cursor-pointer ${
              activeTab === "trabajos"
                ? "bg-sky-500 text-slate-950 shadow-lg shadow-sky-500/25"
                : "bg-[#111726] text-slate-300 hover:text-white border border-white/5"
            }`}
          >
            <FaCar className="size-3.5 shrink-0" />
            <span className="truncate">
              Autos & {config.terminoTurno}s ({trabajosMes.length})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("presupuestos")}
            className={`px-3 sm:px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 cursor-pointer ${
              activeTab === "presupuestos"
                ? "bg-sky-500 text-slate-950 shadow-lg shadow-sky-500/25"
                : "bg-[#111726] text-slate-300 hover:text-white border border-white/5"
            }`}
          >
            <FaCalendarCheck className="size-3.5 shrink-0" />
            <span className="truncate">{config.terminoCotizacion}es</span>
            {presupuestosPendientes.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-400 text-slate-950 shrink-0">
                {presupuestosPendientes.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("gastos")}
            className={`px-3 sm:px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 cursor-pointer ${
              activeTab === "gastos"
                ? "bg-sky-500 text-slate-950 shadow-lg shadow-sky-500/25"
                : "bg-[#111726] text-slate-300 hover:text-white border border-white/5"
            }`}
          >
            <FaFileInvoiceDollar className="size-3.5 shrink-0" />
            <span className="truncate">Gastos ({gastosMes.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("balance")}
            className={`px-3 sm:px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 cursor-pointer ${
              activeTab === "balance"
                ? "bg-sky-500 text-slate-950 shadow-lg shadow-sky-500/25"
                : "bg-[#111726] text-slate-300 hover:text-white border border-white/5"
            }`}
          >
            <FaCheckCircle className="size-3.5 shrink-0" />
            <span className="truncate">Resumen</span>
          </button>
        </div>

        {/* Selector de mes compacto y discreto */}
        <div className="flex items-center gap-0.5 bg-[#111726] border border-white/10 rounded-xl px-1.5 py-1 text-xs text-slate-300 self-end sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setMesFiltro((m) => shiftMonth(m, -1))}
            className="p-1.5 rounded-lg hover:bg-white/5 text-slate-400 hover:text-white cursor-pointer"
            title="Mes anterior"
          >
            <FaChevronLeft className="size-2.5" />
          </button>
          <div className="flex items-center gap-1.5 px-1">
            <FaCalendarAlt className="size-3 text-slate-400 shrink-0" />
            <input
              type="month"
              value={mesFiltro}
              onChange={(e) => {
                if (e.target.value) setMesFiltro(e.target.value);
              }}
              className="bg-transparent border-none text-xs font-semibold text-slate-200 focus:outline-none cursor-pointer [color-scheme:dark]"
              title="Cambiar mes"
            />
          </div>
          <button
            type="button"
            onClick={() => setMesFiltro((m) => shiftMonth(m, 1))}
            className="p-1.5 rounded-lg hover:bg-white/5 text-slate-400 hover:text-white cursor-pointer"
            title="Mes siguiente"
          >
            <FaChevronRight className="size-2.5" />
          </button>
        </div>
      </div>

      {/* TAB 1: TRABAJOS Y TURNOS */}
      {activeTab === "trabajos" && (
        <div className="space-y-4">
          {/* PIZARRA SEMANAL DEL TALLER (LUN A SÁB) */}
          <div className="bg-[#111726] border border-sky-500/20 rounded-2xl p-3.5 sm:p-4 space-y-3 shadow-md">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <FaCalendarAlt className="size-3.5 text-sky-400 shrink-0" />
                <span className="text-xs sm:text-sm font-extrabold text-white">
                  Pizarra de la Semana
                </span>
                <span className="text-[11px] text-slate-400 hidden sm:inline">
                  · Tocá un día libre para agendar
                </span>
              </div>

              <div className="flex items-center gap-1">
                {weekOffset !== 0 && (
                  <button
                    type="button"
                    onClick={() => setWeekOffset(0)}
                    className="px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-300 border border-sky-500/30 text-[11px] font-bold cursor-pointer mr-1"
                  >
                    Hoy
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
                <span className="text-[11px] font-semibold text-slate-300 px-2">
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

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {pizarraDays.map((day) => (
                <div
                  key={day.iso}
                  className={`rounded-xl p-2.5 border flex flex-col justify-between min-h-[96px] transition-colors ${
                    day.isToday
                      ? "bg-sky-950/35 border-sky-400/50"
                      : day.isTomorrow
                      ? "bg-[#0d1526] border-amber-400/35"
                      : "bg-[#0b101b] border-white/10"
                  }`}
                >
                  {/* Cabecera del día + botón rápido '+' */}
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
                      onClick={() => handleAbrirNuevoTrabajo(day.iso, "agendado")}
                      className="w-5 h-5 rounded-md bg-white/5 hover:bg-sky-500 hover:text-slate-950 text-slate-300 flex items-center justify-center text-xs font-black transition-colors cursor-pointer shrink-0"
                      title={`Agendar ${config.terminoTurno.toLowerCase()} el ${day.diaCorto} ${day.numeroDia}`}
                    >
                      +
                    </button>
                  </div>

                  {/* Lista compacta de turnos/autos del día */}
                  {day.items.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => handleAbrirNuevoTrabajo(day.iso, "agendado")}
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
                            onClick={() => handleAbrirEditarTrabajo(item)}
                            title={`${item.horaTurno ? item.horaTurno + " hs · " : ""}${item.cliente || ""} (${item.vehiculo})`}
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

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 size-3.5" />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar vehículo, cliente o tratamiento..."
                className="w-full pl-9 pr-4 py-2.5 bg-[#111726] border border-slate-800 rounded-xl text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
              />
            </div>

            <button
              type="button"
              onClick={() => handleAbrirNuevoTrabajo()}
              className="px-5 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs sm:text-sm rounded-xl shadow-lg cursor-pointer flex items-center justify-center gap-2"
            >
              <FaPlus className="size-3.5" />
              <span>Agendar {config.terminoTurno} / Cargar Auto</span>
            </button>
          </div>

          {/* Filtros rápidos (sin scroll horizontal oculto en celular) */}
          <div className="flex flex-wrap items-center gap-1.5 pb-1 text-xs font-semibold">
            {(
              [
                { id: "todos", label: `Todos (${trabajosMes.length})` },
                { id: "agendado", label: `📅 ${config.terminoTurno}s` },
                { id: "en_taller", label: "🔧 En Taller" },
                { id: "entregado", label: "✅ Entregados" },
                { id: "pendiente_pago", label: "⏳ Falta Cobrar" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFiltroEstado(f.id)}
                className={`px-3 py-1.5 rounded-xl cursor-pointer shrink-0 ${
                  filtroEstado === f.id
                    ? "bg-sky-500 text-slate-950 font-extrabold"
                    : "bg-[#111726] text-slate-300 border border-white/5 hover:text-white"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {turnosOtrosMeses.length > 0 && (
            <div className="bg-[#101c33] border border-sky-500/35 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5">
                <FaCalendarAlt className="size-4 text-sky-400 shrink-0" />
                <span>
                  Hay <strong>{turnosOtrosMeses.length}</strong>{" "}
                  {config.terminoTurno.toLowerCase()}(s) agendado(s) en{" "}
                  <strong>{formatMesNombre(turnosOtrosMeses[0].fecha.slice(0, 7))}</strong>.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMesFiltro(turnosOtrosMeses[0].fecha.slice(0, 7))}
                className="px-3.5 py-1.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold rounded-xl cursor-pointer self-start sm:self-auto"
              >
                Ir a {formatMesNombre(turnosOtrosMeses[0].fecha.slice(0, 7))} →
              </button>
            </div>
          )}

          <div className="grid gap-3">
            {trabajosFiltrados.length === 0 ? (
              <div className="bg-[#111726] border border-dashed border-slate-700 rounded-2xl p-8 text-center text-xs sm:text-sm text-slate-400">
                No hay vehículos ni {config.terminoTurno.toLowerCase()}s cargados en{" "}
                <strong className="text-white">{formatMesNombre(mesFiltro)}</strong>.
              </div>
            ) : (
            trabajosFiltrados.map((t) => {
              const saldoRestante = Math.max(0, (t.monto || 0) - (t.senia || 0));
              return (
                <div
                  key={t.id}
                  className="bg-[#111726] border border-white/10 rounded-2xl p-4 space-y-3 shadow-md"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap border-b border-white/5 pb-2.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-mono font-bold text-sky-300 px-2.5 py-0.5 rounded-lg bg-sky-950/80 border border-sky-500/30">
                        {t.fecha === tomorrowIso ? "Mañana · " : ""}
                        {formatFechaVisual(t.fecha)}
                      </span>
                      {t.horaTurno && (
                        <span className="text-xs font-mono font-bold text-emerald-300 px-2 py-0.5 rounded-lg bg-emerald-950/80 border border-emerald-500/30 flex items-center gap-1">
                          <FaClock className="size-2.5" />
                          <span>{t.horaTurno} hs</span>
                        </span>
                      )}
                      {t.senia && t.senia > 0 && (
                        <span className="text-[11px] font-mono font-bold text-cyan-300 px-2 py-0.5 rounded-lg bg-cyan-950/80 border border-cyan-500/30">
                          {config.terminoSenia}: {formatSuiteMoney(t.senia, country, ocultarMontos)}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => togglePago(t.id)}
                        className={`px-2.5 py-0.5 rounded-lg text-[11px] font-extrabold uppercase cursor-pointer ${
                          t.estadoPago === "cobrado"
                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                            : "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                        }`}
                      >
                        {t.estadoPago === "cobrado" ? "✓ Cobrado" : "⏳ Pendiente"}
                      </button>
                    </div>

                    <select
                      value={estadoDe(t)}
                      onChange={(e) =>
                        cambiarEstadoTrabajo(t.id, e.target.value as EstadoTrabajo)
                      }
                      className="text-xs font-bold px-3 py-1.5 rounded-xl bg-[#0b101b] text-white border border-slate-700 cursor-pointer focus:outline-none"
                    >
                      <option value="agendado">📅 {config.terminoTurno} Agendado</option>
                      <option value="en_taller">🔧 En Taller</option>
                      <option value="entregado">✅ Entregado</option>
                    </select>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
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
                    </div>

                    <div className="text-left sm:text-right shrink-0">
                      <div className="text-lg font-black text-sky-400 font-mono">
                        {formatSuiteMoney(t.monto, country, ocultarMontos)}
                      </div>
                      <div className="text-[11px] text-slate-400 capitalize">
                        Pago: {t.medioPago === "cheque" ? "transferencia" : t.medioPago}
                        {t.estadoPago === "pendiente" && t.senia
                          ? ` · Resta ${formatSuiteMoney(saldoRestante, country, ocultarMontos)}`
                          : ""}
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-white/5 flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 flex-wrap">
                      {t.estadoTrabajo === "agendado" && !t.recordatorioEnviado && (
                        <button
                          type="button"
                          onClick={() => setModalRecordatorioWsp(t)}
                          className="px-3 py-1.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 border border-amber-400/30 text-xs font-bold cursor-pointer flex items-center gap-1.5"
                        >
                          <FaWhatsapp className="size-3.5" />
                          <span>Recordatorio de {config.terminoTurno}</span>
                        </button>
                      )}

                      {t.estadoTrabajo === "agendado" && t.recordatorioEnviado && (
                        <>
                          <span className="px-3 py-1.5 rounded-xl bg-sky-500/15 text-sky-300 border border-sky-400/30 text-xs font-bold flex items-center gap-1.5">
                            <FaCheck className="size-3" />
                            <span>
                              Avisado{t.recordatorioEnviadoAt ? ` ${formatHoraAviso(t.recordatorioEnviadoAt)}` : ""}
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
                        onClick={() => handleAbrirEditarTrabajo(t)}
                        className="text-slate-400 hover:text-sky-300 p-1.5 cursor-pointer"
                        title="Editar vehículo / turno"
                      >
                        <FaEdit className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm(`¿Seguro que querés eliminar "${t.vehiculo}"?`)) {
                            onChangeTrabajos(trabajos.filter((item) => item.id !== t.id));
                            onShowToast("🗑️ Registro eliminado");
                          }
                        }}
                        className="text-slate-500 hover:text-red-400 p-1.5 cursor-pointer"
                        title="Eliminar registro"
                      >
                        <FaTrash className="size-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PRESUPUESTOS */}
      {activeTab === "presupuestos" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleAbrirNuevoPresupuesto}
              className="px-4 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs rounded-xl shadow-md cursor-pointer flex items-center gap-2"
            >
              <FaPlus className="size-3" />
              <span>Anotar {config.terminoCotizacion}</span>
            </button>
          </div>

          {presupuestos.length === 0 ? (
            <div className="bg-[#111726] border border-dashed border-slate-700 rounded-2xl p-8 text-center text-xs sm:text-sm text-slate-400">
              Todavía no hay {config.terminoCotizacion.toLowerCase()}es anotados. Tocá{" "}
              <strong className="text-white">&ldquo;+ Anotar {config.terminoCotizacion}&rdquo;</strong> para registrar uno y agendarlo cuando el cliente confirme.
            </div>
          ) : (
            presupuestos.map((p) => (
              <div
                key={p.id}
                className="bg-[#111726] border border-white/10 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-white text-sm sm:text-base">
                      {p.vehiculo}
                    </span>
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        p.estado === "agendado"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-amber-500/20 text-amber-300"
                      }`}
                    >
                      {p.estado === "agendado" ? "✓ Agendado" : "Pendiente"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Cliente: <strong className="text-slate-200">{p.cliente}</strong> · Total:{" "}
                    <strong className="text-sky-300 font-mono">
                      {formatSuiteMoney(p.monto, country, ocultarMontos)}
                    </strong>
                  </p>
                  <p className="text-xs text-slate-400 mt-1">{p.servicios.join(" · ")}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
                  {p.estado === "pendiente" && (
                    <button
                      type="button"
                      onClick={() => setModalAgendarPres(p)}
                      className="px-4 py-2 bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-xs rounded-xl cursor-pointer"
                    >
                      📅 Agendar {config.terminoTurno}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleAbrirEditarPresupuesto(p)}
                    className="p-2 text-slate-400 hover:text-sky-300 cursor-pointer"
                    title="Editar presupuesto"
                  >
                    <FaEdit className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`¿Seguro que querés eliminar el presupuesto de "${p.vehiculo}"?`)) {
                        onChangePresupuestos(presupuestos.filter((item) => item.id !== p.id));
                        onShowToast("🗑️ Presupuesto eliminado");
                      }
                    }}
                    className="p-2 text-slate-500 hover:text-red-400 cursor-pointer"
                    title="Eliminar presupuesto"
                  >
                    <FaTrash className="size-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: GASTOS (SIN CHEQUES) */}
      {activeTab === "gastos" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleAbrirNuevoGasto}
              className="px-4 py-2.5 bg-red-500/90 hover:bg-red-400 text-white font-bold text-xs rounded-xl cursor-pointer flex items-center gap-2"
            >
              <FaPlus className="size-3" />
              <span>Registrar Gasto / Insumo</span>
            </button>
          </div>

          <div className="grid gap-2.5">
            {gastosMes.length === 0 ? (
              <div className="bg-[#111726] border border-dashed border-slate-700 rounded-2xl p-8 text-center text-xs sm:text-sm text-slate-400">
                No hay gastos registrados en{" "}
                <strong className="text-white">{formatMesNombre(mesFiltro)}</strong>.
              </div>
            ) : (
            gastosMes.map((g) => {
              const cat = CATEGORIAS_GASTO[g.categoria] || CATEGORIAS_GASTO.otro;
              return (
                <div
                  key={g.id}
                  className="bg-[#111726] border border-white/10 rounded-2xl p-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{cat.icon}</span>
                    <div>
                      <div className="font-bold text-white text-sm">{g.concepto}</div>
                      <div className="text-xs text-slate-400">
                        {cat.label} · {formatFechaVisual(g.fecha)} · Pago:{" "}
                        <span className="capitalize">
                          {g.medioPago === "cheque" ? "transferencia" : g.medioPago}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-black text-red-300 text-sm sm:text-base">
                      -{formatSuiteMoney(g.monto, country, ocultarMontos)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleAbrirEditarGasto(g)}
                      className="text-slate-400 hover:text-sky-300 p-1 cursor-pointer"
                      title="Editar gasto"
                    >
                      <FaEdit className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(`¿Seguro que querés eliminar el gasto "${g.concepto}"?`)) {
                          onChangeGastos(gastos.filter((item) => item.id !== g.id));
                          onShowToast("🗑️ Gasto eliminado");
                        }
                      }}
                      className="text-slate-500 hover:text-red-400 p-1 cursor-pointer"
                      title="Eliminar gasto"
                    >
                      <FaTrash className="size-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
            )}
          </div>
        </div>
      )}

      {/* TAB 4: RESUMEN DE CAJA LIMPIO */}
      {activeTab === "balance" && (
        <div className="bg-[#111726] border border-white/10 rounded-3xl p-6 space-y-5">
          <h3 className="text-base font-extrabold text-white">
            Balance Neto de {formatMesNombre(mesFiltro)} ({config.monedaCodigo})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-[#0b101b] border border-slate-800 rounded-2xl p-4">
              <span className="text-xs text-slate-400 block">Total Ingresado (Cobrado + {config.terminoSenia}s)</span>
              <span className="text-xl font-black text-sky-400 font-mono block mt-1">
                {formatSuiteMoney(metricas.ingresosReales, country, ocultarMontos)}
              </span>
            </div>
            <div className="bg-[#0b101b] border border-slate-800 rounded-2xl p-4">
              <span className="text-xs text-slate-400 block">Total Gastos Operativos</span>
              <span className="text-xl font-black text-red-300 font-mono block mt-1">
                -{formatSuiteMoney(metricas.totalGastos, country, ocultarMontos)}
              </span>
            </div>
            <div className="bg-emerald-950/30 border border-emerald-500/30 rounded-2xl p-4">
              <span className="text-xs text-emerald-300 font-bold block">Ganancia Real en Mano</span>
              <span className="text-2xl font-black text-emerald-400 font-mono block mt-1">
                {formatSuiteMoney(metricas.gananciaNeta, country, ocultarMontos)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* MODAL NUEVO TURNO / TRABAJO (SIN CHEQUES) */}
      {modalNuevoTrabajo && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleGuardarTrabajo}
            className="bg-[#111726] border border-sky-500/30 rounded-3xl p-5 sm:p-6 w-full max-w-lg space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-extrabold text-white text-base">
                {editingTrabajoId
                  ? `Editar ${config.terminoVehiculo} / ${config.terminoTurno}`
                  : `Agendar ${config.terminoTurno} o Cargar Vehículo`}
              </h3>
              <button
                type="button"
                onClick={() => setModalNuevoTrabajo(false)}
                className="text-slate-400 hover:text-white text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Selector rápido arriba al crear (Turno vs Ya ingresó hoy) */}
            {!editingTrabajoId && (
              <div className="grid grid-cols-2 gap-2 bg-[#0b101b] p-1.5 rounded-2xl border border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setFEstadoTrabajo("agendado");
                    if (fFecha === todayIso) setFFecha(getTomorrowIso());
                  }}
                  className={`py-2 px-3 rounded-xl text-xs font-extrabold cursor-pointer transition-all ${
                    fEstadoTrabajo === "agendado"
                      ? "bg-sky-500 text-slate-950 shadow-sm"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  📅 Agendar {config.terminoTurno}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFEstadoTrabajo("en_taller");
                    setFFecha(todayIso);
                  }}
                  className={`py-2 px-3 rounded-xl text-xs font-extrabold cursor-pointer transition-all ${
                    fEstadoTrabajo === "en_taller"
                      ? "bg-indigo-400 text-slate-950 shadow-sm"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  🔧 Entró hoy al Taller
                </button>
              </div>
            )}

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
                  placeholder="Ej: VW Amarok V6"
                  className="w-full bg-[#0b101b] border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-sky-400"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1">Cliente</label>
                <input
                  type="text"
                  value={fCliente}
                  onChange={(e) => setFCliente(e.target.value)}
                  placeholder="Ej: Juan Pérez"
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

              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-300 mb-1">Servicio / Tratamiento</label>
                <input
                  type="text"
                  value={fServicio}
                  onChange={(e) => setFServicio(e.target.value)}
                  placeholder="Ej: Tratamiento Cerámico 9H + Interior"
                  className="w-full bg-[#0b101b] border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-sky-400"
                />
              </div>

              {editingTrabajoId && (
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Estado</label>
                  <select
                    value={fEstadoTrabajo}
                    onChange={(e) => setFEstadoTrabajo(e.target.value as EstadoTrabajo)}
                    className="w-full bg-[#0b101b] border border-slate-700 rounded-xl px-3 py-2.5 text-white"
                  >
                    <option value="agendado">📅 {config.terminoTurno} Agendado</option>
                    <option value="en_taller">🔧 En Taller</option>
                    <option value="entregado">✅ Entregado</option>
                  </select>
                </div>
              )}

              <div
                className={
                  fEstadoTrabajo === "agendado"
                    ? `grid grid-cols-2 gap-2 ${editingTrabajoId ? "" : "sm:col-span-2"}`
                    : editingTrabajoId
                    ? ""
                    : "sm:col-span-2"
                }
              >
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Fecha</label>
                  <input
                    type="date"
                    value={fFecha}
                    onChange={(e) => setFFecha(e.target.value)}
                    className="w-full bg-[#0b101b] border border-slate-700 rounded-xl px-2.5 py-2.5 text-white [color-scheme:dark]"
                  />
                </div>
                {fEstadoTrabajo === "agendado" && (
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Hora</label>
                    <input
                      type="time"
                      value={fHora}
                      onChange={(e) => setFHora(e.target.value)}
                      className="w-full bg-[#0b101b] border border-slate-700 rounded-xl px-2.5 py-2.5 text-white [color-scheme:dark]"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1">
                  Importe Total ({config.monedaSimbolo})
                </label>
                <input
                  type="text"
                  value={fMonto}
                  onChange={(e) => setFMonto(e.target.value)}
                  placeholder="0"
                  className="w-full bg-[#0b101b] border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1">
                  {config.terminoSenia} entregada (opcional)
                </label>
                <input
                  type="text"
                  value={fSenia}
                  onChange={(e) => setFSenia(e.target.value)}
                  placeholder="0"
                  className="w-full bg-[#0b101b] border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono"
                />
              </div>

              {/* Medio de pago y cobro solo cuando ya está en taller o editando */}
              {(editingTrabajoId || fEstadoTrabajo !== "agendado") && (
                <>
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Medio de Pago</label>
                    <select
                      value={fMedioPago}
                      onChange={(e) => setFMedioPago(e.target.value as MedioPagoLimpio)}
                      className="w-full bg-[#0b101b] border border-slate-700 rounded-xl px-3 py-2.5 text-white"
                    >
                      <option value="transferencia">Transferencia</option>
                      <option value="efectivo">Efectivo</option>
                      <option value="tarjeta">Tarjeta</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Cobro</label>
                    <select
                      value={fEstadoPago}
                      onChange={(e) => setFEstadoPago(e.target.value as "cobrado" | "pendiente")}
                      className="w-full bg-[#0b101b] border border-slate-700 rounded-xl px-3 py-2.5 text-white"
                    >
                      <option value="pendiente">⏳ Pendiente de cobro</option>
                      <option value="cobrado">✓ Ya cobrado total</option>
                    </select>
                  </div>
                </>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalNuevoTrabajo(false)}
                className="px-4 py-2 text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs rounded-xl cursor-pointer"
              >
                ✓ Guardar en Agenda
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL AGENDAR DESDE PRESUPUESTO */}
      {modalAgendarPres && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmarAgendarPresupuesto}
            className="bg-[#111726] border border-emerald-500/30 rounded-3xl p-5 sm:p-6 w-full max-w-md space-y-4 shadow-2xl"
          >
            <h3 className="font-extrabold text-white text-base">
              📅 Agendar {config.terminoTurno}: {modalAgendarPres.vehiculo}
            </h3>
            <p className="text-xs text-slate-300">
              Cliente: <strong>{modalAgendarPres.cliente}</strong> · Total:{" "}
              <strong>{formatSuiteMoney(modalAgendarPres.monto, country)}</strong>
            </p>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-300 mb-1">Fecha de Ingreso</label>
                <input
                  type="date"
                  value={agFecha}
                  onChange={(e) => setAgFecha(e.target.value)}
                  className="w-full bg-[#0b101b] border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">Horario</label>
                <input
                  type="time"
                  value={agHora}
                  onChange={(e) => setAgHora(e.target.value)}
                  className="w-full bg-[#0b101b] border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div className="col-span-2">
                <label className="block font-bold text-slate-300 mb-1">
                  {config.terminoSenia} recibida (opcional)
                </label>
                <input
                  type="text"
                  value={agSenia}
                  onChange={(e) => setAgSenia(e.target.value)}
                  placeholder="0"
                  className="w-full bg-[#0b101b] border border-slate-700 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalAgendarPres(null)}
                className="px-4 py-2 text-xs text-slate-400 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-xs rounded-xl cursor-pointer"
              >
                ✓ Confirmar {config.terminoTurno}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL NUEVO GASTO (SIN CHEQUE) */}
      {modalNuevoGasto && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleGuardarGasto}
            className="bg-[#111726] border border-red-500/30 rounded-3xl p-5 sm:p-6 w-full max-w-md space-y-4 shadow-2xl"
          >
            <h3 className="font-extrabold text-white text-base">
              {editingGastoId ? "Editar Gasto" : "Registrar Gasto o Insumo"}
            </h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-300 mb-1">Categoría</label>
                <select
                  value={gCategoria}
                  onChange={(e) => setGCategoria(e.target.value as GastoCategoria)}
                  className="w-full bg-[#0b101b] border border-slate-700 rounded-xl px-3 py-2.5 text-white"
                >
                  {Object.entries(CATEGORIAS_GASTO).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.icon} {v.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">Concepto *</label>
                <input
                  type="text"
                  required
                  value={gConcepto}
                  onChange={(e) => setGConcepto(e.target.value)}
                  placeholder="Ej: Compra de sellador cerámico y microfibras"
                  className="w-full bg-[#0b101b] border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    Importe ({config.monedaSimbolo}) *
                  </label>
                  <input
                    type="text"
                    required
                    value={gMonto}
                    onChange={(e) => setGMonto(e.target.value)}
                    placeholder="0"
                    className="w-full bg-[#0b101b] border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Medio de Pago</label>
                  <select
                    value={gMedio}
                    onChange={(e) =>
                      setGMedio(e.target.value as "efectivo" | "transferencia" | "tarjeta")
                    }
                    className="w-full bg-[#0b101b] border border-slate-700 rounded-xl px-3 py-2.5 text-white"
                  >
                    <option value="transferencia">Transferencia</option>
                    <option value="efectivo">Efectivo</option>
                    <option value="tarjeta">Tarjeta</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalNuevoGasto(false)}
                className="px-4 py-2 text-xs text-slate-400 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 bg-red-500 hover:bg-red-400 text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                ✓ Guardar Gasto
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL EDITAR PRESUPUESTO */}
      {modalEditarPres && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleGuardarEditarPresupuesto}
            className="bg-[#111726] border border-sky-500/30 rounded-3xl p-5 sm:p-6 w-full max-w-md space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-extrabold text-white text-base">
                {isCreatingPres
                  ? `Anotar ${config.terminoCotizacion}`
                  : `Editar ${config.terminoCotizacion}`}
              </h3>
              <button
                type="button"
                onClick={() => setModalEditarPres(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-300 mb-1">
                  {config.terminoVehiculo} *
                </label>
                <input
                  type="text"
                  required
                  value={pVehiculo}
                  onChange={(e) => setPVehiculo(e.target.value)}
                  className="w-full bg-[#0b101b] border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Cliente</label>
                  <input
                    type="text"
                    value={pCliente}
                    onChange={(e) => setPCliente(e.target.value)}
                    className="w-full bg-[#0b101b] border border-slate-700 rounded-xl px-3 py-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">WhatsApp</label>
                  <input
                    type="tel"
                    value={pTelefono}
                    onChange={(e) => setPTelefono(e.target.value)}
                    className="w-full bg-[#0b101b] border border-slate-700 rounded-xl px-3 py-2.5 text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">Servicios (separados por ·)</label>
                <input
                  type="text"
                  value={pServicios}
                  onChange={(e) => setPServicios(e.target.value)}
                  className="w-full bg-[#0b101b] border border-slate-700 rounded-xl px-3.5 py-2.5 text-white"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">
                  Total ({config.monedaSimbolo})
                </label>
                <input
                  type="text"
                  value={pMonto}
                  onChange={(e) => setPMonto(e.target.value)}
                  className="w-full bg-[#0b101b] border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-mono"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalEditarPres(null)}
                className="px-4 py-2 text-xs text-slate-400 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs rounded-xl cursor-pointer"
              >
                ✓ Guardar Cambios
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL COLA DE RECORDATORIOS MÚLTIPLES (CUANDO HAY 2+ TURNOS MAÑANA) */}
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

            <p className="text-xs text-slate-300">
              Tocá cada botón para abrir WhatsApp con su mensaje personalizado. A medida que los envíes quedan marcados como avisados:
            </p>

            <div className="space-y-2.5 max-h-[60vh] overflow-y-auto">
              {trabajos
                .filter((t) => t.fecha === tomorrowIso && t.estadoTrabajo === "agendado")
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

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setModalColaRecordatorios(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white cursor-pointer"
              >
                Listo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL RECORDATORIO DE WHATSAPP EN 1 CLIC */}
      {modalRecordatorioWsp && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#111726] border border-amber-400/40 rounded-3xl p-5 sm:p-6 w-full max-w-md space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-white text-base">
                🔔 Recordatorio de {config.terminoTurno}
              </h3>
              <button
                type="button"
                onClick={() => setModalRecordatorioWsp(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="bg-[#005c4b] text-white rounded-2xl p-3.5 text-xs leading-relaxed whitespace-pre-wrap">
              {buildMensajeRecordatorio(modalRecordatorioWsp)}
            </div>

            <div className="flex flex-col gap-2">
              <a
                href={`https://wa.me/${cleanSuitePhone(
                  modalRecordatorioWsp.telefono || "",
                  country
                )}?text=${encodeURIComponent(
                  buildMensajeRecordatorio(modalRecordatorioWsp)
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => marcarRecordatorioEnviado(modalRecordatorioWsp.id)}
                className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-2"
              >
                <FaWhatsapp className="size-4" />
                <span>Abrir WhatsApp y Enviar Recordatorio</span>
              </a>

              <button
                type="button"
                onClick={() => marcarRecordatorioEnviado(modalRecordatorioWsp.id)}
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
