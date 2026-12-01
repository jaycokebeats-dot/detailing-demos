"use client";

import { useEffect, useRef, useState } from "react";
import { FaWhatsapp, FaMapMarkerAlt, FaStar, FaClock, FaCheck, FaPalette, FaShieldAlt } from "react-icons/fa";
import { HiOutlineCheckCircle, HiOutlineSparkles, HiShieldCheck } from "react-icons/hi2";
import type { Business, ServiceItem } from "@/data/business-helpers";
import { waHref, mapsHref } from "@/data/business-helpers";
import CompareSlider from "@/components/CompareSlider";
import { XPEL_COLORS, type CarType, type ColorOption } from "@/components/PpfColorVisualizer";

export const SERVICIOS_WRAPPING: ServiceItem[] = [
  {
    nombre: "Cambio de Color (Wrap Completo)",
    descripcion:
      "Transforma el color de tu auto con vinil automotriz o PPF de color de alta gama (gloss, satinado, mate o metálico). 100% reversible y sin tocar la pintura original de agencia.",
    ideal_si: "Estrenar color único, renovar el look del auto y proteger la pintura original.",
    precio: "Cotiza por WhatsApp",
    proteccion: "100% Reversible · Acabado Uniforme",
    antes_img: "/servicios/ppf-color-antes.png",
    despues_img: "/servicios/ppf-color-despues.png",
  },
  {
    nombre: "PPF Brillante | Paint Protection Film",
    descripcion:
      "Película de poliuretano transparente autorregenerable con el calor. Absorbe impactos de grava en carretera, rayones, portazos y radiación UV sin alterar el brillo de fábrica.",
    ideal_si: "Autos nuevos o de gama alta · Cobertura de frente completo o carrocería total.",
    precio: "Cotiza por WhatsApp",
    proteccion: "Autorregenerable · Anti-Grava",
    antes_img: "/servicios/ppf-brilloso-antes.png",
    despues_img: "/servicios/ppf-brilloso-despues.png",
  },
  {
    nombre: "PPF Mate Satinado",
    descripcion:
      "Convierte cualquier pintura brillante en un acabado mate satinado exclusivo mientras blindas la carrocería contra piedras, arañazos y manchas químicas.",
    ideal_si: "Look stealth/mate elegante con máxima protección física.",
    precio: "Cotiza por WhatsApp",
    proteccion: "Acabado Stealth + Blindaje PPF",
    antes_img: "/servicios/ppf-mate-antes.png",
    despues_img: "/servicios/ppf-mate-despues.png",
  },
  {
    nombre: "Polarizado Cerámico & Antiasalto",
    descripcion:
      "Película nanocerámica de control solar para cristales. Rechaza hasta el 99% de rayos UV y reduce drásticamente el calor en cabina sin perder visibilidad nocturna.",
    ideal_si: "Confort térmico en ciudad o carretera, privacidad y protección interior.",
    precio: "Cotiza por WhatsApp",
    proteccion: "Control Solar · Seguridad Antiasalto",
    antes_img: "/servicios/polarizado-antes.png",
    despues_img: "/servicios/polarizado-despues.png",
  },
  {
    nombre: "Chrome Delete & Detalles Negro Piano",
    descripcion:
      "Eliminación de cromos en parrilla, marcos de ventanas, espejos y emblemas con vinil negro brillante, satinado o fibra de carbono para una estética más deportiva.",
    ideal_si: "Modernizar la línea exterior del auto en un solo día.",
    precio: "Cotiza por WhatsApp",
    proteccion: "Estética Deportiva · Bordes Sellados",
    antes_img: "/servicios/ploteo.jpg",
    despues_img: "/servicios/ppf.jpg",
  },
  {
    nombre: "Sellado Cerámico para Wrap & PPF",
    descripcion:
      "Recubrimiento formulado específicamente para películas de vinil y poliuretano. Facilita la limpieza, evita manchas de lluvia ácida y prolonga la vida del acabado.",
    ideal_si: "Mantener tonos mate, satinados o brillantes impecables por años.",
    precio: "Cotiza por WhatsApp",
    proteccion: "Hidrofobia & Protección UV",
    antes_img: "/servicios/ceramico-antes.png",
    despues_img: "/servicios/ceramico-despues.png",
  },
];

const VENTAJAS_WRAP_PPF = [
  "Pintura original 100% intacta: no pierdes el valor de reventa de tu auto",
  "Reversible en cualquier momento sin dejar residuos ni marcas",
  "Protección real contra gravilla en carretera, rayones y portazos",
  "Colores y acabados (mate, satinado, metálico) imposibles en pintura común",
  "Instalación limpia con bordes ocultos y sin desmontajes innecesarios",
  "Rechazo térmico y filtro UV real con polarizado nanocerámico",
];

export default function LandingMexicoWrapping({ biz }: { biz: Business }) {
  const [scrolled, setScrolled] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Estado del Simulador Interactivo de Colores en vivo
  const [carType, setCarType] = useState<CarType>("SPORT");
  const [selectedColor, setSelectedColor] = useState<ColorOption>(XPEL_COLORS[1]);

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

  const carKey = carType.toLowerCase();
  useEffect(() => {
    XPEL_COLORS.forEach((c) => {
      const img = new Image();
      img.src = `/visualizer/${carKey}_${c.id}.png`;
    });
  }, [carKey]);

  const cleanNombre = biz.nombre
    .replace(/[^\p{L}\p{N}\s.,&|/'-]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
  const brandParts = cleanNombre.split(/\s+/);
  const nombreCorto = biz.nombreCorto || brandParts[0] || cleanNombre;
  const nombreResto = brandParts.slice(1).join(" ");

  const msgGeneral = `Hola! Quisiera cotizar un servicio de Wrap / PPF / Polarizado para mi auto en ${biz.nombre}.`;
  const msgSimulador = `Hola! Probé el simulador en la web de ${biz.nombre} y me interesa cotizar el color ${selectedColor.name} (${selectedColor.finish}) para mi ${carType}.`;

  const servicios =
    biz.servicios && biz.servicios.length > 0 ? biz.servicios : SERVICIOS_WRAPPING;

  const stats = [
    biz.rating != null
      ? { valor: `${biz.rating} ★`, label: "Calificación en Google" }
      : { valor: "5.0 ★", label: "Calificación" },
    biz.reviews_count != null
      ? { valor: `+${biz.reviews_count}`, label: "Clientes satisfechos" }
      : { valor: "100%", label: "Reversible" },
    { valor: "100%", label: "Pintura Original Intacta" },
    { valor: "Garantía", label: "Por Escrito" },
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
              <a href="#simulador" className="hover:text-amber-300 transition-colors">
                Simulador de Colores
              </a>
              <a href="#servicios" className="hover:text-amber-300 transition-colors">
                Servicios
              </a>
              <a href="#ventajas" className="hover:text-amber-300 transition-colors">
                Por qué Wrap / PPF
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
          className="absolute inset-0 w-full h-full object-cover opacity-55 contrast-110 pointer-events-none"
          src={biz.video_hero ?? "/videos/hero-wrapping.mp4"}
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-b from-[#07080d]/85 via-[#07080d]/55 to-[#07080d] pointer-events-none"
        />
        <div
          aria-hidden
          className="absolute -top-24 left-1/2 -translate-x-1/2 w-[560px] h-[320px] rounded-full bg-amber-500/15 blur-[120px] pointer-events-none"
        />

        <div className="relative z-10 max-w-4xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-amber-400/30 backdrop-blur-md text-[11px] sm:text-xs font-semibold uppercase tracking-widest text-amber-300">
            <FaPalette className="size-3.5" />
            <span>{biz.ciudad} (México) · Wrap · PPF · Polarizado</span>
          </div>

          <h1 className="text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-[1.08] text-white text-balance">
            {biz.hero_titulo || "Transforma y Protege tu Auto."}
            <br />
            <span className="bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400 bg-clip-text text-transparent">
              {biz.hero_titulo_gold || "Wrap, PPF y Polarizado Pro."}
            </span>
          </h1>

          <p className="text-sm sm:text-base md:text-lg text-slate-300 max-w-2xl mx-auto font-light leading-relaxed">
            {biz.hero_subtitulo ||
              `Cambio de color reversible, película protectora PPF autorregenerable y polarizado cerámico en ${biz.ciudad}. Prueba colores en vivo y cotiza directo por WhatsApp.`}
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <a
              href="#simulador"
              className="w-full sm:w-auto px-7 py-3.5 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-110 text-slate-950 font-extrabold text-xs sm:text-sm uppercase tracking-wider transition-all shadow-[0_8px_30px_rgba(245,158,11,0.35)] flex items-center justify-center gap-2"
            >
              <HiOutlineSparkles className="size-4" />
              <span>Probar Simulador de Colores</span>
            </a>
            <a
              href={waHref(biz, msgGeneral)}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto px-7 py-3.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/20 text-white font-bold text-xs sm:text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-2 backdrop-blur-md"
            >
              <FaWhatsapp className="size-4 text-emerald-400" />
              <span>Cotizar por WhatsApp</span>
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

      {/* 3. SIMULADOR INTERACTIVO DE WRAP & PPF COLOR (PROTAGONISTA) */}
      <section id="simulador" className="py-16 sm:py-24 px-4 sm:px-6 relative overflow-hidden">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="inline-block px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest bg-amber-400/15 text-amber-300 border border-amber-400/30 mb-3">
              Estudio Interactivo en Vivo
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-3">
              Prueba el Color de tu Próximo Wrap o PPF
            </h2>
            <p className="text-slate-400 text-sm sm:text-base">
              Elige tu carrocería y compara tonos Gloss, Satinados y Metálicos al instante. Cuando encuentres el tuyo, cotízalo directo por WhatsApp.
            </p>
          </div>

          <div className="rounded-[28px] border border-white/15 bg-gradient-to-b from-[#131724] via-[#0b0d14] to-[#07080d] p-4 sm:p-8 shadow-[0_25px_70px_rgba(0,0,0,0.7)]">
            {/* Barra superior: Carrocería + Color activo */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div className="flex items-center gap-1.5 p-1 rounded-full bg-slate-900/90 border border-white/10">
                {(["SEDAN", "SPORT", "SUV"] as CarType[]).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setCarType(type)}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                      carType === type
                        ? "bg-amber-400 text-slate-950 shadow-md"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <span
                  className="size-4 rounded-full border border-white/30"
                  style={{ backgroundColor: selectedColor.hex }}
                />
                <span className="text-xs sm:text-sm font-bold text-amber-300 uppercase tracking-wider">
                  {selectedColor.name}
                </span>
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-white/10 text-slate-300 uppercase">
                  {selectedColor.finish}
                </span>
              </div>
            </div>

            {/* Auto grande en vivo */}
            <div className="relative h-56 sm:h-80 md:h-96 flex items-center justify-center my-2">
              <div
                className="absolute bottom-2 left-1/2 -translate-x-1/2 w-3/4 h-14 rounded-full opacity-35 blur-2xl pointer-events-none transition-colors duration-300"
                style={{ backgroundColor: selectedColor.hex }}
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/visualizer/${carKey}_${selectedColor.id}.png`}
                alt={`${carType} en ${selectedColor.name}`}
                className="max-h-full max-w-full object-contain drop-shadow-[0_20px_35px_rgba(0,0,0,0.85)] transition-all duration-300"
              />
            </div>

            {/* Paleta de 16 colores + botón CTA */}
            <div className="mt-6 pt-6 border-t border-white/10 flex flex-col lg:flex-row items-center justify-between gap-6">
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {XPEL_COLORS.map((color) => {
                  const active = selectedColor.id === color.id;
                  return (
                    <button
                      key={color.id}
                      type="button"
                      title={`${color.name} (${color.finish})`}
                      onClick={() => setSelectedColor(color)}
                      className={`size-8 sm:size-9 rounded-full border-2 transition-all flex items-center justify-center cursor-pointer ${
                        active
                          ? "border-amber-400 scale-115 shadow-[0_0_15px_rgba(251,191,36,0.6)]"
                          : "border-white/25 hover:scale-105"
                      }`}
                      style={{ backgroundColor: color.hex }}
                    >
                      {active && (
                        <FaCheck
                          className={`size-3 ${
                            ["pearl-white", "xpel-yellow", "bond-silver", "thermal-beige"].includes(color.id)
                              ? "text-slate-900"
                              : "text-white"
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <a
                href={waHref(biz, msgSimulador)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full lg:w-auto px-6 py-3.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-2 shrink-0 shadow-[0_6px_25px_rgba(16,185,129,0.35)]"
              >
                <FaWhatsapp className="size-4" />
                <span>Cotizar {selectedColor.name}</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      <div className="h-px max-w-6xl mx-auto bg-gradient-to-r from-transparent via-white/10 to-transparent" />

      {/* 4. SERVICIOS DE WRAP, PPF Y POLARIZADO */}
      <section id="servicios" className="py-16 sm:py-24 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-block px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest bg-white/5 text-amber-300 border border-white/10 mb-3">
              Nuestros Servicios
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-3">
              Especialistas en Wrap, PPF y Polarizado en {biz.ciudad}
            </h2>
            <p className="text-slate-400 text-sm sm:text-base">
              Desliza sobre cada servicio para ver el antes y después. Personalizamos cada cotización según tu modelo de vehículo.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {servicios.map((s, idx) => {
              const msgServ = `Hola! Me interesa cotizar el servicio: ${s.nombre} en ${biz.nombre}.`;
              return (
                <div
                  key={`${s.nombre}-${idx}`}
                  className="rounded-[24px] overflow-hidden border border-white/10 hover:border-amber-400/40 bg-[#0d1018] flex flex-col justify-between transition-all"
                >
                  <div className="aspect-[4/3] overflow-hidden relative bg-[#141722]">
                    {s.antes_img && s.despues_img ? (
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

                  <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      {s.proteccion && (
                        <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-amber-300 bg-amber-400/10 border border-amber-400/25 px-2.5 py-0.5 rounded-full">
                          {s.proteccion}
                        </span>
                      )}
                      <h3 className="text-xl font-bold text-white">{s.nombre}</h3>
                      <p className="text-sm text-slate-400 leading-relaxed">{s.descripcion}</p>
                      {s.ideal_si && (
                        <p className="text-xs text-slate-300/90 pt-1">
                          <span className="text-amber-300 font-semibold">Ideal para: </span>
                          {s.ideal_si}
                        </p>
                      )}
                    </div>

                    <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-3">
                      <span className="text-sm font-bold text-amber-300">
                        {s.precio || "Cotiza por WhatsApp"}
                      </span>
                      <a
                        href={waHref(biz, msgServ)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 rounded-full bg-white/10 hover:bg-amber-400 hover:text-slate-950 text-white text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-1.5"
                      >
                        <FaWhatsapp className="size-3.5" />
                        <span>Cotizar</span>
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

      {/* 5. POR QUÉ WRAP O PPF EN LUGAR DE REPINTAR */}
      <section id="ventajas" className="py-16 sm:py-24 px-4 sm:px-6 bg-[#0a0c13]">
        <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-10 items-center">
          <div className="space-y-5">
            <span className="inline-block px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest bg-amber-400/15 text-amber-300 border border-amber-400/30">
              Criterio Técnico
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white leading-tight">
              ¿Por qué Elegir Wrap o PPF en Lugar de Repintar?
            </h2>
            <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
              Repintar un auto reduce su valor comercial y es irreversible. Con vinil automotriz y PPF de poliuretano cambias de estilo o proteges la carrocería manteniendo la pintura original de fábrica intacta.
            </p>
            <div className="rounded-2xl border border-amber-400/25 bg-amber-400/5 p-4 flex items-start gap-3">
              <HiShieldCheck className="size-6 text-amber-300 shrink-0 mt-0.5" />
              <p className="text-xs sm:text-sm text-slate-300">
                Trabajamos con películas líderes del mercado (3M, Avery Dennison, XPEL, Llumar y Stek) instaladas en área controlada libre de polvo y con garantía por escrito.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {VENTAJAS_WRAP_PPF.map((item, i) => (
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

      {/* 6. UBICACIÓN Y CONTACTO */}
      <section id="ubicacion" className="py-16 sm:py-24 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto rounded-[28px] border border-white/10 bg-[#0d1018] p-6 sm:p-10 text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-amber-300 uppercase tracking-widest">
            <FaShieldAlt className="size-3.5" />
            <span>Agenda tu Cita</span>
          </div>

          <h2 className="text-2xl sm:text-4xl font-bold text-white">{cleanNombre}</h2>

          <div className="flex flex-wrap items-center justify-center gap-4 text-sm text-slate-300">
            <span className="inline-flex items-center gap-2">
              <FaMapMarkerAlt className="text-amber-400" />
              {biz.direccion}
            </span>
            {biz.rating != null && (
              <span className="inline-flex items-center gap-1.5 text-amber-300 font-semibold">
                <FaStar /> {biz.rating} ({biz.reviews_count ?? 0} reseñas en Google)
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
              <span>Mandar WhatsApp ({biz.telefono})</span>
            </a>
            <a
              href={mapsHref(biz)}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto px-7 py-3.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-white font-bold text-xs sm:text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-2"
            >
              <FaMapMarkerAlt className="size-4 text-amber-400" />
              <span>Ver en Google Maps</span>
            </a>
          </div>
        </div>
      </section>

      {/* 7. FOOTER */}
      <footer className="border-t border-white/10 py-8 px-4 text-center text-xs text-slate-500">
        <span>
          © {new Date().getFullYear()} {cleanNombre} · Wrap, PPF & Polarizado en {biz.ciudad} (México)
        </span>
      </footer>

      {/* Botón flotante WhatsApp */}
      <a
        href={waHref(biz, msgGeneral)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Cotizar por WhatsApp"
        className="fixed bottom-5 right-5 z-50 size-14 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-[0_8px_30px_rgba(16,185,129,0.45)] flex items-center justify-center transition-transform hover:scale-105"
      >
        <FaWhatsapp className="size-7" />
      </a>
    </div>
  );
}
