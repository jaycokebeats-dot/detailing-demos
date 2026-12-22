"use client";

import { useEffect, useMemo, useState } from "react";
import {
  FaArrowLeft,
  FaArrowRight,
  FaCalendarAlt,
  FaCarSide,
  FaCheck,
  FaCheckCircle,
  FaClock,
  FaCopy,
  FaCreditCard,
  FaLock,
  FaMapMarkerAlt,
  FaShieldAlt,
  FaUniversity,
  FaWhatsapp,
} from "react-icons/fa";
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
  /** Slug de nube del taller (ej. "autopilot-visitante-xxx" o "autopilot-cuenta-francisco") */
  cloudSlug: string;
  /** País forzado opcional (si el dueño cambia bandera en modo preview) */
  overrideCountry?: SuiteCountryCode;
  /** Si se renderiza embebido como vista previa dentro del panel del dueño */
  embeddedPreview?: boolean;
  /** Configuración en vivo si viene del panel del dueño */
  liveConfig?: AutopilotBookingConfig;
  /** Trabajos en vivo si viene del panel del dueño */
  liveTrabajos?: Trabajo[];
  /** Callback cuando una reserva se completa exitosamente */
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

  // Wizard Steps: 1 = Vehículo, 2 = Paquete + Extras, 3 = Día y Hora, 4 = Datos & Pago
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedSizeId, setSelectedSizeId] = useState<string>("mediano");
  const [vehiculoModelo, setVehiculoModelo] = useState<string>("");
  const [selectedPkgId, setSelectedPkgId] = useState<string>("");
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedTime, setSelectedTime] = useState<string>("");

  // Step 4 Client Details & Payment
  const [clienteNombre, setClienteNombre] = useState("");
  const [clienteTelefono, setClienteTelefono] = useState("");
  const [clienteNotas, setClienteNotas] = useState("");
  const [metodoPago, setMetodoPago] = useState<"tarjeta" | "transferencia">("tarjeta");

  // Checkout Card Inputs (Demo interactiva o pasarela)
  const [cardNumber, setCardNumber] = useState("4242 •••• •••• 4242");
  const [cardExpiry, setCardExpiry] = useState("08/29");
  const [cardCvc, setCardCvc] = useState("842");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedTrabajo, setConfirmedTrabajo] = useState<Trabajo | null>(null);
  const [copiedClabe, setCopiedClabe] = useState(false);

  // Sincronizar si viene en modo live preview desde el panel del dueño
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

  // Cargar de Supabase cuando se abre desde `/reservar` público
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

  // Seleccionar paquete inicial destacado
  useEffect(() => {
    if (activePackages.length > 0 && !activePackages.some((p) => p.id === selectedPkgId)) {
      const def = activePackages.find((p) => p.destacado) || activePackages[0];
      setSelectedPkgId(def.id);
    }
  }, [activePackages, selectedPkgId]);

  // Ajustar método de pago por defecto según lo permitido por el taller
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

  // Próximos 14 días hábiles disponibles con cálculo real de huecos libres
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

    for (let offset = 1; offset <= 16 && list.length < 12; offset++) {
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

  // Seleccionar automáticamente el primer día con horarios libres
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
    setCopiedClabe(true);
    setTimeout(() => setCopiedClabe(false), 2500);
  };

  const handleConfirmBooking = async () => {
    setErrorMsg(null);
    if (!vehiculoModelo.trim()) {
      setErrorMsg(`Escribí la marca y modelo de tu ${countryMeta.terminoVehiculo.toLowerCase()} (ej: Mazda 3, Hilux).`);
      setStep(1);
      return;
    }
    if (!selectedPkg) {
      setErrorMsg("Elegí un paquete de servicio.");
      setStep(2);
      return;
    }
    if (!selectedDate || !selectedTime) {
      setErrorMsg("Elegí un día y horario disponible.");
      setStep(3);
      return;
    }
    if (!clienteNombre.trim() || clienteTelefono.replace(/\D/g, "").length < 8) {
      setErrorMsg("Completá tu nombre y número de WhatsApp para enviarte la confirmación.");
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
        setErrorMsg(data?.error || "No se pudo registrar la reserva. Probá nuevamente.");
        setSubmitting(false);
        return;
      }

      setConfirmedTrabajo(data.trabajo as Trabajo);
      if (onBookingCreated && data.trabajo) {
        onBookingCreated(data.trabajo as Trabajo);
      }
    } catch {
      setErrorMsg("Error de conexión al confirmar tu reserva.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center text-slate-400 text-sm flex flex-col items-center gap-3">
        <span className="w-7 h-7 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
        <span>Cargando agenda en vivo de {config.nombreTaller}...</span>
      </div>
    );
  }

  // ============================================================================
  // PANTALLA DE ÉXITO POST-RESERVA
  // ============================================================================
  if (confirmedTrabajo) {
    const [y, m, d] = confirmedTrabajo.fecha.split("-");
    const fechaLegible = `${d}/${m}/${y}`;
    const wspTallerClean = cleanSuitePhone(
      config.whatsappTaller || countryMeta.telefonoDemo,
      country
    );
    const wspText = encodeURIComponent(
      `Hola ${config.nombreTaller}! 👋 Acabo de agendar mi ${countryMeta.terminoTurno.toLowerCase()} online:\n\n` +
        `🚗 *${confirmedTrabajo.vehiculo}*\n` +
        `🧼 *Servicio:* ${confirmedTrabajo.servicios.join(", ")}\n` +
        `📅 *Fecha:* ${fechaLegible} a las ${confirmedTrabajo.horaTurno} hs\n` +
        (depositAmount > 0
          ? `💳 *${countryMeta.terminoSenia}:* ${formatSuiteMoney(depositAmount, country)} (${
              metodoPago === "tarjeta" ? "Pagado online" : "Transferencia"
            })\n`
          : "") +
        `👤 *Nombre:* ${confirmedTrabajo.cliente}`
    );

    return (
      <div className="max-w-lg mx-auto px-4 py-8 sm:py-12">
        <div className="bg-[#111827] border border-emerald-400/40 rounded-3xl p-6 sm:p-8 shadow-2xl text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-emerald-400/15 border border-emerald-400/40 text-emerald-400 flex items-center justify-center mx-auto text-3xl">
            <FaCheckCircle />
          </div>

          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-emerald-400/15 text-emerald-300 border border-emerald-400/30">
              {config.bookingMode === "manual_approval"
                ? "Solicitud enviada al taller"
                : `${countryMeta.terminoTurno} bloqueada automáticamente`}
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-white">
              ¡Listo, {confirmedTrabajo.cliente?.split(" ")[0]}!
            </h2>
            <p className="text-xs sm:text-sm text-slate-300">
              {config.bookingMode === "manual_approval"
                ? `${config.nombreTaller} recibió tu pedido en su celular y te confirmará en minutos.`
                : `Tu horario ya quedó reservado en la pizarra de ${config.nombreTaller}.`}
            </p>
          </div>

          <div className="bg-[#0b101b] border border-white/10 rounded-2xl p-4 text-left space-y-2.5 text-xs sm:text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">📅 Día y hora</span>
              <span className="font-extrabold text-white">
                {fechaLegible} · {confirmedTrabajo.horaTurno} hs
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">🚗 {countryMeta.terminoVehiculo}</span>
              <span className="font-bold text-slate-100 text-right">
                {confirmedTrabajo.vehiculo}
              </span>
            </div>
            <div className="flex items-start justify-between gap-2">
              <span className="text-slate-400 shrink-0">✨ Servicios</span>
              <span className="font-bold text-sky-300 text-right">
                {confirmedTrabajo.servicios.join(", ")}
              </span>
            </div>
            <div className="border-t border-white/10 pt-2.5 flex items-center justify-between">
              <span className="text-slate-400">Total del servicio</span>
              <span className="font-black text-white">
                {formatSuiteMoney(totalPrice, country)}
              </span>
            </div>
            {depositAmount > 0 && (
              <>
                <div className="flex items-center justify-between text-emerald-400">
                  <span>
                    {metodoPago === "tarjeta"
                      ? `✓ ${countryMeta.terminoSenia} abonado con tarjeta`
                      : `${countryMeta.terminoSenia} para reservar`}
                  </span>
                  <span className="font-extrabold">
                    -{formatSuiteMoney(depositAmount, country)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-300 text-xs">
                  <span>Restante al retirar el {countryMeta.terminoVehiculo.toLowerCase()}</span>
                  <span className="font-bold">
                    {formatSuiteMoney(remainingBalance, country)}
                  </span>
                </div>
              </>
            )}
          </div>

          <div className="space-y-2.5 pt-1">
            <a
              href={`https://wa.me/${wspTallerClean}?text=${wspText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-500/20"
            >
              <FaWhatsapp className="text-lg" />
              <span>Enviar comprobante por WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={() => {
                setConfirmedTrabajo(null);
                setStep(1);
                setSelectedAddonIds([]);
                setClienteNotas("");
              }}
              className="w-full py-2.5 text-xs font-bold text-slate-400 hover:text-white cursor-pointer"
            >
              Hacer otra reserva de prueba
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // WIZARD DE RESERVA EN 4 PASOS (ESTILO DETAILERMADE)
  // ============================================================================
  return (
    <div className={`max-w-2xl mx-auto px-3.5 sm:px-6 ${embeddedPreview ? "py-4" : "py-6 sm:py-10"}`}>
      {/* Cabecera del Estudio */}
      <div className="bg-gradient-to-br from-[#121a2b] to-[#0d1320] border border-white/10 rounded-3xl p-4 sm:p-5 mb-4 shadow-xl">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            {config.nombreTaller === "Apex Detail Studio" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src="/logo/apex-detail-logo.svg"
                alt={config.nombreTaller}
                className="h-10 sm:h-11 w-auto object-contain shrink-0"
              />
            ) : (
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 font-black text-base flex items-center justify-center shrink-0">
                {config.nombreTaller
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((w) => w[0]?.toUpperCase() || "")
                  .join("")}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-black text-base sm:text-lg text-white truncate">
                  {config.nombreTaller}
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 shrink-0">
                  Agenda 24/7
                </span>
              </div>
              <p className="text-xs text-slate-400 flex items-center gap-1.5 truncate mt-0.5">
                <FaMapMarkerAlt className="text-sky-400 shrink-0" />
                <span className="truncate">{config.direccionTaller || config.ciudadTaller}</span>
              </p>
            </div>
          </div>

          <div className="text-right hidden sm:block">
            <span className="text-[11px] text-slate-400 block">Cotización instantánea</span>
            <span className="text-xs font-extrabold text-sky-400">
              {countryMeta.bandera} Precios en {countryMeta.monedaCodigo}
            </span>
          </div>
        </div>

        {/* Barra de Progreso de 4 Pasos */}
        <div className="grid grid-cols-4 gap-1.5 sm:gap-2 mt-4 pt-3.5 border-t border-white/10">
          {[
            { n: 1, label: countryMeta.terminoVehiculo },
            { n: 2, label: "Servicio" },
            { n: 3, label: "Día y Hora" },
            { n: 4, label: config.bookingMode === "instant_deposit" ? `Pagar ${countryMeta.terminoSenia}` : "Confirmar" },
          ].map((s) => {
            const active = step === s.n;
            const done = step > s.n;
            return (
              <button
                key={s.n}
                type="button"
                onClick={() => {
                  if (s.n < step) setStep(s.n as 1 | 2 | 3 | 4);
                }}
                className={`py-2 px-2 rounded-xl text-[11px] sm:text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  active
                    ? "bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20"
                    : done
                    ? "bg-emerald-500/15 text-emerald-300 border border-emerald-400/30"
                    : "bg-[#090d16]/70 text-slate-500 border border-white/5"
                }`}
              >
                <span className="w-4 h-4 rounded-full text-[10px] font-black flex items-center justify-center bg-black/20">
                  {done ? <FaCheck className="text-[9px]" /> : s.n}
                </span>
                <span className="truncate">{s.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {errorMsg && (
        <div className="mb-4 bg-rose-500/15 border border-rose-400/40 text-rose-200 px-4 py-3 rounded-2xl text-xs sm:text-sm font-bold">
          ⚠️ {errorMsg}
        </div>
      )}

      {/* ========================================================================
          PASO 1: TAMAÑO DEL VEHÍCULO + MODELO (Detección 3ra fila estilo DetailerMade)
         ======================================================================== */}
      {step === 1 && (
        <div className="bg-[#111827] border border-white/10 rounded-3xl p-4 sm:p-6 space-y-5 shadow-xl">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-sky-400">
              Paso 1 de 4 · Tamaño y modelo
            </span>
            <h2 className="text-lg sm:text-xl font-black text-white mt-0.5">
              ¿Qué {countryMeta.terminoVehiculo.toLowerCase()} vamos a detallar?
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              El precio y el tiempo de trabajo se ajustan automáticamente según el tamaño.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {config.tamanios.map((tam) => {
              const active = selectedSize?.id === tam.id;
              return (
                <button
                  key={tam.id}
                  type="button"
                  onClick={() => setSelectedSizeId(tam.id)}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                    active
                      ? "bg-sky-500/15 border-sky-400 shadow-lg shadow-sky-500/10"
                      : "bg-[#0b101b] border-white/10 hover:border-white/25"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 w-full">
                    <div className="flex items-center gap-2">
                      <FaCarSide
                        className={`text-lg ${active ? "text-sky-400" : "text-slate-400"}`}
                      />
                      <span className="font-extrabold text-sm text-white">
                        {tam.label}
                      </span>
                    </div>
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                        tam.recargoPct === 0
                          ? "bg-slate-800 text-slate-300"
                          : "bg-sky-500/20 text-sky-300"
                      }`}
                    >
                      {tam.recargoPct === 0 ? "Base" : `+${tam.recargoPct}%`}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">
                    Ej: {tam.ejemplos}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-extrabold text-slate-200 block">
              Marca y modelo de tu {countryMeta.terminoVehiculo.toLowerCase()} *
            </label>
            <input
              type="text"
              value={vehiculoModelo}
              onChange={(e) => setVehiculoModelo(e.target.value)}
              placeholder={
                country === "MX"
                  ? "Ej: Mazda 3 Gris / Chevrolet Suburban 2024"
                  : country === "CO"
                  ? "Ej: Mazda CX-30 / Toyota TXL Blanca"
                  : "Ej: VW Taos Blanca / Toyota Hilux SRX"
              }
              className="w-full bg-[#090d16] border border-white/15 focus:border-sky-400 rounded-xl px-3.5 py-3 text-sm text-white placeholder:text-slate-500 outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              if (!vehiculoModelo.trim()) {
                setErrorMsg(
                  `Ingresá la marca y modelo de tu ${countryMeta.terminoVehiculo.toLowerCase()} para ver los precios exactos.`
                );
                return;
              }
              setErrorMsg(null);
              setStep(2);
            }}
            className="w-full py-3.5 px-5 rounded-2xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 cursor-pointer transition-all shadow-lg shadow-sky-500/20"
          >
            <span>Ver Paquetes y Precios para {selectedSize?.label.split("/")[0].trim()}</span>
            <FaArrowRight />
          </button>
        </div>
      )}

      {/* ========================================================================
          PASO 2: PAQUETE PRINCIPAL + ADD-ONS (EXTRAS)
         ======================================================================== */}
      {step === 2 && (
        <div className="bg-[#111827] border border-white/10 rounded-3xl p-4 sm:p-6 space-y-5 shadow-xl">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-sky-400">
                Paso 2 de 4 · Paquete para {vehiculoModelo || selectedSize?.label}
              </span>
              <h2 className="text-lg sm:text-xl font-black text-white mt-0.5">
                Elegí tu servicio y adicionales
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="text-xs font-bold text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer shrink-0"
            >
              <FaArrowLeft /> Cambiar auto
            </button>
          </div>

          {/* Lista de Paquetes con precio ya calculado para el tamaño elegido */}
          <div className="space-y-2.5">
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
                  className={`w-full p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                    active
                      ? "bg-sky-500/15 border-sky-400 shadow-lg shadow-sky-500/10"
                      : "bg-[#0b101b] border-white/10 hover:border-white/25"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-extrabold text-sm sm:text-base text-white">
                          {pkg.nombre}
                        </span>
                        {pkg.badge && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-400/20 text-emerald-300 border border-emerald-400/30">
                            {pkg.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        {pkg.descripcion}
                      </p>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 pt-0.5">
                        <FaClock className="text-sky-400" />
                        Duración aprox: {formatDurationLabel(pkg.duracionMin)}
                      </span>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="font-black text-base sm:text-lg text-white block">
                        {formatSuiteMoney(finalPkgPrice, country)}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-extrabold mt-1 px-2 py-0.5 rounded-lg ${
                          active
                            ? "bg-sky-500 text-slate-950"
                            : "bg-white/5 text-slate-400"
                        }`}
                      >
                        {active ? "✓ Elegido" : "Elegir"}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Add-ons opcionales */}
          {activeAddons.length > 0 && (
            <div className="pt-2 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs sm:text-sm font-extrabold text-slate-200 uppercase tracking-wider">
                  ➕ Potenciá tu servicio (Extras opcionales)
                </h3>
                <span className="text-[11px] text-slate-400">
                  {selectedAddonIds.length} seleccionados
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeAddons.map((add) => {
                  const checked = selectedAddonIds.includes(add.id);
                  return (
                    <button
                      key={add.id}
                      type="button"
                      onClick={() => toggleAddon(add.id)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start justify-between gap-2.5 ${
                        checked
                          ? "bg-emerald-500/15 border-emerald-400"
                          : "bg-[#0b101b] border-white/10 hover:border-white/25"
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="font-bold text-xs sm:text-sm text-white block">
                          {add.nombre}
                        </span>
                        <span className="text-[11px] text-slate-400 block leading-snug mt-0.5">
                          {add.descripcion}
                        </span>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-extrabold text-xs sm:text-sm text-emerald-300 block">
                          +{formatSuiteMoney(add.precio, country)}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          +{add.duracionExtraMin}m
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Barra Resumen + Continuar */}
          <div className="bg-[#090d16] border border-white/10 rounded-2xl p-3.5 flex items-center justify-between gap-3 flex-wrap">
            <div>
              <span className="text-[11px] text-slate-400 block">
                Total ({formatDurationLabel(totalDurationMin)})
              </span>
              <span className="text-lg font-black text-white">
                {formatSuiteMoney(totalPrice, country)}
              </span>
              {depositAmount > 0 && (
                <span className="text-[11px] text-emerald-400 font-bold block">
                  Se reserva hoy con {formatSuiteMoney(depositAmount, country)} de{" "}
                  {countryMeta.terminoSenia.toLowerCase()}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setStep(3)}
              className="py-3 px-5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs sm:text-sm flex items-center gap-2 cursor-pointer shadow-lg shadow-sky-500/20"
            >
              <span>Elegir Día y Horario</span>
              <FaArrowRight />
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================
          PASO 3: CALENDARIO CON HORARIOS REALES EN VIVO
         ======================================================================== */}
      {step === 3 && (
        <div className="bg-[#111827] border border-white/10 rounded-3xl p-4 sm:p-6 space-y-5 shadow-xl">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-sky-400">
                Paso 3 de 4 · Disponibilidad en tiempo real
              </span>
              <h2 className="text-lg sm:text-xl font-black text-white mt-0.5">
                ¿Cuándo nos traés tu {countryMeta.terminoVehiculo.toLowerCase()}?
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setStep(2)}
              className="text-xs font-bold text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer shrink-0"
            >
              <FaArrowLeft /> Servicios
            </button>
          </div>

          {/* Grilla de días próximos */}
          <div className="space-y-2">
            <span className="text-xs font-extrabold text-slate-300 flex items-center gap-1.5">
              <FaCalendarAlt className="text-sky-400" /> Seleccioná un día disponible:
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
                    className={`p-2.5 rounded-2xl border text-center transition-all ${
                      agotado
                        ? "bg-[#090d16]/40 border-white/5 text-slate-600 cursor-not-allowed opacity-60"
                        : active
                        ? "bg-sky-500 text-slate-950 border-sky-400 font-black shadow-lg shadow-sky-500/20 cursor-pointer"
                        : "bg-[#0b101b] border-white/10 text-slate-200 hover:border-white/30 cursor-pointer"
                    }`}
                  >
                    <span className="text-[10px] uppercase font-extrabold block opacity-80">
                      {d.esManiana ? "Mañana" : d.diaSemana}
                    </span>
                    <span className="text-lg font-black block leading-tight my-0.5">
                      {d.numero}
                    </span>
                    <span className="text-[10px] font-bold block opacity-80">
                      {agotado ? "Completo" : `${d.mes} · ${d.libresTotal} lib.`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Horarios del día seleccionado */}
          {activeDayObj && (
            <div className="space-y-2.5 pt-1">
              <span className="text-xs font-extrabold text-slate-300 block">
                Horarios de recepción para el {activeDayObj.diaSemana} {activeDayObj.numero} de{" "}
                {activeDayObj.mes}:
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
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
                          ? "bg-[#090d16]/50 border-white/5 text-slate-600 line-through cursor-not-allowed"
                          : active
                          ? "bg-emerald-400 text-slate-950 border-emerald-300 font-black shadow-lg shadow-emerald-400/20 cursor-pointer"
                          : "bg-[#0b101b] border-white/10 text-white font-bold hover:border-emerald-400/50 cursor-pointer"
                      }`}
                    >
                      <span className="text-sm block">{slot.hora} hs</span>
                      <span className="text-[10px] block opacity-80 font-bold">
                        {!slot.disponible ? "Ocupado" : active ? "✓ Seleccionado" : "Disponible"}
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
            onClick={() => setStep(4)}
            className="w-full py-3.5 px-5 rounded-2xl bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 font-black text-sm flex items-center justify-center gap-2 cursor-pointer transition-all shadow-lg shadow-sky-500/20"
          >
            <span>
              Continuar con el {selectedTime ? `horario de ${selectedTime} hs` : "horario"}
            </span>
            <FaArrowRight />
          </button>
        </div>
      )}

      {/* ========================================================================
          PASO 4: DATOS DEL CLIENTE + PAGO DE SEÑA / ANTICIPO ONLINE
         ======================================================================== */}
      {step === 4 && (
        <div className="bg-[#111827] border border-white/10 rounded-3xl p-4 sm:p-6 space-y-5 shadow-xl">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-400">
                Paso 4 de 4 · Último paso
              </span>
              <h2 className="text-lg sm:text-xl font-black text-white mt-0.5">
                {config.bookingMode === "instant_deposit"
                  ? `Confirmá tu ${countryMeta.terminoTurno.toLowerCase()} con ${countryMeta.terminoSenia.toLowerCase()}`
                  : `Tus datos para confirmar la ${countryMeta.terminoTurno.toLowerCase()}`}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="text-xs font-bold text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer shrink-0"
            >
              <FaArrowLeft /> Horario
            </button>
          </div>

          {/* Resumen Compacto de la Orden */}
          <div className="bg-[#0b101b] border border-white/10 rounded-2xl p-3.5 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">🚗 {vehiculoModelo}</span>
              <span className="font-extrabold text-sky-300">
                📅 {selectedDate.split("-").reverse().join("/")} · {selectedTime} hs
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-200 font-bold">{selectedPkg?.nombre}</span>
              <span className="text-white font-bold">
                {formatSuiteMoney(pkgPrice, country)}
              </span>
            </div>
            {selectedAddons.map((a) => (
              <div key={a.id} className="flex items-center justify-between text-slate-400">
                <span>+ {a.nombre}</span>
                <span>{formatSuiteMoney(a.precio, country)}</span>
              </div>
            ))}
            <div className="border-t border-white/10 pt-2 flex items-center justify-between text-sm">
              <span className="text-slate-300 font-bold">Total estimado</span>
              <span className="font-black text-white">
                {formatSuiteMoney(totalPrice, country)}
              </span>
            </div>
          </div>

          {/* Formulario del Cliente */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-extrabold text-slate-300 block mb-1">
                Tu nombre y apellido *
              </label>
              <input
                type="text"
                value={clienteNombre}
                onChange={(e) => setClienteNombre(e.target.value)}
                placeholder="Ej: Carlos Mendoza"
                className="w-full bg-[#090d16] border border-white/15 focus:border-sky-400 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-extrabold text-slate-300 block mb-1">
                Tu WhatsApp *
              </label>
              <input
                type="tel"
                value={clienteTelefono}
                onChange={(e) => setClienteTelefono(e.target.value)}
                placeholder={countryMeta.placeholderTelefono}
                className="w-full bg-[#090d16] border border-white/15 focus:border-sky-400 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-400 block mb-1">
              Notas opcionales para el taller
            </label>
            <input
              type="text"
              value={clienteNotas}
              onChange={(e) => setClienteNotas(e.target.value)}
              placeholder="Ej: Tiene asientos de piel beige / manchas de café..."
              className="w-full bg-[#090d16] border border-white/10 focus:border-sky-400 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white outline-none"
            />
          </div>

          {/* Bloque de Pago de Seña (Deposit Collection estilo DetailerMade) */}
          {config.bookingMode === "instant_deposit" && depositAmount > 0 && (
            <div className="bg-[#0b101b] border border-emerald-400/30 rounded-2xl p-4 space-y-3.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <span className="text-[11px] font-black uppercase tracking-wider text-emerald-400 block">
                    🔒 Bloqueo inmediato de agenda
                  </span>
                  <span className="text-xs text-slate-300">
                    {countryMeta.terminoSenia} para congelar tu horario (el resto de{" "}
                    <strong>{formatSuiteMoney(remainingBalance, country)}</strong> se paga al
                    entregar):
                  </span>
                </div>
                <span className="text-xl font-black text-emerald-400">
                  {formatSuiteMoney(depositAmount, country)}
                </span>
              </div>

              {/* Selector Tarjeta Online vs Transferencia SPEI/Alias */}
              {config.permitirTarjetaOnline && config.permitirTransferencia && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMetodoPago("tarjeta")}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer ${
                      metodoPago === "tarjeta"
                        ? "bg-emerald-400 text-slate-950 border-emerald-300"
                        : "bg-[#111827] text-slate-300 border-white/10"
                    }`}
                  >
                    <FaCreditCard />
                    <span>Tarjeta / Apple Pay</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMetodoPago("transferencia")}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer ${
                      metodoPago === "transferencia"
                        ? "bg-sky-400 text-slate-950 border-sky-300"
                        : "bg-[#111827] text-slate-300 border-white/10"
                    }`}
                  >
                    <FaUniversity />
                    <span>
                      {country === "MX"
                        ? "Transferencia SPEI"
                        : country === "CO"
                        ? "Nequi / Bancolombia"
                        : "Transferencia / Alias"}
                    </span>
                  </button>
                </div>
              )}

              {metodoPago === "tarjeta" && config.permitirTarjetaOnline && (
                <div className="space-y-2.5 bg-[#111827] border border-white/10 rounded-xl p-3.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-1.5 font-bold text-slate-200">
                      <FaLock className="text-emerald-400" />
                      Checkout Seguro ({country === "MX" ? "Stripe / Mercado Pago MX" : "Mercado Pago / Stripe"})
                    </span>
                    <span>Visa · Mastercard · Amex</span>
                  </div>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    placeholder="Número de tarjeta"
                    className="w-full bg-[#090d16] border border-white/10 rounded-lg px-3 py-2 text-xs sm:text-sm text-white font-mono outline-none"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      placeholder="MM/AA"
                      className="bg-[#090d16] border border-white/10 rounded-lg px-3 py-2 text-xs sm:text-sm text-white font-mono outline-none"
                    />
                    <input
                      type="text"
                      value={cardCvc}
                      onChange={(e) => setCardCvc(e.target.value)}
                      placeholder="CVC"
                      className="bg-[#090d16] border border-white/10 rounded-lg px-3 py-2 text-xs sm:text-sm text-white font-mono outline-none"
                    />
                  </div>
                </div>
              )}

              {metodoPago === "transferencia" && config.permitirTransferencia && (
                <div className="bg-[#111827] border border-sky-400/30 rounded-xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-sky-300">
                      Datos bancarios del taller:
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyTransferData}
                      className="text-[11px] font-extrabold text-white bg-white/10 hover:bg-white/20 px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer"
                    >
                      <FaCopy />
                      <span>{copiedClabe ? "¡Copiado!" : "Copiar datos"}</span>
                    </button>
                  </div>
                  <p className="text-xs text-slate-200 font-mono break-words">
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
            className="w-full py-4 px-5 rounded-2xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-slate-950 font-black text-sm sm:text-base flex items-center justify-center gap-2 cursor-pointer transition-all shadow-xl shadow-emerald-500/20"
          >
            <FaShieldAlt />
            <span>
              {submitting
                ? "Procesando y bloqueando horario..."
                : config.bookingMode === "manual_approval"
                ? `Solicitar ${countryMeta.terminoTurno} ahora`
                : metodoPago === "tarjeta"
                ? `Pagar ${formatSuiteMoney(depositAmount, country)} y Confirmar ${countryMeta.terminoTurno}`
                : `Confirmar ${countryMeta.terminoTurno} (${formatSuiteMoney(depositAmount, country)})`}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
