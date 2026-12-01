"use client";

import { useEffect, useRef, useState } from "react";
import { FaWhatsapp, FaMapMarkerAlt, FaStar, FaClock, FaInstagram, FaFacebookF } from "react-icons/fa";
import { HiOutlineCheckCircle, HiOutlineSparkles, HiShieldCheck } from "react-icons/hi2";
import type { Business, ServiceItem } from "@/data/business-helpers";
import { waHref, mapsHref } from "@/data/business-helpers";
import SectionDivider from "@/components/SectionDivider";
import CompareSlider from "@/components/CompareSlider";
import PpfColorVisualizer from "@/components/PpfColorVisualizer";
import CotizadorPlatinum from "./CotizadorPlatinum";
import CotizadorShalom from "./CotizadorShalom";
import CotizadorTheZone from "./CotizadorTheZone";
import { LuSparkles, LuWrench, LuDisc, LuGauge, LuSettings } from "react-icons/lu";

// Servicios estándar para México con precios de referencia en Pesos Mexicanos ($ MXN) y modismos de México
export const SERVICIOS_MEXICO: ServiceItem[] = [
  {
    nombre: "Estética & Detallado de Motor",
    descripcion: "Limpieza técnica profunda de la bahía del motor con vapor controlado y desengrasantes dieléctricos seguros. Nutrición y abrillantado de mangueras y plásticos con terminado satinado original libre de siliconas grasosas.",
    ideal_si: "Recuperar el aspecto de agencia bajo el cofre y proteger plásticos y mangueras.",
    precio: "Desde $1,300 MXN",
    proteccion: "Acondicionado Dieléctrico de Plásticos",
    antes_img: "/before-after/motor-antes.jpg",
    despues_img: "/before-after/motor-despues.jpg",
  },
  {
    nombre: "Tratamiento Cerámico 9H",
    descripcion: "Recubrimiento nanotecnológico de alta dureza. Otorga un brillo cristalino espectacular, extrema repelencia al agua y suciedad (hidrofobia), y protección UV contra la radiación solar y lluvia ácida.",
    ideal_si: "Conserva la pintura impecable, repele agua y polvo, y facilita enormemente el lavado.",
    precio: "Desde $4,800 MXN",
    proteccion: "Brillo Espejo & Máxima Hidrofobia",
    antes_img: "/servicios/ceramico-antes.png",
    despues_img: "/servicios/ceramico-despues.png",
  },
  {
    nombre: "PPF Brillante | Paint Protection Film",
    descripcion: "Película de poliuretano autorregenerable de alto impacto con terminado Gloss brillante. Protege la pintura original contra impactos de grava en carretera, rayones y rayos UV, conservando la máxima profundidad de color.",
    ideal_si: "Película autorregenerable con calor · Cobertura para frente o carrocería completa.",
    precio: "Desde $9,500 MXN",
    proteccion: "Protección Física de Alto Impacto",
    antes_img: "/servicios/ppf-brilloso-antes.png",
    despues_img: "/servicios/ppf-brilloso-despues.png",
  },
  {
    nombre: "PPF Mate | Paint Protection Film",
    descripcion: "Película autorregenerable de terminado satinado mate. Transforma el color original de tu auto en un acabado mate exclusivo y protector sin tocar la pintura de fábrica.",
    ideal_si: "Transformación a terminado mate satinado elegante con protección física contra piedras y rayones.",
    precio: "Consultar Presupuesto",
    proteccion: "Acabado Mate Satinado Protector",
    antes_img: "/servicios/ppf-mate-antes.png",
    despues_img: "/servicios/ppf-mate-despues.png",
  },
  {
    nombre: "PPF Color | Paint Protection Film",
    descripcion: "Película autorregenerable de protección con pigmentos de color de alta calidad. Cambia el color de tu auto al tono que prefieras mientras proteges la pintura original contra piedras y arañazos.",
    ideal_si: "Cambio de color con protección autorregenerable de alto impacto.",
    precio: "Consultar Presupuesto",
    proteccion: "Personalización & Protección Total",
    antes_img: "/servicios/ppf-color-antes.png",
    despues_img: "/servicios/ppf-color-despues.png",
  },
  {
    nombre: "Detallado Interior & Vestiduras",
    descripcion: "Desinfección integral de cabina con vapor seco: extracción profunda en vestiduras de tela o tratamiento nutritivo para asientos de piel, alfombras, cielo, ductos de aire y plásticos.",
    ideal_si: "Recuperar la textura, aroma y sensación de auto limpio y cuidado a detalle.",
    precio: "Desde $1,900 MXN",
    proteccion: "Desinfección & Acondicionado",
    antes_img: "/servicios/limpieza-tapizado-antes.png",
    despues_img: "/servicios/limpieza-tapizado-despues.png",
  },
  {
    nombre: "Reparación de Vestiduras & Piel",
    descripcion: "Restauración especializada de asientos y volantes de piel o tela. Reparación de roturas, grietas, desgaste de uso y quemaduras devolviendo el color y textura original.",
    ideal_si: "Solución para roturas, quemaduras o desgaste en asientos y volantes.",
    precio: "Cotización Previa",
    proteccion: "Restauración de Vestiduras",
    antes_img: "/servicios/reparacion-tapizado-antes.png",
    despues_img: "/servicios/reparacion-tapizado-despues.png",
  },
  {
    nombre: "Película de Control Solar & Cerámica",
    descripcion: "Película de control solar con tecnología cerámica para cristales. Reduce drásticamente la temperatura en cabina y filtra los rayos UV sin afectar la claridad óptica.",
    ideal_si: "Rechazo de calor, protección solar para interiores y mayor privacidad.",
    precio: "Desde $2,400 MXN",
    proteccion: "Control Térmico & Filtro UV",
    antes_img: "/servicios/polarizado-antes.png",
    despues_img: "/servicios/polarizado-despues.png",
  },
  {
    nombre: "Reparación de Abolladuras (PDR)",
    descripcion: "Técnica artesanal de varillero para eliminar abolladuras, portazos de estacionamiento y daños por granizo sin necesidad de hojalatería tradicional ni repintar el auto.",
    ideal_si: "Reparar golpes manteniendo la pintura y el valor comercial original de agencia.",
    precio: "Presupuesto y Cita Previa",
    proteccion: "100% Pintura Original de Fábrica",
    antes_img: "/servicios/sacabollos-antes.png",
    despues_img: "/servicios/sacabollos-despues.png",
  },
];

// Servicios de referencia para el nicho wrapping / PPF / polarizado (editables por negocio vía biz.servicios)
// OJO: el nombre de "Cambio de Color" contiene "ppf color" para activar el simulador interactivo de colores.
export const SERVICIOS_WRAPPING: ServiceItem[] = [
  {
    nombre: "Cambio de Color (Wrap) | PPF Color",
    descripcion: "Cambia el color de tu auto sin tocar la pintura original. Probá en vivo distintos tonos y acabados (brillante, satinado, mate, metálico) y elige el que más te guste antes de cotizar.",
    ideal_si: "Renovar el look de tu auto de forma reversible, con protección para la pintura de fábrica.",
    precio: "Cotiza por WhatsApp",
    proteccion: "Color Nuevo + Pintura Original Protegida",
    antes_img: "/servicios/ppf-color-antes.png",
    despues_img: "/servicios/ppf-color-despues.png",
  },
  {
    nombre: "PPF Brillante | Paint Protection Film",
    descripcion: "Película de poliuretano autorregenerable que protege la pintura contra gravilla, rayones y rayos UV, conservando todo el brillo y la profundidad del color original.",
    ideal_si: "Autos nuevos o de alto valor, carretera frecuente · Frente o carrocería completa.",
    precio: "Cotiza por WhatsApp",
    proteccion: "Protección Física de Alto Impacto",
    antes_img: "/servicios/ppf-brilloso-antes.png",
    despues_img: "/servicios/ppf-brilloso-despues.png",
  },
  {
    nombre: "PPF Mate | Paint Protection Film",
    descripcion: "Acabado satinado mate con la misma protección autorregenerable. Un look exclusivo sin repintar el auto.",
    ideal_si: "Un acabado mate elegante con protección contra piedras y rayones.",
    precio: "Cotiza por WhatsApp",
    proteccion: "Acabado Mate Satinado Protector",
    antes_img: "/servicios/ppf-mate-antes.png",
    despues_img: "/servicios/ppf-mate-despues.png",
  },
  {
    nombre: "Polarizado & Control Solar Cerámico",
    descripcion: "Película de control solar con tecnología cerámica para cristales: reduce el calor en cabina, filtra rayos UV y da privacidad sin afectar la visibilidad.",
    ideal_si: "Menos calor, más privacidad y protección del interior contra el sol.",
    precio: "Cotiza por WhatsApp",
    proteccion: "Control Térmico & Filtro UV",
    antes_img: "/servicios/polarizado-antes.png",
    despues_img: "/servicios/polarizado-despues.png",
  },
  {
    nombre: "Tratamiento Cerámico 9H",
    descripcion: "Recubrimiento de alta dureza que da brillo espejo, repele agua y suciedad y protege contra rayos UV. Complemento ideal después de un wrap o PPF.",
    ideal_si: "Mantener la pintura o el wrap impecables y facilitar el lavado.",
    precio: "Cotiza por WhatsApp",
    proteccion: "Brillo Espejo & Máxima Hidrofobia",
    antes_img: "/servicios/ceramico-antes.png",
    despues_img: "/servicios/ceramico-despues.png",
  },
  {
    nombre: "Detallado & Preparación de Superficie",
    descripcion: "Lavado técnico, descontaminado y pulido previo para que el wrap o la película se adhieran perfecto y el acabado dure más.",
    ideal_si: "Llegar al wrap/PPF con la pintura en su mejor estado.",
    precio: "Cotiza por WhatsApp",
    proteccion: "Superficie Lista para Instalación",
    antes_img: "/servicios/lavado-premium-antes.jpg",
    despues_img: "/servicios/lavado-premium-despues.jpg",
  },
];

const ITEMS_PROBLEMA_MEXICO = [
  "Microrrayones circulares (swirls) por rodillos de autolavado o franelas con arena",
  "Pintura opaca que ha perdido el brillo y profundidad de agencia",
  "Marcas de lluvia ácida, sarro, resina o heces de ave incrustadas",
  "Vestiduras con manchas difíciles o pérdida del tono original",
  "Plásticos interiores y molduras resecas o blanquecinas por el sol",
  "Asientos de piel reseca, agrietada o con brillo grasoso de suciedad",
];

export default function LandingMexico({ biz }: { biz: Business }) {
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
    const video = videoRef.current;
    if (!video) return;

    // Enforce webkit & mobile Safari video DOM requirements
    video.defaultMuted = true;
    video.muted = true;
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "true");
    video.setAttribute("webkit-playsinline", "true");
    video.setAttribute("x5-playsinline", "true");

    const safePlay = () => {
      if (video.paused) {
        const promise = video.play();
        if (promise !== undefined) {
          promise.catch(() => {
            // Autoplay blocked by browser until user gesture
          });
        }
      }
    };

    safePlay();

    // Event listeners to retry playback upon media load or tab focus
    video.addEventListener("loadeddata", safePlay);
    video.addEventListener("canplay", safePlay);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        safePlay();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const handleUserInteraction = () => {
      safePlay();
      window.removeEventListener("touchstart", handleUserInteraction);
      window.removeEventListener("touchend", handleUserInteraction);
      window.removeEventListener("click", handleUserInteraction);
    };

    window.addEventListener("touchstart", handleUserInteraction, { passive: true });
    window.addEventListener("touchend", handleUserInteraction, { passive: true });
    window.addEventListener("click", handleUserInteraction, { passive: true });

    // Pausar el video del hero cuando no esté visible en pantalla para ahorrar recursos y decodificadores móviles
    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              safePlay();
            } else {
              video.pause();
            }
          });
        },
        { threshold: 0.05 }
      );
      observer.observe(video);
    }

    return () => {
      if (observer) observer.disconnect();
      video.removeEventListener("loadeddata", safePlay);
      video.removeEventListener("canplay", safePlay);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("touchstart", handleUserInteraction);
      window.removeEventListener("touchend", handleUserInteraction);
      window.removeEventListener("click", handleUserInteraction);
    };
  }, []);

  const brandParts = (biz.nombre || "").trim().toUpperCase().split(" ");
  const primeraPalabra = brandParts[0] || "";
  const nombreResto = brandParts.slice(1).join(" ");

  const isTheZone =
    biz.slug === "the-zone-car-autospa-detailing" ||
    biz.slug === "thezone" ||
    biz.slug === "the-zone" ||
    Boolean(biz.nombre && biz.nombre.toLowerCase().includes("the zone"));

  const isWrap = biz.nicho === "wrapping";
  const isPlatinum = biz.slug === "platinum-detallado-automotriz-a-domicilio";
  const isShalom =
    biz.slug === "shalom-estetica-automotriz" ||
    biz.slug === "shalom" ||
    biz.slug === "shalom-detailing" ||
    Boolean(biz.nombre && biz.nombre.toLowerCase().includes("shalom"));
  const [hasCotizacionActiva, setHasCotizacionActiva] = useState(false);
  const [tonoTheZone, setTonoTheZone] = useState<string>("35%");

  const badgeClass = isTheZone ? "section-badge-thezone" : "section-badge";

  const msgPresupuesto = `Hola! Quisiera pedir información o cotización para mi auto en ${biz.nombre}.`;
  const msgFotos = `Hola! Les mando unas fotos de mi auto para que me asesoren sobre qué tratamiento le conviene más en ${biz.nombre}.`;

  const stats = [
    biz.rating != null
      ? `★ ${biz.rating === 5 ? "5.0" : biz.rating.toFixed(1)} en Google${
          isTheZone
            ? " (+40 opiniones)"
            : biz.reviews_count != null
              ? ` (${biz.reviews_count} opiniones)`
              : ""
        }`
      : isTheZone
        ? "★ 5.0 en Google (+40 opiniones)"
        : "★ 5.0 en Google",
    "Garantía por escrito",
    "Atención personalizada",
  ];

  return (
    <div className={`min-h-screen bg-black text-white ${isTheZone ? "selection:bg-blue-600/40 selection:text-sky-100" : "selection:bg-amber-500/30 selection:text-amber-200"}`}>
      {/* 1. NAVBAR */}
      <div className="fixed top-0 left-0 right-0 z-50 flex justify-center px-3 pointer-events-none">
        <header
          className="w-full pointer-events-auto transition-[margin,border-radius,background-color,backdrop-filter,box-shadow] duration-300 ease-out"
          style={
            scrolled
              ? {
                  marginTop: "12px",
                  maxWidth: isPlatinum ? "68rem" : "56rem",
                  borderRadius: "9999px",
                  background: isTheZone ? "rgba(8,12,20,0.88)" : "rgba(10,10,10,0.96)",
                  backdropFilter: "blur(14px)",
                  boxShadow: isTheZone ? "0 8px 30px rgba(0,102,255,0.25)" : "0 8px 30px rgba(0,0,0,0.45)",
                  border: isTheZone ? "1px solid rgba(56,189,248,0.25)" : "1px solid rgba(255,255,255,0.08)",
                  transform: "translateZ(0)",
                  willChange: "transform",
                }
              : {
                  marginTop: "0px",
                  maxWidth: "100%",
                  borderRadius: "0px",
                  background: "transparent",
                }
          }
        >
          <div className={`max-w-6xl mx-auto flex items-center justify-between px-4 sm:px-8 transition-[height] duration-300 ${scrolled ? (isShalom ? "h-16 sm:h-18" : "h-14") : (isTheZone || isShalom ? "h-20 sm:h-24" : "h-16")}`}>
            {isTheZone ? (
              <a href="#hero" className="flex items-center shrink-0 group transition-transform active:scale-95 py-1" aria-label="Ir al inicio">
                <img
                  src="/logo/the-zone-logo.png"
                  alt={biz.nombre}
                  className="h-11 sm:h-14 md:h-16 w-auto object-contain transition-transform group-hover:scale-105 drop-shadow-[0_4px_16px_rgba(0,102,255,0.45)]"
                />
              </a>
            ) : isPlatinum ? (
              <a href="#hero" className="flex items-center shrink-0 group transition-transform active:scale-95 py-1" aria-label="Ir al inicio">
                <img
                  src="/logo/platinum-logo.png"
                  alt={biz.nombre}
                  className={`${scrolled ? "h-7 sm:h-8 md:h-8" : "h-8 sm:h-10 md:h-11"} w-auto object-contain transition-[height] duration-200 group-hover:scale-105 drop-shadow-[0_2px_12px_rgba(255,255,255,0.25)]`}
                />
              </a>
            ) : isShalom ? (
              <a href="#hero" className="flex items-center shrink-0 group transition-transform active:scale-95 py-1" aria-label="Ir al inicio">
                <img
                  src="/logo/shalom-logo.png"
                  alt={biz.nombre}
                  className={`${scrolled ? "h-12 sm:h-14 md:h-16" : "h-14 sm:h-18 md:h-22 lg:h-24"} w-auto object-contain transition-[height] duration-200 group-hover:scale-105 drop-shadow-[0_4px_22px_rgba(245,158,11,0.45)] filter brightness-105`}
                />
              </a>
            ) : (
              <a href="#hero" className="text-base font-bold tracking-widest text-white">
                {nombreResto ? (
                  <>
                    {`${primeraPalabra} `}
                    <span className="text-gold">{nombreResto}</span>
                  </>
                ) : (
                  primeraPalabra
                )}
              </a>
            )}
            <div className="hidden md:flex items-center gap-6 lg:gap-8 text-xs uppercase tracking-wider text-slate-300 font-medium">
              {isPlatinum && (
                <a href="#cotizador" className="text-amber-400 font-bold hover:text-amber-300 transition-colors">
                  Cotizador
                </a>
              )}
              {isShalom && (
                <a href="#cotizador" className="text-emerald-400 font-bold hover:text-emerald-300 transition-colors flex items-center gap-1.5">
                  <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Cotizador
                </a>
              )}
              {isTheZone && (
                <a href="#cotizador" className="text-sky-400 font-bold hover:text-sky-300 transition-colors flex items-center gap-1.5">
                  <span className="size-1.5 rounded-full bg-sky-400 animate-pulse" />
                  Cotizador
                </a>
              )}
              <a href="#servicios" className="hover:text-white transition-colors">{isPlatinum ? "Resultados" : "Servicios"}</a>
              {isTheZone && (
                <a href="#mecanica" className="hover:text-white transition-colors">Mecánica</a>
              )}
              {!isTheZone && (
                <a href="#garantia" className="hover:text-white transition-colors">Compromiso</a>
              )}
              <a href="#nosotros" className="hover:text-white transition-colors">Nosotros</a>
              <a href="#ubicacion" className="hover:text-white transition-colors">Ubicación</a>
            </div>
            {isPlatinum ? (
              <a
                href="#cotizador"
                className="inline-flex items-center justify-center px-4 py-1.5 rounded-full bg-amber-400 text-black hover:bg-amber-300 text-xs font-bold uppercase tracking-wider transition-all shadow-sm active:scale-95 shrink-0"
              >
                <span>Agendar Cita</span>
              </a>
            ) : isShalom ? (
              <a
                href="#cotizador"
                className="inline-flex items-center justify-center px-4 py-1.5 rounded-full bg-gradient-to-r from-emerald-500 via-emerald-400 to-teal-400 text-neutral-950 hover:brightness-110 text-xs font-extrabold uppercase tracking-wider transition-all shadow-[0_2px_12px_rgba(16,185,129,0.3)] active:scale-95 shrink-0"
              >
                <span>Cotizar en Vivo</span>
              </a>
            ) : isTheZone ? (
              <a
                href="#cotizador"
                className="inline-flex items-center justify-center px-4 py-1.5 rounded-full bg-gradient-to-r from-blue-600 via-sky-500 to-cyan-400 text-white hover:brightness-110 text-xs font-bold uppercase tracking-wider transition-all shadow-[0_2px_14px_rgba(0,102,255,0.45)] active:scale-95 shrink-0"
              >
                <span>Cotiza tu Servicio</span>
              </a>
            ) : (
              <a
                href={waHref(biz, msgPresupuesto)}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-2 text-xs uppercase tracking-widest ${isTheZone ? "text-sky-300 hover:text-white" : "text-white hover:opacity-70"} transition-opacity`}
              >
                <FaWhatsapp aria-hidden className={`size-4 ${isTheZone ? "text-sky-400" : "text-emerald-400"}`} />
                Agendar Cita
              </a>
            )}
          </div>
        </header>
      </div>

      {/* 2. HERO */}
      <section id="hero" className={`relative min-h-[100dvh] lg:h-dvh ${
        isTheZone || isPlatinum
          ? "pt-16 sm:pt-20 lg:pt-24 pb-8 lg:pb-0"
          : "pt-24 pb-12 lg:pb-0"
      } px-3 sm:px-6 overflow-x-clip flex items-center justify-center`}>
        {(!isTheZone && biz.fotos && biz.fotos.length > 0) ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={biz.fotos[0]}
            alt={biz.nombre}
            className="absolute inset-0 w-full h-full object-cover opacity-35 contrast-110 pointer-events-none"
          />
        ) : isWrap && !biz.video_hero ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src="/servicios/ppf-color-despues.png"
            alt={biz.nombre}
            className="absolute inset-0 w-full h-full object-cover opacity-35 contrast-115 scale-105 pointer-events-none"
          />
        ) : (
          <video
            ref={videoRef}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            disablePictureInPicture
            controls={false}
            className="absolute inset-0 w-full h-full object-cover opacity-65 contrast-105 pointer-events-none"
            src={biz.video_hero ?? "/videos/hero-compilado-blanco.mp4"}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-black/70" />

        {/* Ambient Halo for The Zone and Platinum */}
        {isTheZone ? (
          <div
            className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[480px] rounded-full pointer-events-none blur-[110px] opacity-40"
            style={{ background: "radial-gradient(circle, #0066ff 0%, #00d0ff 35%, transparent 70%)" }}
          />
        ) : isPlatinum ? (
          <div
            className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[480px] rounded-full pointer-events-none opacity-40"
            style={{ background: "radial-gradient(ellipse at center, rgba(245,158,11,0.25) 0%, rgba(217,119,6,0.08) 45%, transparent 70%)" }}
          />
        ) : null}

        <div className="relative z-10 max-w-6xl mx-auto w-full h-full flex items-center justify-center">
          <div className={`max-w-3xl text-center ${
            isTheZone || isPlatinum
              ? "space-y-3 sm:space-y-4 py-3 sm:py-6 lg:py-8"
              : isShalom
                ? "space-y-5 py-12 lg:py-8"
                : "space-y-3.5 sm:space-y-4 py-6 sm:py-8 lg:py-6"
          } mx-auto`}>
            {/* Logo oficial centrado para The Zone, Platinum y Shalom */}
            {isTheZone ? (
              <div className="flex justify-center mb-2 sm:mb-4 -mt-2 sm:-mt-4">
                <img
                  src="/logo/the-zone-logo.png"
                  alt={biz.nombre}
                  className="h-44 sm:h-56 md:h-64 lg:h-72 w-auto object-contain drop-shadow-[0_20px_50px_rgba(0,102,255,0.6)] transition-transform hover:scale-105"
                />
              </div>
            ) : isPlatinum ? (
              <div className="flex justify-center mb-2 sm:mb-4 -mt-2 sm:-mt-4">
                <img
                  src="/logo/platinum-logo.png"
                  alt={biz.nombre}
                  className="h-32 sm:h-44 md:h-52 lg:h-60 w-auto object-contain drop-shadow-[0_20px_50px_rgba(255,255,255,0.25)] transition-transform hover:scale-105"
                />
              </div>
            ) : null}

            <div className={`inline-flex items-center gap-1.5 sm:gap-2 ${
              isTheZone
                  ? "px-2.5 py-1 text-[11px] sm:text-xs border-sky-500/30 bg-sky-500/10 text-sky-200"
                  : isPlatinum
                    ? "px-2.5 py-1 text-[11px] sm:text-xs border-amber-400/30 bg-amber-400/10 text-amber-200"
                    : "px-3 py-1.5 text-xs sm:text-sm border-white/10 bg-white/5 text-slate-300"
            } rounded-full border font-medium`}>
              <span className={`flex size-1.5 sm:size-2 rounded-full shrink-0 animate-pulse ${
                isTheZone ? "bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.9)]" : "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]"
              }`} />
              <span>{isPlatinum ? "Querétaro" : `${biz.ciudad} (México)`}</span>
              <span className="text-slate-500">·</span>
              <span>{isPlatinum ? "Agenda tu cita" : "Citas disponibles esta semana"}</span>
            </div>

            <h1 className={isTheZone ? "sr-only" : `${
              isPlatinum
                  ? "text-[20px] sm:text-[26px] md:text-[30px] font-bold"
                  : isShalom
                    ? "text-[20px] xs:text-[23px] sm:text-[27px] md:text-[31px] font-normal leading-snug sm:leading-snug"
                    : "text-[22px] xs:text-[25px] sm:text-[28px] md:text-[32px] font-medium leading-snug sm:leading-tight"
            } tracking-tight text-balance`}>
              {isTheZone ? (
                <>
                  Estética y Detallado Automotriz y Mecánica en San Luis Potosí.
                </>
              ) : isPlatinum ? (
                <>
                  Estética y Detallado Automotriz{" "}
                  <span className="bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-500 bg-clip-text text-transparent font-semibold">
                    a Domicilio
                  </span>
                </>
              ) : isShalom ? (
                <>
                  <span className="font-light tracking-wide text-slate-100">
                    Estética y Detallado Automotriz en Toluca.
                  </span>
                  <br />
                  <span className="text-gold font-medium tracking-normal">
                    Protección y Brillo de Exposición.
                  </span>
                </>
              ) : isWrap ? (
                <>
                  <span className="font-light tracking-wide text-slate-100">
                    {biz.hero_titulo || "Wrap, PPF y Polarizado Profesional,"}
                  </span>
                  <br />
                  <span className="text-gold font-medium tracking-normal">
                    {biz.hero_titulo_gold || "Cambia o Protege tu Auto."}
                  </span>
                </>
              ) : (
                <>
                  <span className="font-light tracking-wide text-slate-100">
                    Detailing Profesional a Mano,
                  </span>
                  <br />
                  <span className="text-gold font-medium tracking-normal">
                    Acabado de Exposición.
                  </span>
                </>
              )}
            </h1>

            {!isTheZone && (
              <p className={`${
                isPlatinum
                    ? "text-xs sm:text-sm max-w-xl line-clamp-2 sm:line-clamp-none text-slate-300 font-light leading-relaxed mx-auto text-pretty"
                    : isShalom
                      ? "text-xs sm:text-sm md:text-base max-w-xl text-slate-300 font-light leading-relaxed mx-auto text-pretty"
                      : "text-xs sm:text-sm md:text-[15px] max-w-xl text-slate-300/90 font-light leading-relaxed mx-auto text-pretty"
              }`}>
                {isWrap
                  ? (biz.hero_subtitulo || `Cambio de color, protección de pintura PPF y polarizado cerámico en ${biz.ciudad}. Prueba colores en vivo y cotiza por WhatsApp.`)
                  : <>Corrección de pintura, recubrimiento cerámico y estética interior en {isPlatinum ? "Querétaro" : biz.ciudad}. Tratamiento artesanal sin microrrayones ni atajos.</>}
              </p>
            )}

            <div className={`${
              isTheZone
                ? "w-full max-w-3xl mx-auto pt-2"
                : `flex flex-row items-center justify-center gap-2 sm:gap-3 w-full sm:w-auto ${
                    isPlatinum ? "pt-1 sm:pt-2" : "pt-2"
                  }`
            }`}>
              {biz.slug === "platinum-detallado-automotriz-a-domicilio" ? (
                <a
                  href="#cotizador"
                  className="w-full sm:w-auto px-8 sm:px-10 py-3.5 sm:py-4 min-h-[46px] rounded-full text-xs sm:text-sm font-extrabold uppercase tracking-wider bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-neutral-950 active:scale-95 transition-all flex items-center justify-center gap-2.5 shadow-lg shadow-black/50 hover:scale-105 cursor-pointer"
                >
                  <LuSparkles className="size-4 text-black" />
                  <span>Cotizar Servicio a Domicilio</span>
                </a>
              ) : isShalom ? (
                <>
                  <a
                    href="#cotizador"
                    className="w-full sm:w-auto px-7 sm:px-9 py-3 sm:py-3.5 min-h-[44px] rounded-full text-xs sm:text-sm font-black uppercase tracking-wider bg-gradient-to-r from-emerald-500 via-emerald-400 to-teal-400 hover:brightness-110 text-neutral-950 active:scale-95 transition-all flex items-center justify-center gap-2 shadow-[0_4px_25px_rgba(16,185,129,0.45)] hover:scale-105 cursor-pointer"
                  >
                    <LuSparkles className="size-4 text-black" />
                    <span>Cotizar en Vivo</span>
                  </a>
                  <a
                    href="#servicios"
                    className="btn-outline-gold group flex-1 sm:flex-initial px-5 sm:px-8 py-2.5 sm:py-3.5 min-h-[40px] sm:min-h-[44px] rounded-full text-xs sm:text-sm font-bold uppercase tracking-wider active:scale-95 flex items-center justify-center whitespace-nowrap"
                  >
                    <span>VER SERVICIOS</span>
                  </a>
                </>
              ) : isTheZone ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-5 w-full">
                  {/* Rectángulo 1: Estética y Detallado Automotriz */}
                  <a
                    href="#cotizador"
                    className="group relative overflow-hidden rounded-3xl border border-sky-400/40 hover:border-sky-300 p-6 sm:p-7 text-left flex flex-col justify-between min-h-[175px] sm:min-h-[205px] shadow-[0_12px_35px_rgba(0,102,255,0.28)] transition-all duration-200 cursor-pointer"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/before-after/pintura-despues.jpg"
                      alt="Estética y Detallado Automotriz"
                      className="absolute inset-0 w-full h-full object-cover opacity-45 group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#050914]/95 via-[#070e20]/75 to-[#070e20]/60" />

                    <div className="relative z-10 space-y-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/35 text-[10px] font-bold uppercase tracking-wider text-sky-300">
                        <LuSparkles className="size-3 text-sky-400" />
                        <span>Autospa & Detailing</span>
                      </span>
                      <h2 className="text-lg sm:text-xl font-extrabold text-white leading-snug" style={{ fontFamily: "inherit", textTransform: "none" }}>
                        Estética y Detallado Automotriz
                      </h2>
                      <p className="text-[11px] sm:text-xs text-slate-300 leading-relaxed">
                        Lavado, recubrimiento cerámico, películas XPEL, interiores y pulido.
                      </p>
                    </div>

                    <div className="relative z-10 pt-4">
                      <span className="btn-thezone w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full text-xs font-extrabold uppercase tracking-wider shadow-[0_4px_18px_rgba(0,102,255,0.45)]">
                        <LuSparkles className="size-3.5 text-sky-100" />
                        <span>Cotiza tu servicio</span>
                      </span>
                    </div>
                  </a>

                  {/* Rectángulo 2: Mecánica y Mantenimiento */}
                  <a
                    href="#mecanica"
                    className="group relative overflow-hidden rounded-3xl border border-sky-400/40 hover:border-sky-300 p-6 sm:p-7 text-left flex flex-col justify-between min-h-[175px] sm:min-h-[205px] shadow-[0_12px_35px_rgba(0,102,255,0.28)] transition-all duration-200 cursor-pointer"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/before-after/motor-despues.jpg"
                      alt="Mecánica y Mantenimiento"
                      className="absolute inset-0 w-full h-full object-cover opacity-45 group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#050914]/95 via-[#070e20]/75 to-[#070e20]/60" />

                    <div className="relative z-10 space-y-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/35 text-[10px] font-bold uppercase tracking-wider text-sky-300">
                        <LuWrench className="size-3 text-sky-400" />
                        <span>Taller Mecánico</span>
                      </span>
                      <h2 className="text-lg sm:text-xl font-extrabold text-white leading-snug" style={{ fontFamily: "inherit", textTransform: "none" }}>
                        Mecánica y Mantenimiento
                      </h2>
                      <p className="text-[11px] sm:text-xs text-slate-300 leading-relaxed">
                        Afinaciones, suspensión, frenos, bandas, alternador y revisión general.
                      </p>
                    </div>

                    <div className="relative z-10 pt-4">
                      <span className="btn-thezone w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full text-xs font-extrabold uppercase tracking-wider shadow-[0_4px_18px_rgba(0,102,255,0.45)]">
                        <LuWrench className="size-3.5 text-sky-100" />
                        <span>Cotiza tu servicio</span>
                      </span>
                    </div>
                  </a>
                </div>
              ) : (
                <>
                  <a
                    href={waHref(biz, msgPresupuesto)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-gold group flex-1 sm:flex-initial px-4 sm:px-7 py-2.5 sm:py-3.5 min-h-[40px] sm:min-h-[44px] rounded-full text-xs sm:text-sm font-semibold uppercase tracking-wide active:scale-95 transition-[transform,filter,box-shadow] duration-150 flex items-center justify-center gap-2"
                  >
                    <FaWhatsapp aria-hidden className="size-4 shrink-0" />
                    <span className="whitespace-nowrap">Cotizar por WhatsApp</span>
                  </a>
                  <a
                    href="#servicios"
                    className="btn-outline-gold group flex-1 sm:flex-initial px-5 sm:px-8 py-2.5 sm:py-3.5 min-h-[40px] sm:min-h-[44px] rounded-full text-xs sm:text-sm font-bold uppercase tracking-wider active:scale-95 flex items-center justify-center whitespace-nowrap"
                  >
                    <span>VER SERVICIOS</span>
                  </a>
                </>
              )}
            </div>

            <div className={`flex flex-wrap items-center justify-center gap-x-4 sm:gap-x-5 gap-y-1 ${
              isTheZone || isPlatinum ? "pt-1 sm:pt-1.5" : "pt-2"
            }`}>
              {stats.map((item) => (
                <span key={item} className={`inline-flex items-center gap-1.5 ${
                  isTheZone || isPlatinum ? "text-[11px] sm:text-xs" : "text-xs sm:text-sm"
                } text-slate-300`}>
                  <HiOutlineCheckCircle aria-hidden className={`size-3 sm:size-4 shrink-0 ${isTheZone ? "text-sky-400" : isPlatinum ? "text-amber-400" : "text-gold"}`} />
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. PROBLEMA VS SOLUCIÓN */}
      {!isTheZone && (
      <section className="relative px-5 sm:px-8 py-20" style={{ background: "#101010" }}>
        <SectionDivider edge="top" />
        <div className="max-w-3xl mx-auto text-center">
          <span className={`${badgeClass} mb-5`}>El problema real</span>
          <h2 className={`text-3xl md:text-4xl font-medium ${isTheZone ? "text-thezone" : "text-gold"} mb-3`}>Lavar el Auto no es lo Mismo que un Detailing</h2>
          <p className="text-slate-400 max-w-xl mx-auto mb-10">
            Un auto puede salir limpio de un autolavado convencional y seguir viéndose opaco o rayado. Señales habituales:
          </p>
          <div className="grid sm:grid-cols-2 gap-3 text-left max-w-xl mx-auto">
            {ITEMS_PROBLEMA_MEXICO.map((item) => (
              <div key={item} className="glass-panel rounded-2xl px-4 py-3 flex items-start gap-3 border border-white/10">
                <span className="shrink-0 w-1.5 h-1.5 rounded-full mt-2" style={{ backgroundColor: isTheZone ? "#38bdf8" : "#b8c2cc" }} />
                <p className="text-sm text-slate-300">{item}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Fotos reales del taller si las tiene */}
        {biz.fotos && biz.fotos.length > 0 && (
          <div className="max-w-6xl mx-auto mt-16">
            <div className="text-center mb-8">
              <span className={`${badgeClass} mb-4`}>Nuestro trabajo</span>
              <h3 className={`text-2xl md:text-3xl font-medium ${isTheZone ? "text-thezone" : "text-gold"}`} style={{ textTransform: "none", fontFamily: "inherit" }}>
                Así trabajamos en {biz.nombre}
              </h3>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {biz.fotos.slice(0, 8).map((src, i) => (
                <div key={`${src}-${i}`} className="product-card rounded-[20px] overflow-hidden aspect-square border border-white/10" style={{ background: "#141414" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt={`${biz.nombre} — trabajo ${i + 1}`} className="w-full h-full object-cover" loading="lazy" />
                </div>
              ))}
            </div>
          </div>
        )}
        <SectionDivider edge="bottom" shape="asymmetric" />
      </section>
      )}

      {biz.slug === "platinum-detallado-automotriz-a-domicilio" && (
        <CotizadorPlatinum biz={biz} onCotizacionChange={setHasCotizacionActiva} />
      )}

      {isShalom && (
        <CotizadorShalom biz={biz} onCotizacionChange={setHasCotizacionActiva} />
      )}

      {isTheZone && (
        <CotizadorTheZone biz={biz} onCotizacionChange={setHasCotizacionActiva} />
      )}

      {/* 4. SERVICIOS CON SLIDERS INTERACTIVOS DE ANTES Y DESPUÉS ($ MXN) */}
      <section id="servicios" className="relative px-5 sm:px-8 py-24 bg-black overflow-hidden">
        {/* Marca de agua de fondo premium para Shalom */}
        {isShalom && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden z-0">
            <img
              src="/logo/shalom-logo.png"
              alt=""
              aria-hidden="true"
              className="w-[500px] sm:w-[720px] md:w-[900px] lg:w-[1100px] max-w-none opacity-[0.055] brightness-75 contrast-125 filter drop-shadow-[0_0_80px_rgba(245,158,11,0.12)]"
            />
          </div>
        )}
        <div className="relative z-10 max-w-7xl mx-auto">
          <div className="text-center mb-14 max-w-2xl mx-auto">
            <span className={`${badgeClass} mb-5`}>
              {isPlatinum ? "Resultados Reales" : "Nuestros servicios"}
            </span>
            <h2 className={`text-3xl md:text-5xl font-medium ${isTheZone ? "text-thezone" : "text-gold"} mb-4`}>
              {isPlatinum ? "Transformaciones Reales en Querétaro" : isTheZone ? `Nuestros Servicios en ${biz.ciudad}` : isShalom ? `Servicios Profesionales en ${biz.ciudad}` : `Servicios & Tarifas en ${biz.ciudad}`}
            </h2>
            <p className="text-slate-400">
              {isPlatinum
                ? "Desliza el comparador interactivo para comprobar el acabado de nuestros tratamientos a domicilio: pintura espejo, faros restaurados, vapor en interiores y motor."
                : isTheZone
                  ? "Desliza sobre cada trabajo para comprobar el acabado: brillo espejo, corrección de pintura, detallado a vapor de motor, interiores y protección de pintura."
                  : isShalom
                    ? "Desliza sobre cada trabajo para comparar los resultados reales: corrección de pintura y cerámico, lavado de vestiduras, motor, PPF XPEL, pulido de faros, hojalatería y más."
                    : "Desliza sobre cada trabajo para comparar los resultados reales. Estética de motor, tratamiento cerámico, protección PPF, vestiduras y más."}
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-6 max-w-7xl mx-auto">
            {((biz.servicios && biz.servicios.length > 0) ? biz.servicios : (isWrap ? SERVICIOS_WRAPPING : SERVICIOS_MEXICO))
              .filter((sRaw) => {
                if (!isTheZone) return true;
                const n = (sRaw.nombre || "").toLowerCase();
                return !n.includes("reparación de vestiduras") && !n.includes("reparacion de vestiduras");
              })
              .map((sRaw, idx) => {
              const s = isTheZone && sRaw.nombre.includes("9H")
                ? {
                    ...sRaw,
                    nombre: "Recubrimiento Cerámico",
                    precio: "Desde $6,000 MXN",
                    proteccion: "Brillo Espejo & Repelencia Duradera",
                  }
                : sRaw;
              const reservaMsg = `Hola! Me gustaría pedir información o cotización para el servicio: ${s.nombre} en ${biz.nombre}.`;
              const imgSource = s.img ?? "/servicios/exterior.jpg";
              const isPpfColor = s.nombre.toLowerCase().includes("ppf color");

              return (
                <div
                  key={`${s.nombre}-${idx}`}
                  className={`product-card rounded-[24px] overflow-hidden flex flex-col relative border ${isTheZone ? "border-sky-500/20 hover:border-sky-500/50 hover:shadow-[0_10px_30px_rgba(0,102,255,0.2)]" : "border-white/10 hover:border-white/25"} transition w-full sm:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)] max-w-md justify-between`}
                  style={{ background: isTheZone ? "rgba(10,14,24,0.95)" : "#101010" }}
                >
                  <div className="aspect-[4/3] overflow-hidden relative" style={{ background: "#141414" }}>
                    {isPpfColor ? (
                      <PpfColorVisualizer biz={biz} />
                    ) : (s.modo_foto === "before_after" ? (s.antes_img || s.despues_img) : (s.antes_img && s.despues_img)) ? (
                      <CompareSlider
                        before={s.antes_img || s.despues_img || imgSource}
                        after={s.despues_img || s.antes_img || imgSource}
                        alt={s.nombre}
                        real
                        fit={s.foto_fit}
                        isTheZone={isTheZone}
                      />
                    ) : (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <div className="relative w-full h-full bg-[#0d0d0d] overflow-hidden">
                        {s.foto_fit === "contain" && (
                          <div
                            className="absolute inset-0 bg-cover bg-center filter blur-md opacity-35 scale-110"
                            style={{ backgroundImage: `url(${imgSource})` }}
                          />
                        )}
                        <img
                          src={imgSource}
                          alt={s.nombre}
                          className={`relative w-full h-full ${s.foto_fit === "contain" ? "object-contain p-2" : "object-cover"}`}
                        />
                      </div>
                    )}


                    {s.proteccion && !isPpfColor && (
                      <div
                        className="absolute bottom-2 left-2 right-2 px-2.5 py-1 rounded-lg border border-white/15 text-[11px] font-semibold text-white/95 flex items-center gap-1.5 shadow-lg z-20 pointer-events-none"
                        style={{ background: "rgba(14,14,18,0.92)" }}
                      >
                        <span className={`size-1.5 rounded-full ${isTheZone ? "bg-sky-400" : "bg-emerald-400"} shrink-0`} />
                        <span>{s.proteccion}</span>
                      </div>
                    )}
                  </div>

                  <div className="p-5 flex flex-col gap-2 flex-1 justify-between">
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-bold text-lg text-white leading-tight" style={{ textTransform: "none", fontFamily: "inherit" }}>
                          {s.nombre}
                        </h3>
                        {!isTheZone && (s.proteccion?.toLowerCase().includes("garantía por escrito") || s.nombre.toLowerCase().includes("ppf") || s.nombre.toLowerCase().includes("polarizado")) && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-400/15 border border-amber-400/40 text-amber-300 shrink-0 shadow-sm">
                            <HiShieldCheck className="size-3 text-amber-400 shrink-0" />
                            <span>Garantía por Escrito</span>
                          </span>
                        )}
                      </div>
                      {!isPlatinum && !isShalom && !isTheZone && Boolean(s.precio) && <p className="text-base font-extrabold text-gold">{s.precio}</p>}
                      <p className="text-xs text-slate-300 leading-relaxed">{s.descripcion}</p>

                      {s.ideal_si && (
                        <p className="text-[11px] text-slate-400 pt-1">
                          <span className="font-semibold text-slate-300">Detalles:</span> {s.ideal_si}
                        </p>
                      )}

                      {isTheZone &&
                        (s.nombre.toLowerCase().includes("película") ||
                          s.nombre.toLowerCase().includes("pelicula") ||
                          s.nombre.toLowerCase().includes("polarizado")) && (
                          <div className="pt-2.5 mt-2 border-t border-white/10 space-y-2">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-semibold text-sky-300 uppercase tracking-wider">
                                Tonalidades de Película:
                              </span>
                              <span className="text-slate-400">Elegida: <strong className="text-white">{tonoTheZone}</strong></span>
                            </div>
                            <div className="grid grid-cols-5 gap-1.5">
                              {[
                                { pct: "70%", bg: "rgba(56,189,248,0.18)" },
                                { pct: "50%", bg: "rgba(30,64,175,0.40)" },
                                { pct: "35%", bg: "rgba(15,23,42,0.65)" },
                                { pct: "20%", bg: "rgba(9,13,22,0.85)" },
                                { pct: "5%", bg: "rgba(2,4,8,0.98)" },
                              ].map((t) => {
                                const active = tonoTheZone === t.pct;
                                return (
                                  <button
                                    key={t.pct}
                                    type="button"
                                    onClick={() => setTonoTheZone(t.pct)}
                                    className={`py-1.5 px-1 rounded-lg text-[11px] font-bold border flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                                      active
                                        ? "border-sky-400 bg-sky-500/20 text-white shadow-[0_0_10px_rgba(56,189,248,0.35)]"
                                        : "border-white/10 bg-[#0d131f] text-slate-300 hover:border-sky-500/40"
                                    }`}
                                  >
                                    <span
                                      className="w-3.5 h-3.5 rounded-full border border-white/30 block"
                                      style={{ background: t.bg }}
                                    />
                                    <span>{t.pct}</span>
                                  </button>
                                );
                              })}
                            </div>
                            <p className="text-[10px] text-slate-400">
                              70% más claro · 5% más oscuro (privacidad máxima).
                            </p>
                          </div>
                        )}
                    </div>

                    {biz.slug === "platinum-detallado-automotriz-a-domicilio" ? (
                      <div className="mt-4">
                        <a
                          href="#cotizador"
                          onClick={() => {
                            if (typeof window !== "undefined") {
                              const mapId: Record<string, string> = {
                                "Platinum Full Detail": "full-detail",
                                "Corrección Profunda & Cerámico 9H": "ceramic-coating",
                                "Full Interior & Sanitización a Vapor": "full-interior",
                                "Detallado Interior Platinum 360": "full-interior",
                                "Restauración de Faros con Polímero": "faros-addon",
                                "Lavado de Motor a Vapor Técnico": "motor-addon",
                                "Lavado de Motor a Vapor": "motor-addon",
                                "Estética & Detallado de Motor a Vapor": "motor-addon",
                                "Pack Express Sale (Pre-Venta)": "express-sale",
                              };
                              const targetId = mapId[s.nombre] || "full-detail";
                              window.dispatchEvent(new CustomEvent("platinum:cotizar", { detail: { servicioId: targetId } }));
                            }
                          }}
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-wider bg-amber-400 hover:bg-amber-300 text-black transition-all shadow-md shadow-black/30 hover:scale-[1.02] active:scale-[0.99] cursor-pointer"
                        >
                          <LuSparkles className="size-3.5 text-black" />
                          <span>Cotizar este resultado</span>
                        </a>
                      </div>
                    ) : isShalom ? (
                      <div className="mt-4">
                        <a
                          href="#cotizador"
                          onClick={() => {
                            if (typeof window !== "undefined") {
                              let cat: "polarizado" | "detallado" | "ppf" | "mantenimiento" = "detallado";
                              const nameLower = (s.nombre || "").toLowerCase();
                              if (nameLower.includes("polarizado") || nameLower.includes("película") || nameLower.includes("pelicula") || nameLower.includes("antiasalto")) {
                                cat = "polarizado";
                              } else if (nameLower.includes("ppf") || nameLower.includes("paint protection")) {
                                cat = "ppf";
                              } else if (nameLower.includes("motor") || nameLower.includes("faros") || nameLower.includes("mantenimiento") || nameLower.includes("encerado") || nameLower.includes("lavado")) {
                                cat = "mantenimiento";
                              }
                              window.dispatchEvent(new CustomEvent("shalom:set-categoria", { detail: { categoria: cat } }));
                            }
                          }}
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-black uppercase tracking-wider bg-gradient-to-r from-emerald-500 via-emerald-400 to-teal-400 hover:brightness-110 text-neutral-950 transition-all shadow-md shadow-emerald-950/40 hover:scale-[1.02] active:scale-[0.99] cursor-pointer"
                        >
                          <LuSparkles className="size-3.5 text-black" />
                          <span>Cotizar este servicio</span>
                        </a>
                      </div>
                    ) : isTheZone ? (
                      <div className="mt-4">
                        <a
                          href="#cotizador"
                          onClick={() => {
                            if (typeof window !== "undefined") {
                              let cat: "ceramico" | "lavado" | "interiores" | "peliculas" | "detallado" = "ceramico";
                              const nameLower = (s.nombre || "").toLowerCase();
                              if (
                                nameLower.includes("polarizado") ||
                                nameLower.includes("película") ||
                                nameLower.includes("pelicula") ||
                                nameLower.includes("antiasalto") ||
                                nameLower.includes("xpel")
                              ) {
                                cat = "peliculas";
                              } else if (nameLower.includes("interior") || nameLower.includes("vestidura") || nameLower.includes("tapiceria")) {
                                cat = "interiores";
                              } else if (nameLower.includes("lavado")) {
                                cat = "lavado";
                              } else if (
                                nameLower.includes("motor") ||
                                nameLower.includes("faros") ||
                                nameLower.includes("vidrios") ||
                                nameLower.includes("rines") ||
                                nameLower.includes("pulido") ||
                                nameLower.includes("corrección") ||
                                nameLower.includes("correccion") ||
                                nameLower.includes("ppf") ||
                                nameLower.includes("varillaje")
                              ) {
                                cat = "detallado";
                              } else if (nameLower.includes("cerámico") || nameLower.includes("ceramico")) {
                                cat = "ceramico";
                              }
                              window.dispatchEvent(
                                new CustomEvent("thezone:set-categoria", { detail: { categoria: cat } })
                              );
                            }
                          }}
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-wider bg-gradient-to-r from-blue-600 via-sky-500 to-cyan-400 hover:brightness-110 text-white transition-all shadow-md shadow-blue-950/40 hover:scale-[1.02] active:scale-[0.99] cursor-pointer"
                        >
                          <LuSparkles className="size-3.5 text-sky-100" />
                          <span>Cotizar este trabajo</span>
                        </a>
                      </div>
                    ) : (
                      <a
                        href={waHref(biz, reservaMsg)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${isTheZone ? "btn-outline-thezone" : "btn-outline-gold"} mt-4 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider`}
                      >
                        <FaWhatsapp aria-hidden className="size-3.5 text-emerald-400" />
                        Cotizar por WhatsApp
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Servicios Especiales de Shalom: Motos, Motores y Mecánica Rápida */}
          {isShalom && (
            <div className="mt-12 p-6 sm:p-8 rounded-[24px] border border-amber-500/30 bg-gradient-to-r from-neutral-950 via-neutral-900 to-neutral-950 text-center max-w-4xl mx-auto shadow-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] sm:text-xs font-semibold uppercase tracking-wider mb-3">
                <span>⚙️ Servicios Especiales & Mecánica Rápida</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-white mb-2" style={{ textTransform: "none", fontFamily: "inherit" }}>
                ¿Buscas Afinación, Frenos, Motos o Motores?
              </h3>
              <p className="text-slate-300 text-xs sm:text-sm max-w-2xl mx-auto mb-5 leading-relaxed">
                En Shalom también contamos con servicio técnico de <strong>afinación y frenos</strong>, <strong>paquete todo en uno para motos con tratamiento cerámico de 15 meses</strong> y venta e instalación garantizada de <strong>motores de todo tipo</strong>.
              </p>
              <a
                href={waHref(biz, "¡Hola! Vi su página web y quisiera cotizar el servicio de mecánica / motos / motores en Shalom.")}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-gold inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-bold uppercase tracking-wider active:scale-95 transition-all shadow-[0_4px_20px_rgba(245,158,11,0.25)]"
              >
                <FaWhatsapp aria-hidden className="size-4 shrink-0 text-black" />
                <span>Consultar por WhatsApp</span>
              </a>
            </div>
          )}


        </div>
      </section>



      {/* 5. SECCIÓN DE MECÁNICA & MANTENIMIENTO (EXCLUSIVA PARA THE ZONE) */}
      {isTheZone && (
        <section id="mecanica" className="relative px-5 sm:px-8 py-24 bg-[#060a12] border-t border-sky-500/25 overflow-hidden scroll-mt-20">
          {/* Fondo con brillo ambiental dual */}
          <div
            className="absolute -top-24 left-1/2 -translate-x-1/2 w-[700px] h-[420px] rounded-full pointer-events-none blur-[140px] opacity-25"
            style={{ background: "radial-gradient(circle, #0066ff 0%, #00d0ff 45%, transparent 75%)" }}
          />
          <div className="relative z-10 max-w-6xl mx-auto">
            {/* Header con presencia */}
            <div className="text-center mb-10 max-w-2xl mx-auto space-y-3">
              <span className="section-badge-thezone inline-flex items-center gap-1.5 px-3 py-1">
                <LuWrench className="size-3.5 text-sky-400" />
                <span>Taller Mecánico Especializado</span>
              </span>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white">
                Mecánica & <span className="text-thezone">Mantenimiento</span>
              </h2>
              <p className="text-slate-300 text-sm sm:text-base font-light leading-relaxed">
                <strong className="text-white font-semibold">Cuidamos tu auto por dentro y por fuera.</strong>{" "}
                Servicio mecánico confiable para mantener tu vehículo seguro, eficiente y en óptimas condiciones.
              </p>
            </div>

            {/* Tira de puntos clave */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 mb-10">
              {[
                "Diagnóstico preciso y honesto",
                "Refacciones de calidad",
                "Mantenimiento preventivo y correctivo",
              ].map((punto) => (
                <div
                  key={punto}
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0c1322] border border-sky-500/25 text-xs text-slate-200 font-medium"
                >
                  <HiOutlineCheckCircle className="size-4 text-sky-400 shrink-0" />
                  <span>{punto}</span>
                </div>
              ))}
            </div>

            {/* 4 tarjetas mejoradas */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {[
                {
                  num: "01",
                  titulo: "Afinación y Mantenimiento",
                  subtitulo: "Preventivo para el cuidado diario de tu motor",
                  Icono: LuGauge,
                  items: [
                    "Afinaciones",
                    "Cambios de aceite",
                    "Filtros y bujías",
                    "Revisión general",
                  ],
                },
                {
                  num: "02",
                  titulo: "Suspensión",
                  subtitulo: "Estabilidad, confort y control en cada camino",
                  Icono: LuSettings,
                  items: [
                    "Amortiguadores",
                    "Bujes",
                    "Terminales",
                    "Barra estabilizadora",
                  ],
                },
                {
                  num: "03",
                  titulo: "Frenos",
                  subtitulo: "Frenado firme, seguro y libre de ruidos",
                  Icono: LuDisc,
                  items: [
                    "Balatas",
                    "Tambor",
                    "Disco",
                  ],
                },
                {
                  num: "04",
                  titulo: "Otros Servicios",
                  subtitulo: "Sistema eléctrico, bandas y empaques",
                  Icono: LuWrench,
                  items: [
                    "Cambio de bandas y poleas",
                    "Cambio de bobinas",
                    "Marchas",
                    "Alternador",
                    "Empaques de tapa de punterías",
                  ],
                },
              ].map((bloque) => {
                const Icono = bloque.Icono;
                const msgMecanica = `¡Hola! Vi la sección de Mecánica en la web de ${biz.nombre} y me gustaría cotizar un servicio de ${bloque.titulo}.`;
                return (
                  <div
                    key={bloque.titulo}
                    className="group relative overflow-hidden rounded-[24px] p-6 sm:p-7 border border-sky-500/25 hover:border-sky-400/70 bg-gradient-to-b from-[#0d1526] to-[#080d17] shadow-[0_10px_35px_rgba(0,0,0,0.55)] flex flex-col justify-between transition-colors"
                  >
                    {/* Línea superior luminosa */}
                    <div className="absolute top-0 left-6 right-6 h-[2px] bg-gradient-to-r from-transparent via-sky-400/60 to-transparent" />

                    <div>
                      <div className="flex items-start justify-between gap-3 pb-4 mb-5 border-b border-white/10">
                        <div className="flex items-center gap-3.5">
                          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600/30 to-sky-400/15 border border-sky-400/40 flex items-center justify-center shrink-0 shadow-[0_0_18px_rgba(0,102,255,0.25)]">
                            <Icono className="size-6 text-sky-400" />
                          </div>
                          <div>
                            <h3 className="text-lg sm:text-xl font-extrabold text-white uppercase tracking-wide leading-tight" style={{ fontFamily: "inherit" }}>
                              {bloque.titulo}
                            </h3>
                            <p className="text-xs text-sky-300/80 font-medium mt-0.5">
                              {bloque.subtitulo}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-black text-sky-400/70 bg-sky-500/10 border border-sky-500/20 px-2.5 py-1 rounded-full shrink-0">
                          {bloque.num}
                        </span>
                      </div>

                      <ul className="space-y-2.5 text-sm text-slate-200">
                        {bloque.items.map((item) => (
                          <li key={item} className="flex items-center gap-2.5">
                            <HiOutlineCheckCircle className="size-4 text-sky-400 shrink-0" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-6 mt-2">
                      <a
                        href={waHref(biz, msgMecanica)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-outline-thezone w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full text-xs font-bold uppercase tracking-wider"
                      >
                        <FaWhatsapp className="size-4 text-sky-400" />
                        <span>Cotizar {bloque.titulo}</span>
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Banner inferior de asesoría mecánica */}
            <div className="mt-8 rounded-3xl p-6 sm:p-7 bg-gradient-to-r from-[#0b1426] via-[#0e1a30] to-[#0b1426] border border-sky-400/30 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left shadow-[0_8px_30px_rgba(0,102,255,0.18)]">
              <div className="space-y-1">
                <p className="text-sm sm:text-base font-extrabold text-white">
                  ¿Tu auto presenta algún ruido, falla o necesita revisión?
                </p>
                <p className="text-xs sm:text-sm text-slate-300 font-light">
                  Cuéntanos qué servicio necesitas o qué síntoma notas y te cotizamos sin compromiso.
                </p>
              </div>
              <a
                href={waHref(biz, `¡Hola! Quisiera agendar una revisión o cotizar un servicio de mecánica para mi auto en ${biz.nombre}.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-thezone shrink-0 w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full text-xs font-extrabold uppercase tracking-wider shadow-[0_4px_20px_rgba(0,102,255,0.4)]"
              >
                <FaWhatsapp className="size-4" />
                <span>Agendar Revisión</span>
              </a>
            </div>
          </div>
        </section>
      )}

      {/* 6. GARANTÍA & COMPROMISO */}
      {!isTheZone && (
      <section id="garantia" className="relative px-5 sm:px-8 pt-24 pb-32 sm:pb-36" style={{ background: "#101010" }}>
        <SectionDivider edge="top" shape="asymmetric" mirror />
        <SectionDivider edge="bottom" />
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14 max-w-2xl mx-auto">
            <span className={`${badgeClass} mb-5`}>Compromiso de calidad</span>
            <h2 className={`text-3xl md:text-4xl font-medium text-gold mb-4`}>Tratamientos con Garantía por Escrito</h2>
            <p className="text-slate-400 max-w-xl mx-auto text-sm">
              Cada vehículo se atiende de forma individual, dedicando el tiempo necesario para alcanzar el estándar más exigente.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 text-left">
            <div className="glass-panel rounded-[24px] p-7 space-y-3 border border-white/10" style={{ background: "#141414" }}>
              <div className="w-11 h-11 rounded-full flex items-center justify-center mb-5" style={{ background: isTheZone ? "rgba(0,102,255,0.15)" : "rgba(184,194,204,0.1)" }}>
                <HiShieldCheck className="size-5" style={{ color: isTheZone ? "#38bdf8" : "#b8c2cc" }} />
              </div>
              <h4 className="font-semibold text-white text-base" style={{ textTransform: "none", fontFamily: "inherit" }}>
                Marcas Premium Mundiales
              </h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                Utilizamos recubrimientos nanocerámicos y compuestos de pulido de marcas líderes globales (Koch Chemie, Gyeon, CarPro, Menzerna).
              </p>
            </div>

            <div className="glass-panel rounded-[24px] p-7 space-y-3 border border-white/10" style={{ background: "#141414" }}>
              <div className="w-11 h-11 rounded-full flex items-center justify-center mb-5" style={{ background: isTheZone ? "rgba(0,102,255,0.15)" : "rgba(184,194,204,0.1)" }}>
                <HiOutlineSparkles className="size-5" style={{ color: isTheZone ? "#38bdf8" : "#b8c2cc" }} />
              </div>
              <h4 className="font-semibold text-white text-base" style={{ textTransform: "none", fontFamily: "inherit" }}>
                Técnica Segura y Precisa
              </h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                Inspección minuciosa bajo luz LED de alta fidelidad. Cero rodillos, cero métodos abrasivos. Cuidado total del barniz y la pintura.
              </p>
            </div>

            <div className="glass-panel rounded-[24px] p-7 space-y-3 border border-white/10" style={{ background: "#141414" }}>
              <div className="w-11 h-11 rounded-full flex items-center justify-center mb-5" style={{ background: isTheZone ? "rgba(0,102,255,0.15)" : "rgba(184,194,204,0.1)" }}>
                <HiOutlineCheckCircle className="size-5" style={{ color: isTheZone ? "#38bdf8" : "#b8c2cc" }} />
              </div>
              <h4 className="font-semibold text-white text-base" style={{ textTransform: "none", fontFamily: "inherit" }}>
                Asesoría Post-Servicio
              </h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                Te damos recomendaciones claras para los lavados posteriores, asegurando que el cerámico mantenga sus propiedades hidrofóbicas por años.
              </p>
            </div>
          </div>
        </div>
      </section>
      )}

      {/* 7. UBICACIÓN & CONTACTO */}
      <section id="ubicacion" className="px-5 sm:px-8 py-24 bg-black">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          <div>
            <span className={`${badgeClass} mb-5`}>Ubicación</span>
            <h2 className={`text-3xl md:text-4xl font-medium ${isTheZone ? "text-thezone" : "text-gold"} mb-3`}>Dónde Encontrarnos</h2>
            <p className="text-slate-400 text-sm">{isPlatinum ? "Servicio profesional 100% a domicilio en todo Querétaro" : "Visítanos en nuestro estudio o agenda tu cita previa"}</p>
          </div>

          <div className="glass-panel rounded-[28px] p-8 md:p-10 border border-white/10 text-left max-w-2xl mx-auto space-y-6" style={{ background: "#101010" }}>
            <div className="flex items-start gap-4">
              <FaMapMarkerAlt className={`size-5 ${isTheZone ? "text-sky-400" : "text-gold"} shrink-0 mt-1`} />
              <div>
                <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Dirección</p>
                <p className="text-white text-base font-medium">{biz.direccion}</p>
                <p className="text-slate-400 text-sm">{biz.ciudad}, México</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <FaClock className={`size-5 ${isTheZone ? "text-sky-400" : "text-gold"} shrink-0 mt-1`} />
              <div>
                <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Horario de Atención</p>
                <p className="text-white text-sm">
                  {biz.horario ?? "Lunes a Viernes: 09:00 a 19:00 | Sábados: Cita previa"}
                </p>
              </div>
            </div>

            <div className="pt-4 flex flex-col sm:flex-row gap-3">
              <a
                href={mapsHref(biz)}
                target="_blank"
                rel="noopener noreferrer"
                className={`${isTheZone ? "btn-outline-thezone" : "btn-outline-gold"} flex-1 text-center py-3 rounded-full text-xs font-semibold uppercase tracking-wider`}
              >
                Ver en Google Maps ↗
              </a>
              <a
                href={waHref(biz, msgPresupuesto)}
                target="_blank"
                rel="noopener noreferrer"
                className={`${isTheZone ? "btn-thezone" : "btn-gold"} flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-full text-xs font-semibold uppercase tracking-wider`}
              >
                <FaWhatsapp className="size-4" />
                Escríbenos por WhatsApp
              </a>
            </div>

            {isTheZone && (
              <div className="pt-2 border-t border-white/10 space-y-3">
                <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold text-center pt-4">
                  Síguenos en redes
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <a
                    href="https://www.instagram.com/The_zone_car"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-full text-xs font-bold uppercase tracking-wider text-white bg-gradient-to-r from-fuchsia-600 via-pink-500 to-orange-400 hover:brightness-110 transition"
                  >
                    <FaInstagram className="size-4" />
                    Instagram
                  </a>
                  <a
                    href="https://www.facebook.com/Thezonecar?mibextid=ZbWKwL"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-full text-xs font-bold uppercase tracking-wider text-white bg-[#1877F2] hover:brightness-110 transition"
                  >
                    <FaFacebookF className="size-4" />
                    Facebook
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 8. SOBRE NOSOTROS */}
      <section id="nosotros" className="relative px-5 sm:px-8 py-20 overflow-hidden" style={{ background: "#101010" }}>
        <SectionDivider edge="top" />
        {/* Marca de agua de fondo premium para Shalom */}
        {isShalom && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden z-0">
            <img
              src="/logo/shalom-logo.png"
              alt=""
              aria-hidden="true"
              className="w-[420px] sm:w-[600px] md:w-[760px] max-w-none opacity-[0.045] brightness-75 contrast-125 filter drop-shadow-[0_0_60px_rgba(245,158,11,0.1)]"
            />
          </div>
        )}
        <div className="relative z-10 max-w-3xl mx-auto text-center space-y-6">
          <span className={`${badgeClass} mb-3`}>Sobre nosotros</span>
          <h2 className={`text-3xl md:text-4xl font-medium ${isTheZone ? "text-thezone" : "text-gold"} mb-3`}>
            Pasión por la Estética Automotriz en {biz.ciudad}
          </h2>

          <div className="space-y-4 text-slate-300 max-w-2xl mx-auto leading-relaxed text-sm sm:text-base font-light">
            <p>
              En <strong className="text-white font-semibold">{biz.nombre}</strong> entendemos que tu auto no es solo un medio de transporte. Es una inversión y el reflejo de tu gusto por los acabados de primer nivel.
            </p>
            <p>
              Trabajamos con cita previa para garantizar la máxima dedicación y tiempo en cada panel de la carrocería y rincón de la cabina.
            </p>
            <div className="glass-panel rounded-2xl p-5 text-left max-w-2xl mx-auto border border-white/10 mt-6 space-y-2" style={{ background: "#141414" }}>
              <p className="text-xs uppercase tracking-widest font-bold text-slate-200">
                Agenda tu Cita o Asesoría Sin Compromiso
              </p>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-light">
                {isPlatinum
                  ? `Puedes contactarnos por WhatsApp para agendar tu servicio a domicilio en ${biz.ciudad}. Con gusto te orientamos sobre las mejores opciones para tu vehículo.`
                  : `Puedes contactarnos por WhatsApp o visitarnos en nuestras instalaciones en ${biz.ciudad}. Con gusto te orientamos sobre las mejores opciones para tu vehículo.`}
              </p>
            </div>
          </div>

          <div className="pt-6">
            <a
              href={mapsHref(biz)}
              target="_blank"
              rel="noopener noreferrer"
              className={`${isTheZone ? "btn-thezone" : "btn-gold"} inline-flex items-center gap-2 px-7 py-3.5 rounded-full text-xs font-semibold uppercase tracking-wider active:scale-95 transition-transform`}
            >
              <FaStar className="size-3.5" />
              Ver Opiniones en Google Maps ↗
            </a>
          </div>
        </div>
      </section>

      {/* 9. FOOTER */}
      <footer className="relative px-5 sm:px-8 pt-12 pb-8" style={{ background: isTheZone ? "rgba(8,12,20,0.98)" : "#101010" }}>
        <div
          className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-5xl h-[1px]"
          style={{
            background: isTheZone
              ? "linear-gradient(90deg, transparent 0%, rgba(56,189,248,0.25) 20%, rgba(0,102,255,0.7) 50%, rgba(56,189,248,0.25) 80%, transparent 100%)"
              : "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.12) 20%, rgba(212,175,55,0.35) 50%, rgba(255,255,255,0.12) 80%, transparent 100%)",
          }}
        />

        {isTheZone ? (
          <div className="flex justify-center mb-8">
            <img
              src="/logo/the-zone-logo.png"
              alt={biz.nombre}
              className="h-20 sm:h-28 md:h-32 w-auto object-contain opacity-90 hover:opacity-100 transition-all drop-shadow-[0_8px_30px_rgba(0,102,255,0.5)] hover:scale-105"
            />
          </div>
        ) : isPlatinum ? (
          <div className="flex justify-center mb-8">
            <img
              src="/logo/platinum-logo.png"
              alt={biz.nombre}
              className="h-16 sm:h-20 md:h-24 w-auto object-contain opacity-90 hover:opacity-100 transition-all drop-shadow-[0_6px_25px_rgba(255,255,255,0.2)] hover:scale-105"
            />
          </div>
        ) : isShalom ? (
          <div className="flex justify-center mb-8">
            <div className="relative group">
              <div
                className="absolute inset-0 rounded-full blur-2xl sm:blur-3xl opacity-60 scale-125 pointer-events-none"
                style={{
                  background: "radial-gradient(circle, rgba(245,158,11,0.4) 0%, rgba(217,119,6,0.15) 50%, transparent 75%)",
                }}
              />
              <img
                src="/logo/shalom-logo.png"
                alt={biz.nombre}
                className="relative z-10 h-28 sm:h-36 md:h-44 lg:h-48 w-auto object-contain opacity-95 hover:opacity-100 transition-all drop-shadow-[0_8px_30px_rgba(245,158,11,0.35)] hover:scale-105"
              />
            </div>
          </div>
        ) : null}

        {isTheZone && (
          <div className="flex justify-center items-center gap-3 mb-6">
            <a
              href="https://www.instagram.com/The_zone_car"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram de The Zone"
              className="size-11 rounded-full flex items-center justify-center text-white bg-gradient-to-br from-fuchsia-600 via-pink-500 to-orange-400 hover:scale-110 transition-transform shadow-lg"
            >
              <FaInstagram className="size-5" />
            </a>
            <a
              href="https://www.facebook.com/Thezonecar?mibextid=ZbWKwL"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook de The Zone"
              className="size-11 rounded-full flex items-center justify-center text-white bg-[#1877F2] hover:scale-110 transition-transform shadow-lg"
            >
              <FaFacebookF className="size-5" />
            </a>
          </div>
        )}

        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-slate-400 font-light">
          <span>© {new Date().getFullYear()} {biz.nombre} · Detailing Automotriz en {biz.ciudad} (México)</span>
          <span>{biz.direccion} · {biz.telefono}</span>
        </div>
      </footer>

      {/* 10. BOTÓN FLOTANTE DE WHATSAPP */}
      {((!isPlatinum && !isShalom && !isTheZone) || !hasCotizacionActiva) && (
        <div className="fixed bottom-6 right-6 z-50 animate-fade-in">
        <a
          href={waHref(biz, "¡Hola! Vi su página web y quería hacerles una consulta.")}
          target="_blank"
          rel="noopener noreferrer"
          className={`flex items-center gap-2.5 rounded-full ${
            isTheZone
              ? "btn-thezone text-white ring-2 ring-sky-300/40 shadow-[0_0_30px_rgba(0,102,255,0.7)]"
              : "bg-emerald-500 hover:bg-emerald-400 text-black shadow-2xl"
          } px-4 py-3 font-bold text-xs uppercase tracking-wider hover:scale-105 active:scale-95 transition-all`}
          aria-label="Contactar por WhatsApp"
        >
          <FaWhatsapp className={`size-5 ${isTheZone ? "text-white" : "text-black"}`} />
          <span className="hidden sm:inline">¿Dudas? Escríbenos</span>
        </a>
      </div>
      )}
    </div>
  );
}
