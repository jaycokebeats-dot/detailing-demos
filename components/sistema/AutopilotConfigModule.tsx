"use client";

import { useState } from "react";
import {
  FaClock,
  FaCopy,
  FaExternalLinkAlt,
  FaPlus,
  FaSave,
  FaSlidersH,
  FaTrash,
} from "react-icons/fa";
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
  const [newPkgNombre, setNewPkgNombre] = useState("");
  const [newPkgPrecio, setNewPkgPrecio] = useState("");
  const [newPkgDuracion, setNewPkgDuracion] = useState("180");

  const [newAddNombre, setNewAddNombre] = useState("");
  const [newAddPrecio, setNewAddPrecio] = useState("");

  const countryMeta = SUITE_COUNTRIES[country];

  const updateAndPersist = async (next: AutopilotBookingConfig, silent: boolean = false) => {
    setDraft(next);
    setSaving(true);
    await onSaveConfig(next);
    setSaving(false);
    if (!silent) {
      onShowToast("✅ Configuración de reservas online actualizada");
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
      onShowToast("⚠️ Escribí nombre y precio base del paquete.");
      return;
    }
    const nuevo: AutopilotPackage = {
      id: `pkg-${Date.now()}`,
      nombre,
      descripcion: "Servicio profesional con productos certificados y acabado de exhibición.",
      precioBase,
      duracionMin: Math.max(30, Number(newPkgDuracion || 180)),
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
      onShowToast("⚠️ Escribí nombre y precio del adicional.");
      return;
    }
    const nuevo: AutopilotAddon = {
      id: `add-${Date.now()}`,
      nombre,
      descripcion: "Servicio adicional durante tu cita.",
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
    onShowToast("🔗 Link de reservas copiado para pegar en Instagram o WhatsApp");
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Banner superior con el Link Público del Taller */}
      <div className="bg-gradient-to-br from-emerald-500/15 via-[#111827] to-sky-500/10 border border-emerald-400/35 rounded-3xl p-5 shadow-xl space-y-4">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-emerald-400/20 text-emerald-300 border border-emerald-400/30">
              ⚡ Tu Link Público 24/7 (Instagram / WhatsApp / Google Maps)
            </span>
            <h2 className="text-lg sm:text-xl font-black text-white">
              Tus clientes cotizan solos, eligen horario libre y dejan la{" "}
              {countryMeta.terminoSenia.toLowerCase()}
            </h2>
            <p className="text-xs text-slate-300">
              Cada reserva bloquea el horario en tu Pizarra, suma el anticipo en Caja y te hace
              sonar una alerta Push en el celular.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleCopyPublicLink}
              className="py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <FaCopy />
              <span>Copiar mi Link</span>
            </button>
            <button
              type="button"
              onClick={onOpenClientPreview}
              className="py-2.5 px-4 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-lg shadow-emerald-500/20"
            >
              <FaExternalLinkAlt />
              <span>Probar como Cliente</span>
            </button>
          </div>
        </div>

        <div className="bg-[#090d16]/80 border border-white/10 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-mono text-sky-300 overflow-x-auto">
          <span className="truncate">{publicUrl}</span>
        </div>
      </div>

      {/* 1. Modo de Confirmación y Seña / Anticipo */}
      <div className="bg-[#111827] border border-white/10 rounded-3xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
            <FaSlidersH className="text-sky-400" />
            <span>1. Modo de Reserva y Cobro de {countryMeta.terminoSenia}</span>
          </h3>
          {saving && <span className="text-xs text-sky-400 font-bold">Guardando...</span>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() =>
              updateAndPersist({ ...draft, bookingMode: "instant_deposit" })
            }
            className={`p-4 rounded-2xl border text-left cursor-pointer transition-all ${
              draft.bookingMode === "instant_deposit"
                ? "bg-emerald-500/15 border-emerald-400"
                : "bg-[#0b101b] border-white/10 hover:border-white/20"
            }`}
          >
            <span className="text-xs font-black uppercase text-emerald-300 block">
              ⚡ Automático con {countryMeta.terminoSenia} (Recomendado)
            </span>
            <p className="text-xs text-slate-300 mt-1">
              El cliente paga la {countryMeta.terminoSenia.toLowerCase()} al reservar y el horario
              se bloquea solo en tu pizarra sin que tengas que contestar mensajes.
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              updateAndPersist({ ...draft, bookingMode: "manual_approval" })
            }
            className={`p-4 rounded-2xl border text-left cursor-pointer transition-all ${
              draft.bookingMode === "manual_approval"
                ? "bg-sky-500/15 border-sky-400"
                : "bg-[#0b101b] border-white/10 hover:border-white/20"
            }`}
          >
            <span className="text-xs font-black uppercase text-sky-300 block">
              ✋ Con aprobación manual del taller
            </span>
            <p className="text-xs text-slate-300 mt-1">
              El cliente solicita día y paquete sin pagar todavía; te llega una alerta al celular
              para confirmarlo vos.
            </p>
          </button>
        </div>

        {draft.bookingMode === "instant_deposit" && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="bg-[#0b101b] border border-white/10 rounded-2xl p-3.5 space-y-1.5">
              <label className="text-xs font-extrabold text-slate-300 block">
                Tipo de {countryMeta.terminoSenia}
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
                  updateAndPersist({
                    ...draft,
                    depositType: nextType,
                    depositValue: nextVal,
                  });
                }}
                className="w-full bg-[#111827] border border-white/15 rounded-xl px-3 py-2 text-xs sm:text-sm text-white outline-none"
              >
                <option value="percent">Porcentaje del total (%)</option>
                <option value="fixed">Monto fijo ({countryMeta.monedaCodigo})</option>
              </select>
            </div>

            <div className="bg-[#0b101b] border border-white/10 rounded-2xl p-3.5 space-y-1.5">
              <label className="text-xs font-extrabold text-slate-300 block">
                Valor de {countryMeta.terminoSenia}{" "}
                {draft.depositType === "percent" ? "(%)" : `(${countryMeta.monedaSimbolo})`}
              </label>
              <input
                type="number"
                value={draft.depositValue}
                onChange={(e) =>
                  setDraft({ ...draft, depositValue: Number(e.target.value || 0) })
                }
                onBlur={() => updateAndPersist(draft)}
                className="w-full bg-[#111827] border border-white/15 rounded-xl px-3 py-2 text-xs sm:text-sm text-white font-bold outline-none"
              />
            </div>

            <div className="bg-[#0b101b] border border-white/10 rounded-2xl p-3.5 space-y-1.5">
              <label className="text-xs font-extrabold text-slate-300 block">
                Cupos por horario (autos a la vez)
              </label>
              <select
                value={draft.capacidadSimultanea}
                onChange={(e) =>
                  updateAndPersist({
                    ...draft,
                    capacidadSimultanea: Number(e.target.value || 1),
                  })
                }
                className="w-full bg-[#111827] border border-white/15 rounded-xl px-3 py-2 text-xs sm:text-sm text-white outline-none"
              >
                <option value={1}>1 vehículo por horario</option>
                <option value={2}>2 vehículos en simultáneo</option>
                <option value={3}>3 vehículos en simultáneo</option>
              </select>
            </div>
          </div>
        )}

        <div className="bg-[#0b101b] border border-white/10 rounded-2xl p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <label className="text-xs font-extrabold text-slate-300">
              Datos para Transferencia ({country === "MX" ? "CLABE SPEI" : country === "CO" ? "Bancolombia / Nequi" : "Alias / CBU"}):
            </label>
            <div className="flex items-center gap-3 text-xs">
              <label className="flex items-center gap-1.5 cursor-pointer text-slate-300">
                <input
                  type="checkbox"
                  checked={draft.permitirTarjetaOnline}
                  onChange={(e) =>
                    updateAndPersist({
                      ...draft,
                      permitirTarjetaOnline: e.target.checked,
                    })
                  }
                />
                <span>Cobro con Tarjeta (Stripe/MP)</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer text-slate-300">
                <input
                  type="checkbox"
                  checked={draft.permitirTransferencia}
                  onChange={(e) =>
                    updateAndPersist({
                      ...draft,
                      permitirTransferencia: e.target.checked,
                    })
                  }
                />
                <span>Transferencia</span>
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
            className="w-full bg-[#111827] border border-white/15 rounded-xl px-3 py-2 text-xs text-white font-mono outline-none"
          />
        </div>
      </div>

      {/* 2. Días de Apertura y Franjas Horarias */}
      <div className="bg-[#111827] border border-white/10 rounded-3xl p-5 space-y-4">
        <h3 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
          <FaClock className="text-emerald-400" />
          <span>2. Días Abiertos y Horarios de Ingreso</span>
        </h3>

        <div className="space-y-2">
          <span className="text-xs font-bold text-slate-400 block">
            Días que recibís vehículos online:
          </span>
          <div className="flex items-center gap-2 flex-wrap">
            {DIAS_OPCIONES.map((d) => {
              const active = draft.diasLaborales.includes(d.day);
              return (
                <button
                  key={d.day}
                  type="button"
                  onClick={() => toggleDay(d.day)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-all ${
                    active
                      ? "bg-sky-500 text-slate-950"
                      : "bg-[#0b101b] text-slate-400 border border-white/10"
                  }`}
                >
                  {d.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-bold text-slate-400 block">
            Franjas horarias que ve el cliente (si ya tenés un auto agendado en esa hora, se oculta sola):
          </span>
          <div className="flex items-center gap-2 flex-wrap">
            {HORARIOS_SUGERIDOS.map((h) => {
              const active = draft.horariosDisponibles.includes(h);
              return (
                <button
                  key={h}
                  type="button"
                  onClick={() => toggleSlot(h)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition-all ${
                    active
                      ? "bg-emerald-400 text-slate-950"
                      : "bg-[#0b101b] text-slate-400 border border-white/10"
                  }`}
                >
                  {h} hs
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. Recargo inteligente por Tamaño de Vehículo (Estilo DetailerMade) */}
      <div className="bg-[#111827] border border-white/10 rounded-3xl p-5 space-y-4">
        <div>
          <h3 className="text-sm sm:text-base font-black text-white">
            3. Ajuste Automático por Tamaño de {countryMeta.terminoVehiculo} (4 Categorías)
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Nunca más cotices de menos una SUV de 3 filas o una Pick-up: el sistema ajusta el
            precio base solo.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          {draft.tamanios.map((tam, idx) => (
            <div
              key={tam.id}
              className="bg-[#0b101b] border border-white/10 rounded-2xl p-3.5 space-y-2"
            >
              <span className="font-extrabold text-xs text-white block">
                {tam.label}
              </span>
              <span className="text-[11px] text-slate-400 block truncate">
                {tam.ejemplos}
              </span>
              <div className="flex items-center gap-1.5 pt-1">
                <span className="text-[11px] text-slate-400 font-bold">Recargo:</span>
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
                  className="w-16 bg-[#111827] border border-white/15 rounded-lg px-2 py-1 text-xs text-sky-300 font-black text-center outline-none"
                />
                <span className="text-xs font-bold text-sky-300">%</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Paquetes Principales y Extras (Add-ons) */}
      <div className="bg-[#111827] border border-white/10 rounded-3xl p-5 space-y-4">
        <h3 className="text-sm sm:text-base font-black text-white">
          4. Menú de Paquetes Online
        </h3>

        <div className="space-y-2.5">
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
                className="bg-[#0b101b] border border-white/10 rounded-2xl p-3.5 flex items-center justify-between gap-3 flex-wrap"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={pkg.activo}
                      onChange={(e) => {
                        const copy = [...draft.paquetes];
                        copy[idx] = { ...pkg, activo: e.target.checked };
                        updateAndPersist({ ...draft, paquetes: copy }, true);
                      }}
                    />
                    <span
                      className={`font-extrabold text-xs sm:text-sm ${
                        pkg.activo ? "text-white" : "text-slate-500 line-through"
                      }`}
                    >
                      {pkg.nombre}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 block mt-0.5">
                    Base: {formatSuiteMoney(pkg.precioBase, country)} → XL 3 Filas:{" "}
                    <strong className="text-sky-300">
                      {formatSuiteMoney(xlPrice, country)}
                    </strong>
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
                    className="w-28 bg-[#111827] border border-white/15 rounded-xl px-2.5 py-1.5 text-xs text-white font-bold outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const nextPkgs = draft.paquetes.filter((p) => p.id !== pkg.id);
                      updateAndPersist({ ...draft, paquetes: nextPkgs });
                    }}
                    className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/25 text-rose-300 text-xs cursor-pointer"
                    title="Eliminar paquete"
                  >
                    <FaTrash />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Agregar nuevo paquete rápido */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-1">
          <input
            type="text"
            value={newPkgNombre}
            onChange={(e) => setNewPkgNombre(e.target.value)}
            placeholder="Nuevo paquete (ej: PPF Frontal)"
            className="sm:col-span-2 bg-[#090d16] border border-white/15 rounded-xl px-3 py-2 text-xs text-white outline-none"
          />
          <input
            type="number"
            value={newPkgPrecio}
            onChange={(e) => setNewPkgPrecio(e.target.value)}
            placeholder={`Precio base (${countryMeta.monedaCodigo})`}
            className="bg-[#090d16] border border-white/15 rounded-xl px-3 py-2 text-xs text-white outline-none"
          />
          <button
            type="button"
            onClick={handleAddPackage}
            className="py-2 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <FaPlus /> Agregar Paquete
          </button>
        </div>

        {/* Extras / Add-ons */}
        <div className="border-t border-white/10 pt-4 space-y-2.5">
          <span className="text-xs font-extrabold text-slate-300 uppercase tracking-wider block">
            Extras (Add-ons que suman ticket promedio):
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {draft.extras.map((add) => (
              <div
                key={add.id}
                className="bg-[#0b101b] border border-white/10 rounded-xl px-3 py-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <span className="text-xs font-bold text-white block truncate">
                    {add.nombre}
                  </span>
                  <span className="text-[11px] text-emerald-400 font-extrabold">
                    +{formatSuiteMoney(add.precio, country)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextAdd = draft.extras.filter((a) => a.id !== add.id);
                    updateAndPersist({ ...draft, extras: nextAdd });
                  }}
                  className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 text-rose-300 text-xs cursor-pointer"
                >
                  <FaTrash />
                </button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
            <input
              type="text"
              value={newAddNombre}
              onChange={(e) => setNewAddNombre(e.target.value)}
              placeholder="Nuevo extra (ej: Lavado de chasis)"
              className="bg-[#090d16] border border-white/15 rounded-xl px-3 py-2 text-xs text-white outline-none"
            />
            <input
              type="number"
              value={newAddPrecio}
              onChange={(e) => setNewAddPrecio(e.target.value)}
              placeholder={`Precio (${countryMeta.monedaCodigo})`}
              className="bg-[#090d16] border border-white/15 rounded-xl px-3 py-2 text-xs text-white outline-none"
            />
            <button
              type="button"
              onClick={handleAddAddon}
              className="py-2 px-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-300 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <FaPlus /> Sumar Extra
            </button>
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={() => updateAndPersist(draft)}
            className="py-3 px-6 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-xs sm:text-sm flex items-center gap-2 cursor-pointer shadow-lg shadow-emerald-500/20"
          >
            <FaSave />
            <span>Guardar Cambios</span>
          </button>
        </div>
      </div>
    </div>
  );
}
