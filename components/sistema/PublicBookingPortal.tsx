"use client";

import { useEffect, useMemo, useState } from "react";
import {
  FiArrowLeft,
  FiArrowRight,
  FiCalendar,
  FiCheck,
  FiClock,
  FiCopy,
  FiCreditCard,
  FiLock,
  FiMapPin,
  FiPlus,
  FiShield,
} from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import {
  AutopilotAddon,
  AutopilotBookingConfig,
  AutopilotPackage,
  AutopilotVehicleSize,
  calculateDepositAmount,
  calculatePackagePriceForSize,
  fetchAutopilotConfig,
  formatDurationLabel,
  getDefaultAutopilotConfig,
  normalizeAutopilotCloudSlug,
  VehicleSizeId,
} from "@/lib/autopilot-booking";
import {
  fetchTallerCloudData,
  subscribeToTallerRealtime,
  Trabajo,
} from "@/lib/taller-sync";
import {
  cleanSuitePhone,
  formatSuiteMoney,
  SUITE_COUNTRIES,
  SuiteCountryCode,
} from "@/components/sistema/sistema-config";

export interface PublicBookingPortalProps {
  cloudSlug: string;
  overrideCountry?: SuiteCountryCode;
  embeddedPreview?: boolean;
  liveConfig?: AutopilotBookingConfig;
  liveTrabajos?: Trabajo[];
  onBookingCreated?: (nuevo: Trabajo) => void;
}

const DIAS_SEMANA_CORTOS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MESES_CORTOS = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Siluetas automotrices vectoriales minimalistas (sin emojis) */
function VehicleSilhouette({
  sizeId,
  active,
}: {
  sizeId: VehicleSizeId | string;
  active: boolean;
}) {
  const stroke = active ? "#09090b" : "#a1a1aa";
  if (sizeId === "chico") {
    return (
      <svg viewBox="0 0 64 24" className="w-12 h-5" fill="none">
        <path
          d="M8 16.5H54C55.7 16.5 57 15.2 57 13.5V12C57 10.6 55.9 9.5 54.5 9.2L46 7.8L38.5 3.8C37.4 3.2 36.2 3 35 3H21.5C19.8 3 18.2 3.7 17 4.9L11.5 10.2L8 11C6.9 11.3 6 12.3 6 13.5V14.5C6 15.6 6.9 16.5 8 16.5Z"
          stroke={stroke}
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="17" cy="17" r="3.5" fill={active ? "#ffffff" : "#18181b"} stroke={stroke} strokeWidth="1.75" />
        <circle cx="46" cy="17" r="3.5" fill={active ? "#ffffff" : "#18181b"} stroke={stroke} strokeWidth="1.75" />
      </svg>
    );
  }
  if (sizeId === "mediano") {
    return (
      <svg viewBox="0 0 64 24" className="w-12 h-5" fill="none">
        <path
          d="M5 16.5H58C59.4 16.5 60.5 15.4 60.5 14V12.2C60.5 10.9 59.5 9.8 58.2 9.5L47.5 7.8L39.5 3.6C38.4 3.1 37.2 2.8 36 2.8H21C19.5 2.8 18 3.3 16.8 4.2L10.5 9L5.8 10.2C4.7 10.5 4 11.5 4 12.6V15C4 15.8 4.4 16.5 5 16.5Z"
          stroke={stroke}
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="15.5" cy="17" r="3.5" fill={active ? "#ffffff" : "#18181b"} stroke={stroke} strokeWidth="1.75" />
        <circle cx="48.5" cy="17" r="3.5" fill={active ? "#ffffff" : "#18181b"} stroke={stroke} strokeWidth="1.75" />
      </svg>
    );
  }
  if (sizeId === "grande") {
    return (
      <svg viewBox="0 0 64 24" className="w-12 h-5" fill="none">
        <path
          d="M5 16.5H58.5C59.6 16.5 60.5 15.6 60.5 14.5V11.2C60.5 9.9 59.5 8.9 58.3 8.7L47.5 7.2L41.5 2.9C40.7 2.3 39.7 2 38.7 2H16.5C15.2 2 14 2.6 13.2 3.7L9 9.2L5.5 10C4.6 10.2 4 11 4 12V15.5C4 16.1 4.4 16.5 5 16.5Z"
          stroke={stroke}
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="16" cy="17" r="3.8" fill={active ? "#ffffff" : "#18181b"} stroke={stroke} strokeWidth="1.75" />
        <circle cx="48.5" cy="17" r="3.8" fill={active ? "#ffffff" : "#18181b"} stroke={stroke} strokeWidth="1.75" />
      </svg>
    );
  }
  // XL / 3 Filas / Pick-up
  return (
    <svg viewBox="0 0 64 24" className="w-12 h-5" fill="none">
      <path
        d="M3.5 16.5H60C61.1 16.5 62 15.6 62 14.5V10.8C62 9.6 61.1 8.6 59.9 8.4L49.5 7L44.2 2.6C43.5 2 42.5 1.7 41.5 1.7H12C10.5 1.7 9.2 2.6 8.7 4L6.2 9.8L3.5 10.4C2.6 10.6 2 11.4 2 12.3V15C2 15.8 2.7 16.5 3.5 16.5Z"
        stroke={stroke}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="15" cy="17" r="4" fill={active ? "#ffffff" : "#18181b"} stroke={stroke} strokeWidth="1.75" />
      <circle cx="49.5" cy="17" r="4" fill={active ? "#ffffff" : "#18181b"} stroke={stroke} strokeWidth="1.75" />
    </svg>
  );
}

export default function PublicBookingPortal({
  cloudSlug,
  overrideCountry,
  embeddedPreview = false,
  liveConfig,
  liveTrabajos,
  onBookingCreated,
}: PublicBookingPortalProps) {
  const normalizedSlug = useMemo(
    () => normalizeAutopilotCloudSlug(cloudSlug),
    [cloudSlug]
  );

  const [loading, setLoading] = useState(!liveConfig);
  const [config, setConfig] = useState<AutopilotBookingConfig>(
    () => liveConfig || getDefaultAutopilotConfig(overrideCountry || "MX")
  );
  const [trabajos, setTrabajos] = useState<Trabajo[]>(() => liveTrabajos || []);

  // UX simplificada a 3 pasos fluidos:
  // Paso 1: Vehículo & Servicio (tamaño + paquetes con precios en vivo + extras)
  // Paso 2: Fecha y Hora disponible en tiempo real
  // Paso 3: Tus datos & Confirmación / Anticipo
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedSizeId, setSelectedSizeId] = useState<string>("mediano");
  const [selectedPkgId, setSelectedPkgId] = useState<string>("");
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedTime, setSelectedTime] = useState<string>("");

  // Datos del cliente concentrados en el último paso (sin frenar en el paso 1)
  const [vehiculoModelo, setVehiculoModelo] = useState<string>("");
  const [clienteNombre, setClienteNombre] = useState("");
  const [clienteTelefono, setClienteTelefono] = useState("");
  const [clienteNotas, setClienteNotas] = useState("");
  const [metodoPago, setMetodoPago] = useState<"tarjeta" | "transferencia">("tarjeta");

  const [cardNumber, setCardNumber] = useState("4242 •••• •••• 4242");
  const [cardExpiry, setCardExpiry] = useState("08/29");
  const [cardCvc, setCardCvc] = useState("842");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedTrabajo, setConfirmedTrabajo] = useState<Trabajo | null>(null);
  const [copiedBank, setCopiedBank] = useState(false);

  useEffect(() => {
    if (liveConfig) {
      setConfig(liveConfig);
      setLoading(false);
    }
  }, [liveConfig]);

  useEffect(() => {
    if (liveTrabajos) {
      setTrabajos(liveTrabajos);
    }
  }, [liveTrabajos]);

  useEffect(() => {
    if (liveConfig) return;
    let mounted = true;

    async function loadPublic() {
      setLoading(true);
      try {
        const [cfg, tallerData] = await Promise.all([
          fetchAutopilotConfig(normalizedSlug, overrideCountry || "MX"),
          fetchTallerCloudData(normalizedSlug),
        ]);
        if (!mounted) return;
        setConfig(cfg);
        setTrabajos(tallerData?.trabajos || []);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadPublic();

    const unsub = subscribeToTallerRealtime(normalizedSlug, (fresh) => {
      if (!mounted) return;
      setTrabajos(fresh.trabajos || []);
    });

    return () => {
      mounted = false;
      if (unsub) unsub();
    };
  }, [normalizedSlug, overrideCountry, liveConfig]);

  const country: SuiteCountryCode = overrideCountry || config.country || "MX";
  const countryMeta = SUITE_COUNTRIES[country];

  const activePackages = useMemo(
    () => (config.paquetes || []).filter((p) => p.activo),
    [config.paquetes]
  );
  const activeAddons = useMemo(
    () => (config.extras || []).filter((a) => a.activo),
    [config.extras]
  );

  useEffect(() => {
    if (activePackages.length > 0 && !activePackages.some((p) => p.id === selectedPkgId)) {
      const def = activePackages.find((p) => p.destacado) || activePackages[0];
      setSelectedPkgId(def.id);
    }
  }, [activePackages, selectedPkgId]);

  useEffect(() => {
    if (!config.permitirTarjetaOnline && config.permitirTransferencia) {
      setMetodoPago("transferencia");
    } else if (config.permitirTarjetaOnline) {
      setMetodoPago("tarjeta");
    }
  }, [config.permitirTarjetaOnline, config.permitirTransferencia]);

  const selectedSize: AutopilotVehicleSize = useMemo(
    () =>
      config.tamanios.find((t) => t.id === selectedSizeId) ||
      config.tamanios[1] ||
      config.tamanios[0],
    [config.tamanios, selectedSizeId]
  );

  const selectedPkg: AutopilotPackage | undefined = useMemo(
    () => activePackages.find((p) => p.id === selectedPkgId) || activePackages[0],
    [activePackages, selectedPkgId]
  );

  const selectedAddons: AutopilotAddon[] = useMemo(
    () => activeAddons.filter((a) => selectedAddonIds.includes(a.id)),
    [activeAddons, selectedAddonIds]
  );

  const pkgPrice = useMemo(() => {
    if (!selectedPkg || !selectedSize) return 0;
    return calculatePackagePriceForSize(
      selectedPkg.precioBase,
      selectedSize.recargoPct,
      country
    );
  }, [selectedPkg, selectedSize, country]);

  const addonsTotal = useMemo(
    () => selectedAddons.reduce((acc, item) => acc + (item.precio || 0), 0),
    [selectedAddons]
  );

  const totalPrice = pkgPrice + addonsTotal;

  const totalDurationMin = useMemo(() => {
    const base = selectedPkg?.duracionMin || 120;
    const extra = selectedAddons.reduce((acc, a) => acc + (a.duracionExtraMin || 0), 0);
    return base + extra;
  }, [selectedPkg, selectedAddons]);

  const depositAmount = useMemo(() => {
    if (config.bookingMode === "manual_approval") return 0;
    return calculateDepositAmount(
      totalPrice,
      config.depositType,
      config.depositValue,
      country
    );
  }, [totalPrice, config.bookingMode, config.depositType, config.depositValue, country]);

  const remainingBalance = Math.max(0, totalPrice - depositAmount);

  const upcomingDays = useMemo(() => {
    const list: {
      iso: string;
      diaSemana: string;
      numero: number;
      mes: string;
      esManiana: boolean;
      slots: { hora: string; disponible: boolean; restantes: number }[];
      libresTotal: number;
    }[] = [];

    const now = new Date();
    const capacidad = Math.max(1, config.capacidadSimultanea || 1);
    const diasActivos =
      Array.isArray(config.diasLaborales) && config.diasLaborales.length > 0
        ? config.diasLaborales
        : [1, 2, 3, 4, 5, 6];
    const horarios =
      Array.isArray(config.horariosDisponibles) && config.horariosDisponibles.length > 0
        ? config.horariosDisponibles
        : ["09:00", "11:30", "14:30", "17:00"];

    for (let offset = 1; offset <= 18 && list.length < 10; offset++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
      if (!diasActivos.includes(d.getDay())) continue;

      const iso = toIsoDate(d);
      const slots = horarios.map((hora) => {
        const ocupados = trabajos.filter(
          (t) =>
            t.fecha === iso &&
            t.horaTurno === hora &&
            t.estadoTrabajo !== "entregado"
        ).length;
        const restantes = Math.max(0, capacidad - ocupados);
        return {
          hora,
          disponible: restantes > 0,
          restantes,
        };
      });

      const libresTotal = slots.filter((s) => s.disponible).length;
      list.push({
        iso,
        diaSemana: DIAS_SEMANA_CORTOS[d.getDay()],
        numero: d.getDate(),
        mes: MESES_CORTOS[d.getMonth()],
        esManiana: offset === 1,
        slots,
        libresTotal,
      });
    }

    return list;
  }, [config.capacidadSimultanea, config.diasLaborales, config.horariosDisponibles, trabajos]);

  useEffect(() => {
    if (upcomingDays.length === 0) return;
    const currentDayObj = upcomingDays.find((d) => d.iso === selectedDate);
    if (!currentDayObj || currentDayObj.libresTotal === 0) {
      const firstOpen = upcomingDays.find((d) => d.libresTotal > 0) || upcomingDays[0];
      setSelectedDate(firstOpen.iso);
      const firstSlot = firstOpen.slots.find((s) => s.disponible);
      setSelectedTime(firstSlot ? firstSlot.hora : "");
    } else if (
      selectedTime &&
      !currentDayObj.slots.some((s) => s.hora === selectedTime && s.disponible)
    ) {
      const firstSlot = currentDayObj.slots.find((s) => s.disponible);
      setSelectedTime(firstSlot ? firstSlot.hora : "");
    }
  }, [upcomingDays, selectedDate, selectedTime]);

  const activeDayObj = useMemo(
    () => upcomingDays.find((d) => d.iso === selectedDate) || upcomingDays[0],
    [upcomingDays, selectedDate]
  );

  const toggleAddon = (id: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCopyTransferData = () => {
    if (!config.datosTransferencia) return;
    navigator.clipboard?.writeText(config.datosTransferencia).catch(() => {});
    setCopiedBank(true);
    setTimeout(() => setCopiedBank(false), 2400);
  };

  const handleConfirmBooking = async () => {
    setErrorMsg(null);
    if (!selectedPkg) {
      setErrorMsg("Seleccioná un tratamiento para continuar.");
      setStep(1);
      return;
    }
    if (!selectedDate || !selectedTime) {
      setErrorMsg("Seleccioná un día y horario disponible.");
      setStep(2);
      return;
    }
    if (!vehiculoModelo.trim()) {
      setErrorMsg(
        `Indicá la marca y modelo de tu ${countryMeta.terminoVehiculo.toLowerCase()} (ej. Mazda 3, Hilux).`
      );
      return;
    }
    if (!clienteNombre.trim() || clienteTelefono.replace(/\D/g, "").length < 8) {
      setErrorMsg("Completá tu nombre y WhatsApp para recibir la confirmación.");
      return;
    }

    setSubmitting(true);
    try {
      const serviciosNombres = [
        selectedPkg.nombre,
        ...selectedAddons.map((a) => `+ ${a.nombre}`),
      ];
      const serviciosDetalle = [
        { nombre: selectedPkg.nombre, precio: pkgPrice },
        ...selectedAddons.map((a) => ({ nombre: a.nombre, precio: a.precio })),
      ];

      const res = await fetch("/api/autopilot/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tallerSlug: normalizedSlug,
          country,
          fecha: selectedDate,
          horaTurno: selectedTime,
          cliente: clienteNombre.trim(),
          telefono: clienteTelefono.trim(),
          vehiculo: vehiculoModelo.trim(),
          sizeLabel: selectedSize?.label || "",
          servicios: serviciosNombres,
          serviciosDetalle,
          monto: totalPrice,
          senia: depositAmount,
          metodoPago,
          bookingMode: config.bookingMode,
          notas: clienteNotas.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setErrorMsg(data?.error || "No pudimos confirmar tu reserva. Intentá nuevamente.");
        setSubmitting(false);
        return;
      }

      setConfirmedTrabajo(data.trabajo as Trabajo);
      if (onBookingCreated && data.trabajo) {
        onBookingCreated(data.trabajo as Trabajo);
      }
    } catch {
      setErrorMsg("Error de conexión al procesar la reserva.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-28 text-center text-zinc-500 text-xs tracking-wide flex flex-col items-center gap-3">
        <span className="w-5 h-5 border border-zinc-300 border-t-transparent rounded-full animate-spin" />
        <span>Cargando disponibilidad de {config.nombreTaller}...</span>
      </div>
    );
  }

  // ============================================================================
  // PANTALLA DE CONFIRMACIÓN DARK LUXURY
  // ============================================================================
  if (confirmedTrabajo) {
    const [y, m, d] = confirmedTrabajo.fecha.split("-");
    const fechaLegible = `${d}/${m}/${y}`;
    const isTransferPending =
      config.bookingMode === "instant_deposit" &&
      depositAmount > 0 &&
      metodoPago === "transferencia";

    const wspTallerClean = cleanSuitePhone(
      config.whatsappTaller || countryMeta.telefonoDemo,
      country
    );
    const wspText = encodeURIComponent(
      `Hola ${config.nombreTaller}, acabo de agendar online:\n\n` +
        `• Vehículo: *${confirmedTrabajo.vehiculo}*\n` +
        `• Servicio: ${confirmedTrabajo.servicios.join(", ")}\n` +
        `• Fecha: *${fechaLegible} — ${confirmedTrabajo.horaTurno} hs*\n` +
        (depositAmount > 0
          ? `• ${countryMeta.terminoSenia}: ${formatSuiteMoney(depositAmount, country)} (${
              metodoPago === "tarjeta" ? "Abonado con tarjeta" : "Envío comprobante"
            })\n`
          : "") +
        `• Cliente: ${confirmedTrabajo.cliente}`
    );

    return (
      <div className="max-w-md mx-auto px-4 py-10 sm:py-16">
        <div className="bg-[#111113] border border-white/[0.08] rounded-3xl p-7 sm:p-8 shadow-2xl space-y-6">
          <div className="flex items-center justify-between">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
              <FiCheck className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-medium tracking-wide uppercase px-3 py-1 rounded-full bg-white/[0.04] text-zinc-300 border border-white/[0.08]">
              {config.bookingMode === "manual_approval"
                ? "Solicitud enviada"
                : isTransferPending
                ? "Horario pre-reservado"
                : "Reserva confirmada"}
            </span>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-white">
              Te esperamos, {confirmedTrabajo.cliente?.split(" ")[0]}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              {config.bookingMode === "manual_approval"
                ? `${config.nombreTaller} recibió tu solicitud y te confirmará en breve.`
                : isTransferPending
                ? `Bloqueamos tu horario temporalmente. Enviá el comprobante por WhatsApp para dejarlo firme.`
                : `Tu horario ya quedó bloqueado automáticamente en la agenda de ${config.nombreTaller}.`}
            </p>
          </div>

          <div className="bg-[#09090b] border border-white/[0.06] rounded-2xl p-4 space-y-3 text-xs sm:text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-zinc-500">Fecha y hora</span>
              <span className="font-medium text-white font-mono">
                {fechaLegible} · {confirmedTrabajo.horaTurno}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-zinc-500">{countryMeta.terminoVehiculo}</span>
              <span className="font-medium text-zinc-200 text-right">
                {confirmedTrabajo.vehiculo}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-zinc-500 shrink-0">Tratamiento</span>
              <span className="font-medium text-zinc-200 text-right">
                {confirmedTrabajo.servicios.join(", ")}
              </span>
            </div>

            <div className="border-t border-white/[0.06] pt-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Total del servicio</span>
                <span className="font-semibold text-white font-mono">
                  {formatSuiteMoney(totalPrice, country)}
                </span>
              </div>
              {depositAmount > 0 && (
                <>
                  <div className="flex items-center justify-between text-emerald-400">
                    <span>
                      {metodoPago === "tarjeta"
                        ? `${countryMeta.terminoSenia} ${
                            countryMeta.esSeniaFemenino ? "pagada" : "pagado"
                          }`
                        : `${countryMeta.terminoSenia} a transferir`}
                    </span>
                    <span className="font-medium font-mono">
                      -{formatSuiteMoney(depositAmount, country)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-zinc-400 text-xs pt-0.5">
                    <span>Saldo al retirar</span>
                    <span className="font-mono">
                      {formatSuiteMoney(remainingBalance, country)}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            <a
              href={`https://wa.me/${wspTallerClean}?text=${wspText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 px-4 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <FaWhatsapp className="text-base text-emerald-600" />
              <span>
                {isTransferPending
                  ? "Enviar comprobante por WhatsApp"
                  : "Recibir resumen en WhatsApp"}
              </span>
            </a>

            <button
              type="button"
              onClick={() => {
                setConfirmedTrabajo(null);
                setStep(1);
                setSelectedAddonIds([]);
                setClienteNotas("");
              }}
              className="w-full py-2 text-xs font-medium text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
            >
              Realizar otra reserva
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // PORTAL DARK LUXURY EN 3 PASOS FLUIDOS
  // ============================================================================
  return (
    <div
      className={`max-w-2xl mx-auto px-4 sm:px-6 ${
        embeddedPreview ? "py-4 pb-12" : "py-7 sm:py-12 pb-16"
      }`}
    >
      {/* Header Minimalista del Estudio */}
      <div className="mb-6 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {config.nombreTaller === "Apex Detail Studio" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src="/logo/apex-detail-logo.svg"
                alt={config.nombreTaller}
                className="h-9 sm:h-10 w-auto object-contain shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-white/[0.06] border border-white/[0.1] text-white font-semibold text-sm flex items-center justify-center shrink-0 tracking-wider">
                {config.nombreTaller
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((w) => w[0]?.toUpperCase() || "")
                  .join("")}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-semibold text-base sm:text-lg tracking-tight text-white truncate">
                  {config.nombreTaller}
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-white/[0.04] text-zinc-300 border border-white/[0.08] shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  Online
                </span>
              </div>
              <p className="text-xs text-zinc-500 flex items-center gap-1.5 truncate mt-0.5">
                <FiMapPin className="w-3 h-3 text-zinc-400 shrink-0" />
                <span className="truncate">
                  {config.direccionTaller || config.ciudadTaller}
                </span>
              </p>
            </div>
          </div>

          <span className="text-[11px] font-mono text-zinc-500 uppercase tracking-wider shrink-0 hidden sm:inline">
            {countryMeta.monedaCodigo}
          </span>
        </div>

        {/* Stepper Hairline Minimalista (3 Pasos) */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { n: 1, label: "Servicio" },
            { n: 2, label: "Fecha y hora" },
            {
              n: 3,
              label:
                config.bookingMode === "instant_deposit"
                  ? "Confirmar"
                  : "Solicitar",
            },
          ].map((s) => {
            const active = step === s.n;
            const done = step > s.n;
            return (
              <button
                key={s.n}
                type="button"
                onClick={() => {
                  if (s.n < step) setStep(s.n as 1 | 2 | 3);
                }}
                className={`group text-left pt-2.5 border-t-2 transition-all ${
                  active
                    ? "border-white text-white cursor-default"
                    : done
                    ? "border-zinc-500 text-zinc-300 hover:text-white cursor-pointer"
                    : "border-zinc-800 text-zinc-600 cursor-default"
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-medium">
                  <span
                    className={`w-4 h-4 rounded-full text-[10px] flex items-center justify-center ${
                      active
                        ? "bg-white text-zinc-950 font-semibold"
                        : done
                        ? "bg-zinc-800 text-zinc-200"
                        : "bg-zinc-900 text-zinc-600"
                    }`}
                  >
                    {done ? <FiCheck className="w-2.5 h-2.5" /> : s.n}
                  </span>
                  <span className="truncate">{s.label}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {errorMsg && (
        <div className="mb-5 bg-red-500/10 border border-red-500/25 text-red-200 px-4 py-3 rounded-xl text-xs font-medium">
          {errorMsg}
        </div>
      )}

      {/* ========================================================================
          PASO 1: TAMAÑO CON SILUETAS + PAQUETES EN VIVO + EXTRAS (TODO EN 1 PANTALLA)
         ======================================================================== */}
      {step === 1 && (
        <div className="space-y-6">
          {/* 1A. Selector de Tamaño con Siluetas Automotrices */}
          <section className="bg-[#111113] border border-white/[0.07] rounded-2xl p-4 sm:p-5 space-y-3.5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold text-white tracking-tight">
                1. Tamaño de tu {countryMeta.terminoVehiculo.toLowerCase()}
              </h2>
              <span className="text-[11px] text-zinc-500">
                Ajusta el precio exacto
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {config.tamanios.map((tam) => {
                const active = selectedSize?.id === tam.id;
                return (
                  <button
                    key={tam.id}
                    type="button"
                    onClick={() => setSelectedSizeId(tam.id)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                      active
                        ? "bg-white text-zinc-950 border-white shadow-sm"
                        : "bg-[#09090b] text-zinc-200 border-white/[0.07] hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <VehicleSilhouette sizeId={tam.id} active={active} />
                    </div>
                    <div>
                      <span
                        className={`text-xs font-semibold block leading-snug ${
                          active ? "text-zinc-950" : "text-white"
                        }`}
                      >
                        {tam.label.split("/")[0].trim()}
                      </span>
                      <span
                        className={`text-[10px] block truncate mt-0.5 ${
                          active ? "text-zinc-600" : "text-zinc-500"
                        }`}
                      >
                        {tam.ejemplos.split(",").slice(0, 2).join(",")}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 1B. Selección de Tratamiento Principal */}
          <section className="space-y-2.5">
            <div className="flex items-baseline justify-between px-1">
              <h2 className="text-sm font-semibold text-white tracking-tight">
                2. Elegí el tratamiento
              </h2>
              <span className="text-[11px] text-zinc-500">
                Tarifa para {selectedSize?.label.split("/")[0].trim()}
              </span>
            </div>

            <div className="space-y-2">
              {activePackages.map((pkg) => {
                const active = selectedPkg?.id === pkg.id;
                const finalPkgPrice = calculatePackagePriceForSize(
                  pkg.precioBase,
                  selectedSize?.recargoPct || 0,
                  country
                );
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => setSelectedPkgId(pkg.id)}
                    className={`w-full p-4 sm:p-5 rounded-2xl border text-left transition-all cursor-pointer ${
                      active
                        ? "bg-[#16161a] border-white/60 shadow-lg"
                        : "bg-[#111113] border-white/[0.07] hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-sm sm:text-[15px] text-white tracking-tight">
                            {pkg.nombre}
                          </span>
                          {pkg.badge && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-white/[0.07] text-zinc-200 border border-white/[0.1]">
                              {pkg.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-400 leading-relaxed">
                          {pkg.descripcion}
                        </p>
                        <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 pt-0.5">
                          <FiClock className="w-3 h-3" />
                          <span>{formatDurationLabel(pkg.duracionMin)}</span>
                        </div>
                      </div>

                      <div className="text-right shrink-0 flex flex-col items-end justify-between gap-3">
                        <span className="font-semibold text-base sm:text-lg text-white font-mono tracking-tight">
                          {formatSuiteMoney(finalPkgPrice, country)}
                        </span>
                        <span
                          className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${
                            active
                              ? "bg-white border-white text-zinc-950"
                              : "border-zinc-700 text-transparent"
                          }`}
                        >
                          <FiCheck className="w-3 h-3 stroke-[2.5]" />
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 1C. Adicionales Opcionales Minimalistas */}
          {activeAddons.length > 0 && (
            <section className="space-y-2.5">
              <div className="flex items-baseline justify-between px-1">
                <h3 className="text-sm font-semibold text-white tracking-tight">
                  Adicionales opcionales
                </h3>
                {selectedAddonIds.length > 0 && (
                  <span className="text-[11px] text-zinc-400">
                    {selectedAddonIds.length === 1
                      ? "1 agregado"
                      : `${selectedAddonIds.length} agregados`}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeAddons.map((add) => {
                  const checked = selectedAddonIds.includes(add.id);
                  return (
                    <button
                      key={add.id}
                      type="button"
                      onClick={() => toggleAddon(add.id)}
                      className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        checked
                          ? "bg-[#16161a] border-white/50"
                          : "bg-[#111113] border-white/[0.07] hover:border-white/20"
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="font-medium text-xs sm:text-sm text-white block truncate">
                          {add.nombre}
                        </span>
                        <span className="text-[11px] text-zinc-500 font-mono">
                          +{formatSuiteMoney(add.precio, country)} · +{add.duracionExtraMin}m
                        </span>
                      </div>
                      <span
                        className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                          checked
                            ? "bg-white border-white text-zinc-950"
                            : "bg-[#09090b] border-white/10 text-zinc-400"
                        }`}
                      >
                        {checked ? <FiCheck className="w-3.5 h-3.5" /> : <FiPlus className="w-3.5 h-3.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Barra Inferior Limpia */}
          <div className="bg-[#111113] border border-white/[0.09] rounded-2xl p-4 flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <span>Total estimado</span>
                <span>·</span>
                <span>{formatDurationLabel(totalDurationMin)}</span>
              </div>
              <div className="text-xl font-semibold text-white font-mono tracking-tight mt-0.5">
                {formatSuiteMoney(totalPrice, country)}
              </div>
              {depositAmount > 0 && (
                <span className="text-[11px] text-zinc-400 block mt-0.5">
                  Reserva hoy con{" "}
                  <strong className="text-white font-mono">
                    {formatSuiteMoney(depositAmount, country)}
                  </strong>
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setStep(2);
              }}
              className="py-3.5 px-6 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 font-semibold text-xs sm:text-sm flex items-center gap-2 cursor-pointer transition-colors shrink-0"
            >
              <span>Ver horarios</span>
              <FiArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================
          PASO 2: CALENDARIO Y HORARIOS REALES EN VIVO
         ======================================================================== */}
      {step === 2 && (
        <div className="bg-[#111113] border border-white/[0.08] rounded-2xl p-5 sm:p-6 space-y-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-white tracking-tight">
                Seleccioná fecha y horario
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Solo se muestran los turnos libres reales en nuestra agenda.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="text-xs font-medium text-zinc-400 hover:text-white flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <FiArrowLeft className="w-3.5 h-3.5" />
              <span>Servicio</span>
            </button>
          </div>

          {/* Selector de Días */}
          <div className="space-y-2.5">
            <span className="text-xs font-medium text-zinc-400 flex items-center gap-1.5">
              <FiCalendar className="w-3.5 h-3.5" /> Próximos días disponibles
            </span>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {upcomingDays.slice(0, 6).map((d) => {
                const active = selectedDate === d.iso;
                const agotado = d.libresTotal === 0;
                return (
                  <button
                    key={d.iso}
                    type="button"
                    disabled={agotado}
                    onClick={() => {
                      setSelectedDate(d.iso);
                      const firstOpen = d.slots.find((s) => s.disponible);
                      setSelectedTime(firstOpen ? firstOpen.hora : "");
                    }}
                    className={`py-3 px-2 rounded-xl border text-center transition-all ${
                      agotado
                        ? "bg-[#09090b]/40 border-white/[0.03] text-zinc-700 cursor-not-allowed"
                        : active
                        ? "bg-white text-zinc-950 border-white cursor-pointer"
                        : "bg-[#09090b] border-white/[0.07] text-zinc-300 hover:border-white/25 cursor-pointer"
                    }`}
                  >
                    <span
                      className={`text-[10px] uppercase tracking-wider font-medium block ${
                        active ? "text-zinc-600" : "text-zinc-500"
                      }`}
                    >
                      {d.esManiana ? "Mañana" : d.diaSemana}
                    </span>
                    <span className="text-lg font-semibold block leading-tight my-1 font-mono">
                      {d.numero}
                    </span>
                    <span
                      className={`text-[10px] block ${
                        active ? "text-zinc-700 font-medium" : "text-zinc-500"
                      }`}
                    >
                      {agotado ? "Sin cupo" : d.mes}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Horarios del Día */}
          {activeDayObj && (
            <div className="space-y-2.5">
              <span className="text-xs font-medium text-zinc-400 block">
                Horarios de recepción — {activeDayObj.diaSemana} {activeDayObj.numero}{" "}
                {activeDayObj.mes}
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {activeDayObj.slots.map((slot) => {
                  const active = selectedTime === slot.hora && slot.disponible;
                  return (
                    <button
                      key={slot.hora}
                      type="button"
                      disabled={!slot.disponible}
                      onClick={() => setSelectedTime(slot.hora)}
                      className={`py-3 px-3 rounded-xl border text-center transition-all ${
                        !slot.disponible
                          ? "bg-[#09090b]/40 border-white/[0.03] text-zinc-700 line-through cursor-not-allowed"
                          : active
                          ? "bg-white text-zinc-950 border-white font-semibold cursor-pointer"
                          : "bg-[#09090b] border-white/[0.08] text-zinc-200 hover:border-white/25 cursor-pointer"
                      }`}
                    >
                      <span className="text-sm font-mono block">{slot.hora}</span>
                      <span
                        className={`text-[10px] block mt-0.5 ${
                          !slot.disponible
                            ? "text-zinc-700 no-underline"
                            : active
                            ? "text-zinc-600"
                            : "text-zinc-500"
                        }`}
                      >
                        {!slot.disponible ? "Ocupado" : "Disponible"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={!selectedDate || !selectedTime}
            onClick={() => {
              setErrorMsg(null);
              setStep(3);
            }}
            className="w-full py-3.5 px-5 rounded-xl bg-white hover:bg-zinc-200 disabled:opacity-30 text-zinc-950 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <span>Continuar ({selectedTime} hs)</span>
            <FiArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ========================================================================
          PASO 3: DATOS DEL VEHÍCULO/CLIENTE + CHECKOUT DARK LUXURY
         ======================================================================== */}
      {step === 3 && (
        <div className="space-y-4">
          {/* Tarjeta Resumen Minimalista */}
          <div className="bg-[#111113] border border-white/[0.08] rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4 flex-wrap">
            <div className="space-y-0.5 min-w-0">
              <span className="text-xs font-medium text-white block truncate">
                {selectedPkg?.nombre}
                {selectedAddons.length > 0
                  ? ` + ${selectedAddons.length} ${
                      selectedAddons.length === 1 ? "extra" : "extras"
                    }`
                  : ""}
              </span>
              <span className="text-xs text-zinc-500 block font-mono">
                {selectedSize?.label.split("/")[0].trim()} ·{" "}
                {selectedDate.split("-").reverse().join("/")} · {selectedTime} hs
              </span>
            </div>
            <div className="flex items-center gap-4">
              <span className="font-semibold text-base text-white font-mono">
                {formatSuiteMoney(totalPrice, country)}
              </span>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="text-xs text-zinc-400 hover:text-white underline cursor-pointer"
              >
                Cambiar
              </button>
            </div>
          </div>

          {/* Formulario + Pago */}
          <div className="bg-[#111113] border border-white/[0.08] rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white tracking-tight">
                Tus datos y confirmación
              </h2>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="text-xs font-medium text-zinc-400 hover:text-white flex items-center gap-1 cursor-pointer"
              >
                <FiArrowLeft className="w-3.5 h-3.5" /> Volver
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-zinc-400 block mb-1.5">
                  Marca y modelo de tu {countryMeta.terminoVehiculo.toLowerCase()}
                </label>
                <input
                  type="text"
                  value={vehiculoModelo}
                  onChange={(e) => setVehiculoModelo(e.target.value)}
                  placeholder={
                    country === "MX"
                      ? "Ej: Mazda 3 Gris / Chevrolet Suburban"
                      : country === "CO"
                      ? "Ej: Mazda CX-30 / Toyota TXL"
                      : "Ej: VW Taos / Toyota Hilux"
                  }
                  className="w-full bg-[#09090b] border border-white/[0.1] focus:border-white/40 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 outline-none transition-colors"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-zinc-400 block mb-1.5">
                    Nombre y apellido
                  </label>
                  <input
                    type="text"
                    value={clienteNombre}
                    onChange={(e) => setClienteNombre(e.target.value)}
                    placeholder="Carlos Mendoza"
                    className="w-full bg-[#09090b] border border-white/[0.1] focus:border-white/40 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-400 block mb-1.5">
                    WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={clienteTelefono}
                    onChange={(e) => setClienteTelefono(e.target.value)}
                    placeholder={countryMeta.placeholderTelefono}
                    className="w-full bg-[#09090b] border border-white/[0.1] focus:border-white/40 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 outline-none transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-zinc-500 block mb-1.5">
                  Indicaciones opcionales
                </label>
                <input
                  type="text"
                  value={clienteNotas}
                  onChange={(e) => setClienteNotas(e.target.value)}
                  placeholder="Color, detalles puntuales a revisar..."
                  className="w-full bg-[#09090b] border border-white/[0.08] focus:border-white/35 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-zinc-600 outline-none transition-colors"
                />
              </div>
            </div>

            {/* Bloque Checkout Anticipo / Seña estilo Stripe Dark */}
            {config.bookingMode === "instant_deposit" && depositAmount > 0 && (
              <div className="border-t border-white/[0.07] pt-5 space-y-4">
                <div className="flex items-baseline justify-between gap-2">
                  <div>
                    <span className="text-xs font-medium text-white block">
                      {countryMeta.terminoSenia} para bloquear el turno
                    </span>
                    <span className="text-[11px] text-zinc-500">
                      Restante al retirar:{" "}
                      <span className="font-mono text-zinc-300">
                        {formatSuiteMoney(remainingBalance, country)}
                      </span>
                    </span>
                  </div>
                  <span className="text-xl font-semibold text-white font-mono">
                    {formatSuiteMoney(depositAmount, country)}
                  </span>
                </div>

                {config.permitirTarjetaOnline && config.permitirTransferencia && (
                  <div className="grid grid-cols-2 gap-1.5 bg-[#09090b] p-1 rounded-xl border border-white/[0.07]">
                    <button
                      type="button"
                      onClick={() => setMetodoPago("tarjeta")}
                      className={`py-2 px-3 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                        metodoPago === "tarjeta"
                          ? "bg-white text-zinc-950 font-semibold"
                          : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      <FiCreditCard className="w-3.5 h-3.5" />
                      <span>Tarjeta / Apple Pay</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMetodoPago("transferencia")}
                      className={`py-2 px-3 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                        metodoPago === "transferencia"
                          ? "bg-white text-zinc-950 font-semibold"
                          : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      <span>
                        {country === "MX"
                          ? "Transferencia SPEI"
                          : country === "CO"
                          ? "Nequi / Bancolombia"
                          : "Transferencia"}
                      </span>
                    </button>
                  </div>
                )}

                {metodoPago === "tarjeta" && config.permitirTarjetaOnline && (
                  <div className="bg-[#09090b] border border-white/[0.08] rounded-xl p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between text-[11px] text-zinc-500">
                      <span className="flex items-center gap-1.5 text-zinc-300 font-medium">
                        <FiLock className="w-3 h-3 text-emerald-400" />
                        <span>Pago encriptado</span>
                      </span>
                      <span className="font-mono">VISA · MC · AMEX</span>
                    </div>
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      placeholder="Número de tarjeta"
                      className="w-full bg-[#111113] border border-white/[0.08] rounded-lg px-3 py-2 text-xs sm:text-sm text-white font-mono outline-none"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        placeholder="MM/AA"
                        className="bg-[#111113] border border-white/[0.08] rounded-lg px-3 py-2 text-xs sm:text-sm text-white font-mono outline-none"
                      />
                      <input
                        type="text"
                        value={cardCvc}
                        onChange={(e) => setCardCvc(e.target.value)}
                        placeholder="CVC"
                        className="bg-[#111113] border border-white/[0.08] rounded-lg px-3 py-2 text-xs sm:text-sm text-white font-mono outline-none"
                      />
                    </div>
                  </div>
                )}

                {metodoPago === "transferencia" && config.permitirTransferencia && (
                  <div className="bg-[#09090b] border border-white/[0.08] rounded-xl p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-zinc-400">
                        Cuenta para transferir {formatSuiteMoney(depositAmount, country)}:
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyTransferData}
                        className="text-[11px] font-medium text-white bg-white/[0.07] hover:bg-white/[0.12] px-2.5 py-1 rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <FiCopy className="w-3 h-3" />
                        <span>{copiedBank ? "Copiado" : "Copiar"}</span>
                      </button>
                    </div>
                    <p className="text-xs text-zinc-200 font-mono break-words leading-relaxed">
                      {config.datosTransferencia}
                    </p>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              disabled={submitting}
              onClick={handleConfirmBooking}
              className="w-full py-3.5 px-5 rounded-xl bg-white hover:bg-zinc-200 disabled:opacity-40 text-zinc-950 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <FiShield className="w-4 h-4" />
              <span>
                {submitting
                  ? "Confirmando horario..."
                  : config.bookingMode === "manual_approval"
                  ? `Solicitar ${countryMeta.terminoTurno.toLowerCase()}`
                  : metodoPago === "tarjeta"
                  ? `Pagar ${formatSuiteMoney(depositAmount, country)} y confirmar`
                  : `Pre-reservar y enviar comprobante`}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
