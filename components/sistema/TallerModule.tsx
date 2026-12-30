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
import type { Business, ServiceItem } from "@/data/business-helpers";
import type {
  EstadoTrabajo,
  Gasto,
  GastoCategoria,
  PresupuestoGuardado,
  Trabajo,
} from "@/lib/taller-sync";
import {
  autoCapitalizarTexto,
  derivarClientesSugeridos,
  filtrarClientesSugeridos,
} from "@/lib/taller-sync";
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
  serviciosCatalogo?: ServiceItem[];
  onChangeServiciosCatalogo?: (next: ServiceItem[]) => void;
  onChangeTrabajos: (next: Trabajo[]) => void;
  onChangeGastos: (next: Gasto[]) => void;
  onChangePresupuestos: (next: PresupuestoGuardado[]) => void;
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

function formatHoraAviso(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

const CATEGORIAS_GASTO: Record<GastoCategoria, string> = {
  insumos: "Insumos y químicos",
  polarizado_ppf: "Láminas, PPF y cerámicos",
  alquiler: "Alquiler / Local",
  luz: "Luz y servicios",
  internet: "Internet / Celular",
  proveedor: "Proveedores y herramientas",
  mantenimiento: "Mantenimiento taller",
  impuestos: "Impuestos / Contador",
  otro: "Otros gastos",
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

export default function TallerModule({
  biz,
  country,
  trabajos,
  gastos,
  presupuestos,
  serviciosCatalogo,
  onChangeServiciosCatalogo,
  onChangeTrabajos,
  onChangeGastos,
  onChangePresupuestos,
  onShowToast,
  externalOpenReminderTrigger,
  pushSlug,
}: TallerModuleProps) {
  const config = SUITE_COUNTRIES[country];
  const [activeTab, setActiveTab] = useState<"trabajos" | "presupuestos" | "gastos">("trabajos");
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

  const [notifSupported, setNotifSupported] = useState(false);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>("default");
  const [pushActive, setPushActive] = useState(false);

  // Modales
  const [modalNuevoTrabajo, setModalNuevoTrabajo] = useState(false);
  const [editingTrabajoId, setEditingTrabajoId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [modalNuevoGasto, setModalNuevoGasto] = useState(false);
  const [editingGastoId, setEditingGastoId] = useState<string | null>(null);
  const [modalEditarPres, setModalEditarPres] = useState<PresupuestoGuardado | null>(null);
  const [isCreatingPres, setIsCreatingPres] = useState<boolean>(false);
  const [modalAgendarPres, setModalAgendarPres] = useState<PresupuestoGuardado | null>(null);
  const [modalRecordatorioWsp, setModalRecordatorioWsp] = useState<Trabajo | null>(null);

  // Form Presupuesto
  const [pCliente, setPCliente] = useState("");
  const [pTelefono, setPTelefono] = useState("");
  const [pVehiculo, setPVehiculo] = useState("");
  const [pServicios, setPServicios] = useState("");
  const [pMonto, setPMonto] = useState("");

  // Form Trabajo / Turno
  const [fVehiculo, setFVehiculo] = useState("");
  const [fCliente, setFCliente] = useState("");
  const [fTelefono, setFTelefono] = useState("");
  const [showFClienteSug, setShowFClienteSug] = useState(false);
  const [showPClienteSug, setShowPClienteSug] = useState(false);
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

  // Form Gasto
  const [gCategoria, setGCategoria] = useState<GastoCategoria>("insumos");
  const [gConcepto, setGConcepto] = useState("");
  const [gMonto, setGMonto] = useState("");
  const [gMedio, setGMedio] = useState<"efectivo" | "transferencia" | "tarjeta">("transferencia");

  // Edición de catálogo propio de tratamientos y precios
  const [editingCatalog, setEditingCatalog] = useState(false);
  const [newCatNombre, setNewCatNombre] = useState("");
  const [newCatPrecio, setNewCatPrecio] = useState("");

  const quickServices = useMemo(
    () =>
      serviciosCatalogo && serviciosCatalogo.length > 0
        ? serviciosCatalogo
        : biz.servicios && biz.servicios.length > 0
        ? biz.servicios
        : config.serviciosDemo,
    [serviciosCatalogo, biz.servicios, config.serviciosDemo]
  );

  const handleCatalogPriceChange = (idx: number, rawVal: string) => {
    if (!onChangeServiciosCatalogo) return;
    const cleanNum = rawVal.replace(/[^\d]/g, "");
    const next = quickServices.map((s, i) =>
      i === idx ? { ...s, precio: cleanNum || "0" } : s
    );
    onChangeServiciosCatalogo(next);
  };

  const handleCatalogDelete = (idx: number) => {
    if (!onChangeServiciosCatalogo || quickServices.length <= 1) return;
    const next = quickServices.filter((_, i) => i !== idx);
    onChangeServiciosCatalogo(next);
  };

  const handleCatalogAdd = () => {
    if (!onChangeServiciosCatalogo) return;
    const cleanNombre = newCatNombre.trim();
    if (!cleanNombre) return;
    const cleanPrecio = newCatPrecio.replace(/[^\d]/g, "") || "0";
    onChangeServiciosCatalogo([
      ...quickServices,
      {
        nombre: cleanNombre,
        precio: cleanPrecio,
        descripcion: "Tratamiento personalizado según estado y requerimiento de la unidad.",
        proteccion: "",
      },
    ]);
    setNewCatNombre("");
    setNewCatPrecio("");
    onShowToast("Tratamiento agregado a tu lista");
  };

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
      const nextParts = currentParts.filter((p) => p.toLowerCase() !== label.toLowerCase());
      setFServicio(nextParts.join(" + "));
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
      onShowToast("Permiso denegado. Habilitá las notificaciones en ajustes del navegador.");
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
          ? "Alertas activadas. Te enviamos una notificación de prueba."
          : "Alertas activadas en este dispositivo."
      );
    } catch {
      onShowToast("No se pudieron activar las notificaciones en este dispositivo.");
    }
  };

  useEffect(() => {
    if (!externalOpenReminderTrigger) return;
    setActiveTab("trabajos");
    if (turnosManianaPendientes.length > 1) {
      setModalColaRecordatorios(true);
      return;
    }
    const primero =
      turnosManianaPendientes[0] || trabajos.find((t) => t.estadoTrabajo === "agendado");
    if (primero) setModalRecordatorioWsp(primero);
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
        if (target) setModalRecordatorioWsp(target);
      }
    };
    navigator.serviceWorker.addEventListener("message", handler);
    return () => navigator.serviceWorker.removeEventListener("message", handler);
  }, [trabajos, turnosManianaPendientes]);

  const sendDeviceNotification = async (trabajo?: Trabajo, isManualTest: boolean = false) => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      onShowToast("Tu navegador no soporta notificaciones nativas.");
      return;
    }
    let perm = Notification.permission;
    if (perm !== "granted") {
      perm = await Notification.requestPermission();
      setNotifPermission(perm);
    }
    if (perm !== "granted") {
      onShowToast("Habilitá el permiso de notificaciones en el navegador.");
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

    const title = `${config.terminoTurno} mañana ${target.horaTurno || "09:30"} hs — ${biz.nombre}`;
    const body = `${target.cliente || "Cliente"} · ${target.vehiculo}. Tocá para enviar recordatorio.`;
    const isFechi =
      (pushSlug || biz.slug || "").toLowerCase().includes("fechi") ||
      (biz.nombre || "").toLowerCase().includes("fechi");
    const notifIcon = isFechi ? "/icon-fechi-192.png" : "/icon-apex-192.png";

    try {
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        const activeReg = reg || (await navigator.serviceWorker.ready);
        if (activeReg && typeof activeReg.showNotification === "function") {
          await activeReg.showNotification(title, {
            body,
            icon: notifIcon,
            badge: notifIcon,
            tag: isManualTest ? `turno-test-${Date.now()}` : `turno-${target.id}`,
            data: {
              url: `${window.location.pathname}?tab=taller&recordatorio=1`,
              trabajoId: target.id,
            },
          });
          onShowToast("Notificación enviada a tu dispositivo");
          return;
        }
      }
    } catch {}

    const n = new Notification(title, { body, icon: notifIcon });
    n.onclick = () => {
      window.focus();
      setActiveTab("trabajos");
      setModalRecordatorioWsp(target);
      n.close();
    };
    onShowToast("Notificación enviada a tu dispositivo");
  };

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
    const saludo = t.cliente ? `Hola ${t.cliente},` : "Hola,";
    const termino = config.terminoTurno.toLowerCase();
    const fraseAgendado =
      termino === "cita"
        ? `tenemos agendada la cita`
        : `tenemos agendado el ${termino}`;
    const cierre =
      country === "AR"
        ? `Por favor confirmame si venís en horario. Te esperamos!`
        : `Por favor confírmanos tu asistencia en horario. ¡Te esperamos!`;
    return `${saludo} te recordamos que mañana ${formatFechaVisual(t.fecha)} a las *${
      t.horaTurno || "09:30"
    } hs* ${fraseAgendado} para tu *${t.vehiculo}* en *${biz.nombre}*.\n\n• *Servicio:* ${t.servicios.join(
      " + "
    )}\n• *Dirección:* ${biz.direccion || biz.ciudad}\n\n${cierre}`;
  };

  const buildMensajeListo = (t: Trabajo) => {
    const saludo = t.cliente ? `Hola ${t.cliente},` : "Hola,";
    const saldo = Math.max(0, (t.monto || 0) - (t.senia || 0));
    return `${saludo} te avisamos de *${biz.nombre}* que tu *${
      t.vehiculo
    }* ya quedó terminado y listo para retirar.\n${
      t.estadoPago === "pendiente" && saldo > 0
        ? `\n• *Saldo pendiente al retirar:* ${formatSuiteMoney(saldo, country)}\n`
        : ""
    }\nTe esperamos!`;
  };

  const clientesSugeridos = useMemo(
    () => derivarClientesSugeridos(trabajos, presupuestos),
    [trabajos, presupuestos]
  );

  const fClienteMatches = useMemo(
    () => (showFClienteSug ? filtrarClientesSugeridos(clientesSugeridos, fCliente) : []),
    [showFClienteSug, clientesSugeridos, fCliente]
  );

  const pClienteMatches = useMemo(
    () => (showPClienteSug ? filtrarClientesSugeridos(clientesSugeridos, pCliente) : []),
    [showPClienteSug, clientesSugeridos, pCliente]
  );

  const handleAbrirNuevoTrabajo = (
    fechaPreseleccionada?: string,
    modoInicial: EstadoTrabajo = "agendado"
  ) => {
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
      onShowToast("Datos del vehículo actualizados");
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
    onShowToast(
      fEstadoTrabajo === "agendado"
        ? `${config.terminoTurno} agendado para ${nuevo.vehiculo}`
        : `${nuevo.vehiculo} registrado en el taller`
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
    onShowToast(
      `${config.terminoTurno} ${
        config.terminoTurno === "Cita" ? "agendada" : "agendado"
      } desde ${config.terminoCotizacion === "Cotización" ? "la cotización" : "el presupuesto"}`
    );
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
      onShowToast("Gasto actualizado");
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
    onShowToast("Gasto registrado en caja");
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
      onShowToast(
        `${config.terminoCotizacion} ${
          config.terminoCotizacion === "Cotización" ? "anotada" : "anotado"
        }`
      );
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
    onShowToast(
      `${config.terminoCotizacion} ${
        config.terminoCotizacion === "Cotización" ? "actualizada" : "actualizado"
      }`
    );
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
    onShowToast("Estado actualizado");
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
    onShowToast('Marcado como avisado. Tocá "Deshacer" si querés revertirlo.');
  };

  const deshacerRecordatorio = (id: string) => {
    onChangeTrabajos(
      trabajos.map((t) =>
        t.id === id ? { ...t, recordatorioEnviado: false, recordatorioEnviadoAt: undefined } : t
      )
    );
    onShowToast("Recordatorio nuevamente pendiente");
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* CABECERA MINIMALISTA + MES + PUSH + PRIVACIDAD */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-lg sm:text-xl font-semibold text-white tracking-tight">
            Agenda y Caja
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            {country === "AR"
              ? "Agendá tus turnos y llevá el control de tu taller al día."
              : "Agenda tus citas y lleva el control de tu taller al día."}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Selector de mes */}
          <div className="flex items-center bg-[#111113] border border-white/[0.08] rounded-xl px-1.5 py-1 text-xs text-zinc-300">
            <button
              type="button"
              onClick={() => setMesFiltro((m) => shiftMonth(m, -1))}
              className="p-1.5 rounded-lg hover:bg-white/[0.06] text-zinc-400 hover:text-white cursor-pointer"
              title="Mes anterior"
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
              title="Mes siguiente"
            >
              <FiChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {notifSupported && (
            <button
              type="button"
              onClick={() =>
                pushSlug ? enablePush() : sendDeviceNotification(turnosManianaPendientes[0], true)
              }
              className={`h-9 px-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                notifPermission === "granted" && (!pushSlug || pushActive)
                  ? "bg-[#111113] border-white/[0.14] text-white"
                  : "bg-[#111113] border-white/[0.08] text-zinc-400 hover:text-white"
              }`}
              title="Activar o probar alertas de turnos en el celular"
            >
              <FiBell className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {notifPermission === "granted" && (!pushSlug || pushActive)
                  ? "Alertas activas"
                  : "Activar alertas"}
              </span>
              {notifPermission === "granted" && (!pushSlug || pushActive) && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setOcultarMontos(!ocultarMontos)}
            className="w-9 h-9 rounded-xl bg-[#111113] hover:bg-white/[0.06] border border-white/[0.08] text-zinc-400 hover:text-white transition-colors cursor-pointer flex items-center justify-center"
            title={ocultarMontos ? "Mostrar montos" : "Ocultar montos"}
          >
            {ocultarMontos ? <FiEyeOff className="w-3.5 h-3.5" /> : <FiEye className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* KPIS DARK LUXURY */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#111113] border border-white/[0.07] rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-zinc-500 uppercase tracking-wider">
            <span>Ingresos</span>
            <span className="font-mono text-zinc-400">
              {metricas.cantCobrados}/{trabajosMes.length}
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-semibold text-white font-mono tracking-tight truncate">
            {formatSuiteMoney(metricas.ingresosReales, country, ocultarMontos)}
          </p>
          <span className="text-[11px] text-zinc-500 block truncate">
            Facturado: {formatSuiteMoney(metricas.totalFacturado, country, ocultarMontos)}
          </span>
        </div>

        <div className="bg-[#111113] border border-white/[0.07] rounded-2xl p-4 space-y-1.5">
          <span className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider block">
            Gastos e insumos
          </span>
          <p className="text-xl sm:text-2xl font-semibold text-zinc-200 font-mono tracking-tight truncate">
            {formatSuiteMoney(metricas.totalGastos, country, ocultarMontos)}
          </p>
          <span className="text-[11px] text-zinc-500 block">
            {gastosMes.length === 1 ? "1 movimiento" : `${gastosMes.length} movimientos`}
          </span>
        </div>

        <div className="bg-[#111113] border border-white/[0.07] rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-zinc-500 uppercase tracking-wider">
            <span>Ganancia limpia</span>
            <span className="font-mono text-emerald-400">{metricas.margen}%</span>
          </div>
          <p className="text-xl sm:text-2xl font-semibold text-emerald-400 font-mono tracking-tight truncate">
            {formatSuiteMoney(metricas.gananciaNeta, country, ocultarMontos)}
          </p>
          <span className="text-[11px] text-zinc-500 block">
            Descontando gastos
          </span>
        </div>

        <div className="bg-[#111113] border border-white/[0.07] rounded-2xl p-4 space-y-1.5">
          <span className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider block">
            Falta cobrar
          </span>
          <p className="text-xl sm:text-2xl font-semibold text-zinc-200 font-mono tracking-tight truncate">
            {formatSuiteMoney(metricas.totalPendiente, country, ocultarMontos)}
          </p>
          <span className="text-[11px] text-zinc-500 block">
            {metricas.cantPendientes === 1
              ? "1 pendiente"
              : `${metricas.cantPendientes} pendientes`}
          </span>
        </div>
      </section>

      {/* BANDEJA DE RECORDATORIOS PARA MAÑANA */}
      {turnosManianaPendientes.length > 0 && (
        <div className="bg-[#111113] border border-white/[0.14] rounded-2xl p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-white/[0.06] border border-white/[0.1] flex items-center justify-center text-white shrink-0">
                <FiBell className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="font-semibold text-white text-sm">
                    {turnosManianaPendientes.length === 1
                      ? `1 ${config.terminoTurno.toLowerCase()} ${
                          config.terminoTurno === "Cita" ? "agendada" : "agendado"
                        } para mañana`
                      : `${turnosManianaPendientes.length} ${config.terminoTurnoPlural.toLowerCase()} ${
                          config.terminoTurno === "Cita" ? "agendadas" : "agendados"
                        } para mañana`}
                  </h4>
                  <span className="text-[10px] font-medium uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/[0.06] text-zinc-300 border border-white/[0.08]">
                    Recordatorio 24 hs
                  </span>
                </div>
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
                  onClick={() => setModalRecordatorioWsp(turnosManianaPendientes[0])}
                  className="px-4 py-2 bg-white hover:bg-zinc-200 text-zinc-950 font-semibold text-xs rounded-xl cursor-pointer flex items-center gap-1.5 transition-colors"
                >
                  <FaWhatsapp className="text-sm text-emerald-600" />
                  <span>Enviar recordatorio</span>
                </button>
                <button
                  type="button"
                  onClick={() => marcarRecordatorioEnviado(turnosManianaPendientes[0].id)}
                  className="px-3.5 py-2 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-300 font-medium text-xs rounded-xl cursor-pointer flex items-center gap-1.5"
                >
                  <FiCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Ya avisé</span>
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
              ? "Recordatorio de mañana enviado"
              : `${turnosManianaAvisados.length} recordatorios de mañana enviados`}{" "}
            <span className="text-zinc-500">
              (
              {turnosManianaAvisados
                .map(
                  (t) =>
                    `${t.cliente || t.vehiculo}${
                      t.recordatorioEnviadoAt ? ` ${formatHoraAviso(t.recordatorioEnviadoAt)}` : ""
                    }`
                )
                .join(", ")}
              )
            </span>
          </span>
        </div>
      )}

      {/* PRESUPUESTOS PENDIENTES DE AGENDAR */}
      {presupuestosPendientes.length > 0 && activeTab === "trabajos" && (
        <div className="bg-[#111113] border border-white/[0.12] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs font-semibold text-white block">
              {presupuestosPendientes.length === 1
                ? `1 ${config.terminoCotizacion.toLowerCase()} pendiente de asignar fecha`
                : `${presupuestosPendientes.length} ${config.terminoCotizacionPlural.toLowerCase()} pendientes de asignar fecha`}
            </span>
            <p className="text-xs text-zinc-400 mt-0.5">
              {presupuestosPendientes[0].cliente} ·{" "}
              <strong className="text-zinc-200">{presupuestosPendientes[0].vehiculo}</strong> (
              {formatSuiteMoney(presupuestosPendientes[0].monto, country, ocultarMontos)})
            </p>
          </div>

          <button
            type="button"
            onClick={() => setModalAgendarPres(presupuestosPendientes[0])}
            className="px-4 py-2 bg-white hover:bg-zinc-200 text-zinc-950 font-semibold text-xs rounded-xl cursor-pointer flex items-center gap-1.5 self-start sm:self-auto shrink-0 transition-colors"
          >
            <FiCalendar className="w-3.5 h-3.5" />
            <span>Asignar {config.terminoTurno.toLowerCase()}</span>
          </button>
        </div>
      )}

      {/* PIZARRA SEMANAL PROTAGONISTA */}
      <div className="bg-[#111113] border border-white/[0.07] rounded-2xl p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <FiCalendar className="w-4 h-4 text-zinc-400 shrink-0" />
            <span className="text-xs sm:text-sm font-semibold text-white tracking-tight">
              Pizarra de la semana
            </span>
            <span className="text-[11px] text-zinc-500 hidden sm:inline">
              · Tocá un día disponible para agendar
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
                  onClick={() => handleAbrirNuevoTrabajo(day.iso, "agendado")}
                  className="w-5 h-5 rounded-md bg-white/[0.04] hover:bg-white hover:text-zinc-950 text-zinc-400 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  title={`Agendar ${config.terminoTurno.toLowerCase()}`}
                >
                  <FiPlus className="w-3 h-3" />
                </button>
              </div>

              {day.items.length === 0 ? (
                <button
                  type="button"
                  onClick={() => handleAbrirNuevoTrabajo(day.iso, "agendado")}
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
                        onClick={() => handleAbrirEditarTrabajo(item)}
                        title={`${item.horaTurno ? item.horaTurno + " hs · " : ""}${
                          item.cliente || ""
                        } (${item.vehiculo})`}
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

      {/* BARRA DE SOLAPAS INTERNAS MONOCROMÁTICA + BOTÓN PRINCIPAL */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div className="inline-flex items-center bg-[#111113] p-1 rounded-xl border border-white/[0.08] self-start flex-wrap">
          <button
            type="button"
            onClick={() => setActiveTab("trabajos")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
              activeTab === "trabajos"
                ? "bg-white text-zinc-950 font-semibold"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            Vehículos y {config.terminoTurnoPlural} ({trabajosMes.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("presupuestos")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors flex items-center gap-1.5 ${
              activeTab === "presupuestos"
                ? "bg-white text-zinc-950 font-semibold"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <span>{config.terminoCotizacionPlural}</span>
            {presupuestosPendientes.length > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono leading-none ${
                  activeTab === "presupuestos"
                    ? "bg-zinc-950/15 text-zinc-950"
                    : "bg-white/[0.09] text-zinc-200"
                }`}
              >
                {presupuestosPendientes.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("gastos")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
              activeTab === "gastos"
                ? "bg-white text-zinc-950 font-semibold"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            Gastos ({gastosMes.length})
          </button>
        </div>

        {activeTab === "trabajos" && (
          <button
            type="button"
            onClick={() => handleAbrirNuevoTrabajo()}
            className="px-4 py-2.5 bg-white hover:bg-zinc-200 text-zinc-950 font-semibold text-xs rounded-xl cursor-pointer flex items-center justify-center gap-1.5 transition-colors"
          >
            <FiPlus className="w-4 h-4" />
            <span>Agendar {config.terminoTurno.toLowerCase()} / Cargar auto</span>
          </button>
        )}

        {activeTab === "presupuestos" && (
          <button
            type="button"
            onClick={handleAbrirNuevoPresupuesto}
            className="px-4 py-2.5 bg-white hover:bg-zinc-200 text-zinc-950 font-semibold text-xs rounded-xl cursor-pointer flex items-center justify-center gap-1.5 transition-colors"
          >
            <FiPlus className="w-4 h-4" />
            <span>Anotar {config.terminoCotizacion.toLowerCase()}</span>
          </button>
        )}

        {activeTab === "gastos" && (
          <button
            type="button"
            onClick={handleAbrirNuevoGasto}
            className="px-4 py-2.5 bg-white hover:bg-zinc-200 text-zinc-950 font-semibold text-xs rounded-xl cursor-pointer flex items-center justify-center gap-1.5 transition-colors"
          >
            <FiPlus className="w-4 h-4" />
            <span>Registrar gasto</span>
          </button>
        )}
      </div>

      {/* TAB 1: TRABAJOS Y TURNOS */}
      {activeTab === "trabajos" && (
        <div className="space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {(
                [
                  { id: "todos", label: `Todos (${trabajosMes.length})` },
                  { id: "agendado", label: config.terminoTurnoPlural },
                  { id: "en_taller", label: "En taller" },
                  { id: "entregado", label: "Entregados" },
                  { id: "pendiente_pago", label: "Falta cobrar" },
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
                placeholder="Buscar vehículo o cliente..."
                className="w-full pl-8 pr-3 py-1.5 bg-[#111113] border border-white/[0.08] focus:border-white/30 rounded-lg text-xs text-white placeholder:text-zinc-600 focus:outline-none"
              />
            </div>
          </div>

          {turnosOtrosMeses.length > 0 && (
            <div className="bg-[#111113] border border-white/[0.1] rounded-xl p-3.5 flex items-center justify-between gap-3 flex-wrap text-xs">
              <span className="text-zinc-300">
                Tenés <strong>{turnosOtrosMeses.length}</strong>{" "}
                {turnosOtrosMeses.length === 1
                  ? `${config.terminoTurno.toLowerCase()} ${
                      config.terminoTurno === "Cita" ? "agendada" : "agendado"
                    }`
                  : `${config.terminoTurnoPlural.toLowerCase()} ${
                      config.terminoTurno === "Cita" ? "agendadas" : "agendados"
                    }`}{" "}
                en <strong>{formatMesNombre(turnosOtrosMeses[0].fecha.slice(0, 7))}</strong>.
              </span>
              <button
                type="button"
                onClick={() => setMesFiltro(turnosOtrosMeses[0].fecha.slice(0, 7))}
                className="px-3 py-1.5 bg-white text-zinc-950 font-semibold rounded-lg cursor-pointer"
              >
                Ver {formatMesNombre(turnosOtrosMeses[0].fecha.slice(0, 7))}
              </button>
            </div>
          )}

          <div className="space-y-2.5">
            {trabajosFiltrados.length === 0 ? (
              <div className="bg-[#111113] border border-white/[0.06] rounded-2xl p-10 text-center text-xs text-zinc-500">
                Sin vehículos ni {config.terminoTurnoPlural.toLowerCase()} en{" "}
                <strong className="text-zinc-300">{formatMesNombre(mesFiltro)}</strong>.
              </div>
            ) : (
              trabajosFiltrados.map((t) => {
                const saldoRestante = Math.max(0, (t.monto || 0) - (t.senia || 0));
                return (
                  <div
                    key={t.id}
                    className="bg-[#111113] border border-white/[0.07] hover:border-white/[0.14] rounded-2xl p-4 sm:p-5 space-y-3.5 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap text-xs">
                        <span className="font-mono text-zinc-300 px-2.5 py-1 rounded-lg bg-[#09090b] border border-white/[0.08]">
                          {t.fecha === tomorrowIso ? "Mañana · " : ""}
                          {formatFechaVisual(t.fecha)}
                        </span>
                        {t.horaTurno && (
                          <span className="font-mono text-zinc-300 px-2.5 py-1 rounded-lg bg-[#09090b] border border-white/[0.08] flex items-center gap-1">
                            <FiClock className="w-3 h-3 text-zinc-500" />
                            <span>{t.horaTurno}</span>
                          </span>
                        )}
                        {t.senia && t.senia > 0 && (
                          <span className="text-[11px] font-mono text-zinc-300 px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/[0.08]">
                            {config.terminoSenia}:{" "}
                            {formatSuiteMoney(t.senia, country, ocultarMontos)}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => togglePago(t.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer border transition-colors ${
                            t.estadoPago === "cobrado"
                              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/25"
                              : "bg-white/[0.03] text-zinc-400 border-white/[0.08] hover:text-white"
                          }`}
                        >
                          {t.estadoPago === "cobrado" ? "Cobrado" : "Pendiente"}
                        </button>
                      </div>

                      <select
                        value={estadoDe(t)}
                        onChange={(e) =>
                          cambiarEstadoTrabajo(t.id, e.target.value as EstadoTrabajo)
                        }
                        className="text-xs font-medium px-3 py-1.5 rounded-lg bg-[#09090b] text-zinc-200 border border-white/[0.1] cursor-pointer focus:outline-none"
                      >
                        <option value="agendado">
                          {config.terminoTurno}{" "}
                          {config.terminoTurno === "Cita" ? "agendada" : "agendado"}
                        </option>
                        <option value="en_taller">En taller</option>
                        <option value="entregado">Entregado</option>
                      </select>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
                      </div>

                      <div className="text-left sm:text-right shrink-0">
                        <div className="text-lg font-semibold text-white font-mono">
                          {formatSuiteMoney(t.monto, country, ocultarMontos)}
                        </div>
                        <div className="text-[11px] text-zinc-500 capitalize">
                          {t.medioPago === "cheque" ? "transferencia" : t.medioPago}
                          {t.estadoPago === "pendiente" && t.senia
                            ? ` · Resta ${formatSuiteMoney(saldoRestante, country, ocultarMontos)}`
                            : ""}
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-white/[0.05] flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap">
                        {t.estadoTrabajo === "agendado" && !t.recordatorioEnviado && (
                          <button
                            type="button"
                            onClick={() => setModalRecordatorioWsp(t)}
                            className="px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-zinc-200 border border-white/[0.08] text-xs font-medium cursor-pointer flex items-center gap-1.5 transition-colors"
                          >
                            <FaWhatsapp className="text-emerald-400" />
                            <span>Recordatorio de {config.terminoTurno.toLowerCase()}</span>
                          </button>
                        )}

                        {t.estadoTrabajo === "agendado" && t.recordatorioEnviado && (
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
                          onClick={() => handleAbrirEditarTrabajo(t)}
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
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PRESUPUESTOS */}
      {activeTab === "presupuestos" && (
        <div className="space-y-2.5">
          {presupuestos.length === 0 ? (
            <div className="bg-[#111113] border border-white/[0.06] rounded-2xl p-10 text-center text-xs text-zinc-500">
              No hay {config.terminoCotizacionPlural.toLowerCase()}{" "}
              {config.terminoCotizacion === "Cotización" ? "anotadas" : "anotados"} todavía.
            </div>
          ) : (
            presupuestos.map((p) => (
              <div
                key={p.id}
                className="bg-[#111113] border border-white/[0.07] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white text-sm sm:text-base">
                      {p.vehiculo}
                    </span>
                    <span
                      className={`text-[10px] font-medium uppercase px-2 py-0.5 rounded-full border ${
                        p.estado === "agendado"
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                          : "bg-white/[0.05] text-zinc-300 border-white/[0.08]"
                      }`}
                    >
                      {p.estado === "agendado"
                        ? config.terminoCotizacion === "Cotización"
                          ? "Agendada"
                          : "Agendado"
                        : "Pendiente"}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {p.cliente} ·{" "}
                    <strong className="text-white font-mono">
                      {formatSuiteMoney(p.monto, country, ocultarMontos)}
                    </strong>
                  </p>
                  <p className="text-xs text-zinc-500 mt-1">{p.servicios.join(" · ")}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
                  {p.estado === "pendiente" && (
                    <button
                      type="button"
                      onClick={() => setModalAgendarPres(p)}
                      className="px-4 py-2 bg-white hover:bg-zinc-200 text-zinc-950 font-semibold text-xs rounded-xl cursor-pointer transition-colors"
                    >
                      Agendar {config.terminoTurno.toLowerCase()}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleAbrirEditarPresupuesto(p)}
                    className="p-2 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] text-zinc-400 hover:text-white cursor-pointer"
                  >
                    <FiEdit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onChangePresupuestos(presupuestos.filter((item) => item.id !== p.id));
                      onShowToast(
                        `${config.terminoCotizacion} ${
                          config.terminoCotizacion === "Cotización" ? "eliminada" : "eliminado"
                        }`
                      );
                    }}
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

      {/* TAB 3: GASTOS */}
      {activeTab === "gastos" && (
        <div className="space-y-2.5">
          {gastosMes.length === 0 ? (
            <div className="bg-[#111113] border border-white/[0.06] rounded-2xl p-10 text-center text-xs text-zinc-500">
              Sin gastos registrados en {formatMesNombre(mesFiltro)}.
            </div>
          ) : (
            gastosMes.map((g) => (
              <div
                key={g.id}
                className="bg-[#111113] border border-white/[0.07] rounded-2xl p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="font-medium text-white text-sm">{g.concepto}</div>
                  <div className="text-xs text-zinc-500">
                    {CATEGORIAS_GASTO[g.categoria] || "Gasto"} · {formatFechaVisual(g.fecha)} ·{" "}
                    <span className="capitalize">
                      {g.medioPago === "cheque" ? "transferencia" : g.medioPago}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="font-mono font-semibold text-zinc-200 text-sm sm:text-base mr-1">
                    -{formatSuiteMoney(g.monto, country, ocultarMontos)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleAbrirEditarGasto(g)}
                    className="p-2 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] text-zinc-400 hover:text-white cursor-pointer"
                  >
                    <FiEdit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onChangeGastos(gastos.filter((item) => item.id !== g.id));
                      onShowToast("Gasto eliminado");
                    }}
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

      {/* MODAL NUEVO TURNO / TRABAJO */}
      {modalNuevoTrabajo && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleGuardarTrabajo}
            className="bg-[#111113] border border-white/[0.12] rounded-2xl p-5 sm:p-6 w-full max-w-lg space-y-3.5 shadow-2xl my-auto"
          >
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
              <h3 className="font-semibold text-white text-base">
                {editingTrabajoId
                  ? `Editar ${config.terminoVehiculo.toLowerCase()}`
                  : `Agendar ${config.terminoTurno.toLowerCase()} o ingreso`}
              </h3>
              <button
                type="button"
                onClick={() => setModalNuevoTrabajo(false)}
                className="p-1 text-zinc-400 hover:text-white cursor-pointer"
              >
                <FiX className="w-4 h-4" />
              </button>
            </div>

            {!editingTrabajoId && (
              <div className="grid grid-cols-2 gap-1.5 bg-[#09090b] p-1 rounded-xl border border-white/[0.07]">
                <button
                  type="button"
                  onClick={() => {
                    setFEstadoTrabajo("agendado");
                    if (fFecha === todayIso) setFFecha(getTomorrowIso());
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    fEstadoTrabajo === "agendado"
                      ? "bg-white text-zinc-950 font-semibold"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  Agendar {config.terminoTurno.toLowerCase()}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFEstadoTrabajo("en_taller");
                    setFFecha(todayIso);
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    fEstadoTrabajo === "en_taller"
                      ? "bg-white text-zinc-950 font-semibold"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  Entró hoy al taller
                </button>
              </div>
            )}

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
                  placeholder="Ej: VW Amarok V6"
                  className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-white/40"
                />
              </div>

              <div className="relative">
                <label className="block font-medium text-zinc-400 mb-1">Cliente</label>
                <input
                  type="text"
                  autoComplete="off"
                  value={fCliente}
                  onFocus={() => setShowFClienteSug(true)}
                  onBlur={() => setTimeout(() => setShowFClienteSug(false), 120)}
                  onChange={(e) => {
                    setFCliente(e.target.value);
                    setShowFClienteSug(true);
                  }}
                  placeholder="Juan Pérez"
                  className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-white/40"
                />
                {fClienteMatches.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-[#141417] border border-white/[0.12] rounded-xl shadow-2xl overflow-hidden">
                    <div className="px-3 py-1.5 text-[10px] font-medium text-zinc-500 border-b border-white/[0.06] uppercase tracking-wider">
                      Clientes guardados
                    </div>
                    {fClienteMatches.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setFCliente(c.nombre);
                          if (c.telefono) setFTelefono(c.telefono);
                          if (c.vehiculo) setFVehiculo(c.vehiculo);
                          setShowFClienteSug(false);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-white/[0.07] transition-colors border-b border-white/[0.04] last:border-b-0 cursor-pointer"
                      >
                        <div className="text-xs font-medium text-white truncate">{c.nombre}</div>
                        <div className="text-[11px] text-zinc-400 truncate">
                          {[c.vehiculo, c.telefono].filter(Boolean).join(" · ") || "Sin más datos"}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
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

              <div className="sm:col-span-2 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="block font-medium text-zinc-400">Servicio / tratamiento</label>
                  {onChangeServiciosCatalogo ? (
                    <button
                      type="button"
                      onClick={() => setEditingCatalog((v) => !v)}
                      className="text-[11px] font-medium text-zinc-300 hover:text-white underline underline-offset-2 cursor-pointer"
                    >
                      {editingCatalog ? "Listo" : "Editar mis tratamientos y precios"}
                    </button>
                  ) : (
                    <span className="text-[10px] text-zinc-500">Tocá para elegir o sumar</span>
                  )}
                </div>

                {editingCatalog && onChangeServiciosCatalogo ? (
                  <div className="bg-[#09090b] border border-white/[0.12] rounded-xl p-3 space-y-2">
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                      {quickServices.map((srv, idx) => (
                        <div
                          key={`${srv.nombre}-${idx}`}
                          className="flex items-center justify-between gap-2 bg-[#111113] border border-white/[0.07] rounded-lg px-2.5 py-1.5"
                        >
                          <span className="text-[11px] text-zinc-200 truncate flex-1">
                            {srv.nombre}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-[11px] text-zinc-500 font-mono">
                              {config.monedaSimbolo}
                            </span>
                            <input
                              type="text"
                              inputMode="numeric"
                              value={(srv.precio || "").replace(/[^\d]/g, "")}
                              onChange={(e) => handleCatalogPriceChange(idx, e.target.value)}
                              placeholder="0"
                              className="w-24 bg-[#09090b] border border-white/[0.12] rounded-md px-2 py-1 text-[11px] font-mono text-white text-right outline-none focus:border-white/40"
                            />
                            {quickServices.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleCatalogDelete(idx)}
                                className="p-1 text-zinc-500 hover:text-red-300 cursor-pointer"
                                title="Eliminar"
                              >
                                <FiTrash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-col sm:flex-row gap-1.5 pt-1.5 border-t border-white/[0.07]">
                      <input
                        type="text"
                        value={newCatNombre}
                        onChange={(e) => setNewCatNombre(e.target.value)}
                        placeholder="Nuevo tratamiento (ej: Pulido de ópticas)"
                        className="flex-1 bg-[#111113] border border-white/[0.1] rounded-lg px-2.5 py-1.5 text-[11px] text-white placeholder:text-zinc-500 outline-none focus:border-white/40"
                      />
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          inputMode="numeric"
                          value={newCatPrecio}
                          onChange={(e) => setNewCatPrecio(e.target.value)}
                          placeholder="Precio"
                          className="w-28 bg-[#111113] border border-white/[0.1] rounded-lg px-2.5 py-1.5 text-[11px] font-mono text-white placeholder:text-zinc-500 outline-none focus:border-white/40"
                        />
                        <button
                          type="button"
                          onClick={handleCatalogAdd}
                          className="px-3 py-1.5 rounded-lg bg-white hover:bg-zinc-200 text-zinc-950 font-semibold text-[11px] cursor-pointer shrink-0"
                        >
                          + Sumar
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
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
                )}
                <input
                  type="text"
                  value={fServicio}
                  onChange={(e) => setFServicio(e.target.value)}
                  placeholder="O escribí otro tratamiento personalizado..."
                  className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3.5 py-2 text-white placeholder:text-zinc-600 focus:outline-none focus:border-white/40"
                />
              </div>

              {editingTrabajoId && (
                <div>
                  <label className="block font-medium text-zinc-400 mb-1">Estado</label>
                  <select
                    value={fEstadoTrabajo}
                    onChange={(e) => setFEstadoTrabajo(e.target.value as EstadoTrabajo)}
                    className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3 py-2.5 text-white outline-none"
                  >
                    <option value="agendado">{config.terminoTurno} agendado</option>
                    <option value="en_taller">En taller</option>
                    <option value="entregado">Entregado</option>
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
                  <label className="block font-medium text-zinc-400 mb-1">Fecha</label>
                  <input
                    type="date"
                    value={fFecha}
                    onChange={(e) => setFFecha(e.target.value)}
                    className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-2.5 py-2.5 text-white [color-scheme:dark] outline-none"
                  />
                </div>
                {fEstadoTrabajo === "agendado" && (
                  <div>
                    <label className="block font-medium text-zinc-400 mb-1">Hora</label>
                    <input
                      type="time"
                      value={fHora}
                      onChange={(e) => setFHora(e.target.value)}
                      className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-2.5 py-2.5 text-white [color-scheme:dark] outline-none"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block font-medium text-zinc-400 mb-1">
                  Importe total ({config.monedaSimbolo})
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={fMonto}
                  onChange={(e) => setFMonto(e.target.value)}
                  placeholder="0"
                  className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3.5 py-2.5 text-white font-mono outline-none"
                />
              </div>

              <div>
                <label className="block font-medium text-zinc-400 mb-1">
                  {config.terminoSenia} {config.esSeniaFemenino ? "entregada" : "entregado"}
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={fSenia}
                  onChange={(e) => setFSenia(e.target.value)}
                  placeholder="0"
                  className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3.5 py-2.5 text-white font-mono outline-none"
                />
              </div>

              {(editingTrabajoId || fEstadoTrabajo !== "agendado") && (
                <>
                  <div>
                    <label className="block font-medium text-zinc-400 mb-1">Medio de pago</label>
                    <select
                      value={fMedioPago}
                      onChange={(e) => setFMedioPago(e.target.value as MedioPagoLimpio)}
                      className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3 py-2.5 text-white outline-none"
                    >
                      <option value="transferencia">Transferencia</option>
                      <option value="efectivo">Efectivo</option>
                      <option value="tarjeta">Tarjeta</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-medium text-zinc-400 mb-1">Cobro</label>
                    <select
                      value={fEstadoPago}
                      onChange={(e) => setFEstadoPago(e.target.value as "cobrado" | "pendiente")}
                      className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3 py-2.5 text-white outline-none"
                    >
                      <option value="pendiente">Pendiente de cobro</option>
                      <option value="cobrado">Cobrado total</option>
                    </select>
                  </div>
                </>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalNuevoTrabajo(false)}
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

      {/* MODAL AGENDAR DESDE PRESUPUESTO */}
      {modalAgendarPres && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmarAgendarPresupuesto}
            className="bg-[#111113] border border-white/[0.12] rounded-2xl p-6 w-full max-w-md space-y-4 shadow-2xl"
          >
            <h3 className="font-semibold text-white text-base">
              Asignar {config.terminoTurno.toLowerCase()}: {modalAgendarPres.vehiculo}
            </h3>
            <p className="text-xs text-zinc-400">
              {modalAgendarPres.cliente} ·{" "}
              <strong className="text-white font-mono">
                {formatSuiteMoney(modalAgendarPres.monto, country)}
              </strong>
            </p>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-medium text-zinc-400 mb-1">Fecha</label>
                <input
                  type="date"
                  value={agFecha}
                  onChange={(e) => setAgFecha(e.target.value)}
                  className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3 py-2 text-white [color-scheme:dark] outline-none"
                />
              </div>
              <div>
                <label className="block font-medium text-zinc-400 mb-1">Horario</label>
                <input
                  type="time"
                  value={agHora}
                  onChange={(e) => setAgHora(e.target.value)}
                  className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3 py-2 text-white [color-scheme:dark] outline-none"
                />
              </div>
              <div className="col-span-2">
                <label className="block font-medium text-zinc-400 mb-1">
                  {config.terminoSenia}{" "}
                  {config.esSeniaFemenino ? "recibida (opcional)" : "recibido (opcional)"}
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={agSenia}
                  onChange={(e) => setAgSenia(e.target.value)}
                  placeholder="0"
                  className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3 py-2 text-white font-mono outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalAgendarPres(null)}
                className="px-4 py-2 text-xs text-zinc-400 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 bg-white hover:bg-zinc-200 text-zinc-950 font-semibold text-xs rounded-xl cursor-pointer transition-colors"
              >
                Confirmar {config.terminoTurno.toLowerCase()}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL NUEVO GASTO */}
      {modalNuevoGasto && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleGuardarGasto}
            className="bg-[#111113] border border-white/[0.12] rounded-2xl p-6 w-full max-w-md space-y-4 shadow-2xl"
          >
            <h3 className="font-semibold text-white text-base">
              {editingGastoId ? "Editar gasto" : "Registrar gasto o insumo"}
            </h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-zinc-400 mb-1">Categoría</label>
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
                <label className="block font-medium text-zinc-400 mb-1">Concepto *</label>
                <input
                  type="text"
                  required
                  value={gConcepto}
                  onChange={(e) => setGConcepto(e.target.value)}
                  placeholder="Ej: Sellador cerámico y microfibras"
                  className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3.5 py-2.5 text-white outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-zinc-400 mb-1">
                    Importe ({config.monedaSimbolo}) *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={gMonto}
                    onChange={(e) => setGMonto(e.target.value)}
                    placeholder="0"
                    className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3.5 py-2.5 text-white font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-zinc-400 mb-1">Medio de pago</label>
                  <select
                    value={gMedio}
                    onChange={(e) =>
                      setGMedio(e.target.value as "efectivo" | "transferencia" | "tarjeta")
                    }
                    className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3 py-2.5 text-white outline-none"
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
                className="px-4 py-2 text-xs text-zinc-400 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 bg-white hover:bg-zinc-200 text-zinc-950 font-semibold text-xs rounded-xl cursor-pointer transition-colors"
              >
                Guardar gasto
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL EDITAR PRESUPUESTO */}
      {modalEditarPres && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleGuardarEditarPresupuesto}
            className="bg-[#111113] border border-white/[0.12] rounded-2xl p-6 w-full max-w-md space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
              <h3 className="font-semibold text-white text-base">
                {isCreatingPres
                  ? `Anotar ${config.terminoCotizacion.toLowerCase()}`
                  : `Editar ${config.terminoCotizacion.toLowerCase()}`}
              </h3>
              <button
                type="button"
                onClick={() => setModalEditarPres(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <FiX className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-zinc-400 mb-1">
                  {config.terminoVehiculo} *
                </label>
                <input
                  type="text"
                  required
                  value={pVehiculo}
                  onChange={(e) => setPVehiculo(e.target.value)}
                  className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3.5 py-2.5 text-white outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="relative">
                  <label className="block font-medium text-zinc-400 mb-1">Cliente</label>
                  <input
                    type="text"
                    autoComplete="off"
                    value={pCliente}
                    onFocus={() => setShowPClienteSug(true)}
                    onBlur={() => setTimeout(() => setShowPClienteSug(false), 120)}
                    onChange={(e) => {
                      setPCliente(e.target.value);
                      setShowPClienteSug(true);
                    }}
                    className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3 py-2.5 text-white outline-none"
                  />
                  {pClienteMatches.length > 0 && (
                    <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-[#141417] border border-white/[0.12] rounded-xl shadow-2xl overflow-hidden">
                      <div className="px-3 py-1.5 text-[10px] font-medium text-zinc-500 border-b border-white/[0.06] uppercase tracking-wider">
                        Clientes guardados
                      </div>
                      {pClienteMatches.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setPCliente(c.nombre);
                            if (c.telefono) setPTelefono(c.telefono);
                            if (c.vehiculo) setPVehiculo(c.vehiculo);
                            setShowPClienteSug(false);
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-white/[0.07] transition-colors border-b border-white/[0.04] last:border-b-0 cursor-pointer"
                        >
                          <div className="text-xs font-medium text-white truncate">{c.nombre}</div>
                          <div className="text-[11px] text-zinc-400 truncate">
                            {[c.vehiculo, c.telefono].filter(Boolean).join(" · ") || "Sin más datos"}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <label className="block font-medium text-zinc-400 mb-1">WhatsApp</label>
                  <input
                    type="tel"
                    value={pTelefono}
                    onChange={(e) => setPTelefono(e.target.value)}
                    className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3 py-2.5 text-white outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-zinc-400 mb-1">
                  Servicios (separados por ·)
                </label>
                <input
                  type="text"
                  value={pServicios}
                  onChange={(e) => setPServicios(e.target.value)}
                  className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3.5 py-2.5 text-white outline-none"
                />
              </div>
              <div>
                <label className="block font-medium text-zinc-400 mb-1">
                  Total ({config.monedaSimbolo})
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={pMonto}
                  onChange={(e) => setPMonto(e.target.value)}
                  className="w-full bg-[#09090b] border border-white/[0.1] rounded-xl px-3.5 py-2.5 text-white font-mono outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalEditarPres(null)}
                className="px-4 py-2 text-xs text-zinc-400 cursor-pointer"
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

      {/* MODAL COLA DE RECORDATORIOS MÚLTIPLES */}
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
                .filter((t) => t.fecha === tomorrowIso && t.estadoTrabajo === "agendado")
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
      {modalRecordatorioWsp && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#111113] border border-white/[0.14] rounded-2xl p-6 w-full max-w-md space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-white text-base">
                Recordatorio de {config.terminoTurno.toLowerCase()}
              </h3>
              <button
                type="button"
                onClick={() => setModalRecordatorioWsp(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <FiX className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#09090b] border border-white/[0.08] text-zinc-200 rounded-xl p-3.5 text-xs leading-relaxed whitespace-pre-wrap">
              {buildMensajeRecordatorio(modalRecordatorioWsp)}
            </div>

            <div className="flex flex-col gap-2">
              <a
                href={`https://wa.me/${cleanSuitePhone(
                  modalRecordatorioWsp.telefono || "",
                  country
                )}?text=${encodeURIComponent(buildMensajeRecordatorio(modalRecordatorioWsp))}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => marcarRecordatorioEnviado(modalRecordatorioWsp.id)}
                className="w-full py-3 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <FaWhatsapp className="text-base text-emerald-600" />
                <span>Abrir WhatsApp y enviar</span>
              </a>

              <button
                type="button"
                onClick={() => marcarRecordatorioEnviado(modalRecordatorioWsp.id)}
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
