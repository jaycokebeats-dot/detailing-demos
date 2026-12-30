"use client";

import { useEffect, useMemo, useState } from "react";
import {
  FiCalendar,
  FiCheck,
  FiCopy,
  FiFileText,
  FiPlus,
  FiRotateCcw,
  FiTrash2,
  FiX,
} from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import type { Business, ServiceItem } from "@/data/business-helpers";
import type { ClienteFrecuente, PresupuestoGuardado } from "@/lib/taller-sync";
import { filtrarClientesSugeridos } from "@/lib/taller-sync";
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
  serviciosCatalogo?: ServiceItem[];
  clientesSugeridos?: ClienteFrecuente[];
  onChangeServiciosCatalogo?: (next: ServiceItem[]) => void;
  onSavePresupuesto: (presupuesto: PresupuestoGuardado, goToTaller?: boolean) => void;
  onShowToast: (msg: string) => void;
  showCondicionesForm?: boolean;
}

function parseNumericPrice(str: string): number {
  if (!str) return 0;
  const digits = str.replace(/[^\d]/g, "");
  return digits ? parseInt(digits, 10) : 0;
}

export default function PresupuestoModule({
  biz,
  country,
  serviciosCatalogo,
  clientesSugeridos = [],
  onChangeServiciosCatalogo,
  onSavePresupuesto,
  onShowToast,
  showCondicionesForm = false,
}: PresupuestoModuleProps) {
  const config = SUITE_COUNTRIES[country];

  const [clienteNombre, setClienteNombre] = useState("");
  const [showClienteSug, setShowClienteSug] = useState(false);
  const [clienteTelefono, setClienteTelefono] = useState("");
  const [vehiculoModelo, setVehiculoModelo] = useState("");
  const [vehiculoTamanio, setVehiculoTamanio] = useState("mediano");
  const [tiempoEstimado, setTiempoEstimado] = useState("");
  const [garantia, setGarantia] = useState("");
  const [formaPago, setFormaPago] = useState("");
  const [notasExtras, setNotasExtras] = useState("");
  const [serviciosState, setServiciosState] = useState<SelectedServiceState[]>([]);
  const [copied, setCopied] = useState(false);
  const [addingService, setAddingService] = useState(false);
  const [newSrvNombre, setNewSrvNombre] = useState("");
  const [newSrvPrecio, setNewSrvPrecio] = useState("");

  const [draftId, setDraftId] = useState<string>(() => `suite-pres-${Date.now()}`);
  const [folio, setFolio] = useState<string>("PRE-264810");
  const [fechaEmision, setFechaEmision] = useState<string>("");

  const effectiveCatalog = useMemo(
    () =>
      serviciosCatalogo && serviciosCatalogo.length > 0
        ? serviciosCatalogo
        : biz.servicios || config.serviciosDemo,
    [serviciosCatalogo, biz.servicios, config.serviciosDemo]
  );

  const initServices = (servicios: ServiceItem[], preserveSelection: boolean = false) => {
    setServiciosState((prev) => {
      const prevByName = new Map(prev.map((p) => [p.nombre.toLowerCase(), p]));
      return servicios.map((s, idx) => {
        const num = parseNumericPrice(s.precio || "");
        const prevItem = preserveSelection ? prevByName.get(s.nombre.toLowerCase()) : undefined;
        return {
          nombre: s.nombre,
          precioNum: num,
          precioManual: num > 0 ? num.toString() : "",
          detalle: prevItem ? prevItem.detalle : "",
          descripcion: s.descripcion || "",
          proteccion: s.proteccion || "",
          activo: prevItem ? prevItem.activo : idx === 0,
        };
      });
    });
  };

  useEffect(() => {
    initServices(effectiveCatalog, serviciosState.length > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [country, effectiveCatalog]);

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
    const saludo = clienteNombre.trim() ? `Hola ${clienteNombre.trim()},` : `Hola,`;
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
      ? `${saludo} te comparto la *cotización*${infoAuto} en *${nombreTaller}*:\n`
      : `${saludo} te paso el *presupuesto*${infoAuto} en *${nombreTaller}*:\n`;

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
        ? `\nAvisame cualquier duda y coordinamos tu turno cuando quieras. Saludos!`
        : `\nQuedamos atentos para agendar tu cita cuando gustes. Saludos!`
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
      id: draftId,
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

  const syncCatalogFromList = (list: SelectedServiceState[]) => {
    if (!onChangeServiciosCatalogo) return;
    const mapped: ServiceItem[] = list.map((s) => ({
      nombre: s.nombre,
      precio: s.precioManual || (s.precioNum > 0 ? String(s.precioNum) : "0"),
      descripcion: s.descripcion || "",
      proteccion: s.proteccion || "",
    }));
    onChangeServiciosCatalogo(mapped);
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
      syncCatalogFromList(next);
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

  const handleConfirmAddService = () => {
    const cleanNombre = newSrvNombre.trim();
    if (!cleanNombre) return;
    const cleanPrecio = newSrvPrecio.replace(/[^\d]/g, "");
    const parsedPrecio = cleanPrecio ? parseInt(cleanPrecio, 10) : 0;
    setServiciosState((prev) => {
      const next = [
        ...prev,
        {
          nombre: cleanNombre,
          precioNum: parsedPrecio,
          precioManual: cleanPrecio,
          detalle: "",
          descripcion: "Tratamiento personalizado según estado y requerimiento de la unidad.",
          proteccion: "",
          activo: true,
        },
      ];
      syncCatalogFromList(next);
      return next;
    });
    setNewSrvNombre("");
    setNewSrvPrecio("");
    setAddingService(false);
    onShowToast("Tratamiento guardado en tu lista");
  };

  const handleDeleteService = (index: number) => {
    setServiciosState((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((_, i) => i !== index);
      syncCatalogFromList(next);
      return next;
    });
    onShowToast("Tratamiento quitado de tu lista");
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
      onShowToast("Mensaje copiado y guardado en Agenda y Caja");
      setTimeout(() => setCopied(false), 3000);
    }
  };

  const handleGuardarYAgendar = () => {
    const obj = buildPresupuestoObj();
    if (!obj) {
      onShowToast("Seleccioná al menos un servicio o completá el auto primero.");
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
    setDraftId(`suite-pres-${Date.now()}`);
    const prefix = config.terminoCotizacion === "Cotización" ? "COT" : "PRE";
    const year = new Date().getFullYear().toString().slice(-2);
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    setFolio(`${prefix}-${year}${randomNum}`);
    initServices(effectiveCatalog, false);
    onShowToast("Formulario limpio para un nuevo presupuesto");
  };

  return (
    <div>
      {/* =========================================================================
          VISTA INTERACTIVA EN PANTALLA — DARK LUXURY
         ========================================================================= */}
      <div className="screen-only print:hidden max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Subcabecera minimalista */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-lg sm:text-xl font-semibold text-white tracking-tight">
                Generador de {config.terminoCotizacionPlural}
              </h2>
              <span className="text-[11px] font-mono text-zinc-500 px-2 py-0.5 rounded-md bg-[#111113] border border-white/[0.07]">
                {folio}
              </span>
            </div>
            <p className="text-xs text-zinc-500 mt-0.5">
              {country === "AR"
                ? "Tildá tratamientos, ajustá valores y descargá el PDF o mandalo por WhatsApp."
                : "Selecciona tratamientos, ajusta valores y descarga el PDF o envíalo por WhatsApp."}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResetForm}
              className="h-9 px-3.5 rounded-xl bg-[#111113] hover:bg-white/[0.06] border border-white/[0.08] text-zinc-300 hover:text-white text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <FiRotateCcw className="w-3.5 h-3.5" />
              <span>Limpiar</span>
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="h-9 px-4 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 font-semibold text-xs transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <FiFileText className="w-3.5 h-3.5" />
              <span>Ver / Descargar PDF</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* COLUMNA IZQUIERDA: FORMULARIO (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            {/* PASO 1: CLIENTE Y VEHÍCULO */}
            <div className="bg-[#111113] border border-white/[0.07] rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2.5 border-b border-white/[0.06] pb-3">
                <span className="w-5 h-5 rounded-full bg-white text-zinc-950 text-[11px] font-semibold flex items-center justify-center">
                  1
                </span>
                <span className="font-semibold text-sm text-white tracking-tight">
                  Cliente y {config.terminoVehiculo.toLowerCase()}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="relative">
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                    Nombre del cliente
                  </label>
                  <input
                    type="text"
                    autoComplete="off"
                    value={clienteNombre}
                    onFocus={() => setShowClienteSug(true)}
                    onBlur={() => setTimeout(() => setShowClienteSug(false), 120)}
                    onChange={(e) => {
                      setClienteNombre(e.target.value);
                      setShowClienteSug(true);
                    }}
                    placeholder="Martín Gómez"
                    className="w-full bg-[#09090b] border border-white/[0.1] focus:border-white/40 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none transition-colors"
                  />
                  {showClienteSug &&
                    (() => {
                      const matches = filtrarClientesSugeridos(clientesSugeridos, clienteNombre);
                      if (matches.length === 0) return null;
                      return (
                        <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-[#141417] border border-white/[0.12] rounded-xl shadow-2xl overflow-hidden">
                          <div className="px-3 py-1.5 text-[10px] font-medium text-zinc-500 border-b border-white/[0.06] uppercase tracking-wider">
                            Clientes guardados
                          </div>
                          {matches.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                setClienteNombre(c.nombre);
                                if (c.telefono) setClienteTelefono(c.telefono);
                                if (c.vehiculo) setVehiculoModelo(c.vehiculo);
                                setShowClienteSug(false);
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-white/[0.07] transition-colors border-b border-white/[0.04] last:border-b-0 cursor-pointer"
                            >
                              <div className="text-xs font-medium text-white truncate">
                                {c.nombre}
                              </div>
                              <div className="text-[11px] text-zinc-400 truncate">
                                {[c.vehiculo, c.telefono].filter(Boolean).join(" · ") ||
                                  "Sin más datos"}
                              </div>
                            </button>
                          ))}
                        </div>
                      );
                    })()}
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                    WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={clienteTelefono}
                    onChange={(e) => setClienteTelefono(e.target.value)}
                    placeholder={config.placeholderTelefono}
                    className="w-full bg-[#09090b] border border-white/[0.1] focus:border-white/40 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none transition-colors"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                    Marca y modelo del {config.terminoVehiculo.toLowerCase()}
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
                    className="w-full bg-[#09090b] border border-white/[0.1] focus:border-white/40 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-2">
                  Segmento / tamaño
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {config.tamanios.map((t) => {
                    const isSelected = vehiculoTamanio === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setVehiculoTamanio(t.id)}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? "bg-white text-zinc-950 border-white"
                            : "bg-[#09090b] text-zinc-200 border-white/[0.07] hover:border-white/25"
                        }`}
                      >
                        <div
                          className={`text-xs font-semibold ${
                            isSelected ? "text-zinc-950" : "text-white"
                          }`}
                        >
                          {t.label}
                        </div>
                        <div
                          className={`text-[10px] mt-0.5 truncate ${
                            isSelected ? "text-zinc-600" : "text-zinc-500"
                          }`}
                        >
                          {t.ejemplos}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* PASO 2: SERVICIOS Y PRECIOS */}
            <div className="bg-[#111113] border border-white/[0.07] rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-white text-zinc-950 text-[11px] font-semibold flex items-center justify-center">
                    2
                  </span>
                  <span className="font-semibold text-sm text-white tracking-tight">
                    Servicios y valores ({config.monedaCodigo})
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setAddingService((v) => !v)}
                  className="text-xs font-medium text-zinc-200 hover:text-white bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  {addingService ? <FiX className="w-3.5 h-3.5" /> : <FiPlus className="w-3.5 h-3.5" />}
                  <span>{addingService ? "Cerrar" : "Agregar servicio"}</span>
                </button>
              </div>

              {addingService && (
                <div className="bg-[#09090b] border border-white/[0.12] rounded-xl p-3.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <input
                    type="text"
                    value={newSrvNombre}
                    onChange={(e) => setNewSrvNombre(e.target.value)}
                    placeholder="Nombre del tratamiento (ej: Pulido de ópticas)"
                    className="flex-1 bg-[#111113] border border-white/[0.1] rounded-lg px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/40"
                  />
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1 sm:w-36">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-zinc-500 font-mono">
                        {config.monedaSimbolo}
                      </span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={newSrvPrecio}
                        onChange={(e) => setNewSrvPrecio(e.target.value)}
                        placeholder="Precio"
                        className="w-full bg-[#111113] border border-white/[0.1] rounded-lg pl-7 pr-3 py-2 text-xs font-mono text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/40"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleConfirmAddService}
                      className="px-3.5 py-2 rounded-lg bg-white hover:bg-zinc-200 text-zinc-950 font-semibold text-xs cursor-pointer shrink-0 transition-colors"
                    >
                      Guardar
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                {serviciosState.map((srv, idx) => (
                  <div
                    key={idx}
                    className={`p-3.5 rounded-xl border transition-all ${
                      srv.activo
                        ? "bg-[#16161a] border-white/40"
                        : "bg-[#09090b]/70 border-white/[0.06] opacity-60 hover:opacity-85"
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
                          className="w-4 h-4 rounded border-zinc-600 bg-zinc-900 cursor-pointer accent-white shrink-0"
                        />
                        <span className="text-xs sm:text-sm font-medium text-white">
                          {srv.nombre}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                        <span className="text-xs text-zinc-500 font-mono">
                          {config.monedaSimbolo}
                        </span>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={srv.precioManual}
                          onChange={(e) => handlePriceChange(idx, e.target.value)}
                          placeholder="0"
                          className={`w-28 sm:w-32 bg-[#09090b] border rounded-lg px-3 py-1.5 text-xs sm:text-sm font-mono font-semibold text-right outline-none ${
                            srv.activo
                              ? "border-white/20 text-white focus:border-white/50"
                              : "border-white/[0.08] text-zinc-300 focus:border-white/40"
                          }`}
                        />
                        {serviciosState.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleDeleteService(idx)}
                            title="Quitar tratamiento de tu lista"
                            className="p-1.5 rounded-lg text-zinc-500 hover:text-red-300 hover:bg-red-500/10 transition-colors cursor-pointer"
                          >
                            <FiTrash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {srv.activo && (
                      <div className="mt-2.5 pt-2.5 border-t border-white/[0.06] pl-7">
                        <input
                          type="text"
                          value={srv.detalle}
                          onChange={(e) => handleDetailChange(idx, e.target.value)}
                          placeholder="Aclaración opcional (ej: incluye descontaminado y sellado de cristales)"
                          className="w-full bg-[#09090b] border border-white/[0.08] focus:border-white/30 rounded-lg px-3 py-1.5 text-[11px] text-zinc-200 placeholder:text-zinc-600 focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* PASO 3: CONDICIONES OPCIONALES (oculto por defecto para mantener UX directa en el video) */}
            {showCondicionesForm && (
              <div className="bg-[#111113] border border-white/[0.07] rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex items-center gap-2.5 border-b border-white/[0.06] pb-3">
                  <span className="w-5 h-5 rounded-full bg-white/[0.12] text-white text-[11px] font-semibold flex items-center justify-center">
                    3
                  </span>
                  <span className="font-semibold text-sm text-white tracking-tight">
                    Plazo, garantía y condiciones (opcional)
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                      Tiempo estimado
                    </label>
                    <input
                      type="text"
                      value={tiempoEstimado}
                      onChange={(e) => setTiempoEstimado(e.target.value)}
                      placeholder="Ej: 24 a 48 hs"
                      className="w-full bg-[#09090b] border border-white/[0.1] focus:border-white/40 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white placeholder:text-zinc-600 focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {config.tiemposSugeridos.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setTiempoEstimado(t)}
                          className="text-[10px] bg-[#09090b] hover:bg-white/[0.06] text-zinc-400 hover:text-white px-2 py-0.5 rounded-md border border-white/[0.07] cursor-pointer transition-colors"
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                      Garantía
                    </label>
                    <input
                      type="text"
                      value={garantia}
                      onChange={(e) => setGarantia(e.target.value)}
                      placeholder="Ej: Garantía escrita por 3 años"
                      className="w-full bg-[#09090b] border border-white/[0.1] focus:border-white/40 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white placeholder:text-zinc-600 focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                      Medios de pago / beneficio
                    </label>
                    <input
                      type="text"
                      value={formaPago}
                      onChange={(e) => setFormaPago(e.target.value)}
                      placeholder="Ej: Efectivo, Transferencia o Tarjeta"
                      className="w-full bg-[#09090b] border border-white/[0.1] focus:border-white/40 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white placeholder:text-zinc-600 focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {config.formasPagoSugeridas.map((fp) => (
                        <button
                          key={fp}
                          type="button"
                          onClick={() => setFormaPago(fp)}
                          className="text-[10px] bg-[#09090b] hover:bg-white/[0.06] text-zinc-400 hover:text-white px-2 py-0.5 rounded-md border border-white/[0.07] cursor-pointer transition-colors"
                        >
                          {fp}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                      Nota adicional
                    </label>
                    <input
                      type="text"
                      value={notasExtras}
                      onChange={(e) => setNotasExtras(e.target.value)}
                      placeholder="Ej: Incluye lavado de cortesía exterior al entregar."
                      className="w-full bg-[#09090b] border border-white/[0.1] focus:border-white/40 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white placeholder:text-zinc-600 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* COLUMNA DERECHA: TOTAL, PDF Y WHATSAPP (5 cols) */}
          <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-28">
            <div className="bg-[#111113] border border-white/[0.1] rounded-2xl p-5 sm:p-6 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider">
                  Total {config.terminoCotizacion.toLowerCase()} ({config.monedaCodigo})
                </span>
                <span className="text-[11px] font-mono bg-white/[0.06] text-zinc-300 border border-white/[0.08] px-2.5 py-0.5 rounded-full">
                  {serviciosActivos.length === 1
                    ? "1 servicio"
                    : `${serviciosActivos.length} servicios`}
                </span>
              </div>

              <div className="text-3xl sm:text-4xl font-semibold text-white font-mono tracking-tight">
                {formatAmount(totalCotizado)}
              </div>

              {/* Botón principal: Blanco Puro Dark Luxury */}
              <button
                type="button"
                onClick={handlePrintPdf}
                className="w-full py-3.5 rounded-xl font-semibold text-sm transition-colors cursor-pointer flex items-center justify-center gap-2 bg-white hover:bg-zinc-200 text-zinc-950"
              >
                <FiFileText className="w-4 h-4 shrink-0" />
                <span>Generar {config.terminoCotizacion} PDF con Logo</span>
              </button>

              {/* Botón WhatsApp limpio */}
              <a
                href={whatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  const obj = buildPresupuestoObj();
                  if (obj) onSavePresupuesto(obj, false);
                }}
                className="w-full py-3 rounded-xl font-medium text-sm transition-colors cursor-pointer flex items-center justify-center gap-2 bg-white/[0.06] hover:bg-white/[0.11] border border-white/[0.1] text-white"
              >
                <FaWhatsapp className="text-base text-emerald-400 shrink-0" />
                <span>
                  Enviar por WhatsApp{clienteNombre.trim() ? ` a ${clienteNombre.trim()}` : ""}
                </span>
              </a>

              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={handleCopyMessage}
                  className="py-2.5 px-3 rounded-xl font-medium text-xs bg-[#09090b] hover:bg-white/[0.06] border border-white/[0.08] text-zinc-300 hover:text-white transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  {copied ? (
                    <>
                      <FiCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Copiado</span>
                    </>
                  ) : (
                    <>
                      <FiCopy className="w-3.5 h-3.5 text-zinc-400" />
                      <span>Copiar texto</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleGuardarYAgendar}
                  className="py-2.5 px-3 rounded-xl font-medium text-xs bg-[#09090b] hover:bg-white/[0.06] border border-white/[0.08] text-zinc-300 hover:text-white transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <FiCalendar className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Pasar a agenda</span>
                </button>
              </div>
            </div>

            {/* Vista previa mensaje WhatsApp sobria */}
            <div className="bg-[#111113] border border-white/[0.07] rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-2.5 mb-3 text-xs">
                <span className="font-medium text-zinc-300 flex items-center gap-1.5">
                  <FaWhatsapp className="text-emerald-400" />
                  <span>Vista previa del mensaje</span>
                </span>
                <span className="text-[10px] text-zinc-500">WhatsApp</span>
              </div>
              <div className="bg-[#09090b] border border-white/[0.06] text-zinc-300 rounded-xl p-3.5 text-xs leading-relaxed whitespace-pre-wrap">
                {whatsAppMessage}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================================
          PDF IMPRESO A4: BLANCO LIMPIO, CON LOGO Y SIN RENGLONES DE FIRMA (INTACTO)
         ========================================================================= */}
      <div className="print-document hidden print:block bg-white text-slate-900 font-sans">
        <div className="flex items-center justify-between gap-6 pb-5 mb-6 border-b-2 border-slate-200">
          <div className="flex items-center gap-4">
            {(biz.logo_pdf_url || biz.logo_url) && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={biz.logo_pdf_url || biz.logo_url}
                alt={biz.nombre}
                className="h-16 w-auto max-w-[240px] object-contain"
              />
            )}
            <div>
              {!(biz.logo_pdf_url || biz.logo_url) && (
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                  {biz.nombre}
                </h1>
              )}
              <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                {config.terminoCotizacion} de Estética Vehicular
              </p>
              <div className="text-[11px] text-slate-500 mt-1 space-y-0.5">
                {biz.direccion && <div>{biz.direccion}</div>}
                <div className="flex items-center gap-3 flex-wrap">
                  {biz.telefono && <span>Tel: {biz.telefono}</span>}
                  {biz.instagram && <span>@{biz.instagram.replace(/^@/, "")}</span>}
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
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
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

        <div className="print-page-break-avoid flex items-stretch justify-between gap-6 mb-6">
          <div className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs text-slate-600 space-y-1.5">
            {garantia.trim() && (
              <div>
                <strong className="text-slate-800">Garantía:</strong> {garantia.trim()}
              </div>
            )}
            <div>
              <strong className="text-slate-800">Medios de pago:</strong>{" "}
              {formaPago.trim() || "Efectivo, Transferencia o Tarjeta"}
            </div>
            {notasExtras.trim() && (
              <div>
                <strong className="text-slate-800">Nota:</strong> {notasExtras.trim()}
              </div>
            )}
            {!garantia.trim() && !notasExtras.trim() && (
              <div className="text-slate-500">
                Incluye revisión final de calidad e instrucciones de cuidado post-tratamiento al retirar la unidad.
              </div>
            )}
          </div>

          <div className="w-[240px] bg-zinc-950 text-white rounded-2xl p-4 flex flex-col justify-center text-right">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              Total {config.terminoCotizacion}
            </span>
            <span className="text-2xl font-black font-mono tracking-tight mt-1 text-white">
              {formatAmount(totalCotizado)}
            </span>
            <span className="text-[10px] text-zinc-400 mt-0.5">
              Moneda: {config.monedaCodigo}
            </span>
          </div>
        </div>

        <div className="print-page-break-avoid pt-4 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
          <span>
            Gracias por confiar en <strong className="text-slate-800">{biz.nombre}</strong>. Para reservar tu{" "}
            {config.terminoTurno.toLowerCase()}, respondé por WhatsApp{biz.telefono ? ` al ${biz.telefono}` : ""}.
          </span>
          <span className="font-mono text-[10px] text-slate-400">{folio}</span>
        </div>
      </div>
    </div>
  );
}
