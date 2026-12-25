"use client";

import { useEffect, useState } from "react";
import {
  FiCheck,
  FiClock,
  FiCopy,
  FiExternalLink,
  FiPlus,
  FiSliders,
  FiTrash2,
} from "react-icons/fi";
import {
  AutopilotAddon,
  AutopilotBookingConfig,
  AutopilotPackage,
  calculatePackagePriceForSize,
} from "@/lib/autopilot-booking";
import {
  formatSuiteMoney,
  SUITE_COUNTRIES,
  SuiteCountryCode,
} from "@/components/sistema/sistema-config";

export interface AutopilotConfigModuleProps {
  config: AutopilotBookingConfig;
  country: SuiteCountryCode;
  publicUrl: string;
  onSaveConfig: (next: AutopilotBookingConfig) => Promise<void> | void;
  onOpenClientPreview: () => void;
  onShowToast: (msg: string) => void;
}

const DIAS_OPCIONES = [
  { day: 1, label: "Lun" },
  { day: 2, label: "Mar" },
  { day: 3, label: "Mié" },
  { day: 4, label: "Jue" },
  { day: 5, label: "Vie" },
  { day: 6, label: "Sáb" },
  { day: 0, label: "Dom" },
];

const HORARIOS_SUGERIDOS = [
  "08:00",
  "08:30",
  "09:00",
  "10:00",
  "11:00",
  "11:30",
  "13:00",
  "14:00",
  "14:30",
  "16:00",
  "16:30",
  "17:00",
];

export default function AutopilotConfigModule({
  config,
  country,
  publicUrl,
  onSaveConfig,
  onOpenClientPreview,
  onShowToast,
}: AutopilotConfigModuleProps) {
  const [draft, setDraft] = useState<AutopilotBookingConfig>(config);
  const [saving, setSaving] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const [newPkgNombre, setNewPkgNombre] = useState("");
  const [newPkgPrecio, setNewPkgPrecio] = useState("");

  const [newAddNombre, setNewAddNombre] = useState("");
  const [newAddPrecio, setNewAddPrecio] = useState("");

  useEffect(() => {
    setDraft(config);
  }, [config]);

  const countryMeta = SUITE_COUNTRIES[country];

  const updateAndPersist = async (next: AutopilotBookingConfig, silent: boolean = false) => {
    setDraft(next);
    setSaving(true);
    await onSaveConfig(next);
    setSaving(false);
    if (!silent) {
      onShowToast("Configuración guardada");
    }
  };

  const toggleDay = (day: number) => {
    const exists = draft.diasLaborales.includes(day);
    const nextDays = exists
      ? draft.diasLaborales.filter((d) => d !== day)
      : [...draft.diasLaborales, day];
    if (nextDays.length === 0) return;
    updateAndPersist({ ...draft, diasLaborales: nextDays }, true);
  };

  const toggleSlot = (hora: string) => {
    const exists = draft.horariosDisponibles.includes(hora);
    const nextSlots = exists
      ? draft.horariosDisponibles.filter((h) => h !== hora)
      : [...draft.horariosDisponibles, hora].sort();
    if (nextSlots.length === 0) return;
    updateAndPersist({ ...draft, horariosDisponibles: nextSlots }, true);
  };

  const handleAddPackage = () => {
    const nombre = newPkgNombre.trim();
    const precioBase = Math.max(0, Number(newPkgPrecio || 0));
    if (!nombre || !precioBase) {
      onShowToast("Ingresá nombre y precio base del paquete.");
      return;
    }
    const nuevo: AutopilotPackage = {
      id: `pkg-${Date.now()}`,
      nombre,
      descripcion: "Servicio profesional con productos certificados y acabado de exhibición.",
      precioBase,
      duracionMin: 180,
      activo: true,
    };
    setNewPkgNombre("");
    setNewPkgPrecio("");
    updateAndPersist({ ...draft, paquetes: [...draft.paquetes, nuevo] });
  };

  const handleAddAddon = () => {
    const nombre = newAddNombre.trim();
    const precio = Math.max(0, Number(newAddPrecio || 0));
    if (!nombre || !precio) {
      onShowToast("Ingresá nombre y precio del adicional.");
      return;
    }
    const nuevo: AutopilotAddon = {
      id: `add-${Date.now()}`,
      nombre,
      descripcion: "Adicional opcional durante la cita.",
      precio,
      duracionExtraMin: 30,
      activo: true,
    };
    setNewAddNombre("");
    setNewAddPrecio("");
    updateAndPersist({ ...draft, extras: [...draft.extras, nuevo] });
  };

  const handleCopyPublicLink = () => {
    navigator.clipboard?.writeText(publicUrl).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2200);
    onShowToast("Link copiado para Instagram o WhatsApp");
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Tarjeta Link Público del Estudio */}
      <div className="bg-[#111113] border border-white/[0.1] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                Portal público 24/7
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-semibold text-white tracking-tight">
              Link de autogestión para Instagram, Google Maps y WhatsApp
            </h2>
            <p className="text-xs text-zinc-400">
              Tus clientes cotizan por tamaño de auto, ven solo huecos libres y dejan{" "}
              {countryMeta.esSeniaFemenino
                ? `la ${countryMeta.terminoSenia.toLowerCase()} pagada.`
                : `el ${countryMeta.terminoSenia.toLowerCase()} pagado.`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyPublicLink}
              className="py-2.5 px-3.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              {copiedLink ? <FiCheck className="w-3.5 h-3.5 text-emerald-400" /> : <FiCopy className="w-3.5 h-3.5" />}
              <span>{copiedLink ? "Copiado" : "Copiar link"}</span>
            </button>
            <button
              type="button"
              onClick={onOpenClientPreview}
              className="py-2.5 px-4 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <span>Vista cliente</span>
              <FiExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="bg-[#09090b] border border-white/[0.07] rounded-xl px-3.5 py-2.5 text-xs font-mono text-zinc-300 truncate">
          {publicUrl}
        </div>
      </div>

      {/* 1. Reglas de Reserva y Cobro de Seña */}
      <div className="bg-[#111113] border border-white/[0.07] rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FiSliders className="w-4 h-4 text-zinc-400" />
            <h3 className="text-sm sm:text-base font-semibold text-white tracking-tight">
              Confirmación y {countryMeta.terminoSenia.toLowerCase()}
            </h3>
          </div>
          <span className="text-[11px] text-zinc-500">
            {saving ? "Guardando..." : "Guardado automático"}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() =>
              updateAndPersist({ ...draft, bookingMode: "instant_deposit" }, true)
            }
            className={`p-4 rounded-xl border text-left cursor-pointer transition-all ${
              draft.bookingMode === "instant_deposit"
                ? "bg-[#18181c] border-white/50"
                : "bg-[#09090b] border-white/[0.07] hover:border-white/20"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">
                Bloqueo automático con {countryMeta.terminoSenia.toLowerCase()}
              </span>
              {draft.bookingMode === "instant_deposit" && (
                <span className="w-4 h-4 rounded-full bg-white text-zinc-950 flex items-center justify-center">
                  <FiCheck className="w-2.5 h-2.5 stroke-[2.5]" />
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
              Pide pago de {countryMeta.terminoSenia.toLowerCase()} al reservar para eliminar
              plantones y bloquea el turno en tu pizarra.
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              updateAndPersist({ ...draft, bookingMode: "manual_approval" }, true)
            }
            className={`p-4 rounded-xl border text-left cursor-pointer transition-all ${
              draft.bookingMode === "manual_approval"
                ? "bg-[#18181c] border-white/50"
                : "bg-[#09090b] border-white/[0.07] hover:border-white/20"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">
                Solicitud sin pago previo
              </span>
              {draft.bookingMode === "manual_approval" && (
                <span className="w-4 h-4 rounded-full bg-white text-zinc-950 flex items-center justify-center">
                  <FiCheck className="w-2.5 h-2.5 stroke-[2.5]" />
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
              El cliente elige servicio y horario sin abonar online; recibís alerta en el celular
              para aprobarlo.
            </p>
          </button>
        </div>

        {draft.bookingMode === "instant_deposit" && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-[#09090b] border border-white/[0.07] rounded-xl p-3.5 space-y-1.5">
              <label className="text-xs font-medium text-zinc-400 block">
                Modalidad de {countryMeta.terminoSenia.toLowerCase()}
              </label>
              <select
                value={draft.depositType}
                onChange={(e) => {
                  const nextType = e.target.value as "percent" | "fixed";
                  const nextVal =
                    nextType === "percent"
                      ? 20
                      : country === "MX"
                      ? 500
                      : country === "CO"
                      ? 100000
                      : 30000;
                  updateAndPersist(
                    {
                      ...draft,
                      depositType: nextType,
                      depositValue: nextVal,
                    },
                    true
                  );
                }}
                className="w-full bg-[#111113] border border-white/[0.1] rounded-lg px-3 py-2 text-xs text-white outline-none"
              >
                <option value="percent">Porcentaje (%)</option>
                <option value="fixed">Monto fijo ({countryMeta.monedaCodigo})</option>
              </select>
            </div>

            <div className="bg-[#09090b] border border-white/[0.07] rounded-xl p-3.5 space-y-1.5">
              <label className="text-xs font-medium text-zinc-400 block">
                Valor {draft.depositType === "percent" ? "(%)" : `(${countryMeta.monedaSimbolo})`}
              </label>
              <input
                type="number"
                value={draft.depositValue}
                onChange={(e) =>
                  setDraft({ ...draft, depositValue: Number(e.target.value || 0) })
                }
                onBlur={() => updateAndPersist(draft, true)}
                className="w-full bg-[#111113] border border-white/[0.1] rounded-lg px-3 py-2 text-xs text-white font-mono outline-none"
              />
            </div>

            <div className="bg-[#09090b] border border-white/[0.07] rounded-xl p-3.5 space-y-1.5">
              <label className="text-xs font-medium text-zinc-400 block">
                Capacidad simultánea
              </label>
              <select
                value={draft.capacidadSimultanea}
                onChange={(e) =>
                  updateAndPersist(
                    {
                      ...draft,
                      capacidadSimultanea: Number(e.target.value || 1),
                    },
                    true
                  )
                }
                className="w-full bg-[#111113] border border-white/[0.1] rounded-lg px-3 py-2 text-xs text-white outline-none"
              >
                <option value={1}>1 auto por turno</option>
                <option value={2}>2 autos en simultáneo</option>
                <option value={3}>3 autos en simultáneo</option>
              </select>
            </div>
          </div>
        )}

        <div className="bg-[#09090b] border border-white/[0.07] rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-medium text-zinc-300">
              Medios de cobro habilitados
            </span>
            <div className="flex items-center gap-4 text-xs">
              <label className="flex items-center gap-2 cursor-pointer text-zinc-300">
                <input
                  type="checkbox"
                  checked={draft.permitirTarjetaOnline}
                  onChange={(e) =>
                    updateAndPersist(
                      { ...draft, permitirTarjetaOnline: e.target.checked },
                      true
                    )
                  }
                  className="accent-white"
                />
                <span>Tarjeta (Stripe / Mercado Pago)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-zinc-300">
                <input
                  type="checkbox"
                  checked={draft.permitirTransferencia}
                  onChange={(e) =>
                    updateAndPersist(
                      { ...draft, permitirTransferencia: e.target.checked },
                      true
                    )
                  }
                  className="accent-white"
                />
                <span>Transferencia bancaria</span>
              </label>
            </div>
          </div>
          <input
            type="text"
            value={draft.datosTransferencia}
            onChange={(e) =>
              setDraft({ ...draft, datosTransferencia: e.target.value })
            }
            onBlur={() => updateAndPersist(draft, true)}
            placeholder="CLABE / Alias / Cuenta bancaria"
            className="w-full bg-[#111113] border border-white/[0.1] rounded-lg px-3 py-2 text-xs text-zinc-200 font-mono outline-none"
          />
        </div>
      </div>

      {/* 2. Días y Horarios */}
      <div className="bg-[#111113] border border-white/[0.07] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <FiClock className="w-4 h-4 text-zinc-400" />
          <h3 className="text-sm sm:text-base font-semibold text-white tracking-tight">
            Días abiertos y horarios de ingreso
          </h3>
        </div>

        <div className="space-y-2">
          <span className="text-xs text-zinc-500 block">Días hábiles</span>
          <div className="flex items-center gap-1.5 flex-wrap">
            {DIAS_OPCIONES.map((d) => {
              const active = draft.diasLaborales.includes(d.day);
              return (
                <button
                  key={d.day}
                  type="button"
                  onClick={() => toggleDay(d.day)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    active
                      ? "bg-white text-zinc-950 font-semibold"
                      : "bg-[#09090b] text-zinc-500 border border-white/[0.07] hover:text-zinc-300"
                  }`}
                >
                  {d.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-xs text-zinc-500 block">
            Franjas de recepción (se ocultan solas cuando se ocupan)
          </span>
          <div className="flex items-center gap-1.5 flex-wrap">
            {HORARIOS_SUGERIDOS.map((h) => {
              const active = draft.horariosDisponibles.includes(h);
              return (
                <button
                  key={h}
                  type="button"
                  onClick={() => toggleSlot(h)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono cursor-pointer transition-colors ${
                    active
                      ? "bg-white text-zinc-950 font-semibold"
                      : "bg-[#09090b] text-zinc-500 border border-white/[0.07] hover:text-zinc-300"
                  }`}
                >
                  {h}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. Multiplicador por Tamaño de Vehículo */}
      <div className="bg-[#111113] border border-white/[0.07] rounded-2xl p-5 sm:p-6 space-y-4">
        <div>
          <h3 className="text-sm sm:text-base font-semibold text-white tracking-tight">
            Tarifa por tamaño de {countryMeta.terminoVehiculo.toLowerCase()}
          </h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            Porcentaje adicional automático sobre el precio base (incluye SUV 3 Filas / XL).
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {draft.tamanios.map((tam, idx) => (
            <div
              key={tam.id}
              className="bg-[#09090b] border border-white/[0.07] rounded-xl p-3.5 space-y-2"
            >
              <span className="font-medium text-xs text-white block truncate">
                {tam.label}
              </span>
              <span className="text-[11px] text-zinc-500 block truncate">
                {tam.ejemplos}
              </span>
              <div className="flex items-center gap-1.5 pt-1">
                <span className="text-[11px] text-zinc-500">+</span>
                <input
                  type="number"
                  min={0}
                  max={200}
                  value={tam.recargoPct}
                  onChange={(e) => {
                    const copy = [...draft.tamanios];
                    copy[idx] = {
                      ...tam,
                      recargoPct: Math.max(0, Number(e.target.value || 0)),
                    };
                    setDraft({ ...draft, tamanios: copy });
                  }}
                  onBlur={() => updateAndPersist(draft, true)}
                  className="w-16 bg-[#111113] border border-white/[0.1] rounded-lg px-2 py-1 text-xs text-white font-mono text-center outline-none"
                />
                <span className="text-xs text-zinc-400 font-mono">%</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Catálogo de Paquetes y Adicionales */}
      <div className="bg-[#111113] border border-white/[0.07] rounded-2xl p-5 sm:p-6 space-y-5">
        <h3 className="text-sm sm:text-base font-semibold text-white tracking-tight">
          Catálogo de servicios y adicionales
        </h3>

        <div className="space-y-2">
          {draft.paquetes.map((pkg, idx) => {
            const xlSize = draft.tamanios[3] || draft.tamanios[draft.tamanios.length - 1];
            const xlPrice = calculatePackagePriceForSize(
              pkg.precioBase,
              xlSize?.recargoPct || 45,
              country
            );
            return (
              <div
                key={pkg.id}
                className="bg-[#09090b] border border-white/[0.07] rounded-xl p-3.5 flex items-center justify-between gap-3 flex-wrap"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={pkg.activo}
                      onChange={(e) => {
                        const copy = [...draft.paquetes];
                        copy[idx] = { ...pkg, activo: e.target.checked };
                        updateAndPersist({ ...draft, paquetes: copy }, true);
                      }}
                      className="accent-white"
                    />
                    <span
                      className={`font-medium text-xs sm:text-sm ${
                        pkg.activo ? "text-white" : "text-zinc-600 line-through"
                      }`}
                    >
                      {pkg.nombre}
                    </span>
                  </div>
                  <span className="text-[11px] text-zinc-500 font-mono block mt-0.5 pl-6">
                    Base: {formatSuiteMoney(pkg.precioBase, country)} → XL:{" "}
                    {formatSuiteMoney(xlPrice, country)}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={pkg.precioBase}
                    onChange={(e) => {
                      const copy = [...draft.paquetes];
                      copy[idx] = {
                        ...pkg,
                        precioBase: Math.max(0, Number(e.target.value || 0)),
                      };
                      setDraft({ ...draft, paquetes: copy });
                    }}
                    onBlur={() => updateAndPersist(draft, true)}
                    className="w-28 bg-[#111113] border border-white/[0.1] rounded-lg px-2.5 py-1.5 text-xs text-white font-mono outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const nextPkgs = draft.paquetes.filter((p) => p.id !== pkg.id);
                      updateAndPersist({ ...draft, paquetes: nextPkgs });
                    }}
                    className="p-2 rounded-lg bg-white/[0.03] hover:bg-red-500/15 text-zinc-500 hover:text-red-300 cursor-pointer"
                  >
                    <FiTrash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <input
            type="text"
            value={newPkgNombre}
            onChange={(e) => setNewPkgNombre(e.target.value)}
            placeholder="Nuevo tratamiento (ej: PPF Frontal)"
            className="sm:col-span-2 bg-[#09090b] border border-white/[0.1] rounded-xl px-3 py-2 text-xs text-white placeholder:text-zinc-600 outline-none"
          />
          <input
            type="number"
            value={newPkgPrecio}
            onChange={(e) => setNewPkgPrecio(e.target.value)}
            placeholder={`Precio base (${countryMeta.monedaCodigo})`}
            className="bg-[#09090b] border border-white/[0.1] rounded-xl px-3 py-2 text-xs text-white font-mono placeholder:text-zinc-600 outline-none"
          />
          <button
            type="button"
            onClick={handleAddPackage}
            className="py-2 px-3 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <FiPlus className="w-3.5 h-3.5" />
            <span>Agregar</span>
          </button>
        </div>

        {/* Adicionales */}
        <div className="border-t border-white/[0.07] pt-4 space-y-2.5">
          <span className="text-xs font-medium text-zinc-400 block">
            Adicionales opcionales (Add-ons)
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {draft.extras.map((add) => (
              <div
                key={add.id}
                className="bg-[#09090b] border border-white/[0.07] rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <span className="text-xs font-medium text-white block truncate">
                    {add.nombre}
                  </span>
                  <span className="text-[11px] text-zinc-400 font-mono">
                    +{formatSuiteMoney(add.precio, country)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextAdd = draft.extras.filter((a) => a.id !== add.id);
                    updateAndPersist({ ...draft, extras: nextAdd });
                  }}
                  className="p-1.5 rounded-lg bg-white/[0.03] hover:bg-red-500/15 text-zinc-500 hover:text-red-300 cursor-pointer"
                >
                  <FiTrash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
            <input
              type="text"
              value={newAddNombre}
              onChange={(e) => setNewAddNombre(e.target.value)}
              placeholder="Nuevo adicional (ej: Lavado de chasis)"
              className="bg-[#09090b] border border-white/[0.1] rounded-xl px-3 py-2 text-xs text-white placeholder:text-zinc-600 outline-none"
            />
            <input
              type="number"
              value={newAddPrecio}
              onChange={(e) => setNewAddPrecio(e.target.value)}
              placeholder={`Precio (${countryMeta.monedaCodigo})`}
              className="bg-[#09090b] border border-white/[0.1] rounded-xl px-3 py-2 text-xs text-white font-mono placeholder:text-zinc-600 outline-none"
            />
            <button
              type="button"
              onClick={handleAddAddon}
              className="py-2 px-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.1] text-white font-medium text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <FiPlus className="w-3.5 h-3.5" />
              <span>Sumar adicional</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
