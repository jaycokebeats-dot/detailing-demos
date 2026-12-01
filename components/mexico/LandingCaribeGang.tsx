"use client";

import { useEffect, useRef, useState } from "react";
import {
  FaWhatsapp,
  FaMapMarkerAlt,
  FaStar,
  FaClock,
  FaShieldAlt,
  FaCar,
  FaBuilding,
  FaHome,
  FaPaintRoller,
} from "react-icons/fa";
import { HiOutlineCheckCircle, HiShieldCheck, HiOutlineSparkles } from "react-icons/hi2";
import type { Business, ServiceItem } from "@/data/business-helpers";
import { waHref, mapsHref } from "@/data/business-helpers";
import CompareSlider from "@/components/CompareSlider";
import PpfColorVisualizer from "@/components/PpfColorVisualizer";

/** Logo oficial 3M en SVG vectorial nítido (sin TM) */
function Logo3M({ className = "h-12 w-auto" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 172 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="3M"
    >
      <path
        d="M48.4 14.5C64.6 14.5 77.2 21.8 77.2 34.8C77.2 42.9 71.7 48.7 63.2 51.1C73.5 53.2 80.1 60.1 80.1 70.1C80.1 84.9 66.1 93.5 47.3 93.5C31.2 93.5 18.8 86.2 16.3 73.9L34.9 70.8C36.1 76.1 40.8 79.3 47.5 79.3C55.2 79.3 60.5 75.5 60.5 69.2C60.5 62.6 54.9 59.1 45.4 59.1H37.8V45.4H45.1C53.5 45.4 58.1 42.2 58.1 36.4C58.1 30.8 53.6 27.9 47.2 27.9C41.3 27.9 37.1 30.9 35.8 36.1L18.2 32.6C21.3 20.6 33.1 14.5 48.4 14.5Z"
        fill="#FF0000"
      />
      <path
        d="M82.5 16.2H109.8L120.2 58.8L130.6 16.2H157.9V91.8H139.6V40.8L127.4 91.8H113L100.8 40.8V91.8H82.5V16.2Z"
        fill="#FF0000"
      />
    </svg>
  );
}

const SERVICIOS_CARIBE_GANG: (ServiceItem & {
  garantia?: string;
  isColorVisualizer?: boolean;
})[] = [
  {
    nombre: "Polarizado 3M & Convencional Automotriz",
    garantia: "3M: 10 Años · Convencional: 3 Años",
    proteccion: "Control Solar · Rechazo UV 99%",
    descripcion:
      "Instalación profesional de películas 3M de gama premium (10 años de garantía) y películas de calidad convencional (3 años de garantía). Tonos disponibles: 5%, 20%, 35%, 50% y 70%. Reduce el calor extremo de Playa del Carmen sin perder visibilidad.",
    ideal_si: "Proteger tu auto del sol del Caribe con el tono exacto que buscas y garantía por escrito.",
    precio: "Cotizar por WhatsApp",
    antes_img: "/servicios/polarizado-antes.png",
    despues_img: "/servicios/polarizado-despues.png",
  },
  {
    nombre: "PPF Brillante (Paint Protection Film)",
    garantia: "10 Años de Garantía",
    proteccion: "Autorregenerable · Anti-Grava",
    descripcion:
      "Película de poliuretano transparente de alto brillo con tecnología autorregenerable al calor. Protege la pintura original contra piedras en carretera, rayones, portazos, salitre y radiación UV.",
    ideal_si: "Autos nuevos o seminuevos que quieres mantener intactos por 10 años.",
    precio: "Cotizar por WhatsApp",
    antes_img: "/servicios/ppf-brilloso-antes.png",
    despues_img: "/servicios/ppf-brilloso-despues.png",
  },
  {
    nombre: "PPF Mate Satinado (Stealth)",
    garantia: "10 Años de Garantía",
    proteccion: "Acabado Mate + Blindaje Total",
    descripcion:
      "Convierte cualquier pintura brillante en un acabado mate satinado exclusivo mientras blindas la carrocería contra impactos de grava, arañazos y manchas químicas.",
    ideal_si: "Look deportivo mate/satinado con protección física real de 10 años.",
    precio: "Cotizar por WhatsApp",
    antes_img: "/servicios/ppf-mate-antes.png",
    despues_img: "/servicios/ppf-mate-despues.png",
  },
  {
    nombre: "PPF de Color & Wrap Automotriz",
    garantia: "10 Años en PPF de Color",
    proteccion: "Simulador Interactivo · Reversible",
    descripcion:
      "Prueba los tonos en vivo directo en esta tarjeta y cambia el color completo o parcial de tu vehículo en acabado brillante, mate o metálico manteniendo la pintura original intacta.",
    ideal_si: "Renovar el estilo de tu auto con protección real y 100% reversible.",
    precio: "Cotizar por WhatsApp",
    isColorVisualizer: true,
  },
  {
    nombre: "Corrección de Pintura",
    garantia: "Acabado Espejo",
    proteccion: "Eliminación de Swirls y Rayones",
    descripcion:
      "Proceso técnico de pulido en múltiples pasos para eliminar remolinos (swirls), micro-rayones, oxidación y opacidad, devolviendo la profundidad y brillo original al barniz.",
    ideal_si: "Autos con pintura opaca, rayada o como preparación previa a cerámico o PPF.",
    precio: "Cotizar por WhatsApp",
    antes_img: "/before-after/pintura-antes.jpg",
    despues_img: "/before-after/pintura-despues.jpg",
  },
  {
    nombre: "Recubrimientos Cerámicos",
    garantia: "Alta Durabilidad 9H",
    proteccion: "Hidrofobia Extrema & UV",
    descripcion:
      "Sellado nanocerámico de alta resistencia que crea una capa hidrofóbica sobre pintura, rines o PPF. Repele agua, polvo, excremento de aves, salitre y facilita cada lavado.",
    ideal_si: "Mantener brillo profundo y limpieza fácil frente al clima húmedo y sol.",
    precio: "Cotizar por WhatsApp",
    antes_img: "/servicios/ceramico-antes.png",
    despues_img: "/servicios/ceramico-despues.png",
  },
  {
    nombre: "Pulido y Restauración de Faros Frontales y Calaveras",
    garantia: "Claridad & Sellado UV",
    proteccion: "Polímero & Protección Solar",
    descripcion:
      "Eliminamos el amarillamiento, opacidad y quemaduras solares en faros frontales y calaveras traseras, devolviendo su transparencia original y mejorando tu visibilidad nocturna.",
    ideal_si: "Faros opacos o amarillentos que restan estética y seguridad al manejar.",
    precio: "Cotizar por WhatsApp",
    antes_img: "/before-after/faros-polymer-antes.jpg",
    despues_img: "/before-after/faros-polymer-despues.jpg",
  },
  {
    nombre: "Pulido de Cristales contra Lluvia Ácida",
    garantia: "Visión Nítida",
    proteccion: "Descontaminado + Sellado",
    descripcion:
      "Removemos marcas de gota seca, sarro y lluvia ácida incrustada en parabrisas, medallón y vidrios laterales, recuperando la transparencia total bajo lluvia y sol.",
    ideal_si: "Cristales manchados que dificultan la visión de noche o con lluvia.",
    precio: "Cotizar por WhatsApp",
    antes_img: "/caribe-gang/cristales-lluvia-acida-antes.jpg",
    despues_img: "/caribe-gang/cristales-lluvia-acida-despues.jpg",
  },
  {
    nombre: "Taller de Pintura Automotriz en General",
    garantia: "Igualación de Color",
    proteccion: "Cabina & Acabado de Agencia",
    descripcion:
      "Contamos con taller propio de pintura automotriz en general: retoques, repintado de piezas, facias, rines y trabajos completos con igualación computarizada y acabado profesional.",
    ideal_si: "Reparar golpes, raspones profundos o renovar piezas completas.",
    precio: "Cotizar por WhatsApp",
    antes_img: "/before-after/platinum-full-detail-antes.jpg",
    despues_img: "/before-after/platinum-full-detail-despues.jpg",
  },
];

const LINEAS_3M = [
  {
    titulo: "3M Automotriz",
    subtitulo: "Crystalline · Ceramic IR · Color Stable",
    bgImg: "/caribe-gang/3m-automotriz-bg.jpg",
    icono: FaCar,
    puntos: [
      "Rechazo superior de calor infrarrojo ideal para Playa del Carmen",
      "Bloqueo de hasta 99% de rayos UV (cuida piel e interiores)",
      "Cero interferencia con señal celular, GPS o TAG",
      "10 años de garantía oficial contra burbujas o decoloración",
    ],
  },
  {
    titulo: "3M PPF",
    subtitulo: "Brillante · Mate Satinado · Color",
    bgImg: "/caribe-gang/3m-ppf-bg.jpg",
    icono: FaShieldAlt,
    puntos: [
      "Poliuretano autorregenerable con el calor del sol",
      "Escudo invisible contra grava, rayones y salitre marino",
      "Disponible en acabado Brillante, Mate y Color",
      "10 años de garantía por escrito contra amarillamiento",
    ],
  },
  {
    titulo: "3M Arquitectónica",
    subtitulo: "Casas · Departamentos · Oficinas",
    bgImg: "/caribe-gang/3m-arquitectonica-bg.jpg",
    icono: FaBuilding,
    puntos: [
      "Reduce drásticamente la temperatura interior y el gasto de A/C",
      "Privacidad diurna y confort visual sin oscurecer el espacio",
      "Película de seguridad anti-astillas para ventanas y canceles",
      "Protege muebles, pisos y cortinas de la decoloración solar",
    ],
  },
];

export default function LandingCaribeGang({ biz }: { biz: Business }) {
  const [scrolled, setScrolled] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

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

  const msgGeneral = `¡Hola! Vi la web de ${cleanNombre} en Playa del Carmen y me gustaría cotizar un servicio.`;
  const msg3M = `¡Hola! Me interesa cotizar Película 3M Premium (Automotriz / PPF / Arquitectónica) con 10 años de garantía en ${cleanNombre}.`;
  const msgConvencional = `¡Hola! Me interesa cotizar Polarizado de Calidad Convencional (3 años de garantía) en ${cleanNombre}.`;
  const msgArquitectonico = `¡Hola! Quisiera cotizar Película Arquitectónica 3M para casa / oficina en Playa del Carmen.`;

  const stats = [
    { valor: "10 Años", label: "Garantía 3M y PPF" },
    { valor: "3 Años", label: "Garantía Convencional" },
    biz.rating != null
      ? { valor: `${biz.rating} ★`, label: `${biz.reviews_count ?? 23} reseñas en Google` }
      : { valor: "4.8 ★", label: "Calificación Google" },
    { valor: "Auto + Casa", label: "Automotriz & Arquitectónico" },
  ];

  return (
    <div className="min-h-screen bg-[#0c0e16] text-slate-100 selection:bg-red-500/30">
      {/* 1. NAVBAR (sin Simulador) */}
      <div className="fixed top-0 left-0 right-0 z-50 px-3 sm:px-6 pt-3 sm:pt-4 pointer-events-none">
        <header
          className={`pointer-events-auto max-w-6xl mx-auto rounded-full transition-all duration-300 border ${
            scrolled
              ? "bg-[#0b0d14]/92 backdrop-blur-xl border-white/15 shadow-[0_10px_35px_rgba(0,0,0,0.7)]"
              : "bg-[#0b0d14]/60 backdrop-blur-md border-white/10"
          }`}
        >
          <div className="flex items-center justify-between px-4 sm:px-7 h-14 sm:h-16">
            <a href="#hero" className="flex items-center gap-2 min-w-0">
              <span className="size-2.5 rounded-full bg-amber-400 shadow-[0_0_12px_#fbbf24] shrink-0" />
              <span className="font-bold tracking-tight text-sm sm:text-base text-white truncate">
                Caribe Gang
                <span className="hidden sm:inline font-normal text-slate-400"> · Polarizados & Wrap</span>
              </span>
            </a>

            <nav className="hidden md:flex items-center gap-7 text-xs uppercase tracking-widest text-slate-300">
              <a href="#peliculas-3m" className="hover:text-red-400 transition-colors font-semibold">
                Películas 3M
              </a>
              <a href="#servicios" className="hover:text-amber-300 transition-colors">
                Servicios
              </a>
              <a href="#arquitectonico" className="hover:text-amber-300 transition-colors">
                Casas & Oficinas
              </a>
              <a href="#ubicacion" className="hover:text-amber-300 transition-colors">
                Ubicación
              </a>
            </nav>

            <a
              href={waHref(biz, msgGeneral)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-red-600 hover:bg-red-500 text-white text-xs font-extrabold uppercase tracking-wider transition-all active:scale-95 shrink-0 shadow-[0_4px_15px_rgba(220,38,38,0.4)]"
            >
              <FaWhatsapp className="size-3.5" />
              <span>Cotizar</span>
            </a>
          </div>
        </header>
      </div>

      {/* 2. HERO PROTAGONIZADO POR 3M MARCA PREMIUM */}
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
          className="absolute inset-0 w-full h-full object-cover opacity-70 brightness-125 contrast-105 pointer-events-none"
          src={biz.video_hero ?? "/videos/hero-wrapping.mp4"}
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-b from-[#0c0e16]/75 via-[#0c0e16]/45 to-[#0c0e16] pointer-events-none"
        />
        <div
          aria-hidden
          className="absolute -top-24 left-1/2 -translate-x-1/2 w-[620px] h-[340px] rounded-full bg-red-600/15 blur-[130px] pointer-events-none"
        />

        <div className="relative z-10 max-w-4xl mx-auto text-center space-y-5">
          {/* Logo oficial Caribe Gang con iluminación en los bordes */}
          <div className="flex justify-center -mt-2 sm:-mt-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/caribe-gang/caribe-gang-logo.png"
              alt={cleanNombre}
              className="h-40 sm:h-52 md:h-60 w-auto object-contain drop-shadow-[0_0_32px_rgba(251,191,36,0.45)] transition-transform hover:scale-105"
            />
          </div>

          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/15 backdrop-blur-md text-[11px] sm:text-xs font-semibold uppercase tracking-widest text-amber-300">
            <span>Playa del Carmen, Q.R. · Polarizados, PPF, Pintura & Detallado</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08] text-white text-balance">
            Películas <span className="text-red-500 font-black">3M</span>,{" "}
            <span className="bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400 bg-clip-text text-transparent">
              PPF y Detallado.
            </span>
          </h1>

          <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto font-light leading-relaxed">
            Línea premium <strong className="text-white font-semibold">3M y PPF (10 años de garantía)</strong> para auto, casa u oficina, línea convencional (<strong className="text-white font-semibold">3 años</strong>) y taller de pintura.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <a
              href="#peliculas-3m"
              className="w-full sm:w-auto px-7 py-3.5 rounded-full bg-gradient-to-r from-red-600 to-red-500 hover:brightness-110 text-white font-extrabold text-xs sm:text-sm uppercase tracking-wider transition-all shadow-[0_8px_30px_rgba(220,38,38,0.4)] flex items-center justify-center gap-2"
            >
              <span>Ver Línea 3M Premium</span>
            </a>
            <a
              href={waHref(biz, msgGeneral)}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto px-7 py-3.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/25 text-white font-bold text-xs sm:text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-2 backdrop-blur-md"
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

      <div className="h-px max-w-6xl mx-auto bg-gradient-to-r from-transparent via-red-500/30 to-transparent" />

      {/* 3. SECCIÓN PRINCIPAL: PELÍCULAS 3M MARCA PREMIUM + LÍNEA CONVENCIONAL */}
      <section id="peliculas-3m" className="py-16 sm:py-24 px-4 sm:px-6 relative overflow-hidden">
        <div
          aria-hidden
          className="absolute top-12 left-1/2 -translate-x-1/2 w-[500px] h-[250px] rounded-full bg-red-600/10 blur-[120px] pointer-events-none"
        />
        <div className="max-w-6xl mx-auto relative z-10">
          {/* Header con Logo 3M en grande */}
          <div className="text-center max-w-3xl mx-auto mb-14 space-y-5">
            <div className="inline-flex items-center justify-center bg-white rounded-3xl px-8 py-4 shadow-[0_15px_45px_rgba(255,0,0,0.22)]">
              <Logo3M className="h-14 sm:h-16 w-auto" />
            </div>
            <div>
              <span className="inline-block px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest bg-red-500/15 text-red-400 border border-red-500/30 mb-3">
                Nuestra Marca Premium Estrella
              </span>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-3">
                Películas 3M para Auto, PPF y Arquitectura
              </h2>
              <p className="text-slate-400 text-sm sm:text-base">
                En <strong className="text-white">Caribe Gang</strong> apostamos por la calidad original <strong className="text-white">3M</strong>, líder mundial en control solar y protección vehicular, respaldada con <strong className="text-amber-300">10 años de garantía</strong>.
              </p>
            </div>
          </div>

          {/* 3 Pilares 3M con imagen de fondo */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            {LINEAS_3M.map((linea) => {
              const Icon = linea.icono;
              return (
                <div
                  key={linea.titulo}
                  className="group relative rounded-[24px] overflow-hidden border border-white/15 hover:border-red-500/50 bg-[#0b0d14] p-6 sm:p-7 flex flex-col justify-between transition-all"
                >
                  {/* Imagen de fondo con overlay sutil para buena lectura */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={linea.bgImg}
                    alt={linea.titulo}
                    className="absolute inset-0 w-full h-full object-cover opacity-45 brightness-115 group-hover:opacity-55 group-hover:scale-105 transition-all duration-500 pointer-events-none"
                  />
                  <div
                    aria-hidden
                    className="absolute inset-0 bg-gradient-to-t from-[#0c0e16]/90 via-[#10131e]/70 to-[#10131e]/55 pointer-events-none"
                  />

                  <div className="relative z-10">
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <div className="size-11 rounded-2xl bg-red-500/20 border border-red-500/40 flex items-center justify-center text-red-400 backdrop-blur-sm">
                        <Icon className="size-5" />
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40 backdrop-blur-sm">
                        10 Años Garantía
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-white mb-1">{linea.titulo}</h3>
                    <p className="text-xs font-semibold text-red-400 uppercase tracking-wider mb-4">
                      {linea.subtitulo}
                    </p>
                    <ul className="space-y-2.5">
                      {linea.puntos.map((pt, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-sm text-slate-200">
                          <HiOutlineCheckCircle className="size-4 text-red-400 shrink-0 mt-0.5" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <a
                    href={waHref(biz, `¡Hola! Me interesa cotizar ${linea.titulo} en ${cleanNombre}.`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="relative z-10 mt-6 w-full py-2.5 rounded-full bg-white/10 hover:bg-red-600 text-white text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 border border-white/20 hover:border-red-500 backdrop-blur-sm"
                  >
                    <FaWhatsapp className="size-3.5" />
                    <span>Cotizar {linea.titulo}</span>
                  </a>
                </div>
              );
            })}
          </div>

          {/* Comparativa clara: 3M & PPF (10 años) vs Calidad Convencional (3 años) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-[24px] border-2 border-red-500/50 bg-gradient-to-br from-red-950/30 via-[#0e1018] to-[#0b0d14] p-6 sm:p-8 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full bg-red-600 text-white text-[11px] font-black uppercase tracking-wider">
                    Gama Premium
                  </span>
                  <span className="text-sm font-extrabold text-amber-300">10 AÑOS DE GARANTÍA</span>
                </div>
                <h3 className="text-2xl font-bold text-white">Película 3M & PPF</h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  La máxima tecnología en polarizado nanocerámico/multicapa 3M, PPF (Brillante, Mate y Color) y películas arquitectónicas para casa u oficina. Máximo rechazo térmico para el sol intenso de Playa del Carmen.
                </p>
              </div>
              <a
                href={waHref(biz, msg3M)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-red-600 hover:bg-red-500 text-white text-xs font-extrabold uppercase tracking-wider transition-all"
              >
                <FaWhatsapp className="size-4" />
                <span>Cotizar Línea 3M (10 Años)</span>
              </a>
            </div>

            <div className="rounded-[24px] border border-white/15 bg-[#131724] p-6 sm:p-8 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30 text-[11px] font-black uppercase tracking-wider">
                    Opción Funcional
                  </span>
                  <span className="text-sm font-extrabold text-amber-300">3 AÑOS DE GARANTÍA</span>
                </div>
                <h3 className="text-2xl font-bold text-white">Película de Calidad Convencional</h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  También contamos con películas de calidad convencional de excelente desempeño para quienes buscan privacidad, filtro UV y estética limpia con una inversión accesible y <strong className="text-white">3 años de garantía</strong> por escrito.
                </p>
              </div>
              <a
                href={waHref(biz, msgConvencional)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-white/10 hover:bg-amber-400 hover:text-slate-950 text-white text-xs font-extrabold uppercase tracking-wider transition-all"
              >
                <FaWhatsapp className="size-4" />
                <span>Cotizar Línea Convencional (3 Años)</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      <div className="h-px max-w-6xl mx-auto bg-gradient-to-r from-transparent via-white/10 to-transparent" />

      {/* 4. CATÁLOGO COMPLETO DE SERVICIOS CON ANTES Y DESPUÉS + SIMULADOR INTEGRADO EN CARD */}
      <section id="servicios" className="py-16 sm:py-24 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="inline-block px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest bg-white/5 text-amber-300 border border-white/10 mb-3">
              Taller de Pintura, Detallado, PPF & Polarizados
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-3">
              Resultados Reales en Cada Servicio
            </h2>
            <p className="text-slate-400 text-sm sm:text-base">
              Desliza sobre cada tarjeta para comparar el antes y después, o prueba colores en vivo en la tarjeta de <strong className="text-white">PPF de Color & Wrap</strong>.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {SERVICIOS_CARIBE_GANG.map((s, idx) => {
              const msgServ = `¡Hola! Me interesa cotizar el servicio: ${s.nombre} en ${cleanNombre}.`;
              return (
                <div
                  key={`${s.nombre}-${idx}`}
                  className="rounded-[24px] overflow-hidden border border-white/15 hover:border-amber-400/40 bg-[#131724] flex flex-col justify-between transition-all"
                >
                  <div className="aspect-[4/3] overflow-hidden relative bg-[#141722]">
                    {s.isColorVisualizer ? (
                      <PpfColorVisualizer biz={biz} />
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
                      <div className="flex flex-wrap items-center gap-2">
                        {s.garantia && (
                          <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider text-amber-300 bg-amber-400/10 border border-amber-400/30 px-2.5 py-0.5 rounded-full">
                            {s.garantia}
                          </span>
                        )}
                        {s.proteccion && (
                          <span className="inline-block text-[10px] font-semibold uppercase tracking-wider text-slate-300 bg-white/5 border border-white/10 px-2.5 py-0.5 rounded-full">
                            {s.proteccion}
                          </span>
                        )}
                      </div>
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
                        {s.precio || "Cotizar por WhatsApp"}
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

      {/* 5. PELÍCULA ARQUITECTÓNICA (CASAS & OFICINAS) + TALLER DE PINTURA Y DETALLADO */}
      <section id="arquitectonico" className="py-16 sm:py-24 px-4 sm:px-6 bg-[#10131e]">
        <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-8 items-stretch">
          {/* Card Arquitectónica 3M */}
          <div className="rounded-[28px] border border-red-500/30 bg-gradient-to-b from-[#151824] to-[#0b0d14] p-7 sm:p-9 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-red-500/15 border border-red-500/30 text-red-400 text-xs font-bold uppercase tracking-widest">
                <FaHome className="size-3.5" />
                <span>3M Arquitectónico · Casas & Oficinas</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white leading-tight">
                Protección Solar 3M para Tu Casa, Depa u Oficina
              </h2>
              <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                No solo protegemos tu vehículo. Instalamos películas arquitectónicas <strong className="text-white">3M</strong> en ventanales, terrazas, departamentos, oficinas y locales comerciales en Playa del Carmen y la Riviera Maya.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {[
                  "Ahorro real de luz y aire acondicionado",
                  "Privacidad sin perder vista al exterior",
                  "Seguridad anti-astillas ante impactos",
                  "10 años de garantía en línea 3M",
                ].map((item, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2 text-xs sm:text-sm text-slate-200 bg-white/[0.03] border border-white/10 rounded-xl p-3"
                  >
                    <HiShieldCheck className="size-4 text-red-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            <a
              href={waHref(biz, msgArquitectonico)}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 rounded-full bg-red-600 hover:bg-red-500 text-white font-extrabold text-xs sm:text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-2"
            >
              <FaWhatsapp className="size-4" />
              <span>Cotizar Película Arquitectónica</span>
            </a>
          </div>

          {/* Card Taller de Pintura & Detallado */}
          <div className="rounded-[28px] border border-amber-400/25 bg-gradient-to-b from-[#151824] to-[#0b0d14] p-7 sm:p-9 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 text-xs font-bold uppercase tracking-widest">
                <FaPaintRoller className="size-3.5" />
                <span>Taller Propio de Pintura & Detallado</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white leading-tight">
                Todo en un Solo Lugar: Pintura General & Detallado Automotriz
              </h2>
              <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                Nuestro taller está equipado para atender tu vehículo de forma integral: desde pintura automotriz en general hasta corrección de laca, cerámicos 9H, eliminación de lluvia ácida en cristales y restauración de faros y calaveras.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {[
                  "Taller de pintura automotriz en general",
                  "Corrección de pintura y cerámicos",
                  "Pulido de cristales vs lluvia ácida",
                  "Restauración de faros y calaveras",
                ].map((item, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2 text-xs sm:text-sm text-slate-200 bg-white/[0.03] border border-white/10 rounded-xl p-3"
                  >
                    <HiOutlineSparkles className="size-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            <a
              href={waHref(
                biz,
                `¡Hola! Me gustaría agendar una valoración en el taller de pintura y detallado de ${cleanNombre}.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-2"
            >
              <FaWhatsapp className="size-4" />
              <span>Agendar Valoración en Taller</span>
            </a>
          </div>
        </div>
      </section>

      <div className="h-px max-w-6xl mx-auto bg-gradient-to-r from-transparent via-white/10 to-transparent" />

      {/* 6. UBICACIÓN Y CONTACTO */}
      <section id="ubicacion" className="py-16 sm:py-24 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto rounded-[28px] border border-white/15 bg-[#131724] p-6 sm:p-10 text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-amber-300 uppercase tracking-widest">
            <FaShieldAlt className="size-3.5" />
            <span>Agenda tu Cita en Playa del Carmen</span>
          </div>

          <h2 className="text-2xl sm:text-4xl font-bold text-white">{cleanNombre}</h2>

          <div className="flex flex-wrap items-center justify-center gap-4 text-sm text-slate-300">
            <span className="inline-flex items-center gap-2">
              <FaMapMarkerAlt className="text-amber-400" />
              {biz.direccion}
            </span>
            {biz.rating != null && (
              <span className="inline-flex items-center gap-1.5 text-amber-300 font-semibold">
                <FaStar /> {biz.rating} ({biz.reviews_count ?? 23} reseñas en Google)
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
      <footer className="border-t border-white/10 py-10 px-4 text-center text-xs text-slate-500 space-y-5">
        <div className="flex justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/caribe-gang/caribe-gang-logo.png"
            alt={cleanNombre}
            className="h-24 sm:h-28 w-auto object-contain opacity-95 drop-shadow-[0_0_22px_rgba(251,191,36,0.4)] transition-transform hover:scale-105"
          />
        </div>
        <span>
          © {new Date().getFullYear()} {cleanNombre} · Películas 3M, PPF, Wrap, Pintura & Detallado en {biz.ciudad}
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
