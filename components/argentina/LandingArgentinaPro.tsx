"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FaWhatsapp, FaMapMarkerAlt, FaStar, FaClock, FaShieldAlt } from "react-icons/fa";
import { HiOutlineCheckCircle, HiOutlineSparkles, HiShieldCheck } from "react-icons/hi2";
import type { Business, ServiceItem } from "@/data/business-helpers";
import { waHref, mapsHref } from "@/data/business-helpers";
import CompareSlider from "@/components/CompareSlider";
import PpfColorVisualizer, {
  XPEL_COLORS,
  type CarType,
  type ColorOption,
} from "@/components/PpfColorVisualizer";

export type ArgentinaProServiceItem = ServiceItem & {
  isColorVisualizer?: boolean;
};

export const SERVICIOS_ARGENTINA_PRO: ArgentinaProServiceItem[] = [
  {
    nombre: "PPF Brillante (Paint Protection Film)",
    descripcion:
      "Lámina de poliuretano transparente autorregenerable con el calor. Blinda capot, paragolpes, ópticas, espejos o toda la carrocería contra piedrazos en ruta y autopista, toques de estacionamiento y rayos UV sin alterar el brillo de 0km.",
    ideal_si: "Autos y camionetas 0km o de alta gama · Kit de trompa completa o carrocería entera.",
    precio: "Cotizá según tu vehículo",
    proteccion: "Autorregenerable · Anti-Piedrazos",
    antes_img: "/servicios/ppf-brilloso-antes.png",
    despues_img: "/servicios/ppf-brilloso-despues.png",
  },
  {
    nombre: "PPF Mate Satinado (Stealth)",
    descripcion:
      "Transformá cualquier pintura brillante en una terminación mate satinada exclusiva mientras blindás la carrocería contra piedras, rayones, marcas químicas y desgaste solar sin repintar.",
    ideal_si: "Look deportivo mate satinado con máxima protección física y 100% reversible.",
    precio: "Cotizá según tu vehículo",
    proteccion: "Acabado Stealth + Blindaje PPF",
    antes_img: "/servicios/ppf-mate-antes.png",
    despues_img: "/servicios/ppf-mate-despues.png",
  },
  {
    nombre: "PPF Color & Wrapping Vehicular",
    descripcion:
      "Probá los tonos en vivo directo en esta tarjeta. Cambiá el color de tu auto o camioneta en terminación Gloss, Satinada o Metálica conservando intacta la pintura original de fábrica.",
    ideal_si: "Personalizar el color de tu vehículo con ploteo premium o PPF Color 100% reversible.",
    precio: "Cotizá según tu vehículo",
    proteccion: "Simulador en Vivo · 100% Reversible",
    isColorVisualizer: true,
  },
  {
    nombre: "Corrección de Laca & Detailing Exterior",
    descripcion:
      "Descontaminado férrico y corrección técnica del barniz en múltiples etapas para eliminar microrrayones circulares (swirls), marcas de lavadero, sarro, lluvia ácida y hologramas de pulidos tradicionales.",
    ideal_si: "Recuperar la nitidez, profundidad de color y reflejo tipo espejo de salón.",
    precio: "Consultar presupuesto",
    proteccion: "Brillo Espejo · Cero Hologramas",
    antes_img: "/before-after/pintura-antes.jpg",
    despues_img: "/before-after/pintura-despues.jpg",
  },
  {
    nombre: "Tratamiento Cerámico 9H",
    descripcion:
      "Sellado nanotecnológico de alta dureza para pintura, llantas, calipers y PPF. Genera una capa hidrofóbica que repele agua, barro, contaminación y rayos UV, facilitando cada lavado por años.",
    ideal_si: "Mantener el brillo profundo y proteger la laca frente al sol, la ruta y la intemperie.",
    precio: "Consultar presupuesto",
    proteccion: "Hidrofobia Extrema & Filtro UV",
    antes_img: "/servicios/ceramico-antes.png",
    despues_img: "/servicios/ceramico-despues.png",
  },
  {
    nombre: "Polarizado Nanocerámico & Antivandálico",
    descripcion:
      "Lámina nanocerámica de alta definición óptica para cristales laterales y parabrisas. Rechaza hasta el 99% de rayos UV, reduce drásticamente el calor en el habitáculo sin perder visión nocturna y refuerza el vidrio.",
    ideal_si: "Confort térmico, privacidad, cuidado del interior y seguridad antivandálica.",
    precio: "Consultar presupuesto",
    proteccion: "Control Solar · Seguridad Antivandálica",
    antes_img: "/servicios/polarizado-antes.png",
    despues_img: "/servicios/polarizado-despues.png",
  },
  {
    nombre: "Detailing de Interior & Limpieza de Tapizados",
    descripcion:
      "Higienización profunda del habitáculo con inyección-extracción y vapor seco: limpieza técnica de tapizados de tela o nutrición mate para butacas de cuero, paneles, techo, alfombras, cinturones y torpedo.",
    ideal_si: "Eliminar manchas, olores y grasitud recuperando la textura y el aroma a nuevo.",
    precio: "Consultar presupuesto",
    proteccion: "Vapor Seco & Nutrición de Cuero",
    antes_img: "/servicios/limpieza-tapizado-antes.png",
    despues_img: "/servicios/limpieza-tapizado-despues.png",
  },
  {
    nombre: "Detallado de Motor a Vapor",
    descripcion:
      "Desengrase técnico del vano motor con vapor controlado y productos dieléctricos seguros para sensores y módulos electrónicos, con acondicionado satinado libre de siliconas grasosas.",
    ideal_si: "Conservar mangueras, plásticos y burletes bajo el capot impecables y sin tierra pegada.",
    precio: "Consultar presupuesto",
    proteccion: "Limpieza Dieléctrica Segura",
    antes_img: "/before-after/motor-antes.jpg",
    despues_img: "/before-after/motor-despues.jpg",
  },
  {
    nombre: "Restauración y Pulido de Ópticas",
    descripcion:
      "Recuperación óptica de faros amarillentos, opacos o quemados por el sol mediante microlijado progresivo, polímero vaporizado y sellado cerámico UV de larga duración.",
    ideal_si: "Mejorar la iluminación nocturna en ruta y rejuvenecer la trompa de tu auto.",
    precio: "Consultar presupuesto",
    proteccion: "Claridad Óptica & Sellado UV",
    antes_img: "/before-after/faros-polymer-antes.jpg",
    despues_img: "/before-after/faros-polymer-despues.jpg",
  },
];

const VENTAJAS_ARGENTINA_PRO = [
  "Pintura original 100% intacta: cuidás la originalidad de fábrica y el valor de reventa de tu auto o camioneta",
  "Cero hologramas ni desgaste prematuro de laca por pulidos agresivos o lavaderos convencionales",
  "Blindaje real contra piedrazos en ruta y autopista, toques de estacionamiento, resina y sol UV",
  "PPF Color y Wrapping reversible en tonos Gloss, Mate Satinado y Metálicos exclusivos",
  "Polarizado nanocerámico de alta definición nocturna y láminas de seguridad antivandálicas",
  "Trabajo en cabina iluminada libre de polvo, insumos de primera línea y garantía real",
];

export default function LandingArgentinaPro({ biz }: { biz: Business }) {
  const [scrolled, setScrolled] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [selectedColor, setSelectedColor] = useState<ColorOption>(XPEL_COLORS[1]);
  const [selectedCarType, setSelectedCarType] = useState<CarType>("SPORT");

  const handleVisualizerChange = useCallback((color: ColorOption, carType: CarType) => {
    setSelectedColor(color);
    setSelectedCarType(carType);
  }, []);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setScrolled(window.scrollY > 40);
          ticking = false;
        });
        ticking = true;
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = true;
    v.defaultMuted = true;
    v.playsInline = true;
    const p = v.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
  }, []);

  const cleanNombre = biz.nombre
    .replace(/[^\p{L}\p{N}\s.,&|/'-]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
  const brandParts = cleanNombre.split(/\s+/);
  const nombreCorto = biz.nombreCorto || brandParts[0] || cleanNombre;
  const nombreResto = brandParts.slice(1).join(" ");

  const msgGeneral = `¡Hola! Quisiera pedir presupuesto para un servicio de PPF, Wrapping, Tratamiento Cerámico o Detailing en ${cleanNombre}.`;

  const servicios: ArgentinaProServiceItem[] =
    biz.servicios && biz.servicios.length > 0 ? biz.servicios : SERVICIOS_ARGENTINA_PRO;

  const stats = [
    biz.rating != null
      ? { valor: `${biz.rating} ★`, label: "Calificación en Google" }
      : { valor: "5.0 ★", label: "Calificación" },
    biz.reviews_count != null && biz.reviews_count > 0
      ? { valor: `+${biz.reviews_count}`, label: "Clientes satisfechos" }
      : { valor: "100%", label: "Calidad Estudio" },
    { valor: "100%", label: "Pintura Original Intacta" },
    { valor: "Garantía", label: "Calidad Certificada" },
  ];

  return (
    <div className="min-h-screen bg-[#07080d] text-slate-100 selection:bg-amber-400/30">
      {/* 1. NAVBAR */}
      <div className="fixed top-0 left-0 right-0 z-50 px-3 sm:px-6 pt-3 sm:pt-4 pointer-events-none">
        <header
          className={`pointer-events-auto max-w-6xl mx-auto rounded-full transition-all duration-300 border ${
            scrolled
              ? "bg-[#0b0d14]/90 backdrop-blur-xl border-white/15 shadow-[0_10px_35px_rgba(0,0,0,0.65)]"
              : "bg-[#0b0d14]/55 backdrop-blur-md border-white/10"
          }`}
        >
          <div className="flex items-center justify-between px-4 sm:px-7 h-14 sm:h-16">
            <a href="#hero" className="flex items-center gap-2 min-w-0">
              <span className="size-2.5 rounded-full bg-amber-400 shadow-[0_0_12px_#fbbf24] shrink-0" />
              <span className="font-bold tracking-tight text-sm sm:text-base text-white truncate">
                {nombreCorto}
                {nombreResto && (
                  <span className="hidden sm:inline font-normal text-slate-400"> {nombreResto}</span>
                )}
              </span>
            </a>

            <nav className="hidden md:flex items-center gap-7 text-xs uppercase tracking-widest text-slate-300">
              <a href="#servicios" className="hover:text-amber-300 transition-colors">
                Servicios
              </a>
              <a href="#ventajas" className="hover:text-amber-300 transition-colors">
                Por qué elegirnos
              </a>
              <a href="#ubicacion" className="hover:text-amber-300 transition-colors">
                Ubicación
              </a>
            </nav>

            <a
              href={waHref(biz, msgGeneral)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold uppercase tracking-wider transition-all active:scale-95 shrink-0"
            >
              <FaWhatsapp className="size-3.5" />
              <span>Cotizar</span>
            </a>
          </div>
        </header>
      </div>

      {/* 2. HERO CON VIDEO AUTOMOTRIZ */}
      <section
        id="hero"
        className="relative min-h-[100dvh] flex items-center justify-center px-4 sm:px-6 pt-24 pb-16 overflow-hidden"
      >
        <video
          ref={videoRef}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          disablePictureInPicture
          controls={false}
          className="absolute inset-0 w-full h-full object-cover opacity-80 brightness-[1.32] contrast-105 pointer-events-none"
          src={biz.video_hero ?? "/videos/hero-wrapping.mp4"}
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-b from-[#07080d]/60 via-[#07080d]/30 to-[#07080d] pointer-events-none"
        />
        <div
          aria-hidden
          className="absolute -top-24 left-1/2 -translate-x-1/2 w-[560px] h-[320px] rounded-full bg-amber-500/15 blur-[120px] pointer-events-none"
        />

        <div className="relative z-10 max-w-4xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-amber-400/30 backdrop-blur-md text-[11px] sm:text-xs font-semibold uppercase tracking-widest text-amber-300">
            <HiOutlineSparkles className="size-3.5" />
            <span>{biz.ciudad} · PPF · Wrapping · Cerámico · Detailing</span>
          </div>

          <h1 className="text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-[1.08] text-white text-balance">
            {biz.hero_titulo || "Protegé y Transformá tu Vehículo."}
            <br />
            <span className="bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400 bg-clip-text text-transparent">
              {biz.hero_titulo_gold || "PPF, Wrapping, Cerámico y Detailing."}
            </span>
          </h1>

          <p className="text-sm sm:text-base md:text-lg text-slate-300 max-w-2xl mx-auto font-light leading-relaxed">
            {biz.hero_subtitulo ||
              `Estética vehicular de alta gama en ${biz.ciudad}: blindaje PPF autorregenerable, ploteo y cambio de color reversible, tratamiento cerámico 9H, polarizado nanocerámico y detailing integral. Pedí tu presupuesto para tu auto o camioneta por WhatsApp.`}
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <a
              href="#servicios"
              className="w-full sm:w-auto px-7 py-3.5 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-110 text-slate-950 font-extrabold text-xs sm:text-sm uppercase tracking-wider transition-all shadow-[0_8px_30px_rgba(245,158,11,0.35)] flex items-center justify-center gap-2"
            >
              <span>Ver Servicios y Simulador</span>
            </a>
            <a
              href={waHref(biz, msgGeneral)}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto px-7 py-3.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/20 text-white font-bold text-xs sm:text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-2 backdrop-blur-md"
            >
              <FaWhatsapp className="size-4 text-emerald-400" />
              <span>Consultar por WhatsApp</span>
            </a>
          </div>

          {/* Stats rápidos */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-8 max-w-3xl mx-auto">
            {stats.map((st, idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-white/[0.04] border border-white/10 backdrop-blur-md px-4 py-3 text-center"
              >
                <div className="text-lg sm:text-xl font-extrabold text-amber-300">{st.valor}</div>
                <div className="text-[11px] sm:text-xs text-slate-400">{st.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="h-px max-w-6xl mx-auto bg-gradient-to-r from-transparent via-white/10 to-transparent" />

      {/* 3. CATÁLOGO COMPLETO DE SERVICIOS (CON PPF COLOR COMO CARD INTERACTIVA) */}
      <section id="servicios" className="py-16 sm:py-24 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="inline-block px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest bg-white/5 text-amber-300 border border-white/10 mb-3">
              Catálogo de Servicios
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-3">
              Especialistas en PPF, Wrapping, Cerámico y Detailing en {biz.ciudad}
            </h2>
            <p className="text-slate-400 text-sm sm:text-base">
              Deslizá cada imagen para comparar el antes y después, o probá tonos en vivo en la tarjeta de{" "}
              <strong className="text-amber-300 font-semibold">PPF Color & Wrapping</strong>. Cotizamos cada trabajo a medida según el modelo y estado de tu vehículo.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {servicios.map((s, idx) => {
              const nameLower = (s.nombre || "").toLowerCase();
              const isVisualizerCard =
                Boolean(s.isColorVisualizer) ||
                nameLower.includes("ppf color") ||
                nameLower.includes("ppf de color") ||
                nameLower.includes("simulador");

              const msgServ = isVisualizerCard
                ? `¡Hola! Probé el simulador en la web de ${cleanNombre} y me interesa pedir presupuesto por ${s.nombre} en tono ${selectedColor.name} (${selectedColor.finish}) para mi ${selectedCarType}.`
                : `¡Hola! Me interesa pedir presupuesto por el servicio de ${s.nombre} para mi vehículo en ${cleanNombre}.`;

              return (
                <div
                  key={`${s.nombre}-${idx}`}
                  className="rounded-[24px] overflow-hidden border border-white/10 hover:border-amber-400/40 bg-[#0d1018] flex flex-col justify-between transition-all"
                >
                  <div className="aspect-[4/3] overflow-hidden relative bg-[#141722]">
                    {isVisualizerCard ? (
                      <PpfColorVisualizer biz={biz} onSelectionChange={handleVisualizerChange} />
                    ) : s.antes_img && s.despues_img ? (
                      <CompareSlider
                        before={s.antes_img}
                        after={s.despues_img}
                        alt={s.nombre}
                        real
                        fit={s.foto_fit}
                      />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={s.img || "/servicios/ppf.jpg"}
                        alt={s.nombre}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>

                  <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      {s.proteccion && (
                        <span className="inline-block text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-amber-300 bg-amber-400/10 border border-amber-400/25 px-2.5 py-0.5 rounded-full">
                          {s.proteccion}
                        </span>
                      )}
                      <h3 className="text-lg sm:text-xl font-bold text-white leading-snug">{s.nombre}</h3>
                      <p className="text-sm text-slate-400 leading-relaxed">{s.descripcion}</p>
                      {s.ideal_si && (
                        <p className="text-xs text-slate-300/90 pt-1">
                          <span className="text-amber-300 font-semibold">Ideal para: </span>
                          {s.ideal_si}
                        </p>
                      )}
                    </div>

                    <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-3">
                      <span className="text-xs sm:text-sm font-bold text-amber-300">
                        {s.precio || "Cotizá por WhatsApp"}
                      </span>
                      <a
                        href={waHref(biz, msgServ)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 rounded-full bg-white/10 hover:bg-amber-400 hover:text-slate-950 text-white text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 shrink-0"
                      >
                        <FaWhatsapp className="size-3.5" />
                        <span>{isVisualizerCard ? "Cotizar Tono" : "Cotizar"}</span>
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <div className="h-px max-w-6xl mx-auto bg-gradient-to-r from-transparent via-white/10 to-transparent" />

      {/* 4. POR QUÉ ELEGIR ESTUDIO PROFESIONAL */}
      <section id="ventajas" className="py-16 sm:py-24 px-4 sm:px-6 bg-[#0a0c13]">
        <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-10 items-center">
          <div className="space-y-5">
            <span className="inline-block px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest bg-amber-400/15 text-amber-300 border border-amber-400/30">
              Estándar de Estudio
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white leading-tight">
              ¿Por qué Cuidar y Blindar tu Vehículo con Especialistas?
            </h2>
            <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
              Los trapos y rodillos de lavadero común rayan la laca, el sol deteriora ópticas y tapizados, y repintar paños baja el valor de reventa. Con PPF, wrapping, tratamiento cerámico y detailing profesional protegés y renovás tu auto o camioneta conservando su pintura original de fábrica.
            </p>
            <div className="rounded-2xl border border-amber-400/25 bg-amber-400/5 p-4 flex items-start gap-3">
              <HiShieldCheck className="size-6 text-amber-300 shrink-0 mt-0.5" />
              <p className="text-xs sm:text-sm text-slate-300">
                Trabajamos con insumos y láminas líderes a nivel mundial (XPEL, 3M, Avery Dennison, Llumar, Stek, Koch Chemie y Gyeon) en espacio controlado libre de contaminación y con atención personalizada.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {VENTAJAS_ARGENTINA_PRO.map((item, i) => (
              <div
                key={i}
                className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4"
              >
                <HiOutlineCheckCircle className="size-5 text-amber-400 shrink-0 mt-0.5" />
                <span className="text-sm text-slate-200">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="h-px max-w-6xl mx-auto bg-gradient-to-r from-transparent via-white/10 to-transparent" />

      {/* 5. UBICACIÓN Y CONTACTO */}
      <section id="ubicacion" className="py-16 sm:py-24 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto rounded-[28px] border border-white/10 bg-[#0d1018] p-6 sm:p-10 text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-amber-300 uppercase tracking-widest">
            <FaShieldAlt className="size-3.5" />
            <span>Reservá tu Turno</span>
          </div>

          <h2 className="text-2xl sm:text-4xl font-bold text-white">{cleanNombre}</h2>

          <div className="flex flex-wrap items-center justify-center gap-4 text-sm text-slate-300">
            <span className="inline-flex items-center gap-2">
              <FaMapMarkerAlt className="text-amber-400" />
              {biz.direccion}
            </span>
            {biz.rating != null && (
              <span className="inline-flex items-center gap-1.5 text-amber-300 font-semibold">
                <FaStar /> {biz.rating} ({biz.reviews_count ?? 0} opiniones en Google)
              </span>
            )}
            {biz.horario && (
              <span className="inline-flex items-center gap-1.5 text-slate-400">
                <FaClock /> {biz.horario}
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <a
              href={waHref(biz, msgGeneral)}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto px-7 py-3.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-2"
            >
              <FaWhatsapp className="size-4" />
              <span>Escribir por WhatsApp ({biz.telefono})</span>
            </a>
            <a
              href={mapsHref(biz)}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto px-7 py-3.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-white font-bold text-xs sm:text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-2"
            >
              <FaMapMarkerAlt className="size-4 text-amber-400" />
              <span>Cómo Llegar en Maps</span>
            </a>
          </div>
        </div>
      </section>

      {/* 6. FOOTER */}
      <footer className="border-t border-white/10 py-8 px-4 text-center text-xs text-slate-500">
        <span>
          © {new Date().getFullYear()} {cleanNombre} · Estética Vehicular, PPF, Wrapping, Cerámico & Detailing en {biz.ciudad}, Argentina
        </span>
      </footer>

      {/* Botón flotante WhatsApp */}
      <a
        href={waHref(biz, msgGeneral)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Consultar por WhatsApp"
        className="fixed bottom-5 right-5 z-50 size-14 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-[0_8px_30px_rgba(16,185,129,0.45)] flex items-center justify-center transition-transform hover:scale-105"
      >
        <FaWhatsapp className="size-7" />
      </a>
    </div>
  );
}
