"use client";

import { useEffect, useMemo, useState } from "react";
import { FaWhatsapp, FaCopy, FaFilePdf, FaCheck, FaCalendarCheck, FaPlus } from "react-icons/fa";
import type { Business, ServiceItem } from "@/data/business-helpers";
import type { PresupuestoGuardado } from "@/lib/taller-sync";
import {
  SUITE_COUNTRIES,
  SuiteCountryCode,
  cleanSuitePhone,
  formatSuiteMoney,
} from "./sistema-config";

interface SelectedServiceState {
  nombre: string;
  precioNum: number;
  precioManual: string;
  detalle: string;
  descripcion: string;
  proteccion: string;
  activo: boolean;
}

interface PresupuestoModuleProps {
  biz: Business;
  country: SuiteCountryCode;
  onSavePresupuesto: (presupuesto: PresupuestoGuardado, goToTaller?: boolean) => void;
  onShowToast: (msg: string) => void;
}

function parseNumericPrice(str: string): number {
  if (!str) return 0;
  const digits = str.replace(/[^\d]/g, "");
  return digits ? parseInt(digits, 10) : 0;
}

export default function PresupuestoModule({
  biz,
  country,
  onSavePresupuesto,
  onShowToast,
}: PresupuestoModuleProps) {
  const config = SUITE_COUNTRIES[country];

  const [clienteNombre, setClienteNombre] = useState("");
  const [clienteTelefono, setClienteTelefono] = useState("");
  const [vehiculoModelo, setVehiculoModelo] = useState("");
  const [vehiculoTamanio, setVehiculoTamanio] = useState("mediano");
  const [tiempoEstimado, setTiempoEstimado] = useState("");
  const [garantia, setGarantia] = useState("");
  const [formaPago, setFormaPago] = useState("");
  const [notasExtras, setNotasExtras] = useState("");
  const [serviciosState, setServiciosState] = useState<SelectedServiceState[]>([]);
  const [copied, setCopied] = useState(false);

  const [folio, setFolio] = useState<string>("PRE-264810");
  const [fechaEmision, setFechaEmision] = useState<string>("");

  const initServices = (servicios: ServiceItem[]) => {
    const list: SelectedServiceState[] = servicios.map((s, idx) => {
      const num = parseNumericPrice(s.precio || "");
      return {
        nombre: s.nombre,
        precioNum: num,
        precioManual: num > 0 ? num.toString() : "",
        detalle: "",
        descripcion: s.descripcion || "",
        proteccion: s.proteccion || "",
        activo: idx === 0,
      };
    });
    setServiciosState(list);
  };

  useEffect(() => {
    initServices(biz.servicios || config.serviciosDemo);
  }, [country, biz.servicios, config.serviciosDemo]);

  useEffect(() => {
    const prefix = config.terminoCotizacion === "Cotización" ? "COT" : "PRE";
    const year = new Date().getFullYear().toString().slice(-2);
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    setFolio(`${prefix}-${year}${randomNum}`);

    const today = new Date();
    setFechaEmision(
      today.toLocaleDateString("es-ES", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    );
  }, [config.terminoCotizacion]);

  const totalCotizado = useMemo(() => {
    return serviciosState
      .filter((s) => s.activo)
      .reduce((acc, s) => acc + (s.precioNum || 0), 0);
  }, [serviciosState]);

  const formatAmount = (amount: number) => {
    if (!amount || amount <= 0) return "A coordinar";
    return formatSuiteMoney(amount, country);
  };

  const selectedTamanioObj = useMemo(() => {
    return config.tamanios.find((t) => t.id === vehiculoTamanio) || config.tamanios[1];
  }, [config, vehiculoTamanio]);

  const serviciosActivos = useMemo(
    () => serviciosState.filter((s) => s.activo),
    [serviciosState]
  );

  const whatsAppMessage = useMemo(() => {
    const nombreTaller = biz.nombre || "Apex Detail Studio";
    const saludo = clienteNombre.trim() ? `¡Hola ${clienteNombre.trim()}!` : `¡Hola!`;
    const infoAuto = vehiculoModelo.trim()
      ? ` para tu *${vehiculoModelo.trim()}* (${selectedTamanioObj.label})`
      : ``;

    const lineasServicios =
      serviciosActivos.length > 0
        ? serviciosActivos
            .map((s) => {
              const precioFormatted = formatAmount(s.precioNum);
              const extra = s.detalle.trim() ? ` _(${s.detalle.trim()})_` : "";
              return `• *${s.nombre}:* ${precioFormatted}${extra}`;
            })
            .join("\n")
        : `• A coordinar según evaluación en el estudio.`;

    const esCotizacion = config.terminoCotizacion.toLowerCase() === "cotización";
    const intro = esCotizacion
      ? `${saludo} Te comparto la *cotización*${infoAuto} en *${nombreTaller}*:\n`
      : `${saludo} Te paso el *presupuesto*${infoAuto} en *${nombreTaller}*:\n`;

    const bloques: string[] = [
      intro,
      `*SERVICIOS INCLUIDOS:*`,
      lineasServicios,
      `\n*TOTAL:* *${formatAmount(totalCotizado)}*`,
    ];

    if (tiempoEstimado.trim()) bloques.push(`• Tiempo estimado: ${tiempoEstimado.trim()}`);
    if (garantia.trim()) bloques.push(`• Garantía: ${garantia.trim()}`);
    if (formaPago.trim()) bloques.push(`• Forma de pago: ${formaPago.trim()}`);
    if (notasExtras.trim()) bloques.push(`• Nota: ${notasExtras.trim()}`);

    bloques.push(
      country === "AR"
        ? `\nAvisame cualquier duda y coordinamos tu turno cuando quieras. ¡Saludos!`
        : `\nQuedamos atentos para agendar tu cita cuando gustes. ¡Saludos!`
    );

    return bloques.join("\n");
  }, [
    biz.nombre,
    clienteNombre,
    vehiculoModelo,
    selectedTamanioObj,
    serviciosActivos,
    totalCotizado,
    tiempoEstimado,
    garantia,
    formaPago,
    notasExtras,
    config.terminoCotizacion,
    country,
  ]);

  const whatsAppUrl = useMemo(() => {
    const cleaned = cleanSuitePhone(clienteTelefono, country);
    const encoded = encodeURIComponent(whatsAppMessage);
    return cleaned ? `https://wa.me/${cleaned}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
  }, [clienteTelefono, country, whatsAppMessage]);

  const buildPresupuestoObj = (): PresupuestoGuardado | null => {
    if (serviciosActivos.length === 0 && !clienteNombre.trim() && !vehiculoModelo.trim()) {
      return null;
    }
    return {
      id: `suite-pres-${Date.now()}`,
      fechaCreacion: new Date().toISOString(),
      cliente: clienteNombre.trim() || "Cliente Nuevo",
      telefono: clienteTelefono.trim(),
      vehiculo: vehiculoModelo.trim() || `${config.terminoVehiculo} (${selectedTamanioObj.label})`,
      tamanio: vehiculoTamanio,
      servicios: serviciosActivos.map((s) => `${s.nombre} (${formatAmount(s.precioNum)})`),
      monto: totalCotizado,
      estado: "pendiente",
      notas: notasExtras.trim() || undefined,
    };
  };

  const handleToggleService = (index: number) => {
    setServiciosState((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], activo: !next[index].activo };
      return next;
    });
  };

  const handlePriceChange = (index: number, val: string) => {
    const cleanNum = val.replace(/[^\d]/g, "");
    const parsed = cleanNum ? parseInt(cleanNum, 10) : 0;
    setServiciosState((prev) => {
      const next = [...prev];
      next[index] = {
        ...next[index],
        precioManual: cleanNum,
        precioNum: parsed,
      };
      return next;
    });
  };

  const handleDetailChange = (index: number, val: string) => {
    setServiciosState((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], detalle: val };
      return next;
    });
  };

  const handleAddCustomService = () => {
    const customNombre = prompt(
      "Nombre del servicio extra (Ej: Pulido de Ópticas, Sellado de Llantas):"
    );
    if (!customNombre || !customNombre.trim()) return;
    setServiciosState((prev) => [
      ...prev,
      {
        nombre: customNombre.trim(),
        precioNum: 0,
        precioManual: "",
        detalle: "",
        descripcion: "Servicio personalizado según estado y requerimiento de la unidad.",
        proteccion: "",
        activo: true,
      },
    ]);
  };

  const handlePrintPdf = () => {
    const obj = buildPresupuestoObj();
    if (obj) onSavePresupuesto(obj, false);
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const handleCopyMessage = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(whatsAppMessage);
      setCopied(true);
      const obj = buildPresupuestoObj();
      if (obj) onSavePresupuesto(obj, false);
      onShowToast("✨ ¡Mensaje copiado y guardado en Taller & Caja!");
      setTimeout(() => setCopied(false), 3000);
    }
  };

  const handleGuardarYAgendar = () => {
    const obj = buildPresupuestoObj();
    if (!obj) {
      onShowToast("⚠️ Seleccioná al menos un servicio o completá el auto primero.");
      return;
    }
    onSavePresupuesto(obj, true);
  };

  const handleResetForm = () => {
    setClienteNombre("");
    setClienteTelefono("");
    setVehiculoModelo("");
    setVehiculoTamanio("mediano");
    setTiempoEstimado("");
    setGarantia("");
    setFormaPago("");
    setNotasExtras("");
    initServices(biz.servicios || config.serviciosDemo);
    onShowToast("🔄 Formulario limpio para un nuevo presupuesto.");
  };

  return (
    <div>
      {/* =========================================================================
          VISTA INTERACTIVA EN PANTALLA
         ========================================================================= */}
      <div className="screen-only print:hidden max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Subcabecera rápida del módulo */}
        <div className="bg-[#111726] border border-sky-500/20 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30">
                Módulo 1 · {config.terminoCotizacion} PDF & WhatsApp
              </span>
              <span className="text-xs text-slate-400 font-mono">{folio}</span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-white mt-1">
              Generador Rápido de {config.terminoCotizacion} con tu Logo
            </h2>
            <p className="text-xs text-slate-400">
              Seleccioná los tratamientos, ajustá precios en el momento y enviá el PDF limpio o el mensaje directo por WhatsApp.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={handleResetForm}
              className="bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition-all cursor-pointer"
            >
              🔄 Limpiar
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs px-4 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-lg shadow-sky-500/20"
            >
              <FaFilePdf className="size-3.5" />
              <span>Ver / Descargar PDF</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* COLUMNA IZQUIERDA: FORMULARIO (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            {/* PASO 1: CLIENTE Y VEHÍCULO */}
            <div className="bg-[#111726] border border-white/10 rounded-3xl p-5 sm:p-6 space-y-4 shadow-md">
              <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                <span className="w-6 h-6 rounded-full bg-sky-500/20 text-sky-300 text-xs font-extrabold flex items-center justify-center border border-sky-500/30">
                  1
                </span>
                <span className="font-bold text-sm text-white">
                  Datos del Cliente y {config.terminoVehiculo}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Nombre del Cliente
                  </label>
                  <input
                    type="text"
                    value={clienteNombre}
                    onChange={(e) => setClienteNombre(e.target.value)}
                    placeholder="Ej: Martín Gómez"
                    className="w-full bg-[#0b101b] border border-slate-700/80 focus:border-sky-400 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    WhatsApp / Celular
                  </label>
                  <input
                    type="tel"
                    value={clienteTelefono}
                    onChange={(e) => setClienteTelefono(e.target.value)}
                    placeholder={config.placeholderTelefono}
                    className="w-full bg-[#0b101b] border border-slate-700/80 focus:border-emerald-400 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Marca y Modelo del {config.terminoVehiculo}
                  </label>
                  <input
                    type="text"
                    value={vehiculoModelo}
                    onChange={(e) => setVehiculoModelo(e.target.value)}
                    placeholder={
                      country === "MX"
                        ? "Ej: Toyota Tacoma TRD / Mazda 3"
                        : country === "CO"
                        ? "Ej: Toyota Fortuner / Mazda CX-30"
                        : "Ej: Toyota Hilux SRX / VW Vento GLI"
                    }
                    className="w-full bg-[#0b101b] border border-slate-700/80 focus:border-sky-400 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">
                  Segmento / Tamaño
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {config.tamanios.map((t) => {
                    const isSelected = vehiculoTamanio === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setVehiculoTamanio(t.id)}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? "bg-sky-500/15 border-sky-400 shadow-md"
                            : "bg-[#0b101b] border-slate-800 hover:border-slate-700"
                        }`}
                      >
                        <div className="text-xs font-bold text-white">{t.label}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5 truncate">{t.ejemplos}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* PASO 2: SERVICIOS Y PRECIOS */}
            <div className="bg-[#111726] border border-white/10 rounded-3xl p-5 sm:p-6 space-y-4 shadow-md">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-sky-500/20 text-sky-300 text-xs font-extrabold flex items-center justify-center border border-sky-500/30">
                    2
                  </span>
                  <span className="font-bold text-sm text-white">
                    Servicios & Precios ({config.monedaCodigo})
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleAddCustomService}
                  className="text-xs font-bold text-sky-300 hover:text-white bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30 px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <FaPlus className="size-2.5" />
                  <span>Servicio Extra</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {serviciosState.map((srv, idx) => (
                  <div
                    key={idx}
                    className={`p-3.5 rounded-2xl border transition-all ${
                      srv.activo
                        ? "bg-[#162033] border-sky-500/40 shadow-sm"
                        : "bg-[#0b101b]/80 border-slate-800/80 opacity-65"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div
                        onClick={() => handleToggleService(idx)}
                        className="flex items-center gap-3 cursor-pointer flex-1 select-none"
                      >
                        <input
                          type="checkbox"
                          checked={srv.activo}
                          onChange={() => {}}
                          className="w-4 h-4 rounded border-slate-600 bg-slate-900 cursor-pointer accent-sky-400 shrink-0"
                        />
                        <span className="text-xs sm:text-sm font-bold text-white">
                          {srv.nombre}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                        <span className="text-xs text-slate-400 font-mono">
                          {config.monedaSimbolo}
                        </span>
                        <input
                          type="text"
                          value={srv.precioManual}
                          onChange={(e) => handlePriceChange(idx, e.target.value)}
                          placeholder="Precio"
                          disabled={!srv.activo}
                          className={`w-28 sm:w-32 bg-[#090d16] border rounded-xl px-3 py-1.5 text-xs sm:text-sm font-mono font-bold text-right ${
                            srv.activo
                              ? "border-sky-500/40 text-white focus:border-sky-400 focus:outline-none"
                              : "border-slate-800 text-slate-600"
                          }`}
                        />
                      </div>
                    </div>

                    {srv.activo && (
                      <div className="mt-2.5 pt-2 border-t border-white/10 pl-7">
                        <input
                          type="text"
                          value={srv.detalle}
                          onChange={(e) => handleDetailChange(idx, e.target.value)}
                          placeholder="Aclaración opcional (ej: incluye descontaminado y sellado de cristales)"
                          className="w-full bg-[#090d16] border border-slate-800 focus:border-sky-400/60 rounded-xl px-3 py-1.5 text-[11px] text-slate-200 placeholder:text-slate-500 focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* PASO 3: CONDICIONES OPCIONALES */}
            <div className="bg-[#111726] border border-white/10 rounded-3xl p-5 sm:p-6 space-y-4 shadow-md">
              <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                <span className="w-6 h-6 rounded-full bg-sky-500/20 text-sky-300 text-xs font-extrabold flex items-center justify-center border border-sky-500/30">
                  3
                </span>
                <span className="font-bold text-sm text-white">
                  Entrega, Garantía & Pago (Opcional)
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Tiempo Estimado
                  </label>
                  <input
                    type="text"
                    value={tiempoEstimado}
                    onChange={(e) => setTiempoEstimado(e.target.value)}
                    placeholder="Ej: 24 a 48 hs"
                    className="w-full bg-[#0b101b] border border-slate-700/80 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                  />
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {config.tiemposSugeridos.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTiempoEstimado(t)}
                        className="text-[10px] bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white px-2 py-0.5 rounded-lg border border-slate-800 cursor-pointer"
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Garantía
                  </label>
                  <input
                    type="text"
                    value={garantia}
                    onChange={(e) => setGarantia(e.target.value)}
                    placeholder="Ej: Garantía escrita por 3 años"
                    className="w-full bg-[#0b101b] border border-slate-700/80 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Forma de Pago / Beneficio
                  </label>
                  <input
                    type="text"
                    value={formaPago}
                    onChange={(e) => setFormaPago(e.target.value)}
                    placeholder="Ej: Efectivo, Transferencia o Tarjeta"
                    className="w-full bg-[#0b101b] border border-slate-700/80 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                  />
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {config.formasPagoSugeridas.map((fp) => (
                      <button
                        key={fp}
                        type="button"
                        onClick={() => setFormaPago(fp)}
                        className="text-[10px] bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white px-2 py-0.5 rounded-lg border border-slate-800 cursor-pointer"
                      >
                        {fp}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Nota adicional para el cliente
                  </label>
                  <input
                    type="text"
                    value={notasExtras}
                    onChange={(e) => setNotasExtras(e.target.value)}
                    placeholder="Ej: Incluye lavado de detalle exterior sin cargo al entregar."
                    className="w-full bg-[#0b101b] border border-slate-700/80 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* COLUMNA DERECHA: TOTAL, PDF Y WHATSAPP (5 cols) */}
          <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-24">
            <div className="bg-[#111726] border border-sky-500/25 rounded-3xl p-5 sm:p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Total {config.terminoCotizacion} ({config.monedaCodigo})
                </span>
                <span className="text-[11px] font-bold bg-sky-500/15 text-sky-300 border border-sky-500/30 px-2.5 py-0.5 rounded-full font-mono">
                  {serviciosActivos.length} servicio(s)
                </span>
              </div>

              <div className="text-3xl sm:text-4xl font-black text-white font-mono tracking-tight">
                {formatAmount(totalCotizado)}
              </div>

              {/* Botón principal: Descargar PDF con Logo */}
              <button
                type="button"
                onClick={handlePrintPdf}
                className="w-full py-3.5 rounded-2xl font-black text-sm sm:text-base transition-all cursor-pointer flex items-center justify-center gap-2.5 shadow-xl shadow-sky-950/50 active:scale-95 bg-sky-500 hover:bg-sky-400 text-slate-950"
              >
                <FaFilePdf className="size-4 shrink-0" />
                <span>Generar {config.terminoCotizacion} en PDF (con Logo)</span>
              </button>

              {/* Botón WhatsApp */}
              <a
                href={whatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  const obj = buildPresupuestoObj();
                  if (obj) onSavePresupuesto(obj, false);
                }}
                className="w-full py-3.5 rounded-2xl font-black text-sm transition-all cursor-pointer flex items-center justify-center gap-2.5 shadow-lg active:scale-95 bg-emerald-500 hover:bg-emerald-400 text-slate-950"
              >
                <FaWhatsapp className="size-5 shrink-0" />
                <span>
                  Enviar por WhatsApp{clienteNombre.trim() ? ` a ${clienteNombre.trim()}` : ""}
                </span>
              </a>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleCopyMessage}
                  className="py-2.5 px-3 rounded-xl font-bold text-xs bg-[#0b101b] hover:bg-slate-800 border border-slate-700 text-slate-200 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  {copied ? (
                    <>
                      <FaCheck className="size-3.5 text-emerald-400" />
                      <span className="text-emerald-400">¡Copiado!</span>
                    </>
                  ) : (
                    <>
                      <FaCopy className="size-3.5 text-slate-400" />
                      <span>Copiar Texto</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleGuardarYAgendar}
                  className="py-2.5 px-3 rounded-xl font-bold text-xs bg-[#0b101b] hover:bg-slate-800 border border-sky-500/40 text-sky-300 hover:text-white transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <FaCalendarCheck className="size-3.5 text-sky-400" />
                  <span>Pasar a Taller</span>
                </button>
              </div>
            </div>

            {/* Vista previa burbuja WhatsApp */}
            <div className="bg-[#0b141a] border border-[#202c33] rounded-3xl p-4 sm:p-5 shadow-xl">
              <div className="flex items-center justify-between border-b border-[#202c33] pb-2.5 mb-3 text-xs">
                <span className="font-bold text-emerald-400">📱 Vista Previa en WhatsApp</span>
                <span className="text-[10px] text-slate-400">Listo para enviar</span>
              </div>
              <div className="bg-[#005c4b] text-neutral-100 rounded-2xl rounded-tr-none p-3.5 text-xs leading-relaxed whitespace-pre-wrap shadow-md">
                {whatsAppMessage}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================================
          PDF REDISEÑADO: AMIGABLE A LA VISTA, CON LOGO Y SIN RENGLONES DE FIRMA
         ========================================================================= */}
      <div className="print-document hidden print:block bg-white text-slate-900 font-sans">
        {/* ENCABEZADO CON LOGO PROTAGONISTA */}
        <div className="flex items-center justify-between gap-6 pb-5 mb-6 border-b-2 border-slate-200">
          <div className="flex items-center gap-4">
            {biz.logo_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={biz.logo_url}
                alt={biz.nombre}
                className="h-16 w-auto max-w-[240px] object-contain"
              />
            )}
            <div>
              {!biz.logo_url && (
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                  {biz.nombre}
                </h1>
              )}
              <p className="text-xs font-bold text-sky-700 uppercase tracking-wider">
                {config.terminoCotizacion} de Estética Vehicular
              </p>
              <div className="text-[11px] text-slate-500 mt-1 space-y-0.5">
                {biz.direccion && <div>📍 {biz.direccion}</div>}
                <div className="flex items-center gap-3 flex-wrap">
                  {biz.telefono && <span>📞 {biz.telefono}</span>}
                  {biz.instagram && <span>📸 @{biz.instagram.replace(/^@/, "")}</span>}
                </div>
              </div>
            </div>
          </div>

          <div className="text-right bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 min-w-[175px]">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              {config.terminoCotizacion} N°
            </span>
            <span className="text-base font-black font-mono text-slate-900 block mt-0.5">
              {folio}
            </span>
            <span className="text-[11px] text-slate-500 block mt-0.5">{fechaEmision}</span>
          </div>
        </div>

        {/* TARJETA DE CLIENTE Y VEHÍCULO (AMIGABLE Y RESPIRADA) */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 mb-6">
          <div className="grid grid-cols-3 gap-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Preparado para
              </span>
              <span className="text-sm font-extrabold text-slate-900 block mt-0.5">
                {clienteNombre.trim() || "Cliente"}
              </span>
              {clienteTelefono.trim() && (
                <span className="text-[11px] text-slate-500 block">{clienteTelefono.trim()}</span>
              )}
            </div>

            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                {config.terminoVehiculo}
              </span>
              <span className="text-sm font-extrabold text-slate-900 block mt-0.5">
                {vehiculoModelo.trim() || "A confirmar"}
              </span>
              <span className="text-[11px] text-slate-500 block">{selectedTamanioObj.label}</span>
            </div>

            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Tiempo Estimado
              </span>
              <span className="text-sm font-bold text-slate-800 block mt-0.5">
                {tiempoEstimado.trim() || "A coordinar"}
              </span>
              <span className="text-[11px] text-slate-500 block">Validez: 15 días</span>
            </div>
          </div>
        </div>

        {/* LISTA MODERNA DE SERVICIOS */}
        <div className="mb-6">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-3">
            Detalle de Tratamientos Propuestos
          </h2>

          <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-200">
            {serviciosActivos.length === 0 ? (
              <div className="p-5 text-center text-xs text-slate-500">
                Sin servicios seleccionados.
              </div>
            ) : (
              serviciosActivos.map((srv, idx) => (
                <div key={idx} className="p-4 flex items-start justify-between gap-4 bg-white">
                  <div className="space-y-1 max-w-[74%]">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-extrabold text-slate-900">{srv.nombre}</span>
                      {srv.proteccion && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                          {srv.proteccion}
                        </span>
                      )}
                    </div>
                    {srv.descripcion && (
                      <p className="text-xs text-slate-600 leading-relaxed m-0">
                        {srv.descripcion}
                      </p>
                    )}
                    {srv.detalle.trim() && (
                      <p className="text-[11px] font-semibold text-slate-700 bg-slate-100 inline-block px-2.5 py-0.5 rounded-lg m-0">
                        Nota: {srv.detalle.trim()}
                      </p>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-base font-black font-mono text-slate-900">
                      {formatAmount(srv.precioNum)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* BLOQUE DE RESUMEN Y TOTAL */}
        <div className="print-page-break-avoid flex items-stretch justify-between gap-6 mb-6">
          <div className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs text-slate-600 space-y-1.5">
            {garantia.trim() && (
              <div>
                <strong className="text-slate-800">🛡️ Garantía:</strong> {garantia.trim()}
              </div>
            )}
            <div>
              <strong className="text-slate-800">💳 Medios de pago:</strong>{" "}
              {formaPago.trim() || "Efectivo, Transferencia o Tarjeta"}
            </div>
            {notasExtras.trim() && (
              <div>
                <strong className="text-slate-800">✨ Nota:</strong> {notasExtras.trim()}
              </div>
            )}
            {!garantia.trim() && !notasExtras.trim() && (
              <div className="text-slate-500">
                Incluye revisión final de calidad e instrucciones de cuidado post-tratamiento al retirar la unidad.
              </div>
            )}
          </div>

          <div className="w-[240px] bg-slate-900 text-white rounded-2xl p-4 flex flex-col justify-center text-right">
            <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
              Total {config.terminoCotizacion}
            </span>
            <span className="text-2xl font-black font-mono tracking-tight mt-1 text-white">
              {formatAmount(totalCotizado)}
            </span>
            <span className="text-[10px] text-slate-300 mt-0.5">
              Moneda: {config.monedaCodigo}
            </span>
          </div>
        </div>

        {/* PIE LIMPIO Y AMIGABLE (SIN FIRMAS) */}
        <div className="print-page-break-avoid pt-4 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
          <span>
            Gracias por confiar en <strong className="text-slate-800">{biz.nombre}</strong>. Para reservar tu{" "}
            {config.terminoTurno.toLowerCase()}, respondé por WhatsApp al {biz.telefono}.
          </span>
          <span className="font-mono text-[10px] text-slate-400">{folio}</span>
        </div>
      </div>
    </div>
  );
}
