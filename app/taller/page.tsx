"use client";

import { useEffect, useState, useMemo, useRef } from "react";
import type { Business, VehiculoId } from "@/data/business-helpers";
import { DEFAULT_DEMO_BUSINESS } from "@/data/demo-business";
import { getBusinessData, resolveWorkshopSlug } from "@/lib/supabase";
import {
  SERVICIOS_PLATINUM,
  COMPLEMENTOS_PLATINUM,
  TIPOS_VEHICULO,
} from "@/components/mexico/CotizadorPlatinum";
import {
  PAQUETES_LAVADO,
  DURACIONES_CERAMICO,
  PELICULAS_XPEL,
  SERVICIOS_DETALLADO_LISTA,
} from "@/components/mexico/CotizadorTheZone";
import {
  MedioPago,
  ChequeInfo,
  Trabajo,
  TrabajoServicioDetalle,
  EstadoTrabajo,
  PresupuestoGuardado,
  GastoCategoria,
  Gasto,
  TallerStoreData,
  ClienteFrecuente,
  autoCapitalizarTexto,
  fetchTallerCloudData,
  saveTallerCloudData,
  subscribeToTallerRealtime,
  getTallerLocalKey,
} from "@/lib/taller-sync";
import {
  FaCar,
  FaMoneyBillWave,
  FaMoneyCheckAlt,
  FaCalendarAlt,
  FaFileInvoiceDollar,
  FaPlus,
  FaTrash,
  FaEdit,
  FaEye,
  FaEyeSlash,
  FaDownload,
  FaArrowUp,
  FaArrowDown,
  FaBuilding,
  FaWifi,
  FaBolt,
  FaSprayCan,
  FaCheckCircle,
  FaExclamationTriangle,
  FaWhatsapp,
  FaSearch,
  FaTabletAlt,
  FaTimes,
  FaShieldAlt,
  FaCloud,
  FaSyncAlt,
  FaUndo,
  FaClock,
  FaCalendarCheck,
  FaPaperPlane,
  FaCheck,
  FaCopy,
  FaBell,
  FaHistory,
  FaRedo,
  FaChevronLeft,
  FaChevronRight,
} from "react-icons/fa";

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

const DIAS_PIZARRA_CORTOS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MESES_PIZARRA_CORTOS = [
  "Ene", "Feb", "Mar", "Abr", "May", "Jun",
  "Jul", "Ago", "Sep", "Oct", "Nov", "Dic",
];

function toLocalIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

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

function formatHoraAviso(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function getPizarraItemLabel(t: Trabajo): string {
  const baseName = (t.cliente || "").trim()
    ? (t.cliente || "").trim().split(/\s+/)[0]
    : (t.vehiculo || "Auto").trim().split(/\s+/)[0];
  return t.estadoTrabajo === "agendado" && t.horaTurno
    ? `${t.horaTurno} · ${baseName}`
    : baseName;
}

// Tipos importados desde @/lib/taller-sync

const CATEGORIAS_GASTO_CONFIG: Record<
  GastoCategoria,
  { label: string; labelMx: string; icon: string; color: string }
> = {
  alquiler: { label: "Alquiler Taller", labelMx: "Renta / Base / Gasolina", icon: "🏢", color: "#38bdf8" },
  luz: { label: "Luz / Electricidad", labelMx: "Luz / Agua / Generador", icon: "⚡", color: "#fbbf24" },
  internet: { label: "Internet / Teléfono", labelMx: "Internet / Celular", icon: "🌐", color: "#818cf8" },
  insumos: { label: "Insumos Detailing", labelMx: "Químicos & Insumos Detailing", icon: "🧽", color: "#34d399" },
  polarizado_ppf: { label: "Láminas & PPF", labelMx: "Cerámicos, Pads & Microfibras", icon: "🛡️", color: "#38bdf8" },
  proveedor: { label: "Proveedores Varios", labelMx: "Proveedores & Equipo", icon: "📦", color: "#f472b6" },
  impuestos: { label: "Impuestos / Tasas", labelMx: "Impuestos / Contador", icon: "🏛️", color: "#fb7185" },
  mantenimiento: { label: "Mantenimiento / Taller", labelMx: "Mantenimiento Unidad / Equipo", icon: "🔧", color: "#a78bfa" },
  otro: { label: "Otros Gastos", labelMx: "Otros Gastos", icon: "🏷️", color: "#94a3b8" },
};

const SERVICIOS_SUGERIDOS_DEFAULT = [
  "Pulidos y Tratamientos",
  "Limpiezas de Interior",
  "Polarizados",
  "PPF Patentes / Zonas",
  "Pintura y Llantas",
  "Limpieza Motor y Chasis",
  "Sacabollos y Microbollos",
  "Iluminación LED y Ópticas",
  "Accesorios 4x4",
];

// Helper: Parsear precios como "$ 160.000" a número puro 160000
function parseNumericPrice(precioStr: string): number {
  if (!precioStr) return 0;
  const digits = String(precioStr).replace(/[^\d]/g, "");
  return digits ? parseInt(digits, 10) : 0;
}

export type ServicioFormItem = {
  id?: string;
  grupo?: "servicio" | "adicional" | "extra";
  categoriaLabel?: string;
  nombre: string;
  precioNum: number;
  precioManual: string;
  preciosPorVehiculo?: Partial<Record<VehiculoId, number | null>>;
  detalle: string;
  activo: boolean;
};

// Helper: Formato Moneda (ARS para Argentina, MXN para México)
function formatCurrency(monto: number, ocultar = false, isMx = false): string {
  if (ocultar) return "$ ••••••";
  if (isMx) {
    const formatted = new Intl.NumberFormat("es-MX", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(monto);
    return `$${formatted} MXN`;
  }
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(monto);
}

// Helper: Limpiar teléfono (Argentina o México) para URL de WhatsApp wa.me
function cleanWhatsAppPhone(tel?: string, isMx = false): string {
  if (!tel) return "";
  let digits = tel.replace(/\D/g, "");
  if (!digits) return "";
  if (isMx) {
    if (digits.startsWith("521") && digits.length === 13) return `52${digits.slice(3)}`;
    if (digits.startsWith("52") && digits.length === 12) return digits;
    if (digits.length === 10) return `52${digits}`;
    return digits;
  }
  if (digits.startsWith("0")) digits = digits.slice(1);
  if (digits.startsWith("549")) return digits;
  if (digits.startsWith("54") && !digits.startsWith("549")) return `549${digits.slice(2)}`;
  digits = digits.replace(/^(11|[23]\d{1,3})15(\d+)$/, "$1$2");
  if (digits.length === 10) return `549${digits}`;
  return digits;
}

// Helper: Formato de Fecha (DD/MM/AAAA)
function formatFechaVisual(fechaIso: string): string {
  if (!fechaIso) return "-";
  const [y, m, d] = fechaIso.split("-");
  return `${d}/${m}/${y}`;
}

// Helper: Formato de Fecha con Día de la semana (Ej: Lunes 16 de Noviembre)
function formatFechaConDia(fechaIso: string): string {
  if (!fechaIso) return "-";
  const parts = fechaIso.split("-");
  if (parts.length < 3) return fechaIso;
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  const d = parseInt(parts[2], 10);
  const dateObj = new Date(y, m - 1, d);
  const dias = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
  const meses = [
    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
  ];
  const nombreDia = dias[dateObj.getDay()] || "";
  const nombreMes = meses[m - 1] || "";
  return `${nombreDia} ${d} de ${nombreMes}`;
}

// Helper: Obtener nombre del mes a partir de YYYY-MM
function formatMesNombre(yyyyMm: string): string {
  if (!yyyyMm || !yyyyMm.includes("-")) return "";
  const parts = yyyyMm.split("-");
  const m = parseInt(parts[1], 10);
  const meses = [
    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
  ];
  return meses[m - 1] || yyyyMm;
}

// Helper: Verificar si una fecha es mañana
function isTomorrow(fechaIso: string): boolean {
  if (!fechaIso) return false;
  const hoy = new Date();
  const maniana = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + 1);
  const manianaStr = `${maniana.getFullYear()}-${String(maniana.getMonth() + 1).padStart(2, "0")}-${String(maniana.getDate()).padStart(2, "0")}`;
  return fechaIso === manianaStr;
}

// Helper: Verificar si una fecha es hoy
function isToday(fechaIso: string): boolean {
  if (!fechaIso) return false;
  const hoy = new Date();
  const hoyStr = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`;
  return fechaIso === hoyStr;
}

// Helper: Formatear servicios con su precio individual para mensajes de WhatsApp
function formatServiciosWhatsApp(
  t: {
    servicios?: string[];
    serviciosDetalle?: TrabajoServicioDetalle[];
    monto: number;
  },
  isMx = false
): string {
  // Caso 1: Tiene desglose estructurado con precios (serviciosDetalle)
  if (t.serviciosDetalle && t.serviciosDetalle.length > 0) {
    // Si sólo hay un servicio y no tenía precio cargado pero el trabajo tiene monto total
    if (
      t.serviciosDetalle.length === 1 &&
      (!t.serviciosDetalle[0].precio || t.serviciosDetalle[0].precio <= 0) &&
      t.monto > 0
    ) {
      const s = t.serviciosDetalle[0];
      const detalle =
        s.detalle?.trim() && !s.nombre.toLowerCase().includes(s.detalle.trim().toLowerCase())
          ? ` (${s.detalle.trim()})`
          : "";
      return `• ${s.nombre}${detalle}: *${formatCurrency(t.monto, false, isMx)}*`;
    }

    return t.serviciosDetalle
      .map((s) => {
        const detalle =
          s.detalle?.trim() && !s.nombre.toLowerCase().includes(s.detalle.trim().toLowerCase())
            ? ` (${s.detalle.trim()})`
            : "";
        if (s.precio && s.precio > 0) {
          return `• ${s.nombre}${detalle}: *${formatCurrency(s.precio, false, isMx)}*`;
        }
        return `• ${s.nombre}${detalle}`;
      })
      .join("\n");
  }

  // Caso 2: Tiene lista simple de strings (presupuestos o trabajos heredados)
  if (t.servicios && t.servicios.length > 0) {
    if (t.servicios.length === 1 && t.monto > 0 && !t.servicios[0].includes("$")) {
      return `• ${t.servicios[0]}: *${formatCurrency(t.monto, false, isMx)}*`;
    }

    return t.servicios
      .map((str) => {
        // Extraer precio si viene en formato "Nombre ($ 80.000)"
        const match = str.match(/^(.*?)\s*\(\$?\s*([\d\.\,]+)\s*\)$/);
        if (match) {
          const nombre = match[1].trim();
          const num = parseInt(match[2].replace(/[^\d]/g, ""), 10);
          if (!isNaN(num) && num > 0) {
            return `• ${nombre}: *${formatCurrency(num, false, isMx)}*`;
          }
        }
        return `• ${str}`;
      })
      .join("\n");
  }

  return t.monto > 0 ? `• Servicio General: *${formatCurrency(t.monto, false, isMx)}*` : "• Servicio General";
}

// Datos iniciales por taller: TODOS los talleres reales arrancan 100% en cero (limpios).
// Solo el modo demostración explícito ("demo-taller" / "demo") carga autos de prueba.
// AM Estética Vehicular ya tiene sus propios datos reales guardados en Supabase ("taller_am-centro-de-estetica-vehicular").
function getInitialData(slug: string): { trabajos: Trabajo[]; gastos: Gasto[]; presupuestos: PresupuestoGuardado[]; clientes?: ClienteFrecuente[] } {
  const clean = (slug || "").toLowerCase().trim();
  const isDemoMode = clean === "demo-taller" || clean === "demo";
  if (!isDemoMode) {
    return { trabajos: [], gastos: [], presupuestos: [], clientes: [] };
  }
  const hoy = new Date();
  const yyyy = hoy.getFullYear();
  const mm = String(hoy.getMonth() + 1).padStart(2, "0");
  const maniana = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + 1);
  const manianaStr = `${maniana.getFullYear()}-${String(maniana.getMonth() + 1).padStart(2, "0")}-${String(maniana.getDate()).padStart(2, "0")}`;

  const trabajosIniciales: Trabajo[] = [
    {
      id: "trabajo-demo-turno",
      fecha: manianaStr,
      horaTurno: "10:30",
      vehiculo: "BMW 320i M Sport",
      cliente: "Julián Castro",
      telefono: "1155443322",
      servicios: ["Tratamiento Cerámico 9H", "Lavado Técnico"],
      monto: 350000,
      senia: 100000,
      medioPago: "transferencia",
      estadoPago: "pendiente",
      estadoTrabajo: "agendado",
      notas: "Turno reservado con seña. Desea retirar al final de la tarde.",
    },
    {
      id: "trabajo-1",
      fecha: `${yyyy}-${mm}-04`,
      vehiculo: "Ford Ranger XLT",
      cliente: "Martín Rossi",
      telefono: "3534123456",
      servicios: ["Pulidos y Tratamientos", "Polarizados"],
      monto: 480000,
      medioPago: "cheque",
      chequeData: {
        nroCheque: "04829102",
        banco: "Banco Macro",
        fechaCobro: `${yyyy}-${mm}-28`,
        cobrado: false,
      },
      estadoPago: "pendiente",
      estadoTrabajo: "en_taller",
      notas: "Polarizado SunControl y tratamiento cerámico",
    },
    {
      id: "trabajo-2",
      fecha: `${yyyy}-${mm}-06`,
      vehiculo: "Toyota Hilux SRV",
      cliente: "Gonzalo V.",
      telefono: "3534789012",
      servicios: ["Limpiezas de Interior", "PPF Patentes / Zonas"],
      monto: 435000,
      medioPago: "transferencia",
      estadoPago: "cobrado",
      estadoTrabajo: "listo",
      notas: "Limpieza profunda de cuero y PPF en ambas chapas",
    },
    {
      id: "trabajo-3",
      fecha: `${yyyy}-${mm}-08`,
      vehiculo: "Volkswagen Vento 2.0 TSI",
      cliente: "Carlos M.",
      telefono: "3535987654",
      servicios: ["Pulidos y Tratamientos", "Pintura y Llantas"],
      monto: 520000,
      medioPago: "efectivo",
      estadoPago: "cobrado",
      estadoTrabajo: "entregado",
      notas: "Diamantado de las 4 ruedas y abrillantado general",
    },
  ];

  const gastosIniciales: Gasto[] = [
    {
      id: "gasto-1",
      fecha: `${yyyy}-${mm}-02`,
      categoria: "alquiler",
      concepto: "Alquiler Galpón Taller (Av. Colón)",
      monto: 320000,
      medioPago: "transferencia",
      notas: "Inmobiliaria Colón",
      esFijo: true,
    },
    {
      id: "gasto-2",
      fecha: `${yyyy}-${mm}-05`,
      categoria: "insumos",
      concepto: "Pastas de pulir, pads y cerámicos",
      monto: 145000,
      medioPago: "transferencia",
      notas: "Distribuidor Insumos Cba",
    },
    {
      id: "gasto-3",
      fecha: `${yyyy}-${mm}-07`,
      categoria: "internet",
      concepto: "Internet fibra óptica negocio",
      monto: 28000,
      medioPago: "efectivo",
      notas: "Abono mensual",
      esFijo: true,
    },
  ];

  const presupuestosIniciales: PresupuestoGuardado[] = [
    {
      id: "presupuesto-demo-1",
      fechaCreacion: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
      cliente: "Martín Rodríguez",
      telefono: "3534141738",
      vehiculo: "Volkswagen Polo 2004",
      tamanio: "mediano",
      servicios: ["Polarizados (SunControl & 3M)", "Sacabollos y Microbollos"],
      monto: 316000,
      estado: "pendiente",
      notas: "Consulta para coordinar ingreso la próxima semana.",
    },
  ];

  const clientesIniciales: ClienteFrecuente[] = [
    {
      id: "cli-demo-1",
      nombre: "Julián Castro",
      telefono: "1155443322",
      vehiculo: "BMW 320i M Sport",
    },
    {
      id: "cli-demo-2",
      nombre: "Martín Rossi",
      telefono: "3534123456",
      vehiculo: "Ford Ranger XLT",
    },
    {
      id: "cli-demo-3",
      nombre: "Gonzalo V.",
      telefono: "3534789012",
      vehiculo: "Toyota Hilux SRV",
    },
  ];

  return { trabajos: trabajosIniciales, gastos: gastosIniciales, presupuestos: presupuestosIniciales, clientes: clientesIniciales };
}

// Estilos visuales dinámicos según el estado del vehículo en el taller
function getEstadoCardClasses(estadoTrabajo?: EstadoTrabajo): string {
  switch (estadoTrabajo) {
    case "agendado":
      return "border-l-4 border-l-sky-400 bg-gradient-to-r from-sky-950/25 via-[#0f1728] to-[#0f1728] border-t border-r border-b border-sky-500/20 hover:border-sky-400/40 shadow-sm";
    case "en_taller":
      return "border-l-4 border-l-indigo-400 bg-gradient-to-r from-indigo-950/25 via-[#0f1728] to-[#0f1728] border-t border-r border-b border-indigo-500/20 hover:border-indigo-400/40 shadow-sm";
    case "listo":
      return "border-l-4 border-l-emerald-400 bg-gradient-to-r from-emerald-950/30 via-[#0f1728] to-[#0f1728] border-t border-r border-b border-emerald-500/35 hover:border-emerald-400/50 shadow-[0_0_16px_rgba(16,185,129,0.12)]";
    case "entregado":
      return "border-l-4 border-l-slate-600 bg-[#0c121e]/85 border-t border-r border-b border-slate-700/40 opacity-80 hover:opacity-100 shadow-sm";
    default:
      return "border-l-4 border-l-sky-500/40 bg-[#0f1728] border-sky-500/15 hover:border-sky-500/35 shadow-md";
  }
}

export default function TallerGestionPage() {
  const [biz, setBiz] = useState<Business>(DEFAULT_DEMO_BUSINESS);
  const [currentSlug, setCurrentSlug] = useState<string>("demo-taller");
  const [loading, setLoading] = useState<boolean>(true);
  const [formTipoVehiculo, setFormTipoVehiculo] = useState<VehiculoId>("auto");

  const isPlatinum = useMemo(
    () =>
      currentSlug.includes("platinum") ||
      biz.slug === "platinum-detallado-automotriz-a-domicilio",
    [currentSlug, biz.slug]
  );

  const isTheZone = useMemo(
    () =>
      currentSlug.includes("the-zone") ||
      currentSlug.includes("thezone") ||
      biz.slug === "the-zone-car-autospa-detailing",
    [currentSlug, biz.slug]
  );

  const isDemoMode = useMemo(
    () => currentSlug === "demo-taller" || currentSlug === "demo",
    [currentSlug]
  );

  const isAm = useMemo(
    () =>
      currentSlug === "am-centro-de-estetica-vehicular" ||
      biz.slug === "am-centro-de-estetica-vehicular",
    [currentSlug, biz.slug]
  );

  const isMcDetail = useMemo(
    () =>
      currentSlug === "mc-detail-detailing" ||
      currentSlug === "mc-detail" ||
      biz.slug === "mc-detail-detailing",
    [currentSlug, biz.slug]
  );

  const pushTargetSlug = useMemo(
    () =>
      isAm
        ? "am-centro-de-estetica-vehicular"
        : isMcDetail
        ? "mc-detail-detailing"
        : null,
    [isAm, isMcDetail]
  );
  const hasPushSupport = Boolean(pushTargetSlug);

  const [weekOffset, setWeekOffset] = useState<number>(0);
  const [notifSupported, setNotifSupported] = useState<boolean>(false);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>("default");
  const [pushActive, setPushActive] = useState<boolean>(false);

  const isMx = useMemo(
    () => isPlatinum || isTheZone || biz.pais === "MX" || biz.template === "mexico",
    [isPlatinum, isTheZone, biz.pais, biz.template]
  );

  const formatPesos = (monto: number, ocultar = false) =>
    formatCurrency(monto, ocultar, isMx);

  // Estados de datos principales
  const [trabajos, setTrabajos] = useState<Trabajo[]>([]);
  const [gastos, setGastos] = useState<Gasto[]>([]);
  const [syncStatus, setSyncStatus] = useState<"synced" | "saving" | "offline">("synced");
  const [ultimoEliminado, setUltimoEliminado] = useState<{
    tipo: "trabajo" | "gasto";
    itemTrabajo?: Trabajo;
    itemGasto?: Gasto;
  } | null>(null);
  const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const trabajosRef = useRef<Trabajo[]>([]);
  const gastosRef = useRef<Gasto[]>([]);
  const presupuestosRef = useRef<PresupuestoGuardado[]>([]);

  // Presupuestos enviados y pendientes de agendar turno
  const [presupuestos, setPresupuestos] = useState<PresupuestoGuardado[]>([]);
  const [filtroEstadoPresupuesto, setFiltroEstadoPresupuesto] = useState<"todos" | "pendiente" | "agendado" | "descartado">("todos");

  // Clientes frecuentes registrados y autocompletado
  const [clientes, setClientes] = useState<ClienteFrecuente[]>([]);
  const clientesRef = useRef<ClienteFrecuente[]>([]);
  const [mostrarSugerenciasClientes, setMostrarSugerenciasClientes] = useState<boolean>(false);

  // Modal Agendar Turno desde Presupuesto
  const [modalAgendarPresupuesto, setModalAgendarPresupuesto] = useState<PresupuestoGuardado | null>(null);
  const [agendarFecha, setAgendarFecha] = useState<string>("");
  const [agendarHora, setAgendarHora] = useState<string>("09:00");
  const [agendarSenia, setAgendarSenia] = useState<string>("");
  const [agendarMedioPago, setAgendarMedioPago] = useState<MedioPago>("efectivo");
  const [agendarEstadoPago, setAgendarEstadoPago] = useState<"pendiente" | "cobrado">("pendiente");
  const [agendarNotas, setAgendarNotas] = useState<string>("");

  // Modal Mensajes Rápidos de WhatsApp para un Trabajo
  const [trabajoWhatsAppModal, setTrabajoWhatsAppModal] = useState<Trabajo | null>(null);

  useEffect(() => {
    trabajosRef.current = trabajos;
  }, [trabajos]);

  useEffect(() => {
    gastosRef.current = gastos;
  }, [gastos]);

  useEffect(() => {
    presupuestosRef.current = presupuestos;
  }, [presupuestos]);

  useEffect(() => {
    clientesRef.current = clientes;
  }, [clientes]);

  // Pestaña activa: trabajos, presupuestos, gastos, cheques, balance
  const [activeTab, setActiveTab] = useState<"trabajos" | "presupuestos" | "gastos" | "cheques" | "balance">("trabajos");

  // Filtro de mes (formato YYYY-MM)
  const currentMonthStr = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  }, []);
  const [mesFiltro, setMesFiltro] = useState<string>(currentMonthStr);

  // Modo privacidad (ocultar montos para usar tablet frente al público)
  const [ocultarMontos, setOcultarMontos] = useState<boolean>(false);

  // Filtro por Estado del Trabajo (Turno, En taller, Listo, Entregado, Pendiente de pago)
  const [filtroEstadoTrabajo, setFiltroEstadoTrabajo] = useState<"todos" | EstadoTrabajo | "pendiente_pago">("todos");

  // Buscador de trabajos
  const [busquedaTrabajos, setBusquedaTrabajos] = useState<string>("");

  // Modales
  const [modalTrabajoOpen, setModalTrabajoOpen] = useState<boolean>(false);
  const [modalGastoOpen, setModalGastoOpen] = useState<boolean>(false);
  const [modalChequeOpen, setModalChequeOpen] = useState<boolean>(false);
  const [modalPresupuestoEditOpen, setModalPresupuestoEditOpen] = useState<boolean>(false);

  // Formulario de Cheque Directo
  const [formChequeBanco, setFormChequeBanco] = useState<string>("");
  const [formChequeNro, setFormChequeNro] = useState<string>("");
  const [formChequeMonto, setFormChequeMonto] = useState<string>("");
  const [formChequeFechaCobro, setFormChequeFechaCobro] = useState<string>("");
  const [formChequeConcepto, setFormChequeConcepto] = useState<string>("");
  const [formChequeCliente, setFormChequeCliente] = useState<string>("");
  const [formChequeTelefono, setFormChequeTelefono] = useState<string>("");
  const [formChequeNotas, setFormChequeNotas] = useState<string>("");
  const [modalInstallOpen, setModalInstallOpen] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Formulario de Trabajo (Crear o Editar)
  const [formTrabajoId, setFormTrabajoId] = useState<string | null>(null);
  const [formTrabajoFecha, setFormTrabajoFecha] = useState<string>("");
  const [formTrabajoHoraTurno, setFormTrabajoHoraTurno] = useState<string>("09:00");
  const [formTrabajoEstadoTrabajo, setFormTrabajoEstadoTrabajo] = useState<EstadoTrabajo>("agendado");
  const [formTrabajoEstadoPago, setFormTrabajoEstadoPago] = useState<"pendiente" | "cobrado">("pendiente");
  const [formTrabajoVehiculo, setFormTrabajoVehiculo] = useState<string>("");
  const [formTrabajoCliente, setFormTrabajoCliente] = useState<string>("");
  const [formTrabajoTelefono, setFormTrabajoTelefono] = useState<string>("");
  const [formServiciosList, setFormServiciosList] = useState<ServicioFormItem[]>([]);
  const [formTrabajoMonto, setFormTrabajoMonto] = useState<string>("");
  const [formTrabajoSenia, setFormTrabajoSenia] = useState<string>("");
  const [formTrabajoMedioPago, setFormTrabajoMedioPago] = useState<MedioPago>("efectivo");
  const [formTrabajoChequeNro, setFormTrabajoChequeNro] = useState<string>("");
  const [formTrabajoChequeBanco, setFormTrabajoChequeBanco] = useState<string>("");
  const [formTrabajoChequeVencimiento, setFormTrabajoChequeVencimiento] = useState<string>("");
  const [formTrabajoNotas, setFormTrabajoNotas] = useState<string>("");

  // Formulario de Gasto (Crear o Editar)
  const [formGastoId, setFormGastoId] = useState<string | null>(null);
  const [formGastoFecha, setFormGastoFecha] = useState<string>("");
  const [formGastoCategoria, setFormGastoCategoria] = useState<GastoCategoria>("insumos");
  const [formGastoConcepto, setFormGastoConcepto] = useState<string>("");
  const [formGastoMonto, setFormGastoMonto] = useState<string>("");
  const [formGastoMedioPago, setFormGastoMedioPago] = useState<"efectivo" | "transferencia" | "cheque">("transferencia");
  const [formGastoNotas, setFormGastoNotas] = useState<string>("");
  const [formGastoEsFijo, setFormGastoEsFijo] = useState<boolean>(false);

  // Formulario de Edición de Presupuesto
  const [formPresupuestoId, setFormPresupuestoId] = useState<string | null>(null);
  const [formPresupuestoCliente, setFormPresupuestoCliente] = useState<string>("");
  const [formPresupuestoTelefono, setFormPresupuestoTelefono] = useState<string>("");
  const [formPresupuestoVehiculo, setFormPresupuestoVehiculo] = useState<string>("");
  const [formPresupuestoMonto, setFormPresupuestoMonto] = useState<string>("");
  const [formPresupuestoNotas, setFormPresupuestoNotas] = useState<string>("");
  const [formPresupuestoServicios, setFormPresupuestoServicios] = useState<string>("");
  const [formPresupuestoEstado, setFormPresupuestoEstado] = useState<"pendiente" | "agendado" | "descartado">("pendiente");

  const showToast = (msg: string, durationMs = 3500) => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToastMsg(msg);
    toastTimeoutRef.current = setTimeout(() => {
      setToastMsg(null);
      setUltimoEliminado(null);
    }, durationMs);
  };

  const handleDeshacer = () => {
    if (!ultimoEliminado) return;
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);

    if (ultimoEliminado.tipo === "trabajo" && ultimoEliminado.itemTrabajo) {
      const restaurado = [ultimoEliminado.itemTrabajo, ...trabajosRef.current];
      // Si el trabajo restaurado vino de un presupuesto, volver a marcar el presupuesto como "agendado"
      let presRestaurados = presupuestosRef.current;
      const presId = ultimoEliminado.itemTrabajo.presupuestoId;
      if (presId) {
        presRestaurados = presupuestosRef.current.map((p) =>
          p.id === presId ? { ...p, estado: "agendado" as const, trabajoId: ultimoEliminado.itemTrabajo?.id } : p
        );
      }
      guardarDatos(restaurado, gastosRef.current, presRestaurados);
      setToastMsg(`✅ ${ultimoEliminado.itemTrabajo.vehiculo} recuperado con éxito.`);
    } else if (ultimoEliminado.tipo === "gasto" && ultimoEliminado.itemGasto) {
      const restaurado = [ultimoEliminado.itemGasto, ...gastosRef.current];
      guardarGastos(restaurado);
      setToastMsg(`✅ Gasto "${ultimoEliminado.itemGasto.concepto}" recuperado.`);
    }

    setUltimoEliminado(null);
    toastTimeoutRef.current = setTimeout(() => setToastMsg(null), 3000);
  };

  // Restaurar datos de prueba para la Demo interactiva
  const handleResetearDemo = async () => {
    if (
      !confirm(
        "¿Querés restaurar los autos y gastos de muestra originales de la Demo? Se restablecerán los datos limpios para mostrar."
      )
    )
      return;
    const init = getInitialData("demo-taller");
    await saveTallerCloudData("demo-taller", init);
    setTrabajos(init.trabajos);
    setGastos(init.gastos);
    setPresupuestos(init.presupuestos);
    setClientes(init.clientes || []);
    showToast("✨ Datos de prueba de la Demo restaurados con éxito.");
  };

  // Guardar de forma sincronizada en Supabase (Nube) y LocalStorage (Caché local)
  const guardarDatos = async (
    nuevosTrabajos: Trabajo[],
    nuevosGastos: Gasto[],
    nuevosPresupuestos?: PresupuestoGuardado[],
    nuevosClientes?: ClienteFrecuente[]
  ) => {
    const presToSave = nuevosPresupuestos !== undefined ? nuevosPresupuestos : presupuestosRef.current;
    const clientesToSave = nuevosClientes !== undefined ? nuevosClientes : clientesRef.current;
    setTrabajos(nuevosTrabajos);
    setGastos(nuevosGastos);
    if (nuevosPresupuestos !== undefined) {
      setPresupuestos(nuevosPresupuestos);
    }
    if (nuevosClientes !== undefined) {
      setClientes(nuevosClientes);
    }
    setSyncStatus("saving");
    const res = await saveTallerCloudData(currentSlug, {
      trabajos: nuevosTrabajos,
      gastos: nuevosGastos,
      presupuestos: presToSave,
      clientes: clientesToSave,
    });
    if (res.success) {
      setSyncStatus("synced");
    } else {
      setSyncStatus("offline");
      showToast("⚠️ Guardado en este equipo (sin internet a la base de datos)");
    }
  };

  const guardarTrabajos = (nuevos: Trabajo[], nuevosClientes?: ClienteFrecuente[]) => {
    guardarDatos(nuevos, gastosRef.current, presupuestosRef.current, nuevosClientes);
  };

  const guardarGastos = (nuevos: Gasto[]) => {
    guardarDatos(trabajosRef.current, nuevos, presupuestosRef.current);
  };

  const guardarPresupuestos = (nuevos: PresupuestoGuardado[]) => {
    guardarDatos(trabajosRef.current, gastosRef.current, nuevos);
  };

  // Escuchar si viene de la URL con ?agendar=ID para abrir el modal automáticamente
  useEffect(() => {
    if (typeof window !== "undefined" && presupuestos.length > 0) {
      const urlParams = new URLSearchParams(window.location.search);
      const agendarId = urlParams.get("agendar");
      if (agendarId) {
        const found = presupuestos.find((p) => p.id === agendarId);
        if (found && found.estado === "pendiente") {
          handleAbrirModalAgendar(found);
          const newUrl = window.location.pathname + `?slug=${encodeURIComponent(currentSlug)}`;
          window.history.replaceState({}, "", newUrl);
        }
      }
    }
  }, [presupuestos, currentSlug]);

  // Generadores de Mensajes de WhatsApp con Desglose Individual de Servicios y Señas / Anticipos
  const getMensajeConfirmacionTurno = (t: Trabajo) => {
    const saludo = t.cliente ? `¡Hola ${t.cliente}!` : "¡Hola!";
    const serviciosTexto = formatServiciosWhatsApp(t, isMx);

    if (isMx) {
      const anticipoTexto =
        t.senia && t.senia > 0
          ? `• *Total cotizado:* ${formatPesos(t.monto)}\n• *Anticipo registrado:* - ${formatPesos(t.senia)}\n• *Saldo a liquidar al finalizar:* *${formatPesos(Math.max(0, t.monto - t.senia))}*`
          : `• *Total:* ${formatPesos(t.monto)}`;

      const lugarTexto = isPlatinum
        ? `• *Modalidad:* Servicio a domicilio en ${biz.ciudad || "Querétaro"}\n`
        : biz.direccion
        ? `• *Ubicación:* ${biz.direccion}, ${biz.ciudad}\n`
        : "";

      return `${saludo} Te confirmamos tu cita para tu *${t.vehiculo}* con *${biz.nombre}*.

• *Fecha programada:* ${formatFechaConDia(t.fecha)}
• *Horario:* ${t.horaTurno || "09:00"} hrs
• *Servicios a realizar:*
${serviciosTexto}
${anticipoTexto}
${lugarTexto}
¡Muchas gracias por tu confianza! Cualquier duda puedes escribirnos por este medio.`;
    }

    const seniaTexto =
      t.senia && t.senia > 0
        ? `• *Total presupuestado:* ${formatPesos(t.monto)}\n• *Seña entregada:* - ${formatPesos(t.senia)}\n• *Saldo a abonar al retirar:* *${formatPesos(Math.max(0, t.monto - t.senia))}*`
        : `• *Total:* ${formatPesos(t.monto)}`;

    return `${saludo} Te confirmamos el turno para tu *${t.vehiculo}* en *${biz.nombre}*.

• *Fecha de ingreso:* ${formatFechaConDia(t.fecha)}
• *Horario:* ${t.horaTurno || "09:00"} hs
• *Trabajos a realizar:*
${serviciosTexto}
${seniaTexto}
${biz.direccion ? `• *Taller:* ${biz.direccion}, ${biz.ciudad}\n` : ""}
¡Te esperamos! Cualquier consulta podés escribirnos por acá.`;
  };

  const getMensajeRecordatorioTurno = (t: Trabajo) => {
    const saludo = t.cliente ? `¡Hola ${t.cliente}!` : "¡Hola!";
    const serviciosTexto = formatServiciosWhatsApp(t, isMx);

    if (isMx) {
      const anticipoTexto =
        t.senia && t.senia > 0
          ? `• *Total:* ${formatPesos(t.monto)}\n• *Anticipo:* - ${formatPesos(t.senia)}\n• *Saldo pendiente:* *${formatPesos(Math.max(0, t.monto - t.senia))}*`
          : `• *Total:* ${formatPesos(t.monto)}`;

      const lugarTexto = isPlatinum
        ? `• *Modalidad:* Servicio a domicilio en ${biz.ciudad || "Querétaro"}\n`
        : biz.direccion
        ? `• *Ubicación:* ${biz.direccion}, ${biz.ciudad}\n`
        : "";

      return `${saludo} Te recordamos que mañana ${formatFechaConDia(t.fecha)} a las *${t.horaTurno || "09:00"} hrs* tenemos agendado el servicio para tu *${t.vehiculo}* con *${biz.nombre}*.

• *Servicios:*
${serviciosTexto}
${anticipoTexto}
${lugarTexto}
Por favor confírmanos con un "SÍ" por este medio. ¡Muchas gracias!`;
    }

    const seniaTexto =
      t.senia && t.senia > 0
        ? `• *Total:* ${formatPesos(t.monto)}\n• *Seña entregada:* - ${formatPesos(t.senia)}\n• *Saldo al retirar:* *${formatPesos(Math.max(0, t.monto - t.senia))}*`
        : `• *Total:* ${formatPesos(t.monto)}`;

    return `${saludo} Te recordamos que mañana ${formatFechaConDia(t.fecha)} a las *${t.horaTurno || "09:00"} hs* ingresa tu *${t.vehiculo}* a *${biz.nombre}*.

• *Trabajos:*
${serviciosTexto}
${seniaTexto}
${biz.direccion ? `• *Taller:* ${biz.direccion}, ${biz.ciudad}\n` : ""}
Por favor avisanos con un "SÍ" para confirmar la recepción del vehículo. ¡Muchas gracias!`;
  };

  const getMensajeAutoListo = (t: Trabajo) => {
    const saludo = t.cliente ? `¡Hola ${t.cliente}!` : "¡Hola!";
    const serviciosTexto = formatServiciosWhatsApp(t, isMx);

    if (isMx) {
      const estado = t.estadoPago === "cobrado" ? "Pagado" : "Pendiente de pago";
      let detalleCobro = `• *Total:* ${formatPesos(t.monto)} (${estado} - ${t.medioPago.toUpperCase()})`;
      if (t.senia && t.senia > 0) {
        const resta = Math.max(0, t.monto - t.senia);
        if (t.estadoPago === "cobrado") {
          detalleCobro = `• *Total:* ${formatPesos(t.monto)}\n• *Anticipo:* - ${formatPesos(t.senia)}\n• *Estado:* Totalmente liquidado (${t.medioPago.toUpperCase()})`;
        } else {
          detalleCobro = `• *Total:* ${formatPesos(t.monto)}\n• *Anticipo:* - ${formatPesos(t.senia)}\n• *Saldo a liquidar:* *${formatPesos(resta)}* (${t.medioPago.toUpperCase()})`;
        }
      }

      return `${saludo} Te avisamos que el detallado de tu *${t.vehiculo}* con *${biz.nombre}* ha quedado terminado y listo.

• *Servicios realizados:*
${serviciosTexto}
${detalleCobro}

¡Quedó impecable! Muchas gracias por tu preferencia.`;
    }

    const estado = t.estadoPago === "cobrado" ? "Abonado" : "Pendiente de pago";

    let detalleCobro = `• *Total:* ${formatPesos(t.monto)} (${estado} - ${t.medioPago.toUpperCase()})`;
    if (t.senia && t.senia > 0) {
      const resta = Math.max(0, t.monto - t.senia);
      if (t.estadoPago === "cobrado") {
        detalleCobro = `• *Total:* ${formatPesos(t.monto)}\n• *Seña entregada:* - ${formatPesos(t.senia)}\n• *Estado:* Totalmente abonado (${t.medioPago.toUpperCase()})`;
      } else {
        detalleCobro = `• *Total:* ${formatPesos(t.monto)}\n• *Seña entregada:* - ${formatPesos(t.senia)}\n• *Saldo a abonar al retirar:* *${formatPesos(resta)}* (${t.medioPago.toUpperCase()})`;
      }
    }

    return `${saludo} Te avisamos que tu *${t.vehiculo}* ya está terminado y listo para retirar en *${biz.nombre}*.

• *Trabajos realizados:*
${serviciosTexto}
${detalleCobro}
${biz.direccion ? `• *Taller:* ${biz.direccion}, ${biz.ciudad}\n` : ""}
¡Quedó impecable! Podés pasar a retirarlo cuando gustes. ¡Muchas gracias!`;
  };

  const getMensajeDetalleTrabajo = (t: Trabajo) => {
    const saludo = t.cliente ? `¡Hola ${t.cliente}!` : "¡Hola!";
    const serviciosTexto = formatServiciosWhatsApp(t, isMx);

    if (isMx) {
      const estado = t.estadoPago === "cobrado" ? "Pagado" : "Pendiente de pago";
      let detalleCobro = `*Total:* ${formatPesos(t.monto)} (${estado} - ${t.medioPago.toUpperCase()})`;
      if (t.senia && t.senia > 0) {
        const resta = Math.max(0, t.monto - t.senia);
        if (t.estadoPago === "cobrado") {
          detalleCobro = `*Total:* ${formatPesos(t.monto)}\n*Anticipo:* - ${formatPesos(t.senia)}\n*Estado:* Totalmente liquidado (${t.medioPago.toUpperCase()})`;
        } else {
          detalleCobro = `*Total:* ${formatPesos(t.monto)}\n*Anticipo:* - ${formatPesos(t.senia)}\n*Saldo pendiente:* *${formatPesos(resta)}* (${t.medioPago.toUpperCase()})`;
        }
      }

      return `${saludo} Te compartimos el resumen de tu servicio con *${biz.nombre}*.

*Vehículo:* ${t.vehiculo}
*Servicios:*
${serviciosTexto}
${detalleCobro}
${t.notas ? `• Nota: ${t.notas}\n` : ""}
¡Quedamos a tus órdenes para cualquier duda! Muchas gracias.`;
    }

    const estado = t.estadoPago === "cobrado" ? "Abonado" : "Pendiente de pago";

    let detalleCobro = `*Total:* ${formatPesos(t.monto)} (${estado} - ${t.medioPago.toUpperCase()})`;
    if (t.senia && t.senia > 0) {
      const resta = Math.max(0, t.monto - t.senia);
      if (t.estadoPago === "cobrado") {
        detalleCobro = `*Total:* ${formatPesos(t.monto)}\n*Seña abonada:* - ${formatPesos(t.senia)}\n*Estado:* Totalmente abonado (${t.medioPago.toUpperCase()})`;
      } else {
        detalleCobro = `*Total:* ${formatPesos(t.monto)}\n*Seña abonada:* - ${formatPesos(t.senia)}\n*Saldo a abonar al retirar:* *${formatPesos(resta)}* (${t.medioPago.toUpperCase()})`;
      }
    }

    return `${saludo} Te escribimos desde *${biz.nombre}*.

*Vehículo:* ${t.vehiculo}
*Trabajos:*
${serviciosTexto}
${detalleCobro}
${t.notas ? `• Nota: ${t.notas}\n` : ""}${biz.direccion ? `• Taller: ${biz.direccion}, ${biz.ciudad}\n` : ""}
¡Quedamos a tu disposición por cualquier consulta! Muchas gracias.`;
  };

  const enviarWhatsAppDirecto = (t: Trabajo, texto: string) => {
    const cleanPhone = cleanWhatsAppPhone(t.telefono, isMx);
    const url = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(texto)}`
      : `https://wa.me/?text=${encodeURIComponent(texto)}`;
    window.open(url, "_blank");
  };

  const copiarTextoMensaje = (texto: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(texto);
      showToast("✨ ¡Texto copiado al portapapeles!");
    }
  };

  // Manejo de Agendar Turno desde Presupuesto
  const handleAbrirModalAgendar = (p: PresupuestoGuardado) => {
    setModalAgendarPresupuesto(p);
    const hoy = new Date();
    const maniana = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + 1);
    const manianaStr = `${maniana.getFullYear()}-${String(maniana.getMonth() + 1).padStart(2, "0")}-${String(maniana.getDate()).padStart(2, "0")}`;
    setAgendarFecha(manianaStr);
    setAgendarHora("09:00");
    setAgendarSenia(p.senia ? p.senia.toString() : "");
    setAgendarMedioPago("efectivo");
    setAgendarEstadoPago("pendiente");
    setAgendarNotas(p.notas || "");
  };

  const handleConfirmarTurnoPresupuesto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalAgendarPresupuesto) return;

    const seniaNum = parseFloat(agendarSenia.replace(/[^\d]/g, "")) || 0;

    const nuevoTrabajo: Trabajo = {
      id: `trabajo-${Date.now()}`,
      fecha: agendarFecha || new Date().toISOString().split("T")[0],
      horaTurno: agendarHora || "09:00",
      vehiculo: autoCapitalizarTexto(modalAgendarPresupuesto.vehiculo),
      cliente: modalAgendarPresupuesto.cliente ? autoCapitalizarTexto(modalAgendarPresupuesto.cliente) : undefined,
      telefono: modalAgendarPresupuesto.telefono,
      servicios: modalAgendarPresupuesto.servicios,
      serviciosDetalle:
        modalAgendarPresupuesto.servicios.length === 1 && modalAgendarPresupuesto.monto > 0
          ? [{ nombre: modalAgendarPresupuesto.servicios[0], precio: modalAgendarPresupuesto.monto }]
          : undefined,
      monto: modalAgendarPresupuesto.monto,
      senia: seniaNum > 0 ? seniaNum : undefined,
      medioPago: agendarMedioPago,
      estadoPago: agendarEstadoPago,
      estadoTrabajo: "agendado",
      notas: agendarNotas || modalAgendarPresupuesto.notas,
      presupuestoId: modalAgendarPresupuesto.id,
    };

    // Actualizar también en la libreta de clientes frecuentes
    let nuevosClientes = [...clientesRef.current];
    if (modalAgendarPresupuesto.cliente) {
      const cliNombre = autoCapitalizarTexto(modalAgendarPresupuesto.cliente);
      const key = cliNombre.toLowerCase();
      const idx = nuevosClientes.findIndex((c) => c.nombre.trim().toLowerCase() === key);
      const clienteActualizado: ClienteFrecuente = {
        id: idx >= 0 ? nuevosClientes[idx].id : `cli-${Date.now()}`,
        nombre: cliNombre,
        telefono: modalAgendarPresupuesto.telefono || (idx >= 0 ? nuevosClientes[idx].telefono : undefined),
        vehiculo: autoCapitalizarTexto(modalAgendarPresupuesto.vehiculo),
        fechaUltima: nuevoTrabajo.fecha,
      };
      if (idx >= 0) {
        nuevosClientes[idx] = clienteActualizado;
      } else {
        nuevosClientes = [clienteActualizado, ...nuevosClientes];
      }
    }

    const updatedTrabajos = [nuevoTrabajo, ...trabajos];
    const updatedPresupuestos = presupuestos.map((p) =>
      p.id === modalAgendarPresupuesto.id
        ? { ...p, estado: "agendado" as const, trabajoId: nuevoTrabajo.id }
        : p
    );

    guardarDatos(updatedTrabajos, gastos, updatedPresupuestos, nuevosClientes);

    const nuevoMes = (agendarFecha || new Date().toISOString().split("T")[0]).slice(0, 7);
    if (nuevoMes !== mesFiltro) {
      setMesFiltro(nuevoMes);
    }
    setFiltroEstadoTrabajo("todos");

    // Mensaje formal de confirmación de turno por WhatsApp
    const textoConfirmacion = getMensajeConfirmacionTurno(nuevoTrabajo);
    enviarWhatsAppDirecto(nuevoTrabajo, textoConfirmacion);

    setModalAgendarPresupuesto(null);
    showToast(`📅 ¡Turno agendado para ${modalAgendarPresupuesto.vehiculo}!`);
  };

  const handleDescartarPresupuesto = (id: string) => {
    const updated = presupuestos.map((p) =>
      p.id === id ? { ...p, estado: "descartado" as const } : p
    );
    guardarPresupuestos(updated);
    showToast("Presupuesto marcado como descartado.");
  };

  const handleRecuperarPresupuesto = (id: string) => {
    const updated = presupuestos.map((p) =>
      p.id === id ? { ...p, estado: "pendiente" as const } : p
    );
    guardarPresupuestos(updated);
    showToast("Presupuesto reabierto como pendiente.");
  };

  const handleEliminarPresupuesto = (id: string) => {
    const target = presupuestos.find((p) => p.id === id);
    if (!target) return;

    if (window.confirm(`¿Seguro que querés eliminar el presupuesto de "${target.cliente || target.vehiculo}"?`)) {
      const updated = presupuestos.filter((p) => p.id !== id);
      guardarPresupuestos(updated);
      showToast(`🗑️ Presupuesto de ${target.vehiculo} eliminado.`);
    }
  };

  // Abrir modal para EDITAR PRESUPUESTO
  const handleAbrirModalEditarPresupuesto = (p: PresupuestoGuardado) => {
    setFormPresupuestoId(p.id);
    setFormPresupuestoCliente(p.cliente || "");
    setFormPresupuestoTelefono(p.telefono || "");
    setFormPresupuestoVehiculo(p.vehiculo || "");
    setFormPresupuestoMonto(p.monto ? p.monto.toString() : "");
    setFormPresupuestoNotas(p.notas || "");
    setFormPresupuestoServicios(p.servicios && p.servicios.length > 0 ? p.servicios.join("\n") : "");
    setFormPresupuestoEstado(p.estado);
    setModalPresupuestoEditOpen(true);
  };

  // Guardar cambios en PRESUPUESTO
  const handleGuardarPresupuestoEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formPresupuestoVehiculo.trim() && !formPresupuestoCliente.trim()) {
      showToast("⚠️ Ingresá al menos el vehículo o el cliente.");
      return;
    }
    const montoNum = parseFloat(formPresupuestoMonto.replace(/[^\d]/g, "")) || 0;
    const listaServicios = formPresupuestoServicios
      .split("\n")
      .map((s) => s.trim().replace(/^[•\-\*]\s*/, ""))
      .filter((s) => s.length > 0);

    const actualizados = presupuestos.map((p) =>
      p.id === formPresupuestoId
        ? {
            ...p,
            cliente: autoCapitalizarTexto(formPresupuestoCliente),
            telefono: formPresupuestoTelefono.trim(),
            vehiculo: autoCapitalizarTexto(formPresupuestoVehiculo),
            monto: montoNum,
            notas: formPresupuestoNotas.trim() || undefined,
            servicios: listaServicios.length > 0 ? listaServicios : ["Servicio personalizado"],
            estado: formPresupuestoEstado,
          }
        : p
    );

    guardarPresupuestos(actualizados);
    setModalPresupuestoEditOpen(false);
    showToast(`✅ Presupuesto de ${formPresupuestoVehiculo.trim() || "cliente"} modificado con éxito.`);
  };

  // 1. Cargar datos del taller por Slug y sincronizar en Tiempo Real
  useEffect(() => {
    let unsubscribe: (() => void) | null = null;

    async function loadWorkshop() {
      try {
        let defaultFallback = "demo-taller";
        if (typeof window !== "undefined") {
          const host = (window.location.hostname || "").toLowerCase();
          if (host.includes("amesteticavehicular")) {
            defaultFallback = "am-centro-de-estetica-vehicular";
          }
        }
        const slug = resolveWorkshopSlug(defaultFallback);
        setCurrentSlug(slug);

        const isDemo = slug === "demo-taller" || slug === "demo";
        if (isDemo) {
          setBiz({
            ...DEFAULT_DEMO_BUSINESS,
            slug: "demo-taller",
            nombre: "Panel de Taller Demo",
            ciudad: "Demostración Interactiva",
            direccion: "Modo Prueba para Talleres",
            telefono: "+54 9 11 0000-0000",
            whatsapp: "5491100000000",
          });
        } else {
          // Supabase o API para info general del taller
          const sbData = await getBusinessData(slug);
          if (sbData && sbData.nombre) {
            setBiz(sbData);
          } else {
            const res = await fetch(`/api/workshops?slug=${encodeURIComponent(slug)}`);
            if (res.ok) {
              const data = await res.json();
              setBiz(data);
            }
          }
        }

        // Paso A: Cargar inmediatamente de caché local (para 0ms de espera visual)
        const storageKeyTrabajos = getTallerLocalKey(slug, "trabajos");
        const storageKeyGastos = getTallerLocalKey(slug, "gastos");
        const storageKeyPresupuestos = getTallerLocalKey(slug, "presupuestos");
        const savedTrabajos = localStorage.getItem(storageKeyTrabajos);
        const savedGastos = localStorage.getItem(storageKeyGastos);
        const savedPresupuestos = localStorage.getItem(storageKeyPresupuestos);

        if (savedTrabajos !== null || savedGastos !== null || savedPresupuestos !== null) {
          try {
            if (savedTrabajos !== null) setTrabajos(JSON.parse(savedTrabajos));
            if (savedGastos !== null) setGastos(JSON.parse(savedGastos));
            if (savedPresupuestos !== null) setPresupuestos(JSON.parse(savedPresupuestos));
          } catch (err) {
            // ignore
          }
        } else {
          const init = getInitialData(slug);
          setTrabajos(init.trabajos);
          setGastos(init.gastos);
          setPresupuestos(init.presupuestos);
        }

        // Paso B: Conectar a la base de datos en la nube (Supabase)
        setSyncStatus("saving");
        const cloudData = await fetchTallerCloudData(slug);
        if (cloudData && Array.isArray(cloudData.trabajos) && Array.isArray(cloudData.gastos)) {
          setTrabajos(cloudData.trabajos);
          setGastos(cloudData.gastos);
          // Si en la nube existe el array de presupuestos (incluso vacío si el usuario los borró todos), respetarlo estrictamente
          if (Array.isArray(cloudData.presupuestos)) {
            setPresupuestos(cloudData.presupuestos);
          } else {
            setPresupuestos([]);
          }
          if (Array.isArray(cloudData.clientes)) {
            setClientes(cloudData.clientes);
          } else {
            setClientes([]);
          }
          setSyncStatus("synced");
        } else {
          // Si es la primera vez que entra, sembramos en la base de datos
          const init = getInitialData(slug);
          await saveTallerCloudData(slug, init);
          setTrabajos(init.trabajos);
          setGastos(init.gastos);
          setPresupuestos(init.presupuestos);
          setClientes(init.clientes || []);
          setSyncStatus("synced");
        }

        // Paso C: Suscribirse en Tiempo Real (si alguien borra/agrega en celu, se refleja en tablet)
        unsubscribe = subscribeToTallerRealtime(slug, (fresh) => {
          setTrabajos(fresh.trabajos);
          setGastos(fresh.gastos);
          if (Array.isArray(fresh.presupuestos)) {
            setPresupuestos(fresh.presupuestos);
          }
          if (Array.isArray(fresh.clientes)) {
            setClientes(fresh.clientes);
          }
          setSyncStatus("synced");
          showToast("🔄 Sincronizado en vivo con otro dispositivo");
        });
      } catch (e) {
        console.error("Error al cargar datos del taller:", e);
        setSyncStatus("offline");
      } finally {
        setLoading(false);
      }
    }

    loadWorkshop();

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // Push Notifications + Pizarra Semanal para AM Estética Vehicular
  const todayIso = useMemo(() => toLocalIsoDate(new Date()), []);
  const tomorrowIso = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return toLocalIsoDate(d);
  }, []);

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
      const iso = toLocalIsoDate(d);
      const items = trabajos
        .filter(
          (t) =>
            t.fecha === iso &&
            t.estadoTrabajo !== "entregado" &&
            !(t.medioPago === "cheque" && t.servicios.length === 1 && t.servicios[0] === "Cheque en Cartera")
        )
        .sort((a, b) => (a.horaTurno || "99:99").localeCompare(b.horaTurno || "99:99"));

      if (i === 6 && items.length === 0) continue;

      days.push({
        iso,
        diaCorto: DIAS_PIZARRA_CORTOS[d.getDay()],
        numeroDia: d.getDate(),
        mesCorto: MESES_PIZARRA_CORTOS[d.getMonth()],
        isToday: iso === todayIso,
        isTomorrow: iso === tomorrowIso,
        items,
      });
    }
    return days;
  }, [weekOffset, trabajos, todayIso, tomorrowIso]);

  const turnosManianaPendientesAm = useMemo(
    () =>
      trabajos
        .filter(
          (t) =>
            t.fecha === tomorrowIso &&
            t.estadoTrabajo === "agendado" &&
            !t.recordatorioEnviado
        )
        .sort((a, b) => (a.horaTurno || "99:99").localeCompare(b.horaTurno || "99:99")),
    [trabajos, tomorrowIso]
  );

  const turnosManianaAvisadosAm = useMemo(
    () =>
      trabajos.filter(
        (t) =>
          t.fecha === tomorrowIso &&
          t.estadoTrabajo === "agendado" &&
          t.recordatorioEnviado
      ),
    [trabajos, tomorrowIso]
  );

  const postTallerPushSubscription = async (sub: PushSubscription) => {
    if (!pushTargetSlug) return;
    const cleanBizName = isMcDetail
      ? "Mc Detail"
      : biz.nombre || "AM Estética Vehicular";
    try {
      await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: pushTargetSlug,
          subscription: sub.toJSON(),
          tz: Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Argentina/Buenos_Aires",
          country: "AR",
          path: typeof window !== "undefined" ? window.location.pathname : isMcDetail ? "/taller" : "/panel-caja-1611",
          bizName: cleanBizName,
        }),
      });
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!pushTargetSlug) return;
    if (typeof window === "undefined") return;
    if ("Notification" in window) {
      setNotifSupported(true);
      setNotifPermission(Notification.permission);
    } else {
      // En iOS Safari sin instalar a inicio, mostramos igual el botón para guiarlo a instalar la PWA
      setNotifSupported(true);
    }
    if (!("serviceWorker" in navigator)) return;

    navigator.serviceWorker
      .register("/sw-sistema.js")
      .then(async () => {
        if (
          !("Notification" in window) ||
          Notification.permission !== "granted" ||
          !("PushManager" in window)
        ) {
          return;
        }
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
          setPushActive(true);
          await postTallerPushSubscription(sub);
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pushTargetSlug, biz.nombre]);

  const enableTallerPush = async () => {
    if (typeof window === "undefined" || !pushTargetSlug) return;
    if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
      setModalInstallOpen(true);
      showToast("📱 En iPhone primero agregá el panel a Pantalla de Inicio (Compartir → Agregar a inicio) y abrilo desde ahí.");
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
    if (perm !== "granted") {
      showToast("⚠️ Permiso bloqueado. Habilitá las notificaciones en los ajustes del navegador o teléfono.");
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
      await postTallerPushSubscription(sub);
      setPushActive(true);
      const res = await fetch("/api/push/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: pushTargetSlug,
          endpoint: sub.endpoint,
        }),
      });
      showToast(
        res.ok
          ? "🔔 ¡Alertas activadas! Te enviamos una notificación de prueba a este celu."
          : "🔔 Alertas activadas en este dispositivo."
      );
    } catch {
      showToast("⚠️ No se pudieron activar las notificaciones en este dispositivo.");
    }
  };

  // Si abre el panel tocando una notificación Push (?recordatorio=1 o postMessage del Service Worker)
  const openedFromPushRef = useRef(false);
  useEffect(() => {
    if (!hasPushSupport || typeof window === "undefined") return;
    if (!openedFromPushRef.current && trabajos.length > 0) {
      const params = new URLSearchParams(window.location.search);
      if (params.get("recordatorio") === "1") {
        openedFromPushRef.current = true;
        setActiveTab("trabajos");
        if (turnosManianaPendientesAm.length === 1) {
          setTrabajoWhatsAppModal(turnosManianaPendientesAm[0]);
        } else if (turnosManianaPendientesAm.length > 1 && !isAm) {
          setTrabajoWhatsAppModal(turnosManianaPendientesAm[0]);
        }
        const cleanUrl = window.location.pathname;
        window.history.replaceState({}, "", cleanUrl);
      }
    }
  }, [hasPushSupport, isAm, trabajos, turnosManianaPendientesAm]);

  useEffect(() => {
    if (!hasPushSupport || typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    const handler = (event: MessageEvent) => {
      if (event.data && event.data.type === "OPEN_REMINDER_MODAL") {
        setActiveTab("trabajos");
        if (isAm && turnosManianaPendientesAm.length > 1) return;
        const target =
          trabajos.find((t) => t.id === event.data.trabajoId) || turnosManianaPendientesAm[0];
        if (target) setTrabajoWhatsAppModal(target);
      }
    };
    navigator.serviceWorker.addEventListener("message", handler);
    return () => navigator.serviceWorker.removeEventListener("message", handler);
  }, [hasPushSupport, isAm, trabajos, turnosManianaPendientesAm]);

  // Lista de servicios sugeridos (usa los servicios reales del taller si existen)
  const serviciosOpciones = useMemo(() => {
    if (biz.servicios && biz.servicios.length > 0) {
      return biz.servicios.map((s) => s.nombre);
    }
    return SERVICIOS_SUGERIDOS_DEFAULT;
  }, [biz.servicios]);

  // Turnos agendados en otros meses distintos al mes seleccionado
  const turnosFuturosOtrosMeses = useMemo(() => {
    return trabajos.filter(
      (t) => t.estadoTrabajo === "agendado" && !t.fecha.startsWith(mesFiltro)
    );
  }, [trabajos, mesFiltro]);

  // Directorio unificado de clientes frecuentes (combina clientes guardados + historial de trabajos y presupuestos)
  const clientesDirectorio = useMemo(() => {
    const mapa = new Map<string, { nombre: string; telefono?: string; vehiculo?: string; fechaUltima?: string }>();

    // 1. Clientes explícitamente guardados en la libreta
    clientes.forEach((c) => {
      if (!c.nombre) return;
      const key = c.nombre.trim().toLowerCase();
      if (key) {
        mapa.set(key, {
          nombre: autoCapitalizarTexto(c.nombre),
          telefono: c.telefono?.trim(),
          vehiculo: c.vehiculo ? autoCapitalizarTexto(c.vehiculo) : undefined,
          fechaUltima: c.fechaUltima,
        });
      }
    });

    // 2. Historial de todos los trabajos registrados en cualquier mes
    trabajos.forEach((t) => {
      if (!t.cliente || !t.cliente.trim()) return;
      const key = t.cliente.trim().toLowerCase();
      const actual = mapa.get(key);
      if (!actual || (t.fecha && (!actual.fechaUltima || t.fecha > actual.fechaUltima))) {
        mapa.set(key, {
          nombre: autoCapitalizarTexto(t.cliente),
          telefono: t.telefono?.trim() || actual?.telefono,
          vehiculo: autoCapitalizarTexto(t.vehiculo) || actual?.vehiculo,
          fechaUltima: t.fecha || actual?.fechaUltima,
        });
      }
    });

    // 3. Clientes de presupuestos
    presupuestos.forEach((p) => {
      if (!p.cliente || !p.cliente.trim()) return;
      const key = p.cliente.trim().toLowerCase();
      const actual = mapa.get(key);
      if (!actual) {
        mapa.set(key, {
          nombre: autoCapitalizarTexto(p.cliente),
          telefono: p.telefono?.trim(),
          vehiculo: autoCapitalizarTexto(p.vehiculo),
          fechaUltima: p.fechaCreacion,
        });
      }
    });

    return Array.from(mapa.values()).sort((a, b) => a.nombre.localeCompare(b.nombre));
  }, [clientes, trabajos, presupuestos]);

  // Sugerencias de clientes en tiempo real mientras escribe en el formulario de trabajo
  const sugerenciasClientes = useMemo(() => {
    const q = formTrabajoCliente.trim().toLowerCase();
    if (q.length < 2) return [];
    return clientesDirectorio
      .filter(
        (c) =>
          c.nombre.toLowerCase().includes(q) ||
          (c.vehiculo && c.vehiculo.toLowerCase().includes(q)) ||
          (c.telefono && c.telefono.includes(q))
      )
      .slice(0, 5);
  }, [clientesDirectorio, formTrabajoCliente]);

  // Trabajos filtrados por mes actual y búsqueda
  const trabajosMes = useMemo(() => {
    return trabajos.filter((t) => {
      const matchMes = t.fecha.startsWith(mesFiltro);
      if (!matchMes) return false;
      if (!busquedaTrabajos.trim()) return true;
      const q = busquedaTrabajos.toLowerCase();
      return (
        t.vehiculo.toLowerCase().includes(q) ||
        (t.cliente && t.cliente.toLowerCase().includes(q)) ||
        t.servicios.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [trabajos, mesFiltro, busquedaTrabajos]);

  // Contadores de estados para los filtros rápidos (del mes seleccionado)
  const conteoAgendados = useMemo(() => trabajosMes.filter((t) => t.estadoTrabajo === "agendado").length, [trabajosMes]);
  const conteoEnTaller = useMemo(() => trabajosMes.filter((t) => (t.estadoTrabajo || "en_taller") === "en_taller").length, [trabajosMes]);
  const conteoListos = useMemo(() => trabajosMes.filter((t) => t.estadoTrabajo === "listo").length, [trabajosMes]);
  const conteoEntregados = useMemo(() => trabajosMes.filter((t) => t.estadoTrabajo === "entregado").length, [trabajosMes]);
  const conteoPendientesPago = useMemo(() => trabajosMes.filter((t) => t.estadoPago === "pendiente").length, [trabajosMes]);

  // Trabajos filtrados según el botón de estado seleccionado (del mes seleccionado)
  const trabajosMesFiltrados = useMemo(() => {
    return trabajosMes.filter((t) => {
      if (filtroEstadoTrabajo === "todos") return true;
      if (filtroEstadoTrabajo === "pendiente_pago") return t.estadoPago === "pendiente";
      const estadoActual = t.estadoTrabajo || "en_taller";
      return estadoActual === filtroEstadoTrabajo;
    });
  }, [trabajosMes, filtroEstadoTrabajo]);

  // Gastos filtrados por mes
  const gastosMes = useMemo(() => {
    return gastos.filter((g) => g.fecha.startsWith(mesFiltro));
  }, [gastos, mesFiltro]);

  // Gastos Fijos únicos registrados a lo largo del sistema
  const gastosFijosUnicos = useMemo(() => {
    const map = new Map<string, Gasto>();
    gastos.filter((g) => g.esFijo).forEach((g) => {
      const key = g.concepto.toLowerCase().trim();
      if (!map.has(key)) {
        map.set(key, g);
      }
    });
    return Array.from(map.values());
  }, [gastos]);

  // Gastos fijos que aún no están cargados en el mes seleccionado (mesFiltro)
  const gastosFijosFaltantesEnMes = useMemo(() => {
    const conceptosEnMes = new Set(
      gastosMes.map((g) => g.concepto.toLowerCase().trim())
    );
    return gastosFijosUnicos.filter(
      (gf) => !conceptosEnMes.has(gf.concepto.toLowerCase().trim())
    );
  }, [gastosFijosUnicos, gastosMes]);

  // Replicar gastos fijos en el mes actual con 1 clic
  const handleReplicarGastosFijosEnMes = () => {
    if (gastosFijosFaltantesEnMes.length === 0) return;
    const nuevos: Gasto[] = gastosFijosFaltantesEnMes.map((gf, idx) => {
      const diaOriginal = gf.fecha ? gf.fecha.split("-")[2] : "05";
      return {
        ...gf,
        id: `gasto-fijo-${Date.now()}-${idx}`,
        fecha: `${mesFiltro}-${diaOriginal}`,
        esFijo: true,
      };
    });
    guardarGastos([...nuevos, ...gastos]);
    showToast(`✅ ${nuevos.length} gasto(s) fijo(s) cargado(s) en ${mesFiltro}.`);
  };

  // Todos los cheques (en cartera y cobrados)
  const todosCheques = useMemo(() => {
    const list: {
      trabajoId: string;
      vehiculo: string;
      cliente?: string;
      monto: number;
      cheque: ChequeInfo;
    }[] = [];

    trabajos.forEach((t) => {
      if (t.medioPago === "cheque" && t.chequeData) {
        list.push({
          trabajoId: t.id,
          vehiculo: t.vehiculo,
          cliente: t.cliente,
          monto: t.monto,
          cheque: t.chequeData,
        });
      }
    });

    // Ordenar: primero los pendientes por fecha de cobro ascendente
    return list.sort((a, b) => {
      if (a.cheque.cobrado !== b.cheque.cobrado) {
        return a.cheque.cobrado ? 1 : -1;
      }
      return a.cheque.fechaCobro.localeCompare(b.cheque.fechaCobro);
    });
  }, [trabajos]);

  // Cheques pendientes
  const chequesPendientes = useMemo(() => {
    return todosCheques.filter((c) => !c.cheque.cobrado);
  }, [todosCheques]);

  // Métricas financieras del mes (Diferenciando Cobrado en Mano vs. Pendiente de Cobro, considerando señas)
  const metricas = useMemo(() => {
    const totalFacturado = trabajosMes.reduce((acc, t) => acc + t.monto, 0);
    const totalCobrado = trabajosMes.reduce((acc, t) => {
      if (t.estadoPago === "cobrado") return acc + t.monto;
      if (t.senia && t.senia > 0) return acc + t.senia;
      return acc;
    }, 0);
    const totalPendiente = trabajosMes.reduce((acc, t) => {
      if (t.estadoPago === "cobrado") return acc;
      const seniaVal = t.senia || 0;
      return acc + Math.max(0, t.monto - seniaVal);
    }, 0);
    const totalGastos = gastosMes.reduce((acc, g) => acc + g.monto, 0);

    // Ganancia real en mano (lo efectivamente cobrado menos los gastos)
    const gananciaNetaReal = totalCobrado - totalGastos;
    const margenReal = totalCobrado > 0 ? Math.round((gananciaNetaReal / totalCobrado) * 100) : 0;

    // Ganancia proyectada (al cobrar todo lo pendiente)
    const gananciaNetaProyectada = totalFacturado - totalGastos;
    const margenProyectado = totalFacturado > 0 ? Math.round((gananciaNetaProyectada / totalFacturado) * 100) : 0;

    const chequesEnCarteraMonto = chequesPendientes.reduce((acc, c) => acc + c.monto, 0);
    const cantPendientes = trabajosMes.filter((t) => t.estadoPago === "pendiente").length;
    const cantCobrados = trabajosMes.filter((t) => t.estadoPago === "cobrado").length;
    const totalAutos = trabajosMes.length;

    return {
      totalFacturado,
      totalCobrado,
      totalPendiente,
      totalGastos,
      gananciaNetaReal,
      margenReal,
      gananciaNetaProyectada,
      margenProyectado,
      // Compatibilidad con vistas previas
      totalIngresos: totalCobrado,
      gananciaNeta: gananciaNetaReal,
      margen: margenReal,
      chequesEnCarteraMonto,
      cantPendientes,
      cantCobrados,
      totalAutos,
    };
  }, [trabajosMes, gastosMes, chequesPendientes]);

  // Obtener catálogo base de servicios con sus precios preestablecidos (para Platinum usa en vivo su Cotizador Interactivo con las 5 tallas de vehículo)
  const getCatalogServiciosBase = (vehiculoTipo: VehiculoId = formTipoVehiculo): ServicioFormItem[] => {
    if (isPlatinum) {
      const catLabels: Record<string, string> = {
        combos: "Combos Estrella",
        interiores: "Interiores & Vapor",
        correccion: "Pulidos & Cerámico",
        "brillo-proteccion": "Brillo & Protección",
        mantenimiento: "Mantenimiento Express",
      };

      const rawServicios =
        biz.cotizador_platinum?.servicios && biz.cotizador_platinum.servicios.length > 0
          ? biz.cotizador_platinum.servicios
          : SERVICIOS_PLATINUM;

      // Deduplicar por id (ej. ceramic-shield) manteniendo el orden
      const seenIds = new Set<string>();
      const items: ServicioFormItem[] = [];

      for (const s of rawServicios) {
        if (seenIds.has(s.id)) continue;
        seenIds.add(s.id);
        const nombreLimpio = s.nombre.replace(/\s*UPDATE\s*/gi, "").trim();
        const precioTalla = s.precios?.[vehiculoTipo] ?? s.precios?.auto ?? 0;
        const num = typeof precioTalla === "number" && precioTalla > 0 ? precioTalla : 0;
        items.push({
          id: s.id,
          grupo: "servicio",
          categoriaLabel: catLabels[s.categoria] || "Tratamiento",
          nombre: nombreLimpio,
          precioNum: num,
          precioManual: num > 0 ? num.toString() : "",
          preciosPorVehiculo: s.precios,
          detalle: "",
          activo: false,
        });
      }

      const rawComplementos =
        biz.cotizador_platinum?.complementos && biz.cotizador_platinum.complementos.length > 0
          ? biz.cotizador_platinum.complementos
          : COMPLEMENTOS_PLATINUM;

      const existingNames = new Set(items.map((it) => it.nombre.toLowerCase().trim()));
      for (const c of rawComplementos) {
        // Evitar duplicar si ya está como servicio principal con el mismo concepto exacto
        if (c.id === "ceramico-interior-integral" && seenIds.has("ceramico-interior-integral-servicio")) {
          continue;
        }
        if (existingNames.has(c.nombre.toLowerCase().trim())) continue;

        let num = 0;
        let preciosMap: Partial<Record<VehiculoId, number | null>> | undefined = undefined;
        if (c.precioTipo === "fijo" && c.precioFijo) {
          num = c.precioFijo;
          preciosMap = {
            auto: c.precioFijo,
            suv2: c.precioFijo,
            pickup: c.precioFijo,
            suv3: c.precioFijo,
            van: c.precioFijo,
          };
        } else if (c.preciosVariables) {
          preciosMap = c.preciosVariables;
          const pv = c.preciosVariables[vehiculoTipo];
          num = typeof pv === "number" && pv > 0 ? pv : 0;
        }

        items.push({
          id: `addon-${c.id}`,
          grupo: "adicional",
          categoriaLabel: "Complemento / Extra",
          nombre: c.nombre,
          precioNum: num,
          precioManual: num > 0 ? num.toString() : "",
          preciosPorVehiculo: preciosMap,
          detalle: "",
          activo: false,
        });
      }

      return items;
    }

    if (isTheZone) {
      const items: ServicioFormItem[] = [];
      for (const p of PAQUETES_LAVADO) {
        items.push({
          id: p.id,
          grupo: "servicio",
          categoriaLabel: "Lavado",
          nombre: p.nombre,
          precioNum: p.precios.auto,
          precioManual: p.precios.auto.toString(),
          detalle: "",
          activo: false,
        });
      }
      items.push({
        id: "interiores-completo",
        grupo: "servicio",
        categoriaLabel: "Interiores",
        nombre: "Detallado Interior Completo",
        precioNum: 2500,
        precioManual: "2500",
        detalle: "",
        activo: false,
      });
      for (const d of DURACIONES_CERAMICO) {
        items.push({
          id: d.id,
          grupo: "servicio",
          categoriaLabel: "Cerámico",
          nombre: `Recubrimiento Cerámico (${d.duracion})`,
          precioNum: d.precios.auto,
          precioManual: d.precios.auto.toString(),
          detalle: "",
          activo: false,
        });
      }
      for (const x of PELICULAS_XPEL) {
        items.push({
          id: x.id,
          grupo: "servicio",
          categoriaLabel: "Películas XPEL",
          nombre: x.nombre,
          precioNum: x.precio,
          precioManual: x.precio.toString(),
          detalle: "",
          activo: false,
        });
      }
      for (const s of SERVICIOS_DETALLADO_LISTA) {
        const p = s.precios.auto ?? 0;
        items.push({
          id: s.id,
          grupo: "adicional",
          categoriaLabel: "Detallado",
          nombre: s.nombre,
          precioNum: p,
          precioManual: p > 0 ? p.toString() : "",
          detalle: "",
          activo: false,
        });
      }
      return items;
    }

    const rawList = biz.servicios && biz.servicios.length > 0
      ? biz.servicios
      : SERVICIOS_SUGERIDOS_DEFAULT.map((nom) => ({ nombre: nom, precio: "" }));
    return rawList.map((s) => {
      const nom = typeof s === "string" ? s : s.nombre;
      const precioStr = typeof s === "string" ? "" : (s.precio || "");
      const num = parseNumericPrice(precioStr);
      return {
        grupo: "servicio",
        nombre: nom,
        precioNum: num,
        precioManual: num > 0 ? num.toString() : "",
        detalle: "",
        activo: false,
      };
    });
  };

  // Cambiar tamaño de vehículo en Platinum actualiza al instante los precios de todos los servicios
  const handleCambiarTipoVehiculoForm = (nuevoTipo: VehiculoId) => {
    setFormTipoVehiculo(nuevoTipo);
    setFormServiciosList((prev) => {
      const next = prev.map((srv) => {
        if (!srv.preciosPorVehiculo) return srv;
        const nuevoPrecio = srv.preciosPorVehiculo[nuevoTipo];
        const num = typeof nuevoPrecio === "number" && nuevoPrecio > 0 ? nuevoPrecio : 0;
        return {
          ...srv,
          precioNum: num,
          precioManual: num > 0 ? num.toString() : "",
        };
      });
      const sumActive = next
        .filter((s) => s.activo)
        .reduce((acc, curr) => acc + (curr.precioNum || 0), 0);
      if (sumActive > 0) {
        setFormTrabajoMonto(sumActive.toString());
      }
      return next;
    });
  };

  // Abrir modal para CARGAR NUEVO TRABAJO (admite fecha preseleccionada desde la Pizarra Semanal)
  const handleAbrirModalNuevoTrabajo = (fechaPreseleccionada?: string | React.MouseEvent) => {
    const fechaIso =
      typeof fechaPreseleccionada === "string" && /^\d{4}-\d{2}-\d{2}$/.test(fechaPreseleccionada)
        ? fechaPreseleccionada
        : toLocalIsoDate(new Date());
    setFormTrabajoId(null);
    setFormTrabajoFecha(fechaIso);
    setFormTrabajoHoraTurno("09:00");
    setFormTrabajoEstadoTrabajo("agendado");
    setFormTrabajoEstadoPago("pendiente");
    setFormTrabajoVehiculo("");
    setFormTrabajoCliente("");
    setFormTrabajoTelefono("");
    setFormTrabajoNotas("");
    setFormTrabajoMonto("");
    setFormTrabajoSenia("");
    setFormTrabajoMedioPago("efectivo");
    setFormTrabajoChequeBanco("");
    setFormTrabajoChequeNro("");
    setFormTrabajoChequeVencimiento("");
    setFormTipoVehiculo("auto");
    setFormServiciosList(getCatalogServiciosBase("auto"));
    setModalTrabajoOpen(true);
  };

  // Abrir modal para EDITAR TRABAJO EXISTENTE
  const handleAbrirModalEditarTrabajo = (t: Trabajo) => {
    setFormTrabajoId(t.id);
    setFormTrabajoFecha(t.fecha);
    setFormTrabajoHoraTurno(t.horaTurno || "09:00");
    setFormTrabajoEstadoTrabajo(t.estadoTrabajo || "en_taller");
    setFormTrabajoEstadoPago(t.estadoPago);
    setFormTrabajoVehiculo(t.vehiculo);
    setFormTrabajoCliente(t.cliente || "");
    setFormTrabajoTelefono(t.telefono || "");
    setFormTrabajoMonto(t.monto ? t.monto.toString() : "");
    setFormTrabajoSenia(t.senia ? t.senia.toString() : "");
    setFormTrabajoMedioPago(t.medioPago);
    setFormTrabajoNotas(t.notas || "");

    if (t.chequeData) {
      setFormTrabajoChequeBanco(t.chequeData.banco || "");
      setFormTrabajoChequeNro(t.chequeData.nroCheque || "");
      setFormTrabajoChequeVencimiento(t.chequeData.fechaCobro || "");
    } else {
      setFormTrabajoChequeBanco("");
      setFormTrabajoChequeNro("");
      setFormTrabajoChequeVencimiento("");
    }

    const base = getCatalogServiciosBase();

    if (t.serviciosDetalle && t.serviciosDetalle.length > 0) {
      const activeNames = new Set(t.serviciosDetalle.map((sd) => sd.nombre.toLowerCase().trim()));
      const detailMap = new Map(t.serviciosDetalle.map((sd) => [sd.nombre.toLowerCase().trim(), sd]));

      const updated = base.map((item) => {
        const key = item.nombre.toLowerCase().trim();
        if (activeNames.has(key)) {
          const sd = detailMap.get(key);
          const p = sd?.precio !== undefined && sd.precio > 0 ? sd.precio : item.precioNum;
          return {
            ...item,
            activo: true,
            precioNum: p,
            precioManual: p > 0 ? p.toString() : item.precioManual,
            detalle: sd?.detalle || "",
          };
        }
        return item;
      });

      t.serviciosDetalle.forEach((sd) => {
        const key = sd.nombre.toLowerCase().trim();
        const exists = base.some((b) => b.nombre.toLowerCase().trim() === key);
        if (!exists) {
          const p = sd.precio || 0;
          updated.push({
            nombre: sd.nombre,
            precioNum: p,
            precioManual: p > 0 ? p.toString() : "",
            detalle: sd.detalle || "",
            activo: true,
          });
        }
      });

      setFormServiciosList(updated);
    } else if (t.servicios && t.servicios.length > 0) {
      const parsedItems = t.servicios.map((str) => {
        const match = str.match(/^(.*?)\s*\((.*?)\)$/);
        if (match) {
          return { nombre: match[1].trim(), detalle: match[2].trim() };
        }
        return { nombre: str.trim(), detalle: "" };
      });

      const parsedMap = new Map(parsedItems.map((p) => [p.nombre.toLowerCase().trim(), p.detalle]));
      const updated = base.map((item) => {
        const key = item.nombre.toLowerCase().trim();
        if (parsedMap.has(key)) {
          return {
            ...item,
            activo: true,
            detalle: parsedMap.get(key) || "",
          };
        }
        return item;
      });

      parsedItems.forEach((p) => {
        const key = p.nombre.toLowerCase().trim();
        const exists = base.some((b) => b.nombre.toLowerCase().trim() === key);
        if (!exists) {
          updated.push({
            nombre: p.nombre,
            precioNum: 0,
            precioManual: "",
            detalle: p.detalle,
            activo: true,
          });
        }
      });

      setFormServiciosList(updated);
    } else {
      setFormServiciosList(base);
    }

    setModalTrabajoOpen(true);
  };

  const handleToggleFormServicio = (index: number) => {
    setFormServiciosList((prev) => {
      const next = [...prev];
      const target = next[index];
      const willBeActive = !target.activo;
      next[index] = { ...target, activo: willBeActive };

      const sumActive = next
        .filter((s) => s.activo)
        .reduce((acc, curr) => acc + (curr.precioNum || 0), 0);
      if (sumActive > 0) {
        setFormTrabajoMonto(sumActive.toString());
      }
      return next;
    });
  };

  const handlePrecioFormServicioChange = (index: number, val: string) => {
    const cleanNum = val.replace(/[^\d]/g, "");
    const parsed = cleanNum ? parseInt(cleanNum, 10) : 0;
    setFormServiciosList((prev) => {
      const next = [...prev];
      next[index] = {
        ...next[index],
        precioManual: cleanNum,
        precioNum: parsed,
      };

      const sumActive = next
        .filter((s) => s.activo)
        .reduce((acc, curr) => acc + (curr.precioNum || 0), 0);
      if (sumActive > 0) {
        setFormTrabajoMonto(sumActive.toString());
      }
      return next;
    });
  };

  const handleDetalleFormServicioChange = (index: number, val: string) => {
    setFormServiciosList((prev) => {
      const next = [...prev];
      next[index] = {
        ...next[index],
        detalle: val,
      };
      return next;
    });
  };

  const handleAddCustomServicioForm = () => {
    const customNombre = prompt("Nombre del tratamiento / servicio extra (Ej: Pulido de Ópticas, Sellado de Llantas, PPF):");
    if (!customNombre || !customNombre.trim()) return;

    setFormServiciosList((prev) => [
      ...prev,
      {
        nombre: customNombre.trim(),
        precioNum: 0,
        precioManual: "",
        detalle: "",
        activo: true,
      },
    ]);
  };

  // Manejar creación o edición de Trabajo
  const handleGuardarTrabajo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTrabajoVehiculo.trim()) {
      showToast("⚠️ Ingresá el modelo del vehículo.");
      return;
    }
    const montoNum = parseFloat(formTrabajoMonto.replace(/[^\d]/g, "")) || 0;
    if (montoNum <= 0) {
      showToast("⚠️ Ingresá un monto válido.");
      return;
    }

    const hoyIso = new Date().toISOString().split("T")[0];
    const fechaFinal = formTrabajoFecha || hoyIso;

    // Capitalización automática e inteligente de vehículo y cliente
    const vehiculoFinal = autoCapitalizarTexto(formTrabajoVehiculo);
    const clienteFinal = formTrabajoCliente.trim() ? autoCapitalizarTexto(formTrabajoCliente) : undefined;
    const telefonoFinal = formTrabajoTelefono.trim() || undefined;

    // Actualizar o registrar en la libreta de clientes frecuentes en Supabase
    let nuevosClientes = [...clientesRef.current];
    if (clienteFinal) {
      const key = clienteFinal.toLowerCase();
      const idx = nuevosClientes.findIndex((c) => c.nombre.trim().toLowerCase() === key);
      const clienteActualizado: ClienteFrecuente = {
        id: idx >= 0 ? nuevosClientes[idx].id : `cli-${Date.now()}`,
        nombre: clienteFinal,
        telefono: telefonoFinal || (idx >= 0 ? nuevosClientes[idx].telefono : undefined),
        vehiculo: vehiculoFinal,
        fechaUltima: fechaFinal,
      };
      if (idx >= 0) {
        nuevosClientes[idx] = clienteActualizado;
      } else {
        nuevosClientes = [clienteActualizado, ...nuevosClientes];
      }
    }

    const activos = formServiciosList.filter((s) => s.activo);
    const serviciosDetalle = activos.map((s) => ({
      nombre: s.nombre,
      precio: s.precioNum > 0 ? s.precioNum : (activos.length === 1 && montoNum > 0 ? montoNum : undefined),
      detalle: s.detalle.trim() || undefined,
    }));

    let serviciosFinales = activos.map((s) => {
      if (s.detalle.trim()) {
        return `${s.nombre} (${s.detalle.trim()})`;
      }
      return s.nombre;
    });

    if (serviciosFinales.length === 0) {
      serviciosFinales = ["Servicio General"];
    }

    let chequeFinal: ChequeInfo | undefined = undefined;
    if (formTrabajoMedioPago === "cheque") {
      chequeFinal = {
        nroCheque: formTrabajoChequeNro.trim() || "S/N",
        banco: formTrabajoChequeBanco.trim() || "Banco",
        fechaCobro: formTrabajoChequeVencimiento || fechaFinal,
        cobrado: false,
      };
    }

    const seniaNum = parseFloat(formTrabajoSenia.replace(/[^\d]/g, "")) || 0;

    let trabajoFinal: Trabajo;

    if (formTrabajoId) {
      // Modo Edición
      const trabajoExistente = trabajos.find((t) => t.id === formTrabajoId);
      const trabajoActualizado: Trabajo = {
        id: formTrabajoId,
        fecha: fechaFinal,
        horaTurno: formTrabajoEstadoTrabajo === "agendado" ? (formTrabajoHoraTurno || "09:00") : undefined,
        vehiculo: vehiculoFinal,
        cliente: clienteFinal,
        telefono: telefonoFinal,
        servicios: serviciosFinales,
        serviciosDetalle: serviciosDetalle.length > 0 ? serviciosDetalle : undefined,
        monto: montoNum,
        senia: seniaNum > 0 ? seniaNum : undefined,
        medioPago: formTrabajoMedioPago,
        chequeData: chequeFinal || trabajoExistente?.chequeData,
        estadoPago: formTrabajoMedioPago === "cheque" ? (trabajoExistente?.estadoPago || "pendiente") : formTrabajoEstadoPago,
        estadoTrabajo: formTrabajoEstadoTrabajo,
        notas: formTrabajoNotas.trim() || undefined,
        presupuestoId: trabajoExistente?.presupuestoId,
      };

      trabajoFinal = trabajoActualizado;
      guardarTrabajos(
        trabajos.map((t) => (t.id === formTrabajoId ? trabajoActualizado : t)),
        nuevosClientes
      );
      showToast(`✅ Trabajo de ${trabajoActualizado.vehiculo} actualizado.`);
    } else {
      // Modo Nuevo
      const nuevoTrabajo: Trabajo = {
        id: `trabajo-${Date.now()}`,
        fecha: fechaFinal,
        horaTurno: formTrabajoEstadoTrabajo === "agendado" ? (formTrabajoHoraTurno || "09:00") : undefined,
        vehiculo: vehiculoFinal,
        cliente: clienteFinal,
        telefono: telefonoFinal,
        servicios: serviciosFinales,
        serviciosDetalle: serviciosDetalle.length > 0 ? serviciosDetalle : undefined,
        monto: montoNum,
        senia: seniaNum > 0 ? seniaNum : undefined,
        medioPago: formTrabajoMedioPago,
        chequeData: chequeFinal,
        estadoPago: formTrabajoMedioPago === "cheque" ? "pendiente" : formTrabajoEstadoPago,
        estadoTrabajo: formTrabajoEstadoTrabajo,
        notas: formTrabajoNotas.trim() || undefined,
      };

      trabajoFinal = nuevoTrabajo;
      guardarTrabajos([nuevoTrabajo, ...trabajos], nuevosClientes);

      // Si la fecha del trabajo es de otro mes, cambiamos automáticamente la vista a ese mes
      const nuevoMes = fechaFinal.slice(0, 7);
      if (nuevoMes !== mesFiltro) {
        setMesFiltro(nuevoMes);
      }
      setFiltroEstadoTrabajo("todos");
      showToast(
        formTrabajoEstadoTrabajo === "agendado"
          ? `📅 ¡Turno agendado para ${nuevoTrabajo.vehiculo} (${nuevoTrabajo.horaTurno} hs)!`
          : `✅ ¡${nuevoTrabajo.vehiculo} registrado en el taller!`
      );
    }

    // Si agendó turno y cargó teléfono, opcionalmente abrir WhatsApp de confirmación
    if (formTrabajoEstadoTrabajo === "agendado" && formTrabajoTelefono.trim()) {
      const cleanPhone = cleanWhatsAppPhone(formTrabajoTelefono);
      const textoConfirmacion = getMensajeConfirmacionTurno(trabajoFinal);
      const url = cleanPhone
        ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(textoConfirmacion)}`
        : `https://wa.me/?text=${encodeURIComponent(textoConfirmacion)}`;
      window.open(url, "_blank");
    }

    setModalTrabajoOpen(false);
  };

  const handleCrearTrabajo = handleGuardarTrabajo;

  // Manejar creación de Cheque directo en Cartera
  const handleCrearChequeDirecto = (e: React.FormEvent) => {
    e.preventDefault();
    const montoNum = parseFloat(formChequeMonto.replace(/[^\d]/g, "")) || 0;
    if (montoNum <= 0) {
      showToast("⚠️ Ingresá un monto válido para el cheque.");
      return;
    }
    if (!formChequeBanco.trim()) {
      showToast("⚠️ Ingresá el banco emisor del cheque.");
      return;
    }

    const hoyIso = new Date().toISOString().split("T")[0];
    const fechaCobroFinal = formChequeFechaCobro || hoyIso;

    const nuevoChequeTrabajo: Trabajo = {
      id: `cheque-${Date.now()}`,
      fecha: fechaCobroFinal,
      vehiculo: autoCapitalizarTexto(formChequeConcepto.trim()) || `Cheque ${autoCapitalizarTexto(formChequeBanco.trim())}`,
      cliente: formChequeCliente.trim() ? autoCapitalizarTexto(formChequeCliente) : undefined,
      telefono: formChequeTelefono.trim() || undefined,
      servicios: ["Cheque en Cartera"],
      monto: montoNum,
      medioPago: "cheque",
      chequeData: {
        nroCheque: formChequeNro.trim() || "S/N",
        banco: formChequeBanco.trim(),
        fechaCobro: fechaCobroFinal,
        cobrado: false,
      },
      estadoPago: "pendiente",
      notas: formChequeNotas.trim() || undefined,
    };

    guardarTrabajos([nuevoChequeTrabajo, ...trabajos]);
    setModalChequeOpen(false);

    // Reset form
    setFormChequeBanco("");
    setFormChequeNro("");
    setFormChequeMonto("");
    setFormChequeConcepto("");
    setFormChequeCliente("");
    setFormChequeTelefono("");
    setFormChequeFechaCobro("");
    setFormChequeNotas("");

    showToast(`✅ Cheque de ${nuevoChequeTrabajo.chequeData?.banco} N° ${nuevoChequeTrabajo.chequeData?.nroCheque} cargado en cartera.`);
  };

  // Abrir modal de Gasto (Nuevo)
  const handleAbrirModalNuevoGasto = () => {
    setFormGastoId(null);
    setFormGastoFecha(new Date().toISOString().split("T")[0]);
    setFormGastoCategoria("insumos");
    setFormGastoConcepto("");
    setFormGastoMonto("");
    setFormGastoMedioPago("transferencia");
    setFormGastoNotas("");
    setFormGastoEsFijo(false);
    setModalGastoOpen(true);
  };

  // Abrir modal de Gasto (Editar)
  const handleAbrirModalEditarGasto = (g: Gasto) => {
    setFormGastoId(g.id);
    setFormGastoFecha(g.fecha);
    setFormGastoCategoria(g.categoria);
    setFormGastoConcepto(g.concepto);
    setFormGastoMonto(g.monto ? g.monto.toString() : "");
    setFormGastoMedioPago(g.medioPago);
    setFormGastoNotas(g.notas || "");
    setFormGastoEsFijo(!!g.esFijo);
    setModalGastoOpen(true);
  };

  // Manejar creación o edición de Gasto
  const handleGuardarGasto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formGastoConcepto.trim()) {
      showToast("⚠️ Ingresá el concepto del gasto.");
      return;
    }
    const montoNum = parseFloat(formGastoMonto.replace(/[^\d]/g, "")) || 0;
    if (montoNum <= 0) {
      showToast("⚠️ Ingresá un monto válido.");
      return;
    }

    const hoyIso = new Date().toISOString().split("T")[0];
    const fechaFinal = formGastoFecha || hoyIso;

    if (formGastoId) {
      const actualizados = gastos.map((g) =>
        g.id === formGastoId
          ? {
              ...g,
              fecha: fechaFinal,
              categoria: formGastoCategoria,
              concepto: formGastoConcepto.trim(),
              monto: montoNum,
              medioPago: formGastoMedioPago,
              notas: formGastoNotas.trim() || undefined,
              esFijo: formGastoEsFijo,
            }
          : g
      );
      guardarGastos(actualizados);
      showToast(`✅ Gasto "${formGastoConcepto.trim()}" modificado con éxito.`);
    } else {
      const nuevoGasto: Gasto = {
        id: `gasto-${Date.now()}`,
        fecha: fechaFinal,
        categoria: formGastoCategoria,
        concepto: formGastoConcepto.trim(),
        monto: montoNum,
        medioPago: formGastoMedioPago,
        notas: formGastoNotas.trim() || undefined,
        esFijo: formGastoEsFijo,
      };
      guardarGastos([nuevoGasto, ...gastos]);
      showToast(`✅ Gasto de ${formatPesos(nuevoGasto.monto)} guardado.`);
    }

    // Reset
    setFormGastoId(null);
    setFormGastoConcepto("");
    setFormGastoMonto("");
    setFormGastoNotas("");
    setFormGastoEsFijo(false);
    setModalGastoOpen(false);
  };

  const handleCrearGasto = handleGuardarGasto;

  // Marcar Cheque como Cobrado / Pendiente
  const toggleCobroCheque = (trabajoId: string) => {
    const actualizados = trabajos.map((t) => {
      if (t.id === trabajoId && t.chequeData) {
        const nuevoEstado = !t.chequeData.cobrado;
        return {
          ...t,
          estadoPago: (nuevoEstado ? "cobrado" : "pendiente") as "cobrado" | "pendiente",
          chequeData: {
            ...t.chequeData,
            cobrado: nuevoEstado,
          },
        };
      }
      return t;
    });

    guardarTrabajos(actualizados);
    showToast("💳 Estado del cheque actualizado.");
  };

  // Alternar entre Cobrado y Pendiente con 1 clic
  const toggleEstadoPago = (trabajoId: string) => {
    const actualizados = trabajos.map((t) => {
      if (t.id === trabajoId) {
        const nuevoEstado: "cobrado" | "pendiente" = t.estadoPago === "cobrado" ? "pendiente" : "cobrado";
        return {
          ...t,
          estadoPago: nuevoEstado,
          chequeData: t.chequeData ? { ...t.chequeData, cobrado: nuevoEstado === "cobrado" } : undefined,
        };
      }
      return t;
    });

    guardarTrabajos(actualizados);
    const target = trabajos.find((t) => t.id === trabajoId);
    showToast(
      target?.estadoPago === "cobrado"
        ? `⏳ ${target.vehiculo}: marcado como pendiente.`
        : `✅ ${target?.vehiculo}: marcado como cobrado.`
    );
  };

  // Cambiar fase/estado del vehículo (Cita/Turno -> En Proceso/Taller -> Listo -> Entregado)
  const handleCambiarEstadoTrabajo = (trabajoId: string, nuevoEstado: EstadoTrabajo) => {
    const actualizados = trabajos.map((t) =>
      t.id === trabajoId ? { ...t, estadoTrabajo: nuevoEstado } : t
    );
    guardarTrabajos(actualizados);
    const target = trabajos.find((t) => t.id === trabajoId);
    const labels: Record<EstadoTrabajo, string> = isMx
      ? {
          agendado: "Cita Agendada",
          en_taller: "En Servicio",
          listo: "Terminado / Listo",
          entregado: "Finalizado / Entregado",
        }
      : {
          agendado: "Turno Agendado",
          en_taller: "En Taller",
          listo: "Listo para Retirar",
          entregado: "Entregado al Cliente",
        };
    showToast(`🚗 ${target?.vehiculo || "Vehículo"}: ahora está "${labels[nuevoEstado]}"`);

    // Si pasa a "listo", abrir de inmediato el modal de WhatsApp para avisar al cliente
    if (nuevoEstado === "listo" && target) {
      setTrabajoWhatsAppModal({ ...target, estadoTrabajo: nuevoEstado });
    }
  };

  // Marcar recordatorio como avisado / enviado para que no moleste el aviso
  const handleMarcarRecordatorioEnviado = (ids: string[]) => {
    const idsSet = new Set(ids);
    const nowIso = new Date().toISOString();
    const actualizados = trabajos.map((t) =>
      idsSet.has(t.id)
        ? { ...t, recordatorioEnviado: true, recordatorioEnviadoAt: nowIso }
        : t
    );
    guardarTrabajos(actualizados);
    showToast("✅ Recordatorio marcado como avisado.");
  };

  // Deshacer marca de recordatorio avisado
  const handleDeshacerRecordatorioEnviado = (id: string) => {
    const actualizados = trabajos.map((t) =>
      t.id === id
        ? { ...t, recordatorioEnviado: false, recordatorioEnviadoAt: undefined }
        : t
    );
    guardarTrabajos(actualizados);
    showToast("↩️ Recordatorio nuevamente pendiente.");
  };

  // Eliminar Trabajo (con confirmación rápida, desvinculación de presupuestos y opción de Deshacer)
  const handleEliminarTrabajo = (id: string, vehiculo: string) => {
    const item = trabajos.find((t) => t.id === id);
    if (!item) return;

    const msgConfirm = isMx
      ? `¿Seguro que quieres eliminar el registro de ${vehiculo}?`
      : `¿Seguro que querés eliminar el registro de ${vehiculo}?`;

    if (window.confirm(msgConfirm)) {
      const nuevos = trabajos.filter((t) => t.id !== id);

      // Si este trabajo estaba vinculado a un presupuesto, devolver el presupuesto a "pendiente"
      let nuevosPresupuestos = presupuestosRef.current;
      const presupuestoVinculado = presupuestosRef.current.find(
        (p) => (item.presupuestoId && p.id === item.presupuestoId) || p.trabajoId === id
      );

      if (presupuestoVinculado) {
        nuevosPresupuestos = presupuestosRef.current.map((p) =>
          p.id === presupuestoVinculado.id
            ? { ...p, estado: "pendiente" as const, trabajoId: undefined }
            : p
        );
      }

      guardarDatos(nuevos, gastosRef.current, nuevosPresupuestos);
      setUltimoEliminado({ tipo: "trabajo", itemTrabajo: item });
      showToast(
        presupuestoVinculado
          ? `🗑️ ${vehiculo} eliminado. Su cotización volvió a figurar como "Pendiente".`
          : isMx
          ? `🗑️ ${vehiculo} eliminado. ¿Fue un error? Puedes deshacerlo 👉`
          : `🗑️ ${vehiculo} eliminado. ¿Fue un error? Podés deshacerlo 👉`,
        7000
      );
    }
  };

  // Eliminar Gasto
  const handleEliminarGasto = (id: string, concepto: string) => {
    const item = gastos.find((g) => g.id === id);
    if (!item) return;

    const msgConfirm = isMx
      ? `¿Seguro que quieres eliminar el gasto "${concepto}"?`
      : `¿Seguro que querés eliminar el gasto "${concepto}"?`;

    if (window.confirm(msgConfirm)) {
      const nuevos = gastos.filter((g) => g.id !== id);
      guardarGastos(nuevos);
      setUltimoEliminado({ tipo: "gasto", itemGasto: item });
      showToast(
        isMx
          ? `🗑️ Gasto "${concepto}" eliminado. ¿Fue un error? Puedes deshacerlo 👉`
          : `🗑️ Gasto "${concepto}" eliminado. ¿Fue un error? Podés deshacerlo 👉`,
        7000
      );
    }
  };

  // Restablecer datos de ejemplo (solo Demo) o limpiar caja a cero (talleres reales)
  const handleRestablecerEjemplos = async () => {
    if (!isDemoMode) {
      if (
        window.confirm(
          isMx
            ? "¿Quieres vaciar todos los registros de prueba para dejar la caja en cero nuevamente?"
            : "¿Querés vaciar todos los registros de prueba para dejar la caja en cero nuevamente?"
        )
      ) {
        await guardarDatos([], [], [], []);
        showToast("✨ Todos los registros de prueba fueron limpiados.");
      }
      return;
    }
    if (
      window.confirm(
        "¿Querés restablecer los datos de ejemplo (Ford Ranger con cheque en cartera, Toyota Hilux y VW Vento)?"
      )
    ) {
      const init = getInitialData(currentSlug);
      await guardarDatos(init.trabajos, init.gastos, init.presupuestos, init.clientes);
      showToast("✅ Datos de demostración restablecidos con éxito.");
    }
  };

  // Exportar backup completo en JSON
  const handleExportarDatos = () => {
    const dataBackup = {
      taller: biz.nombre,
      slug: currentSlug,
      fechaExportacion: new Date().toISOString(),
      trabajos,
      gastos,
    };

    const blob = new Blob([JSON.stringify(dataBackup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `backup-taller-${currentSlug}-${mesFiltro}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("📥 Backup descargado con éxito.");
  };

  // Generar reporte de texto para WhatsApp
  const compartirResumenWhatsApp = () => {
    const [y, m] = mesFiltro.split("-");
    const meses = [
      "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
      "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
    ];
    const nombreMes = meses[parseInt(m, 10) - 1] || mesFiltro;

    const lineaCheques = isMx
      ? ""
      : `\n💳 *Cheques en Cartera:* ${formatPesos(metricas.chequesEnCarteraMonto)} (${chequesPendientes.length} pendientes)\n`;

    const texto = `📊 *RESUMEN MENSUAL - ${biz.nombre.toUpperCase()}*
🗓️ *Período:* ${nombreMes} ${y}

🚗 *Vehículos:* ${metricas.totalAutos} (${metricas.cantCobrados} cobrados, ${metricas.cantPendientes} pendientes)
💵 *Ingresos Cobrados:* ${formatPesos(metricas.totalCobrado)}
⏳ *Pendiente de Cobro:* ${formatPesos(metricas.totalPendiente)}
📑 *Total Facturado:* ${formatPesos(metricas.totalFacturado)}
📉 *Total Gastos:* ${formatPesos(metricas.totalGastos)}
━━━━━━━━━━━━━━━━━━━
💎 *GANANCIA REAL EN MANO:* ${formatPesos(metricas.gananciaNetaReal)} (${metricas.margenReal}% margen)
📈 *Ganancia Proyectada:* ${formatPesos(metricas.gananciaNetaProyectada)} (al cobrar todo)
${lineaCheques}
_Generado automáticamente desde tu Control de Caja & Servicios._`;

    const url = `https://wa.me/?text=${encodeURIComponent(texto)}`;
    window.open(url, "_blank");
  };

  return (
    <div className="min-h-screen bg-[#070b12] text-slate-100 flex flex-col font-sans selection:bg-sky-500/30 selection:text-sky-200">
      {/* Toast flotante con botón de Deshacer */}
      {toastMsg && (
        <div className="fixed top-4 right-4 z-50 bg-[#0e1726] border border-sky-500/50 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 animate-fade-in text-sm font-semibold">
          <span>{toastMsg}</span>
          {ultimoEliminado && (
            <button
              type="button"
              onClick={handleDeshacer}
              className="px-3 py-1 bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-xs rounded-lg transition-transform active:scale-95 flex items-center gap-1.5 shadow-[0_0_12px_rgba(56,189,248,0.5)] cursor-pointer"
            >
              <FaUndo className="size-3" />
              <span>Deshacer</span>
            </button>
          )}
        </div>
      )}

      {/* HEADER SUPERIOR */}
      <header className="sticky top-0 z-40 bg-[#0b101c]/95 backdrop-blur-md border-b border-sky-500/15 px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-lg">
        {/* Identidad del taller */}
        <div className="flex items-center gap-3">
          {isPlatinum ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src="/logo/platinum-logo.png"
              alt={biz.nombre || "Platinum Detallado"}
              className="h-9 sm:h-11 w-auto max-w-[180px] sm:max-w-[240px] object-contain drop-shadow-[0_2px_14px_rgba(255,255,255,0.28)]"
            />
          ) : isTheZone ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src="/logo/the-zone-logo.png"
              alt={biz.nombre || "The Zone Car Detailing"}
              className="h-10 sm:h-12 w-auto max-w-[180px] sm:max-w-[240px] object-contain drop-shadow-[0_2px_14px_rgba(0,102,255,0.45)]"
            />
          ) : biz.logo_url || (biz as any).logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={biz.logo_url || (biz as any).logo}
              alt={biz.nombre}
              className="h-9 sm:h-11 w-auto max-w-[180px] sm:max-w-[240px] object-contain drop-shadow-[0_2px_12px_rgba(56,189,248,0.4)]"
            />
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xl">💎</span>
              <span className="font-bold text-white tracking-wide">{biz.nombre}</span>
              {(currentSlug === "demo-taller" || currentSlug === "demo") && (
                <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 font-extrabold text-[10px] border border-amber-500/40">
                  DEMO
                </span>
              )}
            </div>
          )}
          <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wider uppercase bg-sky-950/60 text-sky-300 border border-sky-500/30">
            <span className="size-1.5 rounded-full bg-sky-400 animate-pulse" />
            {isPlatinum ? "Control de Caja & Servicios" : "Control de Taller & Caja"}
          </span>
        </div>

        {/* Controles de cabecera */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Indicador de Base de Datos en la Nube */}
          <div
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition-all ${
              syncStatus === "synced"
                ? "bg-emerald-950/50 border-emerald-500/40 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.15)]"
                : syncStatus === "saving"
                ? "bg-sky-950/50 border-sky-500/40 text-sky-300"
                : "bg-amber-950/50 border-amber-500/40 text-amber-300"
            }`}
            title={
              syncStatus === "synced"
                ? "Conectado a la base de datos en la nube. Tablet, celular y PC sincronizados en vivo."
                : syncStatus === "saving"
                ? "Guardando cambios en la nube..."
                : "Modo sin conexión. Guardado en la memoria de este equipo."
            }
          >
            {syncStatus === "saving" ? (
              <FaSyncAlt className="size-2.5 animate-spin text-sky-400" />
            ) : (
              <span
                className={`size-1.5 rounded-full ${
                  syncStatus === "synced"
                    ? "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)] animate-pulse"
                    : "bg-amber-400"
                }`}
              />
            )}
            <span className="hidden sm:inline">
              {syncStatus === "synced" ? "En la Nube" : syncStatus === "saving" ? "Guardando..." : "Sin Conexión"}
            </span>
            <FaCloud className="size-3 opacity-80" />
          </div>
          {/* Selector de Mes */}
          <div className="flex items-center gap-1.5 bg-[#121c2e] border border-sky-500/25 rounded-xl px-2.5 py-1.5 text-xs text-sky-200">
            <FaCalendarAlt className="size-3.5 text-sky-400 shrink-0" />
            <input
              type="month"
              value={mesFiltro}
              onChange={(e) => setMesFiltro(e.target.value)}
              className="bg-transparent border-none text-xs font-semibold text-white focus:outline-none cursor-pointer"
            />
          </div>

          {/* Botón Alertas Push al Celular (AM Estética Vehicular & Mc Detail) */}
          {hasPushSupport && notifSupported && (
            <button
              type="button"
              onClick={enableTallerPush}
              className={`p-2 px-2.5 rounded-xl border text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                notifPermission === "granted" && pushActive
                  ? "bg-emerald-950/50 border-emerald-500/40 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.15)]"
                  : "bg-[#121c2e] border-sky-500/35 text-sky-200 hover:text-white hover:border-sky-400"
              }`}
              title={
                notifPermission === "granted" && pushActive
                  ? "Alertas Push activas en este dispositivo. Tocá para enviar una alerta de prueba."
                  : "Activar notificaciones en el celular para que te avise 1 día antes de cada turno"
              }
            >
              <FaBell
                className={`size-3.5 ${
                  notifPermission === "granted" && pushActive ? "text-emerald-400" : "text-sky-400"
                }`}
              />
              <span className="hidden sm:inline">
                {notifPermission === "granted" && pushActive ? "Alertas Activas" : "Activar Alertas"}
              </span>
              {notifPermission === "granted" && pushActive && (
                <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
              )}
            </button>
          )}

          {/* Botón modo privacidad */}
          <button
            type="button"
            onClick={() => setOcultarMontos(!ocultarMontos)}
            className={`p-2 rounded-xl border text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
              ocultarMontos
                ? "bg-amber-950/40 border-amber-500/40 text-amber-300"
                : "bg-[#121c2e] border-sky-500/25 text-slate-300 hover:text-white"
            }`}
            title={ocultarMontos ? "Mostrar números" : "Ocultar números (Modo Mostrador)"}
          >
            {ocultarMontos ? <FaEyeSlash className="size-4" /> : <FaEye className="size-4" />}
            <span className="hidden sm:inline">{ocultarMontos ? "Montos ocultos" : "Privacidad"}</span>
          </button>

          {/* Acceso directo a Sticker QR & Cambio de Aceite para The Zone */}
          {isTheZone && (
            <a
              href="/aceite?taller=the-zone-car-autospa-detailing"
              className="p-2 px-3 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-200 hover:text-white transition-all text-xs font-extrabold flex items-center gap-1.5"
              title="Abrir Generador de PDF y Sticker QR de Cambio de Aceite"
            >
              <span>🛢️</span>
              <span>Sticker Aceite QR</span>
            </a>
          )}

          {/* Ayuda Tablet / Instalar PWA */}
          <button
            type="button"
            onClick={() => setModalInstallOpen(true)}
            className="p-2 rounded-xl bg-[#121c2e] border border-sky-500/25 text-slate-300 hover:text-white transition-all text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            title="Usar como App en Tablet o Celular"
          >
            <FaTabletAlt className="size-4 text-sky-400" />
            <span className="hidden sm:inline">Modo Tablet</span>
          </button>
        </div>
      </header>

      {/* BANNER MODO DEMOSTRACIÓN */}
      {(currentSlug === "demo-taller" || currentSlug === "demo") && (
        <div className="bg-gradient-to-r from-sky-950/90 via-[#0e1a2f] to-indigo-950/90 border-b border-sky-500/25 px-4 sm:px-8 py-2.5 text-xs flex flex-wrap items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-2.5 text-sky-200">
            <span className="size-2 rounded-full bg-emerald-400 animate-ping" />
            <span className="font-extrabold text-white text-xs">Versión Demostración Interactiva</span>
            <span className="text-slate-400 hidden md:inline">· Podés agendar turnos, registrar autos y probar WhatsApp libremente sin afectar ningún taller real.</span>
          </div>
          <button
            type="button"
            onClick={handleResetearDemo}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-sky-300 hover:text-white border border-sky-500/30 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 active:scale-95 shadow-sm"
            title="Restablecer los autos y gastos de muestra originales"
          >
            <span>🔄</span>
            <span>Restaurar datos de prueba</span>
          </button>
        </div>
      )}

      {/* CONTENIDO PRINCIPAL */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-6 lg:p-8 space-y-6">
        {/* BARRA DE KPIS DEL MES */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-4">
          {/* Tarjeta 1: Ingresos Cobrados */}
          <div className="bg-[#0f1728] border border-sky-500/25 rounded-2xl p-3 sm:p-4.5 shadow-lg relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-sky-500/5 rounded-full blur-xl group-hover:bg-sky-500/10 transition-colors pointer-events-none" />
            <div className="flex items-center justify-between text-[11px] sm:text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 gap-1">
              <span className="truncate">Ingresos</span>
              <span className="px-1.5 py-0.5 rounded-full bg-sky-500/15 text-sky-300 text-[9px] sm:text-[10px] font-bold shrink-0">
                {metricas.cantCobrados}/{metricas.totalAutos}
              </span>
            </div>
            <p className="text-base sm:text-2xl lg:text-3xl font-extrabold text-white tracking-tight truncate font-mono">
              {formatPesos(metricas.totalCobrado, ocultarMontos)}
            </p>
            <span className="text-[10px] sm:text-[11px] text-sky-400/80 font-medium mt-1 truncate block">
              Total: {formatPesos(metricas.totalFacturado, ocultarMontos)}
            </span>
          </div>

          {/* Tarjeta 2: Gastos del Mes */}
          <div className="bg-[#0f1728] border border-red-500/20 rounded-2xl p-3 sm:p-4.5 shadow-lg relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-red-500/5 rounded-full blur-xl group-hover:bg-red-500/10 transition-colors pointer-events-none" />
            <div className="flex items-center justify-between text-[11px] sm:text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 gap-1">
              <span className="truncate">Gastos</span>
              <span className="size-5 sm:size-6 rounded-md bg-red-500/15 text-red-400 flex items-center justify-center shrink-0">
                <FaArrowDown className="size-2.5 sm:size-3" />
              </span>
            </div>
            <p className="text-base sm:text-2xl lg:text-3xl font-extrabold text-red-200 tracking-tight truncate font-mono">
              {formatPesos(metricas.totalGastos, ocultarMontos)}
            </p>
            <span className="text-[10px] sm:text-[11px] text-red-400/80 font-medium mt-1 truncate block">
              {gastosMes.length} compras / insumos
            </span>
          </div>

          {/* Tarjeta 3: Ganancia Real en Mano */}
          <div className="bg-[#0f1728] border border-emerald-500/30 rounded-2xl p-3 sm:p-4.5 shadow-lg relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/10 rounded-full blur-xl group-hover:bg-emerald-500/15 transition-colors pointer-events-none" />
            <div className="flex items-center justify-between text-[11px] sm:text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 gap-1">
              <span className="truncate">Ganancia Real</span>
              <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[9px] sm:text-[10px] font-bold shrink-0">
                {metricas.margenReal}%
              </span>
            </div>
            <p className="text-base sm:text-2xl lg:text-3xl font-extrabold text-emerald-400 tracking-tight truncate font-mono">
              {formatPesos(metricas.gananciaNetaReal, ocultarMontos)}
            </p>
            <span className="text-[10px] sm:text-[11px] text-emerald-400/80 font-medium mt-1 truncate block">
              Proy: {formatPesos(metricas.gananciaNetaProyectada, ocultarMontos)}
            </span>
          </div>

          {/* Tarjeta 4: Pendiente de Cobro */}
          <div className="bg-[#0f1728] border border-amber-500/25 rounded-2xl p-3 sm:p-4.5 shadow-lg relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/10 rounded-full blur-xl group-hover:bg-amber-500/15 transition-colors pointer-events-none" />
            <div className="flex items-center justify-between text-[11px] sm:text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 gap-1">
              <span className="truncate">Por Cobrar</span>
              <span className="px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[9px] sm:text-[10px] font-bold shrink-0">
                {metricas.cantPendientes} autos
              </span>
            </div>
            <p className="text-base sm:text-2xl lg:text-3xl font-extrabold text-amber-300 tracking-tight truncate font-mono">
              {formatPesos(metricas.totalPendiente, ocultarMontos)}
            </p>
            <span className="text-[10px] sm:text-[11px] text-amber-300/80 font-medium mt-1 truncate block">
              {!isMx && metricas.chequesEnCarteraMonto > 0
                ? `${formatPesos(metricas.chequesEnCarteraMonto, ocultarMontos)} en cheques`
                : isMx
                ? "Servicios por liquidar"
                : "Trabajos sin cobrar"}
            </span>
          </div>
        </section>

        {/* NAVEGACIÓN DE SOLAPAS (PESTAÑAS GRANDES TÁCTILES) */}
        <div className="flex items-center gap-2 border-b border-sky-500/15 pb-2 overflow-x-auto scrollbar-none max-w-full">
          <button
            type="button"
            onClick={() => setActiveTab("trabajos")}
            className={`px-3.5 sm:px-6 py-2 sm:py-2.5 rounded-xl font-bold text-xs sm:text-sm tracking-wide transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
              activeTab === "trabajos"
                ? "bg-sky-500 text-slate-950 shadow-lg shadow-sky-500/30"
                : "bg-[#111927] text-slate-300 hover:text-white border border-white/5"
            }`}
          >
            <FaCar className="size-3.5 sm:size-4" />
            <span>{isMx ? `Servicios & Autos (${trabajosMes.length})` : `Trabajos & Autos (${trabajosMes.length})`}</span>
          </button>

          {!isPlatinum && (
            <button
              type="button"
              onClick={() => setActiveTab("presupuestos")}
              className={`px-4 sm:px-6 py-2.5 rounded-xl font-bold text-xs sm:text-sm tracking-wide transition-all flex items-center gap-2 cursor-pointer shrink-0 relative ${
                activeTab === "presupuestos"
                  ? "bg-sky-500 text-slate-950 shadow-lg shadow-sky-500/30"
                  : "bg-[#111927] text-slate-300 hover:text-white border border-white/5"
              }`}
            >
              <FaCalendarCheck className="size-4" />
              <span>Presupuestos</span>
              {presupuestos.filter((p) => p.estado === "pendiente").length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-400 text-neutral-950 animate-pulse">
                  {presupuestos.filter((p) => p.estado === "pendiente").length}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setActiveTab("gastos")}
            className={`px-4 sm:px-6 py-2.5 rounded-xl font-bold text-xs sm:text-sm tracking-wide transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
              activeTab === "gastos"
                ? "bg-sky-500 text-slate-950 shadow-lg shadow-sky-500/30"
                : "bg-[#111927] text-slate-300 hover:text-white border border-white/5"
            }`}
          >
            <FaFileInvoiceDollar className="size-4" />
            <span>Gastos & Insumos ({gastosMes.length})</span>
          </button>

          {!isMx && (
            <button
              type="button"
              onClick={() => setActiveTab("cheques")}
              className={`px-4 sm:px-6 py-2.5 rounded-xl font-bold text-xs sm:text-sm tracking-wide transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                activeTab === "cheques"
                  ? "bg-sky-500 text-slate-950 shadow-lg shadow-sky-500/30"
                  : "bg-[#111927] text-slate-300 hover:text-white border border-white/5"
              }`}
            >
              <FaMoneyCheckAlt className="size-4" />
              <span>Cartera de Cheques ({chequesPendientes.length})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setActiveTab("balance")}
            className={`px-4 sm:px-6 py-2.5 rounded-xl font-bold text-xs sm:text-sm tracking-wide transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
              activeTab === "balance"
                ? "bg-sky-500 text-slate-950 shadow-lg shadow-sky-500/30"
                : "bg-[#111927] text-slate-300 hover:text-white border border-white/5"
            }`}
          >
            <FaCheckCircle className="size-4" />
            <span>Balance & Cierre</span>
          </button>
        </div>

        {/* SOLAPA 1: TRABAJOS & AUTOS */}
        {activeTab === "trabajos" && (
          <div className="space-y-4">
            {/* ALERTAS INTELIGENTES: Presupuestos Pendientes de Agendar */}
            {!isPlatinum && presupuestos.filter((p) => p.estado === "pendiente").length > 0 && (
              <div className="bg-gradient-to-r from-emerald-950/70 via-[#0a231d] to-[#0e1726] border border-emerald-500/30 rounded-2xl p-4 sm:p-5 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <span className="text-2xl sm:text-3xl">📥</span>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-extrabold text-white text-sm sm:text-base">
                        {presupuestos.filter((p) => p.estado === "pendiente").length === 1
                          ? "1 Presupuesto pendiente de agendar turno"
                          : `${presupuestos.filter((p) => p.estado === "pendiente").length} Presupuestos pendientes de agendar`}
                      </h4>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-400 text-slate-950">
                        Listo para agendar
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-1">
                      {presupuestos.filter((p) => p.estado === "pendiente")[0].cliente} ·{" "}
                      <strong className="text-white">
                        {presupuestos.filter((p) => p.estado === "pendiente")[0].vehiculo}
                      </strong>{" "}
                      ({formatPesos(presupuestos.filter((p) => p.estado === "pendiente")[0].monto)})
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleAbrirModalAgendar(presupuestos.filter((p) => p.estado === "pendiente")[0])}
                    className="px-4 py-2.5 bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-xs rounded-xl shadow-lg transition-transform active:scale-95 flex items-center gap-1.5 cursor-pointer"
                  >
                    <FaCalendarCheck className="size-3.5" />
                    <span>Agendar Turno</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("presupuestos")}
                    className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl transition-all cursor-pointer"
                  >
                    Ver Presupuestos ({presupuestos.filter((p) => p.estado === "pendiente").length})
                  </button>
                </div>
              </div>
            )}

            {/* ALERTAS INTELIGENTES: Recordatorios de Turnos para Mañana */}
            {isAm ? (
              <>
                {turnosManianaPendientesAm.length > 0 && (
                  <div className="bg-gradient-to-r from-amber-950/60 via-[#261e10] to-[#0e1726] border border-amber-500/35 rounded-2xl p-4 sm:p-5 shadow-xl space-y-3.5">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-start gap-3.5">
                        <span className="text-2xl sm:text-3xl">⏰</span>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-extrabold text-amber-200 text-sm sm:text-base">
                              {turnosManianaPendientesAm.length === 1
                                ? "Recordatorio: 1 turno agendado para mañana"
                                : `Recordatorio: ${turnosManianaPendientesAm.length} turnos agendados para mañana`}
                            </h4>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-400/20 text-amber-200 border border-amber-400/35">
                              Aviso 24 hs
                            </span>
                          </div>
                          {turnosManianaPendientesAm.length === 1 && (
                            <p className="text-xs text-slate-300 mt-1">
                              {turnosManianaPendientesAm[0].cliente || "Cliente"} ·{" "}
                              <strong className="text-white">{turnosManianaPendientesAm[0].vehiculo}</strong> (
                              {turnosManianaPendientesAm[0].horaTurno || "09:00"} hs)
                            </p>
                          )}
                        </div>
                      </div>

                      {turnosManianaPendientesAm.length === 1 && (
                        <div className="flex items-center gap-2 shrink-0 flex-wrap">
                          <button
                            type="button"
                            onClick={() => {
                              const t = turnosManianaPendientesAm[0];
                              enviarWhatsAppDirecto(t, getMensajeRecordatorioTurno(t));
                              handleMarcarRecordatorioEnviado([t.id]);
                            }}
                            className="px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs rounded-xl shadow-lg transition-transform active:scale-95 flex items-center gap-1.5 cursor-pointer"
                          >
                            <FaWhatsapp className="size-3.5 text-slate-950" />
                            <span>Enviar Recordatorio x WhatsApp</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleMarcarRecordatorioEnviado([turnosManianaPendientesAm[0].id])}
                            className="px-3.5 py-2.5 bg-[#172235] hover:bg-[#1e2d45] text-slate-200 hover:text-white border border-sky-500/30 font-bold text-xs rounded-xl transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
                          >
                            <FaCheck className="size-3 text-emerald-400" />
                            <span>Ya le avisé</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {turnosManianaPendientesAm.length > 1 && (
                      <div className="grid gap-2 pt-2.5 border-t border-amber-500/20">
                        {turnosManianaPendientesAm.map((t) => {
                          const primerNombre = (t.cliente || t.vehiculo).split(/\s+/)[0];
                          return (
                            <div
                              key={t.id}
                              className="bg-[#0b1220]/90 border border-sky-500/20 rounded-xl px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                            >
                              <div className="text-xs">
                                <span className="font-mono font-bold text-amber-300 mr-2">
                                  {t.horaTurno || "09:00"} hs
                                </span>
                                <strong className="text-white font-bold">{t.cliente || "Cliente"}</strong>
                                <span className="text-slate-300"> · {t.vehiculo}</span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    enviarWhatsAppDirecto(t, getMensajeRecordatorioTurno(t));
                                    handleMarcarRecordatorioEnviado([t.id]);
                                  }}
                                  className="px-3.5 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs rounded-lg flex items-center gap-1.5 cursor-pointer shadow-sm"
                                >
                                  <FaWhatsapp className="size-3.5" />
                                  <span>Avisar a {primerNombre}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMarcarRecordatorioEnviado([t.id])}
                                  className="px-2.5 py-1.5 bg-[#172235] hover:bg-[#1e2d45] border border-sky-500/30 text-slate-200 text-xs font-bold rounded-lg cursor-pointer"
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

                {turnosManianaPendientesAm.length === 0 && turnosManianaAvisadosAm.length > 0 && (
                  <div className="bg-[#0f1728] border border-emerald-500/30 rounded-2xl px-4 py-2.5 flex items-center justify-between gap-2.5 flex-wrap text-xs text-slate-200 shadow-md">
                    <div className="flex items-center gap-2">
                      <FaCheckCircle className="size-4 text-emerald-400 shrink-0" />
                      <span>
                        {turnosManianaAvisadosAm.length === 1
                          ? "Recordatorio de mañana enviado"
                          : `${turnosManianaAvisadosAm.length} recordatorios de mañana enviados`}{" "}
                        <span className="text-slate-400">
                          (
                          {turnosManianaAvisadosAm
                            .map(
                              (t) =>
                                `${t.cliente || t.vehiculo}${
                                  t.recordatorioEnviadoAt
                                    ? ` ${formatHoraAviso(t.recordatorioEnviadoAt)}`
                                    : ""
                                }`
                            )
                            .join(", ")}
                          )
                        </span>
                      </span>
                    </div>
                  </div>
                )}

                {/* PIZARRA VISUAL DE LA SEMANA (CON ESTÉTICA AZUL NOCHE & CELESTE DE AM) */}
                <div className="bg-[#0f1728] border border-sky-500/25 rounded-2xl p-3.5 sm:p-4 space-y-3.5 shadow-lg">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <FaCalendarAlt className="size-4 text-sky-400 shrink-0" />
                      <span className="text-xs sm:text-sm font-extrabold text-white tracking-tight">
                        Pizarra Visual de la Semana
                      </span>
                      <span className="text-[11px] text-slate-400 hidden sm:inline">
                        · Tocá un día disponible para agendar turno o un auto para ver/editar
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {weekOffset !== 0 && (
                        <button
                          type="button"
                          onClick={() => setWeekOffset(0)}
                          className="px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/35 text-sky-200 text-[11px] font-bold cursor-pointer mr-1 transition-colors"
                        >
                          Esta semana
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setWeekOffset((w) => w - 1)}
                        className="p-1.5 rounded-lg bg-[#0a101d] hover:bg-[#142038] border border-sky-500/25 text-sky-300 hover:text-white cursor-pointer transition-colors"
                        title="Semana anterior"
                      >
                        <FaChevronLeft className="size-3" />
                      </button>
                      <span className="text-[11px] font-mono font-bold text-sky-200 px-2">
                        {pizarraDays[0]?.numeroDia} {pizarraDays[0]?.mesCorto} –{" "}
                        {pizarraDays[pizarraDays.length - 1]?.numeroDia}{" "}
                        {pizarraDays[pizarraDays.length - 1]?.mesCorto}
                      </span>
                      <button
                        type="button"
                        onClick={() => setWeekOffset((w) => w + 1)}
                        className="p-1.5 rounded-lg bg-[#0a101d] hover:bg-[#142038] border border-sky-500/25 text-sky-300 hover:text-white cursor-pointer transition-colors"
                        title="Semana siguiente"
                      >
                        <FaChevronRight className="size-3" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    {pizarraDays.map((day) => (
                      <div
                        key={day.iso}
                        className={`rounded-xl p-2.5 border flex flex-col justify-between min-h-[112px] transition-all ${
                          day.isToday
                            ? "bg-gradient-to-b from-sky-950/55 to-[#0b1220] border-sky-400/60 shadow-[0_0_16px_rgba(56,189,248,0.14)]"
                            : "bg-[#0a101d] border-sky-500/15 hover:border-sky-500/30"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 pb-1.5 mb-2 border-b border-sky-500/15">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-[11px] font-bold uppercase text-slate-400">
                              {day.diaCorto}
                            </span>
                            <span className="text-xs font-extrabold text-white font-mono">
                              {day.numeroDia}
                            </span>
                            {day.isToday && (
                              <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-sky-400 text-slate-950 leading-none">
                                HOY
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleAbrirModalNuevoTrabajo(day.iso)}
                            className="size-5 rounded-md bg-sky-500/15 hover:bg-sky-400 hover:text-slate-950 text-sky-300 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                            title={`Agendar turno el ${day.diaCorto} ${day.numeroDia}`}
                          >
                            <FaPlus className="size-2.5" />
                          </button>
                        </div>

                        {day.items.length === 0 ? (
                          <button
                            type="button"
                            onClick={() => handleAbrirModalNuevoTrabajo(day.iso)}
                            className="flex-1 w-full rounded-lg border border-dashed border-sky-500/20 hover:border-sky-400/50 hover:bg-sky-950/25 text-[11px] font-medium text-slate-500 hover:text-sky-200 flex items-center justify-center py-2 cursor-pointer transition-all"
                          >
                            Disponible
                          </button>
                        ) : (
                          <div className="space-y-1.5">
                            {day.items.map((item) => {
                              const estado = item.estadoTrabajo || "en_taller";
                              const isTurno = estado === "agendado";
                              const isListo = estado === "listo";
                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() => handleAbrirModalEditarTrabajo(item)}
                                  title={`${item.horaTurno ? item.horaTurno + " hs · " : ""}${
                                    item.cliente ? item.cliente + " · " : ""
                                  }${item.vehiculo}`}
                                  className={`w-full text-left px-2 py-1.5 rounded-lg text-[11px] font-semibold truncate border cursor-pointer transition-all flex items-center gap-1.5 ${
                                    isTurno
                                      ? "bg-sky-950/60 hover:bg-sky-900/70 text-sky-100 border-sky-500/35"
                                      : isListo
                                      ? "bg-emerald-950/60 hover:bg-emerald-900/70 text-emerald-100 border-emerald-500/40"
                                      : "bg-indigo-950/60 hover:bg-indigo-900/70 text-indigo-100 border-indigo-500/35"
                                  }`}
                                >
                                  <span
                                    className={`size-1.5 rounded-full shrink-0 ${
                                      isTurno
                                        ? item.recordatorioEnviado
                                          ? "bg-emerald-400"
                                          : "bg-sky-400"
                                        : isListo
                                        ? "bg-emerald-400"
                                        : "bg-indigo-400"
                                    }`}
                                  />
                                  <span className="truncate">{getPizarraItemLabel(item)}</span>
                                  {!isTurno && (
                                    <span
                                      className={`text-[9px] font-bold shrink-0 ${
                                        isListo ? "text-emerald-300" : "text-indigo-300"
                                      }`}
                                    >
                                      {isListo ? "(listo)" : "(taller)"}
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
              </>
            ) : (
              trabajos.filter((t) => isTomorrow(t.fecha) && !t.recordatorioEnviado).length > 0 && (
                <div className="bg-gradient-to-r from-amber-950/60 via-[#261e10] to-[#0e1726] border border-amber-500/35 rounded-2xl p-4 sm:p-5 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <span className="text-2xl sm:text-3xl">⏰</span>
                    <div>
                      <h4 className="font-extrabold text-amber-200 text-sm sm:text-base">
                        Recordatorio: {trabajos.filter((t) => isTomorrow(t.fecha) && !t.recordatorioEnviado).length} auto(s) tienen {isMx ? "cita" : "turno"} mañana
                      </h4>
                      <p className="text-xs text-slate-300 mt-1">
                        {trabajos
                          .filter((t) => isTomorrow(t.fecha) && !t.recordatorioEnviado)
                          .map((t) => `${t.cliente || "Cliente"} (${t.vehiculo} - ${t.horaTurno || "09:00"} ${isMx ? "hrs" : "hs"})`)
                          .join(" · ")}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        const primerManiana = trabajos.find((t) => isTomorrow(t.fecha) && !t.recordatorioEnviado);
                        if (primerManiana) setTrabajoWhatsAppModal(primerManiana);
                      }}
                      className="px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs rounded-xl shadow-lg transition-transform active:scale-95 flex items-center gap-1.5 cursor-pointer"
                    >
                      <FaWhatsapp className="size-3.5 text-slate-950" />
                      <span>Enviar Recordatorio x WhatsApp</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleMarcarRecordatorioEnviado(
                          trabajos
                            .filter((t) => isTomorrow(t.fecha) && !t.recordatorioEnviado)
                            .map((t) => t.id)
                        )
                      }
                      className="px-3.5 py-2.5 bg-[#172235] hover:bg-[#1e2d45] text-slate-200 hover:text-white border border-sky-500/30 font-bold text-xs rounded-xl transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
                      title="Ocultar recordatorio porque ya le avisaste al cliente"
                    >
                      <FaCheck className="size-3 text-emerald-400" />
                      <span>Ya le avisé</span>
                    </button>
                  </div>
                </div>
              )
            )}
            {/* Barra de acción: Cargar trabajo + Buscador */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 size-3.5" />
                <input
                  type="text"
                  placeholder="Buscar por auto, cliente o servicio..."
                  value={busquedaTrabajos}
                  onChange={(e) => setBusquedaTrabajos(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 bg-[#101726] border border-sky-500/20 rounded-xl text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-400"
                />
              </div>

              <button
                type="button"
                onClick={handleAbrirModalNuevoTrabajo}
                className="btn-celeste px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg cursor-pointer active:scale-95 transition-transform"
              >
                <FaPlus className="size-3.5" />
                <span>{isMx ? "Cargar Auto / Servicio" : "Cargar Auto / Trabajo"}</span>
              </button>
            </div>

            {/* BOTONES DE FILTRO RÁPIDO POR ESTADO DEL AUTO */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-semibold scrollbar-none">
              <button
                type="button"
                onClick={() => setFiltroEstadoTrabajo("todos")}
                className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer shrink-0 ${
                  filtroEstadoTrabajo === "todos"
                    ? "bg-sky-500 text-slate-950 font-bold shadow-md shadow-sky-500/20"
                    : "bg-[#111927] text-slate-300 hover:text-white border border-white/5"
                }`}
              >
                Todos ({trabajosMes.length})
              </button>

              <button
                type="button"
                onClick={() => setFiltroEstadoTrabajo("agendado")}
                className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer shrink-0 flex items-center gap-1.5 ${
                  filtroEstadoTrabajo === "agendado"
                    ? "bg-sky-500 text-slate-950 font-bold shadow-md shadow-sky-500/20"
                    : "bg-[#111927] text-sky-300 hover:text-sky-200 border border-sky-500/25"
                }`}
              >
                <span>📅 {isMx ? "Citas" : "Turnos"}</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-sky-950 text-sky-300 font-mono">
                  {conteoAgendados}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setFiltroEstadoTrabajo("en_taller")}
                className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer shrink-0 flex items-center gap-1.5 ${
                  filtroEstadoTrabajo === "en_taller"
                    ? "bg-indigo-500 text-slate-950 font-bold shadow-md shadow-indigo-500/20"
                    : "bg-[#111927] text-indigo-300 hover:text-indigo-200 border border-indigo-500/25"
                }`}
              >
                <span>🔧 {isMx ? "En Servicio" : "En Taller"}</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-indigo-950 text-indigo-300 font-mono">
                  {conteoEnTaller}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setFiltroEstadoTrabajo("listo")}
                className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer shrink-0 flex items-center gap-1.5 ${
                  filtroEstadoTrabajo === "listo"
                    ? "bg-emerald-500 text-slate-950 font-bold shadow-md shadow-emerald-500/20"
                    : "bg-[#111927] text-emerald-300 hover:text-emerald-200 border border-emerald-500/25"
                }`}
              >
                <span>🚗 {isMx ? "Listos" : "Listos para Retirar"}</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-950 text-emerald-300 font-mono">
                  {conteoListos}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setFiltroEstadoTrabajo("entregado")}
                className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer shrink-0 flex items-center gap-1.5 ${
                  filtroEstadoTrabajo === "entregado"
                    ? "bg-slate-700 text-white font-bold"
                    : "bg-[#111927] text-slate-400 hover:text-slate-200 border border-white/5"
                }`}
              >
                <span>✅ {isMx ? "Entregados" : "Entregados"}</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-800 text-slate-300 font-mono">
                  {conteoEntregados}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setFiltroEstadoTrabajo("pendiente_pago")}
                className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer shrink-0 flex items-center gap-1.5 ${
                  filtroEstadoTrabajo === "pendiente_pago"
                    ? "bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/20"
                    : "bg-[#111927] text-amber-300 hover:text-amber-200 border border-amber-500/25"
                }`}
              >
                <span>⏳ Falta Cobrar</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-950 text-amber-300 font-mono">
                  {conteoPendientesPago}
                </span>
              </button>
            </div>

            {/* AVISO DE TURNOS EN PRÓXIMOS MESES */}
            {turnosFuturosOtrosMeses.length > 0 && !busquedaTrabajos.trim() && (
              <div className="bg-[#101c33] border border-sky-500/35 rounded-2xl p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-sky-200 shadow-lg">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="p-2 bg-sky-500/20 rounded-xl text-sky-400 shrink-0">
                    <FaCalendarAlt className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-white text-xs sm:text-sm truncate">
                      {isMx
                        ? `Tienes ${turnosFuturosOtrosMeses.length} cita(s) agendada(s) para ${formatMesNombre(turnosFuturosOtrosMeses[0].fecha.slice(0, 7))}`
                        : `Tenés ${turnosFuturosOtrosMeses.length} turno(s) agendado(s) para ${formatMesNombre(turnosFuturosOtrosMeses[0].fecha.slice(0, 7))}`}
                    </p>
                    <p className="text-[11px] text-sky-300/80 truncate">
                      {turnosFuturosOtrosMeses.map((t) => `${t.vehiculo} (${formatFechaVisual(t.fecha)})`).join(" · ")}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const mesDestino = turnosFuturosOtrosMeses[0].fecha.slice(0, 7);
                    setMesFiltro(mesDestino);
                    setFiltroEstadoTrabajo("agendado");
                  }}
                  className="px-3.5 py-1.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold rounded-xl text-xs transition-all shadow-md active:scale-95 shrink-0 cursor-pointer self-start sm:self-auto"
                >
                  Ver en {formatMesNombre(turnosFuturosOtrosMeses[0].fecha.slice(0, 7))} →
                </button>
              </div>
            )}

            {/* Listado de trabajos */}
            {trabajosMesFiltrados.length === 0 ? (
              <div className="bg-[#0f1728] border border-dashed border-sky-500/20 rounded-2xl p-10 text-center space-y-3">
                <FaCar className="size-10 text-sky-400/40 mx-auto" />
                <p className="text-sm font-semibold text-slate-300">
                  {busquedaTrabajos.trim() || filtroEstadoTrabajo !== "todos"
                    ? "No hay vehículos que coincidan con el filtro seleccionado"
                    : isMx
                    ? "No hay vehículos ni servicios registrados en este mes"
                    : "No hay trabajos registrados en este mes"}
                </p>
                <p className="text-xs text-slate-500">
                  {filtroEstadoTrabajo !== "todos"
                    ? isMx
                      ? "Toca en \"Todos\" para ver la lista completa."
                      : "Probá tocando en \"Todos\" para ver la lista completa."
                    : isMx
                    ? "Toca en \"Cargar Auto / Servicio\" para registrar tu primer vehículo y elegir sus paquetes."
                    : "Tocá en \"Cargar Auto / Trabajo\" para anotar el primer vehículo."}
                </p>
              </div>
            ) : (
              <div className="grid gap-3">
                {trabajosMesFiltrados.map((t) => (
                  <div
                    key={t.id}
                    className={`rounded-2xl p-3 sm:p-4 transition-all duration-200 border overflow-hidden max-w-full ${getEstadoCardClasses(
                      t.estadoTrabajo
                    )}`}
                  >
                    {/* FILA SUPERIOR: FECHA, HORA, MEDIO DE PAGO & SELECTOR DE ESTADO */}
                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/5 flex-wrap">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[11px] font-mono font-bold text-sky-400 px-2 py-0.5 rounded-md bg-sky-950/70 border border-sky-500/30">
                          {formatFechaVisual(t.fecha)}
                        </span>
                        {t.horaTurno && (
                          <span className="text-[11px] font-mono font-bold text-emerald-400 px-2 py-0.5 rounded-md bg-emerald-950/70 border border-emerald-500/30 flex items-center gap-1">
                            <FaClock className="size-2.5" />
                            <span>{t.horaTurno} {isMx ? "hrs" : "hs"}</span>
                          </span>
                        )}
                        {t.recordatorioEnviado && t.estadoTrabajo === "agendado" && (
                          <span className="text-[10px] font-bold text-sky-300 px-2 py-0.5 rounded-md bg-sky-950/80 border border-sky-400/40 flex items-center gap-1">
                            <FaCheck className="size-2 text-sky-400" />
                            <span>
                              Avisado
                              {hasPushSupport && t.recordatorioEnviadoAt
                                ? ` ${formatHoraAviso(t.recordatorioEnviadoAt)}`
                                : ""}
                            </span>
                            {hasPushSupport && (
                              <button
                                type="button"
                                onClick={() => handleDeshacerRecordatorioEnviado(t.id)}
                                className="ml-1 underline text-slate-400 hover:text-white cursor-pointer"
                                title="Deshacer marca de avisado"
                              >
                                Deshacer
                              </button>
                            )}
                          </span>
                        )}
                        {t.senia && t.senia > 0 && (
                          <span className="text-[10px] font-bold text-cyan-300 px-2 py-0.5 rounded-md bg-cyan-950/80 border border-cyan-400/40 flex items-center gap-1 font-mono">
                            <span>{isMx ? "Anticipo" : "Seña"}: {formatPesos(t.senia, ocultarMontos)}</span>
                          </span>
                        )}
                        {/* Botón interactivo de cobro directo en cabecera */}
                        <button
                          type="button"
                          onClick={() => toggleEstadoPago(t.id)}
                          className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                            t.estadoPago === "cobrado"
                              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30"
                              : "bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30"
                          }`}
                          title="Tocar para alternar entre Cobrado y Pendiente"
                        >
                          {t.estadoPago === "cobrado" ? "✓ Cobrado" : "⏳ Pendiente"}
                        </button>
                      </div>

                      {/* SELECTOR DE ESTADO DEL TRABAJO (COMPACTO Y MODERNO) */}
                      <div className="shrink-0">
                        <select
                          value={t.estadoTrabajo || "en_taller"}
                          onChange={(e) => handleCambiarEstadoTrabajo(t.id, e.target.value as EstadoTrabajo)}
                          className={`text-xs font-bold px-2.5 py-1 sm:py-1.5 rounded-xl border transition-all cursor-pointer focus:outline-none text-center shadow-sm ${
                            t.estadoTrabajo === "agendado"
                              ? "bg-sky-950/90 text-sky-300 border-sky-500/40 hover:border-sky-400"
                              : t.estadoTrabajo === "en_taller"
                              ? "bg-indigo-950/90 text-indigo-300 border-indigo-500/40 hover:border-indigo-400"
                              : t.estadoTrabajo === "listo"
                              ? "bg-emerald-950/90 text-emerald-300 border-emerald-500/50 shadow-[0_0_12px_rgba(16,185,129,0.25)] hover:border-emerald-400 font-extrabold"
                              : "bg-slate-900/90 text-slate-400 border-slate-700 hover:border-slate-600"
                          }`}
                          title="Cambiar estado del auto"
                        >
                          <option value="agendado">📅 {isMx ? "Cita Agendada" : "Agendado"}</option>
                          <option value="en_taller">🔧 {isMx ? "En Servicio" : "En Taller"}</option>
                          <option value="listo">🚗 {isMx ? "Terminado / Listo" : "Listo p/ Retirar"}</option>
                          <option value="entregado">✅ {isMx ? "Entregado" : "Entregado"}</option>
                        </select>
                      </div>
                    </div>

                    {/* CUERPO CENTRAL: VEHÍCULO, CLIENTE, SERVICIOS & DETALLES */}
                    <div className="py-2.5 space-y-1.5 min-w-0">
                      <div className="flex items-start sm:items-center justify-between gap-2 min-w-0">
                        <div className="min-w-0 flex-1">
                          <h3 className="font-extrabold text-base sm:text-lg text-white tracking-tight flex items-center gap-2 break-words">
                            <FaCar className="size-4 text-sky-400 shrink-0" />
                            <span className="break-words">{t.vehiculo}</span>
                          </h3>
                          {t.cliente && (
                            <p className="text-xs text-slate-400 font-medium mt-0.5 break-words">
                              Cliente: <strong className="text-slate-300">{t.cliente}</strong>
                              {t.telefono && <span className="text-slate-500 font-mono ml-1.5">({t.telefono})</span>}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Tags de servicios con precios individuales */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {(() => {
                          if (t.serviciosDetalle && t.serviciosDetalle.length > 0) {
                            return t.serviciosDetalle.map((sd, idx) => {
                              const textoServicio = sd.detalle ? `${sd.nombre} (${sd.detalle})` : sd.nombre;
                              const precio = sd.precio;
                              return (
                                <span
                                  key={idx}
                                  className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-medium px-2.5 py-1 rounded-xl bg-[#141e30] text-slate-200 border border-white/10 shadow-sm"
                                >
                                  <span>{textoServicio}</span>
                                  {precio !== undefined && precio > 0 && (
                                    <span className="font-mono font-bold text-emerald-400 bg-emerald-950/70 border border-emerald-500/30 px-1.5 py-0.5 rounded-md text-[10px] tracking-tight shrink-0">
                                      {formatPesos(precio, ocultarMontos)}
                                    </span>
                                  )}
                                </span>
                              );
                            });
                          }

                          return t.servicios.map((s, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-medium px-2.5 py-1 rounded-xl bg-[#141e30] text-slate-200 border border-white/10 shadow-sm"
                            >
                              <span>{s}</span>
                            </span>
                          ));
                        })()}
                      </div>

                      {/* Cheque detalle si aplica */}
                      {t.medioPago === "cheque" && t.chequeData && (
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-xs p-2 rounded-xl bg-amber-950/30 border border-amber-500/30 text-amber-200 break-words">
                          <div className="flex items-center gap-1.5 shrink-0">
                            <FaMoneyCheckAlt className="size-3.5 text-amber-400" />
                            <span>Cheque {t.chequeData.banco} (N° {t.chequeData.nroCheque})</span>
                          </div>
                          <span className="text-amber-300/80">· Vence: <strong>{formatFechaVisual(t.chequeData.fechaCobro)}</strong></span>
                          <span
                            className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                              t.chequeData.cobrado
                                ? "bg-emerald-500/30 text-emerald-300 border border-emerald-500/40"
                                : "bg-amber-500/30 text-amber-300 border border-amber-500/40"
                            }`}
                          >
                            {t.chequeData.cobrado ? "Cobrado" : "En cartera"}
                          </span>
                        </div>
                      )}

                      {t.notas && <p className="text-xs text-slate-400 italic pt-0.5 break-words">Nota: {t.notas}</p>}
                    </div>

                    {/* BARRA INFERIOR DE ACCIÓN: PRECIO + MEDIO + BOTONES (WHATSAPP, CHEQUE, BORRAR) */}
                    <div className="pt-2.5 border-t border-white/5 flex items-center justify-between gap-2 w-full flex-wrap">
                      {/* Monto & Medio de pago con Seña / Saldo */}
                      <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 min-w-0">
                        <div className="flex items-center gap-1.5 shrink-0">
                          <p className="text-base sm:text-lg font-black text-sky-400 font-mono tracking-tight shrink-0">
                            {formatPesos(t.monto, ocultarMontos)}
                          </p>
                          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider px-1.5 py-0.5 rounded bg-white/5 border border-white/5 shrink-0">
                            {t.medioPago.toUpperCase()}
                          </span>
                        </div>
                        {t.senia && t.senia > 0 && (
                          <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold shrink-0">
                            <span className="text-cyan-400 bg-cyan-950/60 border border-cyan-500/30 px-1.5 py-0.5 rounded-md">
                              {isMx ? "Anticipo" : "Seña"}: {formatPesos(t.senia, ocultarMontos)}
                            </span>
                            {t.estadoPago === "pendiente" ? (
                              <span className="text-amber-400 bg-amber-950/60 border border-amber-500/30 px-1.5 py-0.5 rounded-md">
                                Resta: {formatPesos(Math.max(0, t.monto - t.senia), ocultarMontos)}
                              </span>
                            ) : (
                              <span className="text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-1.5 py-0.5 rounded-md">
                                ✓ {isMx ? "Liquidado" : "Saldado"}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Botones de acción (WhatsApp, Cheque, Eliminar) - SIEMPRE VISIBLES Y ACCESIBLES */}
                      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setTrabajoWhatsAppModal(t)}
                          className="px-2.5 py-1.5 rounded-xl bg-emerald-950/40 hover:bg-emerald-900/60 text-emerald-300 border border-emerald-500/30 transition-all cursor-pointer shadow-sm active:scale-95 flex items-center gap-1.5"
                          title={t.telefono ? `Mensajes rápidos x WhatsApp a ${t.cliente || "cliente"} (${t.telefono})` : "Mensajes rápidos x WhatsApp"}
                        >
                          <FaWhatsapp className="size-4 text-emerald-400 shrink-0" />
                          <span className="hidden sm:inline text-xs font-bold text-emerald-300">WhatsApp</span>
                        </button>

                        {t.medioPago === "cheque" && (
                          <button
                            type="button"
                            onClick={() => toggleCobroCheque(t.id)}
                            className={`p-2 rounded-xl text-xs font-bold transition-all cursor-pointer active:scale-95 ${
                              t.chequeData?.cobrado
                                ? "bg-emerald-950/40 text-emerald-300 border border-emerald-500/30"
                                : "bg-amber-950/40 text-amber-300 border border-amber-500/30 hover:bg-emerald-950/60"
                            }`}
                            title={t.chequeData?.cobrado ? "Cheque marcado como cobrado" : "Marcar como cobrado"}
                          >
                            <FaMoneyCheckAlt className="size-4" />
                          </button>
                        )}

                        {/* Botón Editar Trabajo */}
                        <button
                          type="button"
                          onClick={() => handleAbrirModalEditarTrabajo(t)}
                          className="px-2.5 py-1.5 rounded-xl bg-sky-950/40 hover:bg-sky-900/60 text-sky-300 hover:text-sky-200 border border-sky-500/30 transition-all cursor-pointer shadow-sm active:scale-95 flex items-center gap-1.5"
                          title="Editar datos, precio o servicios del trabajo"
                        >
                          <FaEdit className="size-3.5 shrink-0 text-sky-400" />
                          <span className="hidden sm:inline text-xs font-bold">Editar</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleEliminarTrabajo(t.id, t.vehiculo)}
                          className="px-2.5 py-1.5 rounded-xl bg-red-950/40 hover:bg-red-900/70 text-red-400 hover:text-red-300 border border-red-500/30 transition-all cursor-pointer active:scale-95 flex items-center gap-1.5 shadow-sm"
                          title="Eliminar trabajo"
                        >
                          <FaTrash className="size-3.5 shrink-0" />
                          <span className="hidden sm:inline text-xs font-bold">Borrar</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SOLAPA: PRESUPUESTOS ENVIADOS & AGENDADOS */}
        {activeTab === "presupuestos" && (
          <div className="space-y-4">
            {/* Barra de Filtros de Presupuestos */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 p-1 bg-[#121c2e] border border-sky-500/20 rounded-xl overflow-x-auto text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setFiltroEstadoPresupuesto("todos")}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    filtroEstadoPresupuesto === "todos"
                      ? "bg-sky-500 text-slate-950 font-bold"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  Todos ({presupuestos.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFiltroEstadoPresupuesto("pendiente")}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                    filtroEstadoPresupuesto === "pendiente"
                      ? "bg-emerald-500 text-slate-950 font-bold"
                      : "text-emerald-300 hover:text-emerald-200"
                  }`}
                >
                  <span>Pendientes</span>
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-950 text-emerald-300">
                    {presupuestos.filter((p) => p.estado === "pendiente").length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setFiltroEstadoPresupuesto("agendado")}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    filtroEstadoPresupuesto === "agendado"
                      ? "bg-sky-500 text-slate-950 font-bold"
                      : "text-sky-300 hover:text-sky-200"
                  }`}
                >
                  Agendados ({presupuestos.filter((p) => p.estado === "agendado").length})
                </button>
                <button
                  type="button"
                  onClick={() => setFiltroEstadoPresupuesto("descartado")}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    filtroEstadoPresupuesto === "descartado"
                      ? "bg-slate-700 text-white font-bold"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Descartados ({presupuestos.filter((p) => p.estado === "descartado").length})
                </button>
              </div>

              <a
                href={`/presupuesto?slug=${encodeURIComponent(currentSlug)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-celeste px-4 py-2 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-md"
              >
                <FaPlus className="size-3" />
                <span>Nuevo Presupuesto</span>
              </a>
            </div>

            {/* Listado de Presupuestos */}
            {presupuestos.filter((p) => filtroEstadoPresupuesto === "todos" || p.estado === filtroEstadoPresupuesto).length === 0 ? (
              <div className="bg-[#0f1728] border border-dashed border-sky-500/20 rounded-2xl p-10 text-center space-y-3">
                <FaCalendarCheck className="size-10 text-sky-400/40 mx-auto" />
                <p className="text-sm font-semibold text-slate-300">No hay presupuestos en esta categoría</p>
                <p className="text-xs text-slate-500">
                  Cada vez que mandás un presupuesto por WhatsApp desde el presupuestador, se guarda automáticamente acá.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {presupuestos
                  .filter((p) => filtroEstadoPresupuesto === "todos" || p.estado === filtroEstadoPresupuesto)
                  .map((p) => (
                    <div
                      key={p.id}
                      className="bg-[#0f1728] border border-sky-500/20 hover:border-sky-500/40 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-lg transition-all"
                    >
                      <div className="space-y-2">
                        {/* Header card */}
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-mono text-slate-400 block">
                              Enviado: {formatFechaVisual(p.fechaCreacion.split("T")[0])}
                            </span>
                            <h4 className="font-extrabold text-base sm:text-lg text-white">
                              {p.cliente || "Cliente"}
                            </h4>
                            {p.telefono && (
                              <span className="text-xs text-slate-400 font-mono">Tel: {p.telefono}</span>
                            )}
                          </div>
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              p.estado === "pendiente"
                                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                                : p.estado === "agendado"
                                ? "bg-sky-500/20 text-sky-300 border border-sky-500/30"
                                : "bg-slate-800 text-slate-400 border border-slate-700"
                            }`}
                          >
                            {p.estado === "pendiente" ? "Pendiente" : p.estado === "agendado" ? "Agendado en Taller" : "Descartado"}
                          </span>
                        </div>

                        {/* Vehículo y Servicios */}
                        <div className="p-3 bg-[#111a2b] border border-white/5 rounded-xl space-y-1.5">
                          <p className="text-xs font-bold text-sky-300 flex items-center gap-1.5">
                            <FaCar className="size-3 text-sky-400" />
                            <span>{p.vehiculo}</span>
                          </p>
                          <div className="text-[11px] text-slate-300 space-y-0.5">
                            {p.servicios.map((s, idx) => (
                              <p key={idx} className="truncate">• {s}</p>
                            ))}
                          </div>
                        </div>

                        {p.notas && <p className="text-xs text-slate-400 italic">Nota: {p.notas}</p>}
                      </div>

                      {/* Footer: Monto y Botones */}
                      <div className="pt-2.5 border-t border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 w-full">
                        <div className="flex items-center justify-between sm:block">
                          <span className="text-[10px] uppercase text-slate-400 font-semibold block">Total Cotizado</span>
                          <p className="text-base sm:text-lg font-black text-emerald-400 font-mono">{formatPesos(p.monto)}</p>
                        </div>

                        <div className="flex items-center justify-end gap-1.5 shrink-0 flex-wrap">
                          {p.estado === "pendiente" && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleAbrirModalAgendar(p)}
                                className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl shadow-md transition-transform active:scale-95 flex items-center gap-1 cursor-pointer"
                              >
                                <FaCalendarCheck className="size-3" />
                                <span>Agendar Turno</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDescartarPresupuesto(p.id)}
                                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-all cursor-pointer"
                                title="Descartar presupuesto"
                              >
                                <FaTimes className="size-3.5" />
                              </button>
                            </>
                          )}

                          {p.estado === "agendado" && (
                            <button
                              type="button"
                              onClick={() => setActiveTab("trabajos")}
                              className="px-3 py-1.5 bg-sky-950/60 hover:bg-sky-900/80 border border-sky-500/30 text-sky-300 text-xs font-semibold rounded-xl transition-all cursor-pointer"
                            >
                              Ver en Trabajos
                            </button>
                          )}

                          {p.estado === "descartado" && (
                            <button
                              type="button"
                              onClick={() => handleRecuperarPresupuesto(p.id)}
                              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl transition-all cursor-pointer flex items-center gap-1"
                            >
                              <FaRedo className="size-3" />
                              <span>Reabrir</span>
                            </button>
                          )}

                          {/* Botón Editar Presupuesto */}
                          <button
                            type="button"
                            onClick={() => handleAbrirModalEditarPresupuesto(p)}
                            className="p-1.5 rounded-xl bg-sky-950/40 hover:bg-sky-900/60 text-sky-300 hover:text-sky-200 border border-sky-500/30 transition-all cursor-pointer active:scale-95 shadow-sm"
                            title="Editar presupuesto (cliente, vehículo, servicios o monto)"
                          >
                            <FaEdit className="size-3.5" />
                          </button>

                          {/* Botón de eliminación disponible en cualquier estado */}
                          <button
                            type="button"
                            onClick={() => handleEliminarPresupuesto(p.id)}
                            className="p-1.5 rounded-xl bg-red-950/40 hover:bg-red-900/70 text-red-400 hover:text-red-300 border border-red-500/30 transition-all cursor-pointer active:scale-95 shadow-sm"
                            title="Eliminar presupuesto definitivamente"
                          >
                            <FaTrash className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* SOLAPA 2: GASTOS & PROVEEDORES */}
        {activeTab === "gastos" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Total Gastos: <strong className="text-red-300">{formatPesos(metricas.totalGastos, ocultarMontos)}</strong>
              </span>

              <button
                type="button"
                onClick={handleAbrirModalNuevoGasto}
                className="px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm uppercase tracking-wider bg-red-500 hover:bg-red-400 text-slate-950 flex items-center gap-2 shadow-lg cursor-pointer active:scale-95 transition-transform"
              >
                <FaPlus className="size-3.5" />
                <span>Registrar Gasto</span>
              </button>
            </div>

            {/* Banner de Gastos Fijos pendientes de replicar en este mes */}
            {gastosFijosFaltantesEnMes.length > 0 && (
              <div className="bg-gradient-to-r from-red-950/40 via-red-900/20 to-[#0f1728] border border-red-500/30 rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-white flex items-center gap-1.5">
                    <span>📌</span>
                    <span>Gastos Fijos ({gastosFijosFaltantesEnMes.length}): {gastosFijosFaltantesEnMes.map((g) => g.concepto).join(", ")}</span>
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Tenés gastos fijos recurrentes de otros meses que aún no fueron asentados en este mes ({mesFiltro}).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleReplicarGastosFijosEnMes}
                  className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs uppercase tracking-wide flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer shrink-0"
                >
                  <FaRedo className="size-3" />
                  <span>Cargar en {mesFiltro}</span>
                </button>
              </div>
            )}

            {gastosMes.length === 0 ? (
              <div className="bg-[#0f1728] border border-dashed border-red-500/20 rounded-2xl p-10 text-center space-y-3">
                <FaFileInvoiceDollar className="size-10 text-red-400/40 mx-auto" />
                <p className="text-sm font-semibold text-slate-300">No hay gastos registrados en este mes</p>
                <p className="text-xs text-slate-500">
                  {isMx
                    ? "Toca en \"Registrar Gasto\" para anotar compra de químicos, gasolina, pads o insumos."
                    : "Tocá en \"Registrar Gasto\" para asentar alquileres, luz o compras de insumos."}
                </p>
              </div>
            ) : (
              <div className="grid gap-3">
                {gastosMes.map((g) => {
                  const catCfg = CATEGORIAS_GASTO_CONFIG[g.categoria] || CATEGORIAS_GASTO_CONFIG.otro;
                  return (
                    <div
                      key={g.id}
                      className="bg-[#0f1728] border border-red-500/15 hover:border-red-500/35 rounded-2xl p-3 sm:p-4 flex items-center justify-between gap-3 transition-all shadow-md overflow-hidden max-w-full"
                    >
                      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                        <span className="text-xl sm:text-2xl p-2 rounded-xl bg-white/5 border border-white/5 shrink-0">
                          {catCfg.icon}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-mono font-bold text-slate-400">
                              {formatFechaVisual(g.fecha)}
                            </span>
                            <span className="text-[10px] uppercase font-bold px-1.5 py-0.2 rounded bg-white/5 text-slate-300 border border-white/10">
                              {isMx ? catCfg.labelMx : catCfg.label}
                            </span>
                          </div>
                          <h4 className="font-bold text-sm sm:text-base text-white mt-0.5 truncate">{g.concepto}</h4>
                          {g.notas && <p className="text-xs text-slate-400 italic truncate">Nota: {g.notas}</p>}
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
                        <div className="text-right">
                          <p className="text-sm sm:text-base font-extrabold text-red-300 font-mono">
                            {formatPesos(g.monto, ocultarMontos)}
                          </p>
                          {g.esFijo && (
                            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-red-500/20 text-red-300 border border-red-500/30 inline-flex items-center gap-1 mt-0.5">
                              📌 Fijo
                            </span>
                          )}
                        </div>

                        {/* Botón Editar Gasto */}
                        <button
                          type="button"
                          onClick={() => handleAbrirModalEditarGasto(g)}
                          className="px-2.5 py-1.5 rounded-xl bg-red-950/40 hover:bg-red-900/60 text-red-300 hover:text-red-200 border border-red-500/30 transition-all cursor-pointer shadow-sm active:scale-95 flex items-center gap-1.5"
                          title="Editar gasto, concepto o monto"
                        >
                          <FaEdit className="size-3.5 shrink-0 text-red-400" />
                          <span className="hidden sm:inline text-xs font-bold">Editar</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleEliminarGasto(g.id, g.concepto)}
                          className="p-2 rounded-xl bg-red-950/40 hover:bg-red-900/60 text-red-400 border border-red-500/30 transition-all cursor-pointer active:scale-95 shadow-sm"
                          title="Eliminar gasto"
                        >
                          <FaTrash className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* SOLAPA 3: CARTERA DE CHEQUES */}
        {activeTab === "cheques" && (
          <div className="space-y-4">
            <div className="bg-[#121c2e] border border-amber-500/30 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <FaMoneyCheckAlt className="size-5 text-amber-400" />
                  <span>Control de Cheques de Clientes</span>
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  Visualizá los cheques que tenés en cartera, sus fechas de vencimiento y cobro.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-left sm:text-right">
                  <span className="text-xs font-semibold text-slate-400 uppercase">Total en cartera</span>
                  <p className="text-xl sm:text-2xl font-extrabold text-amber-300">
                    {formatPesos(metricas.chequesEnCarteraMonto, ocultarMontos)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const hoy = new Date().toISOString().split("T")[0];
                    setFormChequeFechaCobro(hoy);
                    setModalChequeOpen(true);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wide flex items-center gap-2 cursor-pointer shadow-[0_0_15px_rgba(245,158,11,0.25)] transition-all shrink-0"
                >
                  <FaPlus className="size-3.5" />
                  <span>+ Cargar Cheque</span>
                </button>
              </div>
            </div>

            {todosCheques.length === 0 ? (
              <div className="bg-[#0f1728] border border-dashed border-amber-500/20 rounded-2xl p-10 text-center space-y-2">
                <FaMoneyCheckAlt className="size-10 text-amber-400/40 mx-auto" />
                <p className="text-sm font-semibold text-slate-300">No hay cheques registrados</p>
                <p className="text-xs text-slate-500">Al cargar un trabajo con medio de pago &quot;Cheque&quot;, aparecerá automáticamente acá.</p>
              </div>
            ) : (
              <div className="grid gap-3">
                {todosCheques.map((c) => {
                  const hoyStr = new Date().toISOString().split("T")[0];
                  const esVencido = !c.cheque.cobrado && c.cheque.fechaCobro < hoyStr;
                  const esHoy = !c.cheque.cobrado && c.cheque.fechaCobro === hoyStr;

                  return (
                    <div
                      key={c.trabajoId}
                      className={`bg-[#0f1728] border rounded-2xl p-3 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3.5 transition-all shadow-md overflow-hidden max-w-full ${
                        c.cheque.cobrado
                          ? "border-emerald-500/20 opacity-80"
                          : esVencido || esHoy
                          ? "border-amber-500/50 bg-amber-950/10"
                          : "border-sky-500/20"
                      }`}
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-sm sm:text-base text-white">{c.cheque.banco}</span>
                          <span className="text-xs font-mono px-2 py-0.5 rounded bg-white/5 border border-white/10 text-slate-300">
                            N° {c.cheque.nroCheque}
                          </span>
                          <span
                            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                              c.cheque.cobrado
                                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                                : esVencido
                                ? "bg-red-500/20 text-red-300 border border-red-500/30"
                                : esHoy
                                ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse"
                                : "bg-sky-500/20 text-sky-300 border border-sky-500/30"
                            }`}
                          >
                            {c.cheque.cobrado ? "Cobrado / Depositado" : esVencido ? "Vencido / A Cobrar" : esHoy ? "Vence Hoy" : "En Cartera"}
                          </span>
                        </div>

                        <p className="text-xs text-slate-300 truncate">
                          Auto: <strong className="text-white">{c.vehiculo}</strong>
                          {c.cliente ? ` · Titular: ${c.cliente}` : ""}
                        </p>

                        <p className="text-xs text-slate-400">
                          Fecha de cobro / vencimiento:{" "}
                          <strong className="text-white">{formatFechaVisual(c.cheque.fechaCobro)}</strong>
                        </p>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between md:justify-end gap-2.5 shrink-0 pt-2.5 md:pt-0 border-t md:border-t-0 border-white/5">
                        <div className="flex items-center justify-between sm:block text-left md:text-right">
                          <span className="text-[10px] uppercase font-semibold text-slate-400 block">Monto Cheque</span>
                          <p className="text-base sm:text-lg font-extrabold text-amber-300 font-mono">
                            {formatPesos(c.monto, ocultarMontos)}
                          </p>
                        </div>

                        <div className="flex items-center justify-end gap-1.5 sm:gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => toggleCobroCheque(c.trabajoId)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 ${
                              c.cheque.cobrado
                                ? "bg-slate-800 text-slate-300 hover:bg-slate-700"
                                : "btn-celeste"
                            }`}
                          >
                            <FaCheckCircle className="size-3" />
                            <span>{c.cheque.cobrado ? "Pendiente" : "Cobrado"}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleEliminarTrabajo(c.trabajoId, `Cheque ${c.cheque.banco} N° ${c.cheque.nroCheque}`)}
                            className="p-2 rounded-xl bg-red-950/40 hover:bg-red-900/60 text-red-400 hover:text-red-300 border border-red-500/30 transition-all cursor-pointer active:scale-95 shadow-sm"
                            title="Eliminar cheque de la cartera"
                          >
                            <FaTrash className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* SOLAPA 4: BALANCE & CIERRE */}
        {activeTab === "balance" && (
          <div className="space-y-6">
            {/* Tarjeta resumen grande */}
            <div className="bg-[#0e1626] border border-sky-500/25 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <h3 className="text-lg sm:text-xl font-extrabold text-white">Estado de Resultados del Mes</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Control de ingresos, gastos y rentabilidad</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={compartirResumenWhatsApp}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wide flex items-center gap-2 cursor-pointer transition-all"
                  >
                    <FaWhatsapp className="size-4" />
                    <span>Compartir x WhatsApp</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportarDatos}
                    className="px-4 py-2 rounded-xl bg-[#182338] hover:bg-[#202f4a] text-slate-200 font-bold text-xs uppercase tracking-wide flex items-center gap-2 border border-white/10 cursor-pointer transition-all"
                  >
                    <FaDownload className="size-3.5" />
                    <span>Descargar Backup</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleRestablecerEjemplos}
                    className="px-3.5 py-2 rounded-xl bg-sky-950/40 hover:bg-sky-900/50 text-sky-300 font-bold text-xs uppercase tracking-wide flex items-center gap-1.5 border border-sky-500/30 cursor-pointer transition-all"
                    title={!isDemoMode ? "Vaciar registros de prueba" : "Recargar ejemplos de prueba (Ranger con cheque, Hilux, Vento)"}
                  >
                    <FaUndo className="size-3" />
                    <span>{!isDemoMode ? "Vaciar Prueba" : "Restablecer Ejemplos"}</span>
                  </button>
                </div>
              </div>

              {/* Comparativa visual de Caja Real vs. Proyectado */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-2xl bg-[#090e18] border border-sky-500/20">
                  <span className="text-xs font-semibold text-slate-400 block mb-1">TOTAL COBRADO</span>
                  <p className="text-2xl font-extrabold text-white">{formatPesos(metricas.totalCobrado, ocultarMontos)}</p>
                  <p className="text-xs text-sky-400 mt-1">+{metricas.cantCobrados} autos abonados</p>
                </div>

                <div className="p-4 rounded-2xl bg-[#090e18] border border-amber-500/20">
                  <span className="text-xs font-semibold text-slate-400 block mb-1">PENDIENTE DE COBRO</span>
                  <p className="text-2xl font-extrabold text-amber-300">{formatPesos(metricas.totalPendiente, ocultarMontos)}</p>
                  <p className="text-xs text-amber-400 mt-1">{metricas.cantPendientes} autos por cobrar</p>
                </div>

                <div className="p-4 rounded-2xl bg-[#090e18] border border-red-500/20">
                  <span className="text-xs font-semibold text-slate-400 block mb-1">TOTAL GASTOS</span>
                  <p className="text-2xl font-extrabold text-red-300">{formatPesos(metricas.totalGastos, ocultarMontos)}</p>
                  <p className="text-xs text-red-400 mt-1">{gastosMes.length} gastos cargados</p>
                </div>

                <div className="p-4 rounded-2xl bg-[#090e18] border border-emerald-500/30">
                  <span className="text-xs font-semibold text-slate-400 block mb-1">GANANCIA REAL EN MANO</span>
                  <p className="text-2xl font-extrabold text-emerald-400">{formatPesos(metricas.gananciaNetaReal, ocultarMontos)}</p>
                  <p className="text-xs text-emerald-300 mt-1">Margen real: {metricas.margenReal}%</p>
                </div>
              </div>

              {/* Barra de progreso y proyección */}
              <div className="space-y-2 pt-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs font-semibold gap-1">
                  <span className="text-slate-300">
                    Facturación Total: <strong className="text-white">{formatPesos(metricas.totalFacturado, ocultarMontos)}</strong> · Ganancia Proyectada al cobrar todo: <strong className="text-emerald-400">{formatPesos(metricas.gananciaNetaProyectada, ocultarMontos)}</strong> ({metricas.margenProyectado}% margen)
                  </span>
                  <span className="text-sky-300">
                    Cobrado: {metricas.totalFacturado > 0 ? Math.round((metricas.totalCobrado / metricas.totalFacturado) * 100) : 0}% · Pendiente: {metricas.totalFacturado > 0 ? Math.round((metricas.totalPendiente / metricas.totalFacturado) * 100) : 0}%
                  </span>
                </div>
                <div className="h-3 w-full bg-slate-800 rounded-full overflow-hidden flex">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-500"
                    style={{ width: `${metricas.totalFacturado > 0 ? Math.round((metricas.totalCobrado / metricas.totalFacturado) * 100) : 0}%` }}
                    title="Cobrado"
                  />
                  <div
                    className="h-full bg-amber-500 transition-all duration-500"
                    style={{ width: `${metricas.totalFacturado > 0 ? Math.round((metricas.totalPendiente / metricas.totalFacturado) * 100) : 0}%` }}
                    title="Pendiente de Cobro"
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* MODAL: CARGAR NUEVO TRABAJO */}
      {modalTrabajoOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-[#0f1728] border border-sky-500/30 rounded-3xl w-full max-w-xl p-4 sm:p-7 space-y-4 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                {formTrabajoId ? (
                  <>
                    <FaEdit className="size-5 text-sky-400" />
                    <h3 className="font-extrabold text-lg text-white">
                      {isMx ? "Editar Vehículo / Servicio" : "Editar Vehículo / Trabajo"}
                    </h3>
                  </>
                ) : (
                  <>
                    <FaCar className="size-5 text-sky-400" />
                    <h3 className="font-extrabold text-lg text-white">
                      {isMx ? "Cargar Vehículo / Servicio" : "Cargar Vehículo / Trabajo"}
                    </h3>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => setModalTrabajoOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <FaTimes className="size-4" />
              </button>
            </div>

            <form onSubmit={handleGuardarTrabajo} className="space-y-4 text-xs">
              {/* Selector de Entrada */}
              <div className="p-3 bg-[#111a2c] border border-sky-500/20 rounded-2xl space-y-2">
                <span className="block font-semibold text-slate-200 text-xs">
                  {isMx ? "¿Cómo registras este vehículo?" : "¿Cómo ingresa este vehículo al sistema?"}
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormTrabajoEstadoTrabajo("agendado")}
                    className={`py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 border transition-all cursor-pointer ${
                      formTrabajoEstadoTrabajo === "agendado"
                        ? "bg-sky-500 text-slate-950 border-sky-400 shadow-md shadow-sky-500/30"
                        : "bg-[#0b1220] text-sky-300 border-sky-500/30 hover:border-sky-400"
                    }`}
                  >
                    <span>📅 {isMx ? "Cita Agendada" : "Turno Agendado"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormTrabajoEstadoTrabajo("en_taller")}
                    className={`py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 border transition-all cursor-pointer ${
                      formTrabajoEstadoTrabajo === "en_taller"
                        ? "bg-indigo-500 text-white border-indigo-400 shadow-md shadow-indigo-500/30"
                        : "bg-[#0b1220] text-indigo-300 border-indigo-500/30 hover:border-indigo-400"
                    }`}
                  >
                    <span>🔧 {isMx ? "Ya en Servicio" : "Ya en Taller"}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className={formTrabajoEstadoTrabajo === "agendado" ? "grid grid-cols-2 gap-2" : ""}>
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">
                      {formTrabajoEstadoTrabajo === "agendado"
                        ? isMx
                          ? "Fecha de la Cita *"
                          : "Fecha del Turno *"
                        : "Fecha de Servicio *"}
                    </label>
                    <input
                      type="date"
                      required
                      value={formTrabajoFecha}
                      onChange={(e) => setFormTrabajoFecha(e.target.value)}
                      className="w-full bg-[#141f33] border border-sky-500/25 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-sky-400 text-xs"
                    />
                  </div>
                  {formTrabajoEstadoTrabajo === "agendado" && (
                    <div>
                      <label className="block font-semibold text-slate-300 mb-1">
                        {isMx ? "Hora Cita *" : "Hora Turno *"}
                      </label>
                      <input
                        type="time"
                        required
                        value={formTrabajoHoraTurno}
                        onChange={(e) => setFormTrabajoHoraTurno(e.target.value)}
                        className="w-full bg-[#141f33] border border-sky-500/25 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-sky-400 text-xs"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1 text-xs">Modelo de Vehículo *</label>
                  <input
                    type="text"
                    required
                    placeholder={isMx ? "ej. Mazda 3, Jetta, RAV4, Tacoma, Suburban" : "ej. Ford Ranger XLT, VW Golf, Hilux"}
                    value={formTrabajoVehiculo}
                    onChange={(e) => setFormTrabajoVehiculo(e.target.value)}
                    onBlur={() => {
                      if (formTrabajoVehiculo.trim()) {
                        setFormTrabajoVehiculo(autoCapitalizarTexto(formTrabajoVehiculo));
                      }
                    }}
                    className="w-full bg-[#141f33] border border-sky-500/25 rounded-xl px-3 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-sky-400 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="relative">
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold text-slate-300 text-xs">Nombre del Cliente (Opcional)</label>
                    {clientesDirectorio.length > 0 && (
                      <span className="text-[10px] text-sky-400 font-medium">
                        💡 Autocompleta frecuentes
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    placeholder="ej. Juan Pérez"
                    value={formTrabajoCliente}
                    onChange={(e) => {
                      setFormTrabajoCliente(e.target.value);
                      setMostrarSugerenciasClientes(true);
                    }}
                    onFocus={() => {
                      if (formTrabajoCliente.trim().length >= 1) {
                        setMostrarSugerenciasClientes(true);
                      }
                    }}
                    onBlur={() => {
                      setTimeout(() => setMostrarSugerenciasClientes(false), 250);
                      if (formTrabajoCliente.trim()) {
                        setFormTrabajoCliente(autoCapitalizarTexto(formTrabajoCliente));
                      }
                    }}
                    className="w-full bg-[#141f33] border border-sky-500/25 rounded-xl px-3 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-sky-400 text-xs"
                  />

                  {/* MENÚ FLOTANTE DE CLIENTES FRECUENTES */}
                  {mostrarSugerenciasClientes && sugerenciasClientes.length > 0 && (
                    <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-[#0c1424] border border-sky-500/40 rounded-2xl shadow-2xl overflow-hidden divide-y divide-white/5 max-h-56 overflow-y-auto">
                      <div className="px-3 py-1.5 bg-sky-950/80 border-b border-sky-500/20 text-[10px] font-bold text-sky-300 uppercase tracking-wider flex items-center justify-between sticky top-0 backdrop-blur-md">
                        <span>Clientes Frecuentes ({sugerenciasClientes.length})</span>
                        <span className="text-[9px] text-slate-400">Tocá para autocompletar</span>
                      </div>
                      {sugerenciasClientes.map((c, i) => (
                        <button
                          key={i}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setFormTrabajoCliente(autoCapitalizarTexto(c.nombre));
                            if (c.telefono) setFormTrabajoTelefono(c.telefono);
                            if (c.vehiculo) setFormTrabajoVehiculo(autoCapitalizarTexto(c.vehiculo));
                            setMostrarSugerenciasClientes(false);
                            showToast(`👤 Datos de ${autoCapitalizarTexto(c.nombre)} autocompletados.`);
                          }}
                          className="w-full text-left px-3 py-2.5 hover:bg-sky-500/15 transition-colors flex items-center justify-between gap-2 group cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white group-hover:text-sky-300 transition-colors truncate">
                              {c.nombre}
                            </p>
                            <p className="text-[11px] text-slate-400 truncate flex items-center gap-2 mt-0.5">
                              {c.vehiculo && <span>🚗 {c.vehiculo}</span>}
                              {c.telefono && <span>📞 {c.telefono}</span>}
                            </p>
                          </div>
                          <span className="shrink-0 text-[10px] font-bold text-sky-300 bg-sky-950/80 px-2 py-0.5 rounded border border-sky-500/30 group-hover:bg-sky-500 group-hover:text-slate-950 transition-colors">
                            Elegir ↵
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1 text-xs">Teléfono / WhatsApp (Opcional)</label>
                  <input
                    type="text"
                    placeholder={isMx ? "ej. 442 715 1535" : "ej. 3534123456"}
                    value={formTrabajoTelefono}
                    onChange={(e) => setFormTrabajoTelefono(e.target.value)}
                    className="w-full bg-[#141f33] border border-sky-500/25 rounded-xl px-3 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-sky-400 text-xs"
                  />
                </div>
              </div>

              {/* SELECTOR DE TAMAÑO DE VEHÍCULO EXCLUSIVO PARA PLATINUM (ACTUALIZA PRECIOS DEL COTIZADOR EN VIVO) */}
              {isPlatinum && (
                <div className="p-3 bg-[#111c2e] border border-amber-500/30 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-amber-300 text-xs">
                      Tamaño de Vehículo (ajusta precios de tu cotizador automáticamente)
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                    {TIPOS_VEHICULO.map((tv) => {
                      const active = formTipoVehiculo === tv.id;
                      const Icono = tv.Icono;
                      return (
                        <button
                          key={tv.id}
                          type="button"
                          onClick={() => handleCambiarTipoVehiculoForm(tv.id)}
                          className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-0.5 ${
                            active
                              ? "bg-amber-400 text-slate-950 border-amber-300 font-extrabold shadow-md"
                              : "bg-[#0b1322] text-slate-300 border-white/10 hover:border-amber-400/50"
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            <Icono className={`size-3.5 shrink-0 ${active ? "text-slate-950" : "text-amber-400"}`} />
                            <span className="text-[11px] font-bold leading-tight truncate">{tv.label}</span>
                          </div>
                          <span className={`text-[9px] truncate ${active ? "text-slate-800 font-semibold" : "text-slate-500"}`}>
                            {tv.sublabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* SELECTOR DE SERVICIOS CON PRECIO PREESTABLECIDO EDITABLE Y DETALLE */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between border-b border-sky-500/20 pb-1.5">
                  <div>
                    <label className="block font-bold text-slate-200 text-xs">
                      {isPlatinum ? "Paquetes & Complementos de tu Cotizador" : "Tratamientos & Servicios a Incluir"}
                    </label>
                    <span className="text-[11px] text-slate-400">
                      {isMx
                        ? "Marca los servicios realizados. Puedes ajustar cualquier precio en MXN o agregar notas:"
                        : "Tildá los servicios. Podés editar el precio preestablecido y agregar detalles:"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddCustomServicioForm}
                    className="text-xs text-sky-300 hover:text-white bg-sky-950/60 border border-sky-500/30 hover:border-sky-400 px-2.5 py-1 rounded-xl transition-all cursor-pointer flex items-center gap-1 shrink-0 active:scale-95"
                    title="Agregar un servicio o tratamiento personalizado"
                  >
                    <span>➕</span>
                    <span>Extra</span>
                  </button>
                </div>

                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {formServiciosList.map((srv, idx) => (
                    <div
                      key={idx}
                      className={`p-2.5 sm:p-3 rounded-xl border transition-all ${
                        srv.activo
                          ? "bg-[#111c2e] border-sky-500/40 shadow-sm"
                          : "bg-[#0c1322]/80 border-white/5 opacity-75 hover:opacity-100"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2.5">
                        <div
                          className="flex items-center gap-2.5 cursor-pointer flex-1 select-none min-w-0"
                          onClick={() => handleToggleFormServicio(idx)}
                        >
                          <input
                            type="checkbox"
                            checked={srv.activo}
                            onChange={() => {}}
                            className="w-4 h-4 rounded border-slate-600 bg-slate-900 text-sky-500 cursor-pointer accent-sky-400 shrink-0"
                          />
                          <div className="min-w-0">
                            <span className="text-xs sm:text-sm font-bold text-white block truncate">
                              {srv.nombre}
                            </span>
                            {srv.categoriaLabel && (
                              <span
                                className={`text-[9px] uppercase font-bold tracking-wider ${
                                  srv.grupo === "adicional" ? "text-amber-400/90" : "text-sky-400/80"
                                }`}
                              >
                                {srv.categoriaLabel}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Input de Precio del Servicio */}
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="text-xs text-slate-400 font-mono font-bold">$</span>
                          <input
                            type="text"
                            value={srv.precioManual}
                            onChange={(e) => handlePrecioFormServicioChange(idx, e.target.value)}
                            placeholder="0"
                            disabled={!srv.activo}
                            className={`w-20 sm:w-24 bg-[#090e18] border rounded-lg px-2 py-1 text-xs font-mono font-bold text-right transition-colors ${
                              srv.activo
                                ? "border-sky-500/40 text-sky-300 focus:border-sky-400 focus:outline-none"
                                : "border-white/5 text-slate-500 cursor-not-allowed"
                            }`}
                            title="Precio de este servicio"
                          />
                          {isMx && <span className="text-[10px] text-slate-500 font-mono font-bold">MXN</span>}
                        </div>
                      </div>

                      {/* Campo de Detalle / Aclaración opcional */}
                      {srv.activo && (
                        <div className="mt-2 pt-1.5 border-t border-sky-500/15 pl-6">
                          <input
                            type="text"
                            value={srv.detalle}
                            onChange={(e) => handleDetalleFormServicioChange(idx, e.target.value)}
                            placeholder={
                              isMx
                                ? "+ Detalle opcional (ej: colonia Zibatá, rines R20, vestiduras en piel...)"
                                : "+ Detalle / aclaración (ej: 2 pasos de corte, sellador 3 años, incluye llantas...)"
                            }
                            className="w-full bg-[#090e18] border border-sky-500/20 hover:border-sky-500/40 focus:border-sky-400 rounded-lg px-2.5 py-1 text-[11px] text-slate-200 placeholder:text-slate-500 focus:outline-none transition-colors"
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Monto y medio de pago */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold text-slate-300 text-xs">
                      Monto Total ({isMx ? "$ MXN" : "$"}) *
                    </label>
                    <span className="text-[10px] text-sky-400 font-medium">Suma automática</span>
                  </div>
                  <input
                    type="text"
                    required
                    placeholder={isMx ? "ej. 3690" : "ej. 450000"}
                    value={formTrabajoMonto}
                    onChange={(e) => setFormTrabajoMonto(e.target.value)}
                    className="w-full bg-[#141f33] border border-sky-500/35 rounded-xl px-3 py-2 text-base font-extrabold text-sky-400 placeholder-slate-600 focus:outline-none focus:border-sky-400 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Forma de Pago *</label>
                  <select
                    value={formTrabajoMedioPago}
                    onChange={(e) => setFormTrabajoMedioPago(e.target.value as MedioPago)}
                    className="w-full bg-[#141f33] border border-sky-500/25 rounded-xl px-3 py-2.5 text-white font-semibold focus:outline-none focus:border-sky-400 text-xs"
                  >
                    <option value="efectivo">Efectivo</option>
                    <option value="transferencia">Transferencia SPEI / Bancaria</option>
                    {!isMx && <option value="cheque">Cheque (A fecha / Cartera)</option>}
                    <option value="tarjeta">{isMx ? "Tarjeta / Terminal" : "Tarjeta / Posnet"}</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Estado del Pago</label>
                  <select
                    value={formTrabajoEstadoPago}
                    onChange={(e) => setFormTrabajoEstadoPago(e.target.value as "pendiente" | "cobrado")}
                    className={`w-full border rounded-xl px-3 py-2.5 font-bold focus:outline-none text-xs ${
                      formTrabajoEstadoPago === "cobrado"
                        ? "bg-emerald-950/80 text-emerald-300 border-emerald-500/40"
                        : "bg-amber-950/80 text-amber-300 border-amber-500/40"
                    }`}
                  >
                    <option value="pendiente">⏳ {isMx ? "Pendiente (al terminar)" : "Pendiente (al retirar)"}</option>
                    <option value="cobrado">✓ {isMx ? "Cobrado (ya pagado)" : "Cobrado (ya abonado)"}</option>
                  </select>
                </div>
              </div>

              {/* Sección de Seña / Anticipo entregado */}
              <div className="p-3.5 rounded-2xl bg-[#111c2e] border border-cyan-500/30 space-y-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-base">💵</span>
                    <label className="font-bold text-cyan-300 text-xs">
                      {isMx ? "¿Dejó Anticipo?" : "¿Dejó Seña / Anticipo?"}{" "}
                      <span className="text-slate-400 font-normal">(Opcional)</span>
                    </label>
                  </div>
                  {(() => {
                    const montoTot = parseFloat(formTrabajoMonto.replace(/[^\d]/g, "")) || 0;
                    const seniaVal = parseFloat(formTrabajoSenia.replace(/[^\d]/g, "")) || 0;
                    if (seniaVal > 0) {
                      const resta = Math.max(0, montoTot - seniaVal);
                      return (
                        <span className="text-xs font-bold font-mono text-amber-300 bg-amber-950/70 border border-amber-500/40 px-2 py-0.5 rounded-lg shadow-sm">
                          Resta cobrar: {formatPesos(resta)}
                        </span>
                      );
                    }
                    return null;
                  })()}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                  <div>
                    <input
                      type="text"
                      placeholder={isMx ? "Monto del anticipo (ej. 500)" : "Monto de la seña (ej. 300000)"}
                      value={formTrabajoSenia}
                      onChange={(e) => setFormTrabajoSenia(e.target.value)}
                      className="w-full bg-[#141f33] border border-cyan-500/35 rounded-xl px-3 py-2 text-sm font-bold text-cyan-300 placeholder-slate-500 focus:outline-none focus:border-cyan-400 font-mono"
                    />
                  </div>
                  <div className="text-xs text-slate-300 leading-snug">
                    {(() => {
                      const montoTot = parseFloat(formTrabajoMonto.replace(/[^\d]/g, "")) || 0;
                      const seniaVal = parseFloat(formTrabajoSenia.replace(/[^\d]/g, "")) || 0;
                      if (seniaVal > 0) {
                        const resta = Math.max(0, montoTot - seniaVal);
                        return (
                          <p>
                            {isMx ? "Anticipo" : "Seña"} de <strong className="text-cyan-300 font-mono">{formatPesos(seniaVal)}</strong> descontado automáticamente del total ({formatPesos(montoTot)}). Saldo restante: <strong className="text-amber-400 font-mono">{formatPesos(resta)}</strong>.
                          </p>
                        );
                      }
                      return (
                        <p className="text-slate-400 text-[11px]">
                          {isMx
                            ? "Si el cliente dejó anticipo para apartar cita, anótalo aquí para calcular automáticamente el saldo restante."
                            : "Si el cliente te dejó una seña, cargala acá para que el sistema te calcule solo lo que resta cobrar y salga desglosado en WhatsApp."}
                        </p>
                      );
                    })()}
                  </div>
                </div>
              </div>

              {/* Si es CHEQUE, pedir datos de cobro */}
              {formTrabajoMedioPago === "cheque" && (
                <div className="p-3.5 rounded-2xl bg-amber-950/20 border border-amber-500/30 space-y-3">
                  <div className="flex items-center gap-2 text-amber-300 font-bold">
                    <FaMoneyCheckAlt className="size-4" />
                    <span>Datos del Cheque Recibido</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-300 mb-0.5">Banco Emisor</label>
                      <input
                        type="text"
                        placeholder="ej. Macro, Galicia, Nación"
                        value={formTrabajoChequeBanco}
                        onChange={(e) => setFormTrabajoChequeBanco(e.target.value)}
                        className="w-full bg-[#121c2e] border border-amber-500/30 rounded-xl px-2.5 py-1.5 text-white text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-300 mb-0.5">N° de Cheque</label>
                      <input
                        type="text"
                        placeholder="ej. 09482711"
                        value={formTrabajoChequeNro}
                        onChange={(e) => setFormTrabajoChequeNro(e.target.value)}
                        className="w-full bg-[#121c2e] border border-amber-500/30 rounded-xl px-2.5 py-1.5 text-white text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-300 mb-0.5">Fecha de Vencimiento *</label>
                      <input
                        type="date"
                        required={formTrabajoMedioPago === "cheque"}
                        value={formTrabajoChequeVencimiento}
                        onChange={(e) => setFormTrabajoChequeVencimiento(e.target.value)}
                        className="w-full bg-[#121c2e] border border-amber-500/30 rounded-xl px-2.5 py-1.5 text-white text-xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Notas u Observaciones (Opcional)</label>
                <input
                  type="text"
                  placeholder={isMx ? "ej. Colonia Zibatá, pidió factura, pagó anticipo..." : "ej. Dejó seña, pidió factura, etc."}
                  value={formTrabajoNotas}
                  onChange={(e) => setFormTrabajoNotas(e.target.value)}
                  className="w-full bg-[#141f33] border border-sky-500/25 rounded-xl px-3 py-2 text-white placeholder-slate-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setModalTrabajoOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn-celeste px-6 py-2 rounded-xl font-bold uppercase tracking-wider cursor-pointer shadow-lg"
                >
                  {formTrabajoId ? "Guardar Cambios" : isMx ? "Guardar Servicio" : "Guardar Trabajo"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: REGISTRAR O EDITAR GASTO */}
      {modalGastoOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-[#0f1728] border border-red-500/30 rounded-3xl w-full max-w-lg p-4 sm:p-7 space-y-4 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <FaFileInvoiceDollar className="size-5 text-red-400" />
                <h3 className="font-extrabold text-lg text-white">
                  {formGastoId ? "Editar Gasto / Insumo" : "Registrar Gasto / Compra"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalGastoOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <FaTimes className="size-4" />
              </button>
            </div>

            <form onSubmit={handleGuardarGasto} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Fecha *</label>
                  <input
                    type="date"
                    required
                    value={formGastoFecha}
                    onChange={(e) => setFormGastoFecha(e.target.value)}
                    className="w-full bg-[#141f33] border border-red-500/25 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-red-400"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Rubro / Categoría *</label>
                  <select
                    value={formGastoCategoria}
                    onChange={(e) => setFormGastoCategoria(e.target.value as GastoCategoria)}
                    className="w-full bg-[#141f33] border border-red-500/25 rounded-xl px-3 py-2.5 text-white font-semibold focus:outline-none focus:border-red-400"
                  >
                    {Object.entries(CATEGORIAS_GASTO_CONFIG).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.icon} {isMx ? v.labelMx : v.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Concepto / Proveedor *</label>
                <input
                  type="text"
                  required
                  placeholder={isMx ? "ej. Shampoo Gyeon, Gasolina unidad móvil, Microfibras" : "ej. Alquiler local, Insumos Córdoba, Fibertel"}
                  value={formGastoConcepto}
                  onChange={(e) => setFormGastoConcepto(e.target.value)}
                  className="w-full bg-[#141f33] border border-red-500/25 rounded-xl px-3 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-red-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">
                    Monto Pagado ({isMx ? "$ MXN" : "$ ARS"}) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={isMx ? "ej. 1200" : "ej. 150000"}
                    value={formGastoMonto}
                    onChange={(e) => setFormGastoMonto(e.target.value)}
                    className="w-full bg-[#141f33] border border-red-500/35 rounded-xl px-3 py-2.5 text-base font-extrabold text-red-300 placeholder-slate-600 focus:outline-none focus:border-red-400 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Forma de Pago</label>
                  <select
                    value={formGastoMedioPago}
                    onChange={(e) => setFormGastoMedioPago(e.target.value as "efectivo" | "transferencia" | "cheque")}
                    className="w-full bg-[#141f33] border border-red-500/25 rounded-xl px-3 py-2.5 text-white font-semibold focus:outline-none focus:border-red-400"
                  >
                    <option value="transferencia">Transferencia</option>
                    <option value="efectivo">Efectivo</option>
                    {!isMx && <option value="cheque">Cheque propio emitido</option>}
                  </select>
                </div>
              </div>

              {/* Casilla de Gasto Fijo Mensual */}
              <div className="flex items-center gap-2.5 p-3 rounded-xl bg-white/5 border border-white/10">
                <input
                  type="checkbox"
                  id="chkGastoFijo"
                  checked={formGastoEsFijo}
                  onChange={(e) => setFormGastoEsFijo(e.target.checked)}
                  className="size-4 accent-red-500 rounded cursor-pointer"
                />
                <label htmlFor="chkGastoFijo" className="text-xs font-semibold text-slate-300 cursor-pointer select-none">
                  📌 <strong className="text-white">Gasto Fijo Mensual</strong> (se repite todos los meses: alquiler, luz, internet, etc.)
                </label>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Notas / Factura (Opcional)</label>
                <input
                  type="text"
                  placeholder="ej. Factura B 1204, pagado a término"
                  value={formGastoNotas}
                  onChange={(e) => setFormGastoNotas(e.target.value)}
                  className="w-full bg-[#141f33] border border-red-500/25 rounded-xl px-3 py-2 text-white placeholder-slate-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setModalGastoOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl font-bold uppercase tracking-wider bg-red-500 hover:bg-red-400 text-slate-950 cursor-pointer"
                >
                  {formGastoId ? "Guardar Cambios" : "Guardar Gasto"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CARGAR CHEQUE DIRECTO EN CARTERA */}
      {modalChequeOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-[#0f1728] border border-amber-500/30 rounded-3xl w-full max-w-lg p-4 sm:p-7 space-y-4 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <FaMoneyCheckAlt className="size-5 text-amber-400" />
                <h3 className="font-extrabold text-lg text-white">Ingresar Cheque a Cartera</h3>
              </div>
              <button
                type="button"
                onClick={() => setModalChequeOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <FaTimes className="size-4" />
              </button>
            </div>

            <form onSubmit={handleCrearChequeDirecto} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Banco Emisor *</label>
                  <input
                    type="text"
                    required
                    placeholder="ej. Banco Macro, Santander, Nación"
                    value={formChequeBanco}
                    onChange={(e) => setFormChequeBanco(e.target.value)}
                    className="w-full bg-[#141f33] border border-amber-500/25 rounded-xl px-3 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Número de Cheque *</label>
                  <input
                    type="text"
                    required
                    placeholder="ej. 04829102"
                    value={formChequeNro}
                    onChange={(e) => setFormChequeNro(e.target.value)}
                    className="w-full bg-[#141f33] border border-amber-500/25 rounded-xl px-3 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Fecha de Cobro / Vencimiento *</label>
                  <input
                    type="date"
                    required
                    value={formChequeFechaCobro}
                    onChange={(e) => setFormChequeFechaCobro(e.target.value)}
                    className="w-full bg-[#141f33] border border-amber-500/25 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Importe del Cheque ($ ARS) *</label>
                  <input
                    type="text"
                    required
                    placeholder="ej. 450000"
                    value={formChequeMonto}
                    onChange={(e) => setFormChequeMonto(e.target.value)}
                    className="w-full bg-[#141f33] border border-amber-500/25 rounded-xl px-3 py-2.5 text-amber-300 font-bold text-sm placeholder-slate-500 focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Concepto / Vehículo / Trabajo</label>
                <input
                  type="text"
                  placeholder="ej. Seña Ford Ranger, Polarizado Hilux, Venta de llantas"
                  value={formChequeConcepto}
                  onChange={(e) => setFormChequeConcepto(e.target.value)}
                  className="w-full bg-[#141f33] border border-amber-500/25 rounded-xl px-3 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Titular / Cliente (opcional)</label>
                  <input
                    type="text"
                    placeholder="ej. Martín Rossi"
                    value={formChequeCliente}
                    onChange={(e) => setFormChequeCliente(e.target.value)}
                    className="w-full bg-[#141f33] border border-white/15 rounded-xl px-3 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Teléfono (opcional)</label>
                  <input
                    type="tel"
                    placeholder="ej. 3534123456"
                    value={formChequeTelefono}
                    onChange={(e) => setFormChequeTelefono(e.target.value)}
                    className="w-full bg-[#141f33] border border-white/15 rounded-xl px-3 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Notas u Observaciones (opcional)</label>
                <input
                  type="text"
                  placeholder="ej. Cheque cruzado no a la orden / Entregado por tercero"
                  value={formChequeNotas}
                  onChange={(e) => setFormChequeNotas(e.target.value)}
                  className="w-full bg-[#141f33] border border-white/15 rounded-xl px-3 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setModalChequeOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-[0_0_15px_rgba(245,158,11,0.3)] cursor-pointer"
                >
                  <FaPlus className="size-3" />
                  <span>Ingresar a Cartera</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: INSTRUCCIONES MODO TABLET / PWA */}
      {modalInstallOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-[#0f1728] border border-sky-500/40 rounded-3xl w-full max-w-md p-4 sm:p-6 space-y-4 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <FaTabletAlt className="size-5 text-sky-400" />
                <h3 className="font-extrabold text-base text-white">Instalar en Tablet o Celular</h3>
              </div>
              <button
                type="button"
                onClick={() => setModalInstallOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <FaTimes className="size-4" />
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Podés instalar este panel en la pantalla de inicio de tu celular (Android o iPhone) o tablet para usarlo como App y recibir <strong>notificaciones automáticas</strong> de los turnos del día siguiente:
            </p>

            <div className="space-y-3 text-xs bg-[#090e18] p-4 rounded-2xl border border-white/5">
              <div className="flex items-start gap-2.5">
                <span className="font-bold text-sky-400">1.</span>
                <p>Abrí este link en <strong>Chrome</strong> (Android) o <strong>Safari</strong> (iPhone / iPad).</p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="font-bold text-sky-400">2.</span>
                <p>Tocá los 3 puntitos arriba a la derecha (Android) o el botón <strong>Compartir</strong> abajo (iPhone).</p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="font-bold text-sky-400">3.</span>
                <p>
                  Elegí <strong>&quot;Agregar a la pantalla de inicio&quot;</strong> o <strong>&quot;Instalar aplicación&quot;</strong>.
                </p>
              </div>
              {hasPushSupport && (
                <div className="flex items-start gap-2.5 pt-1 border-t border-white/5">
                  <span className="font-bold text-emerald-400">4.</span>
                  <p>
                    Abrí el ícono <strong>{isMcDetail ? "Mc Detail" : "Taller AM"}</strong> desde tu inicio y tocá <strong>&quot;Activar Alertas&quot;</strong> arriba para recibir el aviso un día antes de cada turno.
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setModalInstallOpen(false)}
              className="w-full btn-celeste py-2.5 rounded-xl font-bold uppercase tracking-wider text-xs cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      )}

      {/* MODAL: EDITAR PRESUPUESTO */}
      {modalPresupuestoEditOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-[#0f1728] border border-sky-500/30 rounded-3xl w-full max-w-lg p-4 sm:p-7 space-y-4 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <FaEdit className="size-5 text-sky-400" />
                <h3 className="font-extrabold text-lg text-white">Editar Presupuesto</h3>
              </div>
              <button
                type="button"
                onClick={() => setModalPresupuestoEditOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <FaTimes className="size-4" />
              </button>
            </div>

            <form onSubmit={handleGuardarPresupuestoEdit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Vehículo *</label>
                  <input
                    type="text"
                    required
                    placeholder="ej. Toyota Hilux Gris"
                    value={formPresupuestoVehiculo}
                    onChange={(e) => setFormPresupuestoVehiculo(e.target.value)}
                    className="w-full bg-[#141f33] border border-sky-500/25 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-sky-400"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Cliente</label>
                  <input
                    type="text"
                    placeholder="Nombre del cliente"
                    value={formPresupuestoCliente}
                    onChange={(e) => setFormPresupuestoCliente(e.target.value)}
                    className="w-full bg-[#141f33] border border-sky-500/25 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-sky-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">WhatsApp / Teléfono</label>
                  <input
                    type="tel"
                    placeholder="ej. 3534123456"
                    value={formPresupuestoTelefono}
                    onChange={(e) => setFormPresupuestoTelefono(e.target.value)}
                    className="w-full bg-[#141f33] border border-sky-500/25 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-sky-400 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Monto Cotizado ($ ARS) *</label>
                  <input
                    type="text"
                    required
                    placeholder="ej. 160000"
                    value={formPresupuestoMonto}
                    onChange={(e) => setFormPresupuestoMonto(e.target.value)}
                    className="w-full bg-[#141f33] border border-sky-500/35 rounded-xl px-3 py-2.5 text-base font-extrabold text-emerald-400 placeholder-slate-600 focus:outline-none focus:border-sky-400 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">
                  Servicios Cotizados (uno por línea)
                </label>
                <textarea
                  rows={3}
                  value={formPresupuestoServicios}
                  onChange={(e) => setFormPresupuestoServicios(e.target.value)}
                  placeholder="• Tratamiento Cerámico&#10;• Limpieza de Tapizados"
                  className="w-full bg-[#141f33] border border-sky-500/25 rounded-xl px-3 py-2 text-white placeholder-slate-500 font-mono text-xs focus:outline-none focus:border-sky-400 resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Estado</label>
                  <select
                    value={formPresupuestoEstado}
                    onChange={(e) => setFormPresupuestoEstado(e.target.value as "pendiente" | "agendado" | "descartado")}
                    className="w-full bg-[#141f33] border border-sky-500/25 rounded-xl px-3 py-2.5 text-white font-semibold focus:outline-none focus:border-sky-400"
                  >
                    <option value="pendiente">Pendiente</option>
                    <option value="agendado">Agendado en Taller</option>
                    <option value="descartado">Descartado</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Notas / Observaciones</label>
                  <input
                    type="text"
                    placeholder="ej. Confirmar el jueves"
                    value={formPresupuestoNotas}
                    onChange={(e) => setFormPresupuestoNotas(e.target.value)}
                    className="w-full bg-[#141f33] border border-sky-500/25 rounded-xl px-3 py-2.5 text-white placeholder-slate-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setModalPresupuestoEditOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl font-bold uppercase tracking-wider bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer shadow-lg"
                >
                  Guardar Cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: AGENDAR TURNO DESDE PRESUPUESTO */}
      {modalAgendarPresupuesto && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-[#0f1728] border border-emerald-500/40 rounded-3xl w-full max-w-lg p-4 sm:p-7 space-y-4 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <FaCalendarCheck className="size-5 text-emerald-400" />
                <h3 className="font-extrabold text-lg text-white">Agendar Turno de Presupuesto</h3>
              </div>
              <button
                type="button"
                onClick={() => setModalAgendarPresupuesto(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <FaTimes className="size-4" />
              </button>
            </div>

            {/* Resumen del presupuesto que ya vino armado */}
            <div className="p-3.5 bg-[#0a121f] border border-emerald-500/25 rounded-2xl space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white text-sm">{modalAgendarPresupuesto.vehiculo}</span>
                <span className="font-mono font-bold text-emerald-400 text-sm">
                  {formatPesos(modalAgendarPresupuesto.monto)}
                </span>
              </div>
              <p className="text-slate-300">
                Cliente: <strong>{modalAgendarPresupuesto.cliente}</strong> · Tel: {modalAgendarPresupuesto.telefono || "No especificado"}
              </p>
              <div className="text-slate-400 text-[11px] pt-1">
                {modalAgendarPresupuesto.servicios.map((s, idx) => (
                  <p key={idx}>• {s}</p>
                ))}
              </div>
            </div>

            <form onSubmit={handleConfirmarTurnoPresupuesto} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Fecha del Turno *</label>
                  <input
                    type="date"
                    required
                    value={agendarFecha}
                    onChange={(e) => setAgendarFecha(e.target.value)}
                    className="w-full bg-[#121c2e] border border-sky-500/30 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-sky-400 cursor-pointer"
                  />
                  {agendarFecha && (
                    <span className="text-[10px] text-sky-400 font-medium mt-0.5 block">
                      {formatFechaConDia(agendarFecha)}
                    </span>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Horario de Ingreso *</label>
                  <input
                    type="time"
                    required
                    value={agendarHora}
                    onChange={(e) => setAgendarHora(e.target.value)}
                    className="w-full bg-[#121c2e] border border-sky-500/30 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-sky-400 cursor-pointer"
                  />
                  <div className="flex items-center gap-1.5 mt-1">
                    {["09:00", "14:00", "16:00"].map((hora) => (
                      <button
                        key={hora}
                        type="button"
                        onClick={() => setAgendarHora(hora)}
                        className={`text-[10px] px-2 py-0.5 rounded font-mono transition-all cursor-pointer ${
                          agendarHora === hora
                            ? "bg-sky-500 text-slate-950 font-bold"
                            : "bg-slate-800 text-slate-300 hover:text-white"
                        }`}
                      >
                        {hora} hs
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Medio de Pago Previsto</label>
                  <select
                    value={agendarMedioPago}
                    onChange={(e) => setAgendarMedioPago(e.target.value as MedioPago)}
                    className="w-full bg-[#121c2e] border border-sky-500/30 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-400 cursor-pointer"
                  >
                    <option value="efectivo">Efectivo</option>
                    <option value="transferencia">Transferencia</option>
                    <option value="cheque">Cheque</option>
                    <option value="tarjeta">Tarjeta</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Estado del Pago</label>
                  <select
                    value={agendarEstadoPago}
                    onChange={(e) => setAgendarEstadoPago(e.target.value as "pendiente" | "cobrado")}
                    className="w-full bg-[#121c2e] border border-sky-500/30 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-400 cursor-pointer"
                  >
                    <option value="pendiente">Pendiente de pago</option>
                    <option value="cobrado">Ya cobrado / Totalmente saldado</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-slate-300 text-xs">
                    ¿Dejó Seña / Anticipo? <span className="text-slate-400 font-normal">(Opcional)</span>
                  </label>
                  {(() => {
                    const montoTot = modalAgendarPresupuesto.monto || 0;
                    const seniaVal = parseFloat(agendarSenia.replace(/[^\d]/g, "")) || 0;
                    if (seniaVal > 0) {
                      return (
                        <span className="text-xs font-bold font-mono text-amber-300 bg-amber-950/70 border border-amber-500/40 px-2 py-0.5 rounded-lg">
                          Resta: {formatPesos(Math.max(0, montoTot - seniaVal))}
                        </span>
                      );
                    }
                    return null;
                  })()}
                </div>
                <input
                  type="text"
                  value={agendarSenia}
                  onChange={(e) => setAgendarSenia(e.target.value)}
                  placeholder="Monto de la seña (ej. 300000)"
                  className="w-full bg-[#121c2e] border border-cyan-500/35 rounded-xl px-3 py-2 text-cyan-300 font-mono font-bold focus:outline-none focus:border-cyan-400 text-sm"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Nota adicional (opcional)</label>
                <input
                  type="text"
                  value={agendarNotas}
                  onChange={(e) => setAgendarNotas(e.target.value)}
                  placeholder="Ej: Deja las llaves a la mañana, entrega el miércoles"
                  className="w-full bg-[#121c2e] border border-sky-500/30 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-400"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setModalAgendarPresupuesto(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl font-black bg-emerald-500 hover:bg-emerald-400 text-slate-950 tracking-wider shadow-lg shadow-emerald-950/50 flex items-center gap-2 cursor-pointer active:scale-95 transition-transform"
                >
                  <FaWhatsapp className="size-4" />
                  <span>Confirmar Turno y Enviar WhatsApp</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ACCIONES RÁPIDAS DE WHATSAPP PARA UN TRABAJO */}
      {trabajoWhatsAppModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-[#0f1728] border border-emerald-500/40 rounded-3xl w-full max-w-2xl p-4 sm:p-7 space-y-4 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <FaWhatsapp className="size-6 text-emerald-400" />
                <div>
                  <h3 className="font-extrabold text-lg text-white">Mensajes Rápidos de WhatsApp</h3>
                  <p className="text-xs text-slate-400">
                    {trabajoWhatsAppModal.vehiculo} · {trabajoWhatsAppModal.cliente || "Cliente"} ({trabajoWhatsAppModal.telefono || "Sin teléfono"})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTrabajoWhatsAppModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <FaTimes className="size-4" />
              </button>
            </div>

            <p className="text-xs text-slate-300">
              Elegí qué mensaje querés mandar. Al tocar el botón verde se abre WhatsApp con el texto exacto redactado para este cliente:
            </p>

            <div className="space-y-3 text-xs">
              {/* Opción 1: Confirmación de Turno */}
              <div className="p-4 rounded-2xl bg-[#111c2e] border border-sky-500/25 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sky-300 text-sm flex items-center gap-1.5">
                    <FaCalendarCheck className="size-3.5" />
                    <span>1. Confirmar Turno Agendado</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => copiarTextoMensaje(getMensajeConfirmacionTurno(trabajoWhatsAppModal))}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[11px] font-medium flex items-center gap-1 cursor-pointer"
                    >
                      <FaCopy className="size-3" />
                      <span>Copiar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        enviarWhatsAppDirecto(trabajoWhatsAppModal, getMensajeConfirmacionTurno(trabajoWhatsAppModal));
                        setTrabajoWhatsAppModal(null);
                      }}
                      className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-xs flex items-center gap-1.5 cursor-pointer shadow-md"
                    >
                      <FaWhatsapp className="size-3.5" />
                      <span>Enviar por WhatsApp</span>
                    </button>
                  </div>
                </div>
                <div className="bg-[#005c4b]/50 border border-emerald-500/20 p-2.5 rounded-xl text-[11px] font-sans text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {getMensajeConfirmacionTurno(trabajoWhatsAppModal)}
                </div>
              </div>

              {/* Opción 2: Recordatorio Día Previo */}
              <div className="p-4 rounded-2xl bg-[#1e1a12] border border-amber-500/30 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-300 text-sm flex items-center gap-1.5">
                    <FaClock className="size-3.5" />
                    <span>2. Recordatorio 24 hs (Día previo al turno)</span>
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        handleMarcarRecordatorioEnviado([trabajoWhatsAppModal.id]);
                        setTrabajoWhatsAppModal(null);
                      }}
                      className="px-2.5 py-1.5 bg-[#172235] hover:bg-[#1e2d45] text-slate-200 border border-sky-500/30 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                      title="Marcar como avisado sin abrir WhatsApp"
                    >
                      <FaCheck className="size-3 text-emerald-400" />
                      <span>Ya le avisé</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => copiarTextoMensaje(getMensajeRecordatorioTurno(trabajoWhatsAppModal))}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[11px] font-medium flex items-center gap-1 cursor-pointer"
                    >
                      <FaCopy className="size-3" />
                      <span>Copiar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        enviarWhatsAppDirecto(trabajoWhatsAppModal, getMensajeRecordatorioTurno(trabajoWhatsAppModal));
                        handleMarcarRecordatorioEnviado([trabajoWhatsAppModal.id]);
                        setTrabajoWhatsAppModal(null);
                      }}
                      className="px-3.5 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold rounded-lg text-xs flex items-center gap-1.5 cursor-pointer shadow-md"
                    >
                      <FaWhatsapp className="size-3.5" />
                      <span>Enviar por WhatsApp</span>
                    </button>
                  </div>
                </div>
                <div className="bg-[#005c4b]/50 border border-emerald-500/20 p-2.5 rounded-xl text-[11px] font-sans text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {getMensajeRecordatorioTurno(trabajoWhatsAppModal)}
                </div>
              </div>

              {/* Opción 3: Auto Listo para Retirar */}
              <div className="p-4 rounded-2xl bg-[#0e221d] border border-emerald-500/30 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-300 text-sm flex items-center gap-1.5">
                    <FaCar className="size-3.5" />
                    <span>3. Auto Listo para Retirar</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => copiarTextoMensaje(getMensajeAutoListo(trabajoWhatsAppModal))}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[11px] font-medium flex items-center gap-1 cursor-pointer"
                    >
                      <FaCopy className="size-3" />
                      <span>Copiar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        enviarWhatsAppDirecto(trabajoWhatsAppModal, getMensajeAutoListo(trabajoWhatsAppModal));
                        setTrabajoWhatsAppModal(null);
                      }}
                      className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-xs flex items-center gap-1.5 cursor-pointer shadow-md"
                    >
                      <FaWhatsapp className="size-3.5" />
                      <span>Enviar por WhatsApp</span>
                    </button>
                  </div>
                </div>
                <div className="bg-[#005c4b]/50 border border-emerald-500/20 p-2.5 rounded-xl text-[11px] font-sans text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {getMensajeAutoListo(trabajoWhatsAppModal)}
                </div>
              </div>

              {/* Opción 4: Detalle / Comprobante de Cobro */}
              <div className="p-4 rounded-2xl bg-[#121c2e] border border-slate-700 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-300 text-sm flex items-center gap-1.5">
                    <FaFileInvoiceDollar className="size-3.5" />
                    <span>4. Detalle Completo de Trabajos & Cobro</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => copiarTextoMensaje(getMensajeDetalleTrabajo(trabajoWhatsAppModal))}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[11px] font-medium flex items-center gap-1 cursor-pointer"
                    >
                      <FaCopy className="size-3" />
                      <span>Copiar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        enviarWhatsAppDirecto(trabajoWhatsAppModal, getMensajeDetalleTrabajo(trabajoWhatsAppModal));
                        setTrabajoWhatsAppModal(null);
                      }}
                      className="px-3.5 py-1.5 bg-slate-700 hover:bg-slate-600 text-white font-bold rounded-lg text-xs flex items-center gap-1.5 cursor-pointer shadow-md"
                    >
                      <FaWhatsapp className="size-3.5" />
                      <span>Enviar por WhatsApp</span>
                    </button>
                  </div>
                </div>
                <div className="bg-[#005c4b]/50 border border-emerald-500/20 p-2.5 rounded-xl text-[11px] font-sans text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {getMensajeDetalleTrabajo(trabajoWhatsAppModal)}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
