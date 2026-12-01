"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import { FaCarSide, FaTruckPickup, FaWhatsapp } from "react-icons/fa6";
import {
  LuSparkles,
  LuShieldCheck,
  LuSun,
  LuCheck,
  LuPlus,
  LuTrash2,
  LuDroplets,
  LuWrench,
  LuSparkle,
  LuChevronUp,
  LuChevronDown,
} from "react-icons/lu";
import type { Business } from "@/data/business-helpers";

// 1. Tipos de Vehículos oficiales de The Zone
export type VehiculoTheZoneId = "auto" | "suv" | "camioneta";

export interface TipoVehiculoTheZone {
  id: VehiculoTheZoneId;
  label: string;
  sublabel: string;
  ejemplos: string;
  Icono: React.ComponentType<{ className?: string }>;
}

export const TIPOS_VEHICULO_THEZONE: TipoVehiculoTheZone[] = [
  {
    id: "auto",
    label: "Auto",
    sublabel: "Sedán o Hatchback",
    ejemplos: "Versa, Jetta, Civic, Mazda 3, Aveo, Swift",
    Icono: FaCarSide,
  },
  {
    id: "suv",
    label: "SUV",
    sublabel: "Camioneta Mediana / 2 Filas",
    ejemplos: "CR-V, RAV4, Sportage, CX-5, Tucson, Tiguan",
    Icono: FaCarSide,
  },
  {
    id: "camioneta",
    label: "Camioneta Grande",
    sublabel: "Pick-Up o 3 Filas",
    ejemplos: "Silverado, Sierra, Hilux, Tacoma, Tahoe, Suburban",
    Icono: FaTruckPickup,
  },
];

// 2. Categorías oficiales de The Zone (en el orden pedido por el cliente)
// 1) Paquetes de lavado, 2) Recubrimiento cerámico, 3) Películas automotrices, 4) Interiores, 5) Servicios de detallado
export type CategoriaTheZoneId =
  | "lavado"
  | "ceramico"
  | "peliculas"
  | "interiores"
  | "detallado";

export interface CategoriaTheZone {
  id: CategoriaTheZoneId;
  label: string;
  Icono: React.ComponentType<{ className?: string }>;
}

export const CATEGORIAS_THEZONE: CategoriaTheZone[] = [
  { id: "lavado", label: "Paquetes de Lavado", Icono: LuDroplets },
  { id: "ceramico", label: "Recubrimiento Cerámico", Icono: LuShieldCheck },
  { id: "peliculas", label: "Películas XPEL Prime", Icono: LuSun },
  { id: "interiores", label: "Detallado de Interiores", Icono: LuSparkles },
  { id: "detallado", label: "Servicios de Detallado", Icono: LuWrench },
];

// 3. Estructuras de datos para cada servicio
export interface ItemCotizado {
  id: string;
  categoria: CategoriaTheZoneId;
  nombre: string;
  variante?: string;
  precio: number | null; // null si es bajo cotización
}

export interface PaqueteLavado {
  id: string;
  numero: number;
  nombre: string;
  items: string[];
  precios: Record<VehiculoTheZoneId, number>;
}

export const PAQUETES_LAVADO: PaqueteLavado[] = [
  {
    id: "lavado-p1",
    numero: 1,
    nombre: "PAQUETE 1 - ESENCIAL",
    items: [
      "Lavado y secado exterior",
      "Cristales, rines y llantas",
      "Aspirado básico, tapetes de hule y plásticos.",
    ],
    precios: { auto: 200, suv: 250, camioneta: 300 },
  },
  {
    id: "lavado-p2",
    numero: 2,
    nombre: "PAQUETE 2 - MÁS BRILLO",
    items: [
      "Espuma activa y cera líquida",
      "Rines, llantas y brillo en plásticos",
      "Aspirado de interior y cajuela",
      "Tapetes, marcos de puertas y aroma.",
    ],
    precios: { auto: 350, suv: 400, camioneta: 450 },
  },
  {
    id: "lavado-p3",
    numero: 3,
    nombre: "PAQUETE 3 - A DETALLE",
    items: [
      "Lavado con microfibra y secado con soplado",
      "Rines descontaminados y tolvas limpias",
      "Cera líquida y restaurador de plásticos",
      "Limpieza de asientos de vinipiel o piel",
      "Aspirado detallado, vapor en plásticos y limpieza de marcos.",
    ],
    precios: { auto: 500, suv: 600, camioneta: 700 },
  },
];

export interface DuracionCeramico {
  id: string;
  duracion: string;
  precios: Record<VehiculoTheZoneId, number>;
}

export const DURACIONES_CERAMICO: DuracionCeramico[] = [
  { id: "ceramico-1", duracion: "1 AÑO", precios: { auto: 6000, suv: 7000, camioneta: 8000 } },
  { id: "ceramico-2", duracion: "2 AÑOS", precios: { auto: 7000, suv: 8000, camioneta: 9000 } },
  { id: "ceramico-5", duracion: "5 AÑOS", precios: { auto: 8000, suv: 9000, camioneta: 10000 } },
  { id: "ceramico-9", duracion: "9 AÑOS", precios: { auto: 10000, suv: 11000, camioneta: 12000 } },
];

export interface PeliculaXpel {
  id: string;
  numero: string;
  nombre: string;
  beneficio: string;
  especificaciones: string;
  precio: number;
}

export const PELICULAS_XPEL: PeliculaXpel[] = [
  {
    id: "xpel-antiasalto",
    numero: "01",
    nombre: "ANTIASALTO XPEL",
    beneficio: "Ayuda a retener fragmentos del cristal.",
    especificaciones: "IR 13% · Espesor 4 mil · Tonos: 5%, 20%, 35%, 50% · Garantía 5 años* · Sin parabrisas.",
    precio: 3500,
  },
  {
    id: "xpel-hp",
    numero: "02",
    nombre: "POLARIZADO HP",
    beneficio: "Menos deslumbramiento.",
    especificaciones: "IR 32% · Espesor 1.5 mil · Tonos: 5%, 20%, 35%, 50% · Garantía 5 años* · Sin parabrisas.",
    precio: 4000,
  },
  {
    id: "xpel-xr-black",
    numero: "03",
    nombre: "NANOCERÁMICA XR BLACK",
    beneficio: "Sin interferencia de señal.",
    especificaciones: "IR 78% · Espesor 1.5 mil · Tonos: 5%, 20%, 35%, 55%, 70% · Garantía durante la vida útil del vehículo* · Incluye parabrisas.",
    precio: 7500,
  },
  {
    id: "xpel-xr-plus",
    numero: "04",
    nombre: "NANOCERÁMICA XR PLUS",
    beneficio: "Mayor confort térmico.",
    especificaciones: "IR 98% · Espesor 1.5 – 2 mil · Tonos: 5%, 20%, 35%, 55%, 70% · Garantía durante la vida útil del vehículo* · Incluye parabrisas.",
    precio: 9900,
  },
];

export interface ServicioDetalladoIndividual {
  id: string;
  nombre: string;
  precios: Record<VehiculoTheZoneId, number | null>;
}

export const SERVICIOS_DETALLADO_LISTA: ServicioDetalladoIndividual[] = [
  { id: "motor-vapor", nombre: "Motor con vapor", precios: { auto: 500, suv: 500, camioneta: 500 } },
  { id: "descontaminado-cera", nombre: "Descontaminado y encerado", precios: { auto: 800, suv: 900, camioneta: 1000 } },
  { id: "restauracion-faros", nombre: "Restauración de faros", precios: { auto: 1000, suv: 1000, camioneta: 1000 } },
  { id: "vidrios-nanoceramica", nombre: "Vidrios: Descontaminado, pulido y protección nanocerámica", precios: { auto: 2500, suv: 3000, camioneta: 3500 } },
  { id: "rines-calipers-tolvas", nombre: "Rines, cálipers y tolvas: Desmontado y lavado", precios: { auto: 2000, suv: 2500, camioneta: 3000 } },
  { id: "pulido-basico", nombre: "Pulido básico", precios: { auto: 2000, suv: 2500, camioneta: 3000 } },
  { id: "pulido-2-pasos", nombre: "Pulido de 2 pasos", precios: { auto: 3000, suv: 3500, camioneta: 4000 } },
  { id: "correccion-pintura", nombre: "Corrección de pintura", precios: { auto: 4500, suv: 5000, camioneta: 5500 } },
  { id: "ppf-film", nombre: "PPF (Paint Protection Film)", precios: { auto: null, suv: null, camioneta: null } },
  { id: "varillaje-pdr", nombre: "Varillaje (PDR)", precios: { auto: null, suv: null, camioneta: null } },
];

export const MARCAS_THEZONE = [
  { nombre: "RUPES", img: "/logo/thezone/rupes.png" },
  { nombre: "GTECHNIQ", img: "/logo/thezone/gtechniq.png" },
  { nombre: "3D", img: "/logo/thezone/3d.png" },
  { nombre: "XPEL", img: "/logo/thezone/xpel.png" },
  { nombre: "GYEON", img: "/logo/thezone/gyeon.png" },
  { nombre: "CARPRO", img: "/logo/thezone/carpro.png" },
  { nombre: "CHEMICAL GUYS", img: "/logo/thezone/chemicalguys.png" },
];

export default function CotizadorTheZone({
  biz,
  onCotizacionChange,
}: {
  biz: Business;
  onCotizacionChange?: (hasItems: boolean) => void;
}) {
  const [vehiculoId, setVehiculoId] = useState<VehiculoTheZoneId>("auto");
  // Orden oficial pedido: arranca en "lavado"
  const [categoriaActiva, setCategoriaActiva] = useState<CategoriaTheZoneId>("lavado");
  const [itemsSeleccionados, setItemsSeleccionados] = useState<ItemCotizado[]>([]);
  const [ceramicoDuracionId, setCeramicoDuracionId] = useState<string>("ceramico-2"); // Default 2 Años
  const [isResumenVisible, setIsResumenVisible] = useState(false);
  const [detalleFlotanteAbierto, setDetalleFlotanteAbierto] = useState(false);
  const resumenRef = useRef<HTMLDivElement>(null);

  const vehiculoActual = useMemo(
    () => TIPOS_VEHICULO_THEZONE.find((v) => v.id === vehiculoId) || TIPOS_VEHICULO_THEZONE[0],
    [vehiculoId]
  );

  useEffect(() => {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent<{ categoria: CategoriaTheZoneId }>;
      if (customEvent.detail?.categoria) {
        setCategoriaActiva(customEvent.detail.categoria);
      }
    };
    window.addEventListener("thezone:set-categoria", handler);
    return () => window.removeEventListener("thezone:set-categoria", handler);
  }, []);

  useEffect(() => {
    if (itemsSeleccionados.length === 0) {
      setDetalleFlotanteAbierto(false);
      setIsResumenVisible(false);
      return;
    }
    const el = resumenRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsResumenVisible(entry.isIntersecting),
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [itemsSeleccionados.length]);

  // Al cambiar vehículo: actualiza precios del carrito y hace scroll suave al paso 2
  const handleCambiarVehiculo = (nuevoId: VehiculoTheZoneId) => {
    setVehiculoId(nuevoId);
    setItemsSeleccionados((prev) =>
      prev.map((item) => {
        if (item.categoria === "lavado") {
          const p = PAQUETES_LAVADO.find((pkg) => pkg.id === item.id);
          return p ? { ...item, precio: p.precios[nuevoId] } : item;
        }
        if (item.categoria === "ceramico") {
          const d = DURACIONES_CERAMICO.find(
            (dur) => dur.id === item.id || `ceramico-${dur.id}` === item.id
          );
          return d ? { ...item, precio: d.precios[nuevoId] } : item;
        }
        if (item.categoria === "interiores") {
          const nuevoPrecio = nuevoId === "auto" ? 2500 : nuevoId === "suv" ? 3000 : 3500;
          return { ...item, precio: nuevoPrecio };
        }
        if (item.categoria === "detallado") {
          const s = SERVICIOS_DETALLADO_LISTA.find((srv) => srv.id === item.id);
          return s ? { ...item, precio: s.precios[nuevoId] } : item;
        }
        return item;
      })
    );

    // Manda al usuario directamente hacia las áreas de servicio abajo
    if (typeof window !== "undefined") {
      const el = document.getElementById("paso-2-servicios");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  };

  // Helper para alternar selección
  const toggleItem = (item: ItemCotizado) => {
    setItemsSeleccionados((prev) => {
      const existe = prev.some((i) => i.id === item.id);
      let nuevo: ItemCotizado[];
      if (existe) {
        nuevo = prev.filter((i) => i.id !== item.id);
      } else {
        nuevo = [...prev, item];
      }
      onCotizacionChange?.(nuevo.length > 0);
      return nuevo;
    });
  };

  const removeItem = (id: string) => {
    setItemsSeleccionados((prev) => {
      const nuevo = prev.filter((i) => i.id !== id);
      onCotizacionChange?.(nuevo.length > 0);
      return nuevo;
    });
  };

  const isSelected = (id: string) => itemsSeleccionados.some((i) => i.id === id);

  const clearSelection = () => {
    setItemsSeleccionados([]);
    onCotizacionChange?.(false);
  };

  // Precios actuales según el vehículo seleccionado
  const ceramicoSeleccionadoObj = DURACIONES_CERAMICO.find((d) => d.id === ceramicoDuracionId) || DURACIONES_CERAMICO[1];
  const precioCeramicoActual = ceramicoSeleccionadoObj.precios[vehiculoId];

  const precioInteriorActual =
    vehiculoId === "auto" ? 2500 : vehiculoId === "suv" ? 3000 : 3500;

  // Total acumulado
  const totalCotizado = useMemo(() => {
    return itemsSeleccionados.reduce((acc, item) => acc + (item.precio || 0), 0);
  }, [itemsSeleccionados]);

  const tieneBajoCotizacion = useMemo(() => {
    return itemsSeleccionados.some((item) => item.precio === null);
  }, [itemsSeleccionados]);

  // Mensaje para WhatsApp con el resumen de la selección
  const generarMensajeWhatsApp = () => {
    if (itemsSeleccionados.length === 0) {
      return `Hola Miguel! Vi la web de The Zone Car Detailing y quisiera pedir información y cotización para mi vehículo (${vehiculoActual.label} - ${vehiculoActual.sublabel}).`;
    }

    const itemsTexto = itemsSeleccionados
      .map(
        (item) =>
          `• ${item.nombre}${item.variante ? ` (${item.variante})` : ""}: ${
            item.precio ? `$${item.precio.toLocaleString()} MXN` : "Bajo cotización"
          }`
      )
      .join("\n");

    const lineaTotal =
      totalCotizado > 0 && tieneBajoCotizacion
        ? `Total estimado: $${totalCotizado.toLocaleString()} MXN (+ servicios bajo cotización)`
        : totalCotizado > 0
          ? `Total estimado: $${totalCotizado.toLocaleString()} MXN`
          : `Total estimado: A confirmar valoración`;

    return `¡Hola Miguel! Armé una cotización en la página web de The Zone para mi vehículo (${vehiculoActual.label} - ${vehiculoActual.sublabel}):\n\n${itemsTexto}\n\n${lineaTotal}\n\n¿Cuándo tienen disponibilidad para agendar una cita?`;
  };

  const waUrl = `https://wa.me/${biz.whatsapp || "524442346440"}?text=${encodeURIComponent(
    generarMensajeWhatsApp()
  )}`;

  const generarUrlDirectoServicio = (nombreServicio: string, precio: number | string) => {
    const texto = `¡Hola Miguel! Vi la web de The Zone y quiero agendar para mi vehículo (${vehiculoActual.label} - ${vehiculoActual.sublabel}):\n\n• ${nombreServicio}: ${typeof precio === "number" ? `$${precio.toLocaleString()} MXN` : precio}\n\n¿Cuándo tienen disponibilidad para agendar una cita?`;
    return `https://wa.me/${biz.whatsapp || "524442346440"}?text=${encodeURIComponent(texto)}`;
  };

  return (
    <>
    <section id="cotizador" className="relative px-4 sm:px-6 lg:px-8 py-20 bg-[#080c14] border-t border-sky-500/20 text-white overflow-hidden scroll-mt-20">
      {/* Fondo ambiental con gradiente The Zone */}
      <div
        className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[500px] rounded-full pointer-events-none blur-[140px] opacity-25"
        style={{ background: "radial-gradient(circle, #0066ff 0%, #00d0ff 40%, transparent 70%)" }}
      />

      <div className="relative z-10 max-w-6xl mx-auto space-y-10">
        {/* Cabecera */}
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <span className="section-badge-thezone inline-flex items-center gap-1.5 px-3 py-1 text-xs uppercase tracking-wider font-bold">
            <LuSparkle className="size-3.5 text-sky-400" />
            Catálogo Oficial de Precios
          </span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight">
            Tarifas & <span className="text-thezone">Cotizador en Vivo</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 font-light leading-relaxed">
            Selecciona el tamaño de tu vehículo para ver los precios exactos correspondientes. Puedes combinar paquetes y agendar directamente a nuestro WhatsApp.
          </p>
        </div>

        {/* 1. SELECTOR INTERACTIVO DE VEHÍCULO */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-300 font-medium px-1">
            <span className="uppercase tracking-wider text-slate-400 font-bold">Paso 1: Elige tu tipo de vehículo</span>
            <span className="text-sky-400 font-semibold">{vehiculoActual.label} seleccionado</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {TIPOS_VEHICULO_THEZONE.map((vehiculo) => {
              const active = vehiculo.id === vehiculoId;
              const Icon = vehiculo.Icono;

              return (
                <button
                  key={vehiculo.id}
                  type="button"
                  onClick={() => handleCambiarVehiculo(vehiculo.id)}
                  className={`group relative p-4 rounded-2xl border text-left transition-colors duration-150 cursor-pointer flex flex-col justify-between ${
                    active
                      ? "bg-gradient-to-b from-sky-950/60 to-blue-950/40 border-sky-400 shadow-[0_0_20px_rgba(0,102,255,0.35)]"
                      : "bg-[#0d131f]/80 hover:bg-[#111928] border-white/10 hover:border-sky-500/30"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="space-y-0.5">
                      <p className="font-bold text-base sm:text-lg text-white group-hover:text-sky-200 transition-colors">
                        {vehiculo.label}
                      </p>
                      <p className="text-xs text-sky-300/80 font-medium">{vehiculo.sublabel}</p>
                    </div>
                    <div
                      className={`p-2.5 rounded-xl border transition-colors ${
                        active
                          ? "bg-gradient-to-br from-blue-600 to-sky-400 border-sky-300 text-white shadow-[0_0_12px_rgba(56,189,248,0.7)]"
                          : "bg-black/50 border-white/10 text-slate-400 group-hover:text-white"
                      }`}
                    >
                      <Icon className="size-5" />
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-tight">
                    <span className="text-slate-300 font-medium">Ej:</span> {vehiculo.ejemplos}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. PESTAÑAS DE CATEGORÍAS (BOTONES GRANDES Y TEXTO COMPLETO EN CELULAR Y PC) */}
        <div id="paso-2-servicios" className="space-y-3 pt-2 scroll-mt-24">
          <div className="flex items-center justify-between text-xs text-slate-300 font-medium px-1">
            <span className="uppercase tracking-wider text-slate-400 font-bold">Paso 2: Explora las áreas de servicio</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {CATEGORIAS_THEZONE.map((cat) => {
              const active = cat.id === categoriaActiva;
              const Icon = cat.Icono;
              const countEnCat = itemsSeleccionados.filter((i) => i.categoria === cat.id).length;

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoriaActiva(cat.id)}
                  className={`w-full flex items-center justify-between lg:justify-center gap-2.5 px-4 lg:px-3 py-3.5 lg:py-3 rounded-2xl text-sm lg:text-xs font-bold uppercase tracking-wide transition-colors duration-150 cursor-pointer text-left lg:text-center ${
                    active
                      ? "btn-thezone text-white shadow-[0_0_20px_rgba(0,102,255,0.45)] border border-sky-300/40"
                      : "bg-[#0d131f] hover:bg-[#131d2e] text-slate-200 hover:text-white border border-white/10 hover:border-white/20"
                  }`}
                >
                  <span className="flex items-center gap-2.5 lg:justify-center">
                    <Icon className="size-4 shrink-0" />
                    <span className="leading-snug">{cat.label}</span>
                  </span>
                  {countEnCat > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-emerald-400 text-black shrink-0">
                      {countEnCat}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. CONTENIDO SEGÚN LA CATEGORÍA ACTIVA */}
        <div className="space-y-6 pt-2">

          {/* 1) CATEGORÍA: PAQUETES DE LAVADO (PRIMERO) */}
          {categoriaActiva === "lavado" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {PAQUETES_LAVADO.map((paquete) => {
                  const precio = paquete.precios[vehiculoId];
                  const selected = isSelected(paquete.id);

                  return (
                    <div
                      key={paquete.id}
                      className={`bg-[#0b101b] rounded-3xl p-6 border flex flex-col justify-between transition-colors duration-150 ${
                        selected
                          ? "border-sky-400 shadow-[0_0_25px_rgba(0,102,255,0.35)]"
                          : "border-white/10 hover:border-sky-500/30"
                      }`}
                    >
                      <div className="space-y-4">
                        <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-4">
                          <div>
                            <span className="text-[10px] font-bold text-sky-400 uppercase tracking-widest block">
                              Nivel {paquete.numero}
                            </span>
                            <h4 className="text-lg font-extrabold text-white">{paquete.nombre}</h4>
                          </div>
                          <div className="text-right">
                            <span className="text-2xl font-black text-thezone block">
                              ${precio} <span className="text-[10px] text-slate-400 font-normal">MXN</span>
                            </span>
                            <span className="text-[10px] text-slate-400 capitalize">{vehiculoActual.label}</span>
                          </div>
                        </div>

                        <ul className="space-y-2.5 text-xs text-slate-300">
                          {paquete.items.map((item, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0 mt-1.5" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="pt-6 space-y-2">
                        {selected ? (
                          <div className="flex items-center gap-2">
                            <div className="flex-1 py-2.5 px-3 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 flex items-center justify-center gap-1.5">
                              <LuCheck className="size-3.5" />
                              <span>En Cotización</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeItem(paquete.id)}
                              className="p-2.5 rounded-full bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 hover:text-white transition-colors cursor-pointer flex items-center justify-center shrink-0"
                              title="Quitar de cotización"
                              aria-label="Quitar de cotización"
                            >
                              <LuTrash2 className="size-4" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              toggleItem({
                                id: paquete.id,
                                categoria: "lavado",
                                nombre: paquete.nombre,
                                precio,
                              })
                            }
                            className="btn-outline-thezone w-full py-2.5 rounded-full text-xs font-bold uppercase tracking-wider"
                          >
                            + Agregar a Cotización
                          </button>
                        )}
                        <a
                          href={generarUrlDirectoServicio(paquete.nombre, precio)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-thezone w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider"
                        >
                          <FaWhatsapp className="size-3.5" />
                          Agendar Directo
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-400 text-center italic">
                * Precio sujeto a valoración del vehículo.
              </p>
            </div>
          )}

          {/* 2) CATEGORÍA: RECUBRIMIENTO CERÁMICO (SEGUNDO) */}
          {categoriaActiva === "ceramico" && (
            <div className="bg-[#0b101b] border border-sky-500/30 rounded-3xl p-6 sm:p-8 space-y-6 shadow-[0_10px_40px_rgba(0,0,0,0.6)]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-6">
                <div>
                  <span className="section-badge-thezone text-[10px] uppercase tracking-wider font-extrabold px-2.5 py-0.5 mb-2 inline-block">
                    Protección Duradera & Brillo Extremo
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
                    RECUBRIMIENTO CERÁMICO
                  </h3>
                  <p className="text-sm text-sky-300 font-medium mt-0.5">Más brillo. Protección duradera.</p>
                </div>
                <div className="text-left sm:text-right">
                  <span className="text-xs uppercase text-slate-400 font-bold block">
                    Precio para {vehiculoActual.label} ({ceramicoSeleccionadoObj.duracion}):
                  </span>
                  <span className="text-3xl sm:text-4xl font-black text-thezone block">
                    ${precioCeramicoActual.toLocaleString()} <span className="text-xs text-slate-400 font-normal">MXN</span>
                  </span>
                </div>
              </div>

              {/* Selector de Duración */}
              <div className="space-y-3">
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
                  Elige la duración de la protección:
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {DURACIONES_CERAMICO.map((d) => {
                    const selected = d.id === ceramicoDuracionId;
                    const precioD = d.precios[vehiculoId];

                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setCeramicoDuracionId(d.id)}
                        className={`p-3 rounded-2xl border text-center transition-colors cursor-pointer ${
                          selected
                            ? "bg-gradient-to-b from-sky-950/80 to-blue-950/60 border-sky-400 text-white shadow-[0_0_15px_rgba(56,189,248,0.4)]"
                            : "bg-[#0d131f] hover:bg-[#121c2d] border-white/10 text-slate-300 hover:text-white"
                        }`}
                      >
                        <span className="font-extrabold text-sm block">{d.duracion}</span>
                        <span className="text-xs text-sky-300 font-semibold mt-0.5 block">
                          ${precioD.toLocaleString()} MXN
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Desglose de lo que incluye */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                <div className="space-y-3 bg-[#0d131f]/70 border border-white/10 rounded-2xl p-5">
                  <h4 className="text-xs uppercase font-extrabold tracking-wider text-sky-400 flex items-center gap-1.5">
                    <LuCheck className="size-4" />
                    Preparación Incluida:
                  </h4>
                  <ul className="space-y-2 text-xs text-slate-300">
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />
                      Lavado y descontaminado
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />
                      Pulido y corrección de pintura
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />
                      Desengrase y aplicación del cerámico
                    </li>
                  </ul>
                </div>

                <div className="space-y-3 bg-[#0d131f]/70 border border-white/10 rounded-2xl p-5">
                  <h4 className="text-xs uppercase font-extrabold tracking-wider text-sky-400 flex items-center gap-1.5">
                    <LuCheck className="size-4" />
                    También Incluye:
                  </h4>
                  <ul className="space-y-2 text-xs text-slate-300">
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />
                      Motor con vapor
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />
                      Limpieza y aspirado interior
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />
                      Descontaminado de rines y limpieza de tolvas
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />
                      Eliminación de sarro en emblemas
                    </li>
                  </ul>
                </div>
              </div>

              {/* Beneficios */}
              <div className="grid grid-cols-3 gap-3 text-center border-t border-white/10 pt-4 text-xs font-semibold text-slate-300">
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/5">✨ Más brillo</div>
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/5">💧 Repelencia al agua</div>
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/5">🚗 Lavado más fácil</div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                <p className="text-[11px] text-slate-400 italic">
                  * Duración sujeta a cuidados y mantenimiento. Precio sujeto a valoración del vehículo.
                </p>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  {isSelected(`ceramico-${ceramicoDuracionId}`) ? (
                    <div className="flex items-center gap-2 flex-1 sm:flex-initial">
                      <div className="px-4 py-3 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 flex items-center justify-center gap-1.5">
                        <LuCheck className="size-3.5" />
                        <span>En Cotización ({ceramicoSeleccionadoObj.duracion})</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(`ceramico-${ceramicoDuracionId}`)}
                        className="p-3 rounded-full bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 hover:text-white transition-colors cursor-pointer flex items-center justify-center shrink-0"
                        title="Quitar de cotización"
                        aria-label="Quitar de cotización"
                      >
                        <LuTrash2 className="size-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        toggleItem({
                          id: `ceramico-${ceramicoDuracionId}`,
                          categoria: "ceramico",
                          nombre: "Recubrimiento Cerámico",
                          variante: ceramicoSeleccionadoObj.duracion,
                          precio: precioCeramicoActual,
                        })
                      }
                      className="btn-outline-thezone flex-1 sm:flex-initial px-5 py-3 rounded-full text-xs font-bold uppercase tracking-wider"
                    >
                      + Agregar a Cotización
                    </button>
                  )}
                  <a
                    href={generarUrlDirectoServicio(
                      `Recubrimiento Cerámico (${ceramicoSeleccionadoObj.duracion})`,
                      precioCeramicoActual
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-thezone flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-xs font-bold uppercase tracking-wider"
                  >
                    <FaWhatsapp className="size-4" />
                    Agenda tu Valoración
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* 3) CATEGORÍA: PELÍCULAS XPEL PRIME (TERCERO) */}
          {categoriaActiva === "peliculas" && (
            <div className="space-y-6">
              <div className="bg-gradient-to-r from-blue-950/70 to-slate-900/80 border border-sky-400/30 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-sky-500/20 text-sky-400 shrink-0">
                    <LuSun className="size-6" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-base text-white">PELÍCULAS AUTOMOTRICES XPEL PRIME</h4>
                    <p className="text-xs text-slate-300">Tecnología americana de control solar y seguridad.</p>
                  </div>
                </div>
                <span className="section-badge-thezone text-xs font-black uppercase tracking-wider px-3 py-1 shrink-0">
                  ☀️ Todas con 99% de rechazo UV
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {PELICULAS_XPEL.map((pelicula) => {
                  const selected = isSelected(pelicula.id);

                  return (
                    <div
                      key={pelicula.id}
                      className={`bg-[#0b101b] rounded-3xl p-6 border flex flex-col justify-between transition-colors duration-150 ${
                        selected
                          ? "border-sky-400 shadow-[0_0_25px_rgba(0,102,255,0.35)]"
                          : "border-white/10 hover:border-sky-500/30"
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
                          <div>
                            <span className="text-xs font-black text-sky-400">{pelicula.numero}</span>
                            <h4 className="text-lg font-extrabold text-white">{pelicula.nombre}</h4>
                            <p className="text-xs text-sky-300/90 font-medium mt-0.5">{pelicula.beneficio}</p>
                          </div>
                          <div className="text-right">
                            <span className="text-2xl font-black text-thezone block">
                              ${pelicula.precio.toLocaleString()}
                            </span>
                            <span className="text-[10px] text-slate-400 font-normal">MXN</span>
                          </div>
                        </div>

                        <p className="text-xs text-slate-300 font-light leading-relaxed bg-[#0d131f] p-3 rounded-xl border border-white/5">
                          {pelicula.especificaciones}
                        </p>
                      </div>

                      <div className="pt-5 space-y-2">
                        {selected ? (
                          <div className="flex items-center gap-2">
                            <div className="flex-1 py-2.5 px-3 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 flex items-center justify-center gap-1.5">
                              <LuCheck className="size-3.5" />
                              <span>En Cotización</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeItem(pelicula.id)}
                              className="p-2.5 rounded-full bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 hover:text-white transition-colors cursor-pointer flex items-center justify-center shrink-0"
                              title="Quitar de cotización"
                              aria-label="Quitar de cotización"
                            >
                              <LuTrash2 className="size-4" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              toggleItem({
                                id: pelicula.id,
                                categoria: "peliculas",
                                nombre: `Película XPEL ${pelicula.nombre}`,
                                precio: pelicula.precio,
                              })
                            }
                            className="btn-outline-thezone w-full py-2.5 rounded-full text-xs font-bold uppercase tracking-wider"
                          >
                            + Agregar a Cotización
                          </button>
                        )}
                        <a
                          href={generarUrlDirectoServicio(
                            `Película XPEL ${pelicula.nombre}`,
                            pelicula.precio
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-thezone w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider"
                        >
                          <FaWhatsapp className="size-3.5" />
                          Agendar Instalación
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="text-[11px] text-slate-400 text-center italic">
                * IR = rechazo infrarrojo. Garantías sujetas a condiciones de XPEL México. Antiasalto no es blindaje.
              </p>
            </div>
          )}

          {/* 4) CATEGORÍA: DETALLADO DE INTERIORES (CUARTO) */}
          {categoriaActiva === "interiores" && (
            <div className="bg-[#0b101b] border border-sky-500/30 rounded-3xl p-6 sm:p-8 space-y-6 shadow-[0_10px_40px_rgba(0,0,0,0.6)]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-6">
                <div>
                  <span className="section-badge-thezone text-[10px] uppercase tracking-wider font-extrabold px-2.5 py-0.5 mb-2 inline-block">
                    Habitáculo Impecable
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
                    DETALLADO PROFUNDO DE INTERIORES
                  </h3>
                  <p className="text-sm text-sky-300 font-medium mt-0.5">Un interior limpio y confortable.</p>
                </div>
                <div className="text-left sm:text-right">
                  <span className="text-xs uppercase text-slate-400 font-bold block">
                    Precio para {vehiculoActual.label}:
                  </span>
                  <span className="text-3xl sm:text-4xl font-black text-thezone block">
                    ${precioInteriorActual.toLocaleString()} <span className="text-xs text-slate-400 font-normal">MXN</span>
                  </span>
                </div>
              </div>

              {/* Lo que incluye */}
              <div className="space-y-4">
                <div className="bg-[#0d131f]/70 border border-white/10 rounded-2xl p-5 space-y-3">
                  <h4 className="text-xs uppercase font-extrabold tracking-wider text-sky-400 flex items-center gap-1.5">
                    <LuCheck className="size-4" />
                    Incluye Limpieza Profunda e Hidratación según el Material:
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-300 pt-1">
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />
                      Asientos de tela, piel o vinipiel
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />
                      Alfombra, tapetes y cielo
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />
                      Tablero, plásticos y consola
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />
                      Cinturones, pedales y marcos
                    </div>
                    <div className="flex items-center gap-2 sm:col-span-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />
                      Cajuela y compartimento de refacción
                    </div>
                  </div>
                </div>

                {/* Banner Cortesía Oficial del Flyer */}
                <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-950/80 via-sky-950/60 to-blue-950/80 border border-sky-400/40 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl">🎁</span>
                    <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-white">
                      Beneficio Exclusivo: Lavado Exterior de Cortesía
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-sky-300 bg-sky-500/20 px-2.5 py-1 rounded-full uppercase shrink-0">
                    Incluido con este servicio
                  </span>
                </div>

                {/* Beneficios */}
                <div className="grid grid-cols-2 gap-3 text-center text-xs font-semibold text-slate-300 pt-1">
                  <div className="p-2.5 rounded-xl bg-white/5 border border-white/5">✨ Remueve suciedad</div>
                  <div className="p-2.5 rounded-xl bg-white/5 border border-white/5">🍃 Ayuda a reducir malos olores</div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                <p className="text-[11px] text-slate-400 italic">
                  * Costos adicionales por retiro de asientos, alfombra y pelo de mascota.
                </p>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  {isSelected("detallado-interiores") ? (
                    <div className="flex items-center gap-2 flex-1 sm:flex-initial">
                      <div className="px-4 py-3 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 flex items-center justify-center gap-1.5">
                        <LuCheck className="size-3.5" />
                        <span>En Cotización</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem("detallado-interiores")}
                        className="p-3 rounded-full bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 hover:text-white transition-colors cursor-pointer flex items-center justify-center shrink-0"
                        title="Quitar de cotización"
                        aria-label="Quitar de cotización"
                      >
                        <LuTrash2 className="size-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        toggleItem({
                          id: "detallado-interiores",
                          categoria: "interiores",
                          nombre: "Detallado Profundo de Interiores",
                          precio: precioInteriorActual,
                        })
                      }
                      className="btn-outline-thezone flex-1 sm:flex-initial px-5 py-3 rounded-full text-xs font-bold uppercase tracking-wider"
                    >
                      + Agregar a Cotización
                    </button>
                  )}
                  <a
                    href={generarUrlDirectoServicio(
                      "Detallado Profundo de Interiores",
                      precioInteriorActual
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-thezone flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-xs font-bold uppercase tracking-wider"
                  >
                    <FaWhatsapp className="size-4" />
                    Agendar Cita
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* 5) CATEGORÍA: SERVICIOS DE DETALLADO (QUINTO) */}
          {categoriaActiva === "detallado" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SERVICIOS_DETALLADO_LISTA.map((servicio) => {
                  const precio = servicio.precios[vehiculoId];
                  const selected = isSelected(servicio.id);

                  return (
                    <div
                      key={servicio.id}
                      className={`p-4 rounded-2xl border flex items-center justify-between gap-3 transition-colors duration-150 ${
                        selected
                          ? "bg-[#0f172a] border-sky-400 shadow-[0_0_15px_rgba(0,102,255,0.3)]"
                          : "bg-[#0b101b] border-white/10 hover:border-white/20"
                      }`}
                    >
                      <div className="space-y-1 pr-2">
                        <h4 className="font-bold text-sm text-white leading-tight">
                          {servicio.nombre}
                        </h4>
                        <div className="flex items-center gap-2 text-xs">
                          {precio !== null ? (
                            <span className="font-black text-sky-400">
                              ${precio.toLocaleString()} MXN
                            </span>
                          ) : (
                            <span className="font-semibold text-slate-400 italic">
                              Bajo cotización
                            </span>
                          )}
                          <span className="text-[10px] text-slate-400">({vehiculoActual.label})</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            toggleItem({
                              id: servicio.id,
                              categoria: "detallado",
                              nombre: servicio.nombre,
                              precio,
                            })
                          }
                          className={`p-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                            selected
                              ? "bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40"
                              : "bg-[#0d131f] hover:bg-[#151f33] text-sky-400 border border-sky-400/30"
                          }`}
                          title={selected ? "Quitar de cotización" : "Agregar a cotización"}
                          aria-label={selected ? "Quitar de cotización" : "Agregar a cotización"}
                        >
                          {selected ? <LuTrash2 className="size-4" /> : <LuPlus className="size-4" />}
                        </button>
                        <a
                          href={generarUrlDirectoServicio(
                            servicio.nombre,
                            precio !== null ? precio : "Bajo cotización"
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-thezone p-2 rounded-xl text-xs"
                          title="Cotizar directo por WhatsApp"
                        >
                          <FaWhatsapp className="size-4" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-400 text-center italic">
                * Precios sujetos a valoración del vehículo.
              </p>
            </div>
          )}
        </div>

        {/* 4. RESUMEN DETALLADO DE COTIZACIÓN (VISIBLE AL FINAL DEL COTIZADOR) */}
        {itemsSeleccionados.length > 0 && (
          <div
            ref={resumenRef}
            className="bg-[#0a0f1d] border border-sky-400/50 rounded-3xl p-5 sm:p-6 shadow-[0_10px_35px_rgba(0,102,255,0.3)] space-y-4 scroll-mt-24"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-gradient-to-br from-blue-600 to-sky-400 text-white shrink-0">
                  <LuSparkles className="size-5" />
                </div>
                <div>
                  <p className="text-xs text-sky-300 font-bold uppercase tracking-wider">
                    Tu Cotización · {vehiculoActual.label} ({itemsSeleccionados.length}{" "}
                    {itemsSeleccionados.length === 1 ? "servicio" : "servicios"})
                  </p>
                  <p className="text-xl sm:text-2xl font-black text-white">
                    {totalCotizado > 0 ? (
                      <>
                        Total estimado:{" "}
                        <span className="text-thezone">${totalCotizado.toLocaleString()} MXN</span>
                        {tieneBajoCotizacion && (
                          <span className="text-xs font-semibold text-slate-400 ml-1.5">
                            + a cotizar
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-thezone">Bajo cotización</span>
                    )}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={clearSelection}
                className="self-start sm:self-center px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-xs font-bold text-rose-300 hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer"
                title="Vaciar cotización"
              >
                <LuTrash2 className="size-4" />
                <span>Vaciar lista</span>
              </button>
            </div>

            {/* Lista de ítems cargados con botón individual para quitar */}
            <div className="space-y-2">
              {itemsSeleccionados.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#0f172a]/80 border border-white/10"
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-white leading-snug">
                      {item.nombre}
                      {item.variante ? (
                        <span className="text-sky-300 font-semibold"> ({item.variante})</span>
                      ) : null}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="text-xs sm:text-sm font-extrabold text-sky-400">
                      {item.precio !== null ? `$${item.precio.toLocaleString()} MXN` : "Bajo cotización"}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="p-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-500/35 text-rose-300 hover:text-white transition-colors cursor-pointer"
                      title="Quitar servicio"
                      aria-label={`Quitar ${item.nombre}`}
                    >
                      <LuTrash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-1 flex justify-end">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-black text-xs sm:text-sm font-extrabold uppercase tracking-wider shadow-[0_4px_20px_rgba(16,185,129,0.35)] transition-colors"
              >
                <FaWhatsapp className="size-5" />
                <span>Agendar Cita por WhatsApp</span>
              </a>
            </div>
          </div>
        )}

        {/* 5. MARCAS OFICIALES CERTIFICADAS CON LOGOS OFICIALES DEL FLYER */}
        <div className="pt-8 border-t border-white/10 text-center space-y-4">
          <p className="text-[11px] uppercase tracking-widest text-slate-400 font-bold">
            Productos & Herramientas Profesionales Certificadas
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 max-w-4xl mx-auto">
            {MARCAS_THEZONE.map((m) => (
              <div
                key={m.nombre}
                className="px-3 sm:px-4 py-2 rounded-xl bg-[#0d131f] border border-white/10 hover:border-sky-500/40 flex items-center justify-center shadow-sm transition-colors"
                title={m.nombre}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={m.img}
                  alt={m.nombre}
                  className="h-6 sm:h-7 w-auto object-contain"
                  loading="lazy"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>

    {/* BARRA FLOTANTE FIJA INFERIOR (ESTILO PLATINUM - SIEMPRE VISIBLE AL CARGAR SERVICIOS) */}
    {itemsSeleccionados.length > 0 && (
      <aside
        aria-label="Resumen flotante de cotización"
        style={{ willChange: "transform, opacity" }}
        className={`fixed bottom-0 left-0 right-0 z-50 transition-[transform,opacity] duration-300 ease-out ${
          isResumenVisible
            ? "translate-y-full opacity-0 pointer-events-none"
            : "translate-y-0 opacity-100"
        }`}
      >
        {/* Desplegable rápido de servicios cargados dentro del flotante */}
        {detalleFlotanteAbierto && (
          <div className="bg-[#090e1a]/98 backdrop-blur-md border-t border-sky-400/30 px-4 py-3 max-h-[45vh] overflow-y-auto shadow-[0_-10px_30px_rgba(0,0,0,0.75)]">
            <div className="max-w-5xl mx-auto space-y-2">
              <div className="flex items-center justify-between pb-1 border-b border-white/10">
                <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                  Servicios en tu cotización ({vehiculoActual.label})
                </span>
                <button
                  type="button"
                  onClick={clearSelection}
                  className="text-[11px] font-bold text-rose-400 hover:text-rose-300 flex items-center gap-1 cursor-pointer"
                >
                  <LuTrash2 className="size-3.5" />
                  <span>Vaciar todo</span>
                </button>
              </div>
              {itemsSeleccionados.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 py-1.5 text-xs border-b border-white/5 last:border-b-0"
                >
                  <span className="text-white font-semibold truncate">
                    {item.nombre}
                    {item.variante ? ` (${item.variante})` : ""}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sky-400 font-bold">
                      {item.precio !== null ? `$${item.precio.toLocaleString()} MXN` : "A cotizar"}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="p-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-rose-300 hover:text-white cursor-pointer"
                      title="Quitar servicio"
                      aria-label={`Quitar ${item.nombre}`}
                    >
                      <LuTrash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Barra principal fija inferior */}
        <div className="bg-[#080d18] sm:bg-[#080d18]/95 sm:backdrop-blur-md border-t border-sky-400/40 shadow-[0_-10px_35px_rgba(0,102,255,0.28)] px-4 py-3 sm:py-3.5 transform-gpu">
          <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
            {/* Info, Total y toggle para ver lo cargado */}
            <button
              type="button"
              onClick={() => setDetalleFlotanteAbierto((prev) => !prev)}
              className="cursor-pointer group flex flex-col justify-center min-w-0 text-left"
            >
              <div className="flex items-baseline gap-1.5 flex-wrap">
                {totalCotizado > 0 ? (
                  <>
                    <span className="text-lg sm:text-2xl font-black text-white tracking-tight">
                      ${totalCotizado.toLocaleString("es-MX")}
                    </span>
                    <span className="text-xs font-bold text-sky-400">
                      MXN{tieneBajoCotizacion ? " + a cotizar" : ""}
                    </span>
                  </>
                ) : (
                  <span className="text-base sm:text-xl font-black text-sky-400 tracking-tight">
                    Bajo cotización
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-slate-300 truncate">
                <span className="font-semibold text-white">
                  {itemsSeleccionados.length} servicio{itemsSeleccionados.length > 1 ? "s" : ""}
                </span>
                <span>·</span>
                <span>{vehiculoActual.label}</span>
                <span className="inline-flex items-center gap-0.5 text-sky-400 font-semibold ml-0.5">
                  <span>{detalleFlotanteAbierto ? "Ocultar" : "Ver detalle"}</span>
                  {detalleFlotanteAbierto ? (
                    <LuChevronDown className="size-3.5" />
                  ) : (
                    <LuChevronUp className="size-3.5" />
                  )}
                </span>
              </div>
            </button>

            {/* Botón CTA a WhatsApp */}
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 inline-flex items-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-black font-extrabold text-xs sm:text-sm tracking-wide shadow-[0_4px_20px_rgba(16,185,129,0.35)] transition-colors cursor-pointer"
            >
              <FaWhatsapp className="text-base sm:text-lg" />
              <span>Agendar Cita</span>
            </a>
          </div>
        </div>
      </aside>
    )}
    </>
  );
}
