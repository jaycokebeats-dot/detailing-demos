"use client";

import { useEffect, useState } from "react";
import {
  HiOutlineArrowLeft,
  HiOutlineArrowRight,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineXMark,
} from "react-icons/hi2";
import { FaWhatsapp } from "react-icons/fa";
import {
  VW_0KM_VEHICULOS,
  VW_CAROUSEL_SLIDES,
  type VehiculoZeroKm,
} from "@/data/di-lorenzo-vehiculos";

interface DiLorenzoVentaAutomotorProps {
  view: "venta-automotor" | "vw-0km";
  whatsapp: string;
  onBackToHub: () => void;
  onSelectVw0km: () => void;
  onBackToVenta: () => void;
}

export default function DiLorenzoVentaAutomotor({
  view,
  whatsapp,
  onBackToHub,
  onSelectVw0km,
  onBackToVenta,
}: DiLorenzoVentaAutomotorProps) {
  const [heroIndex, setHeroIndex] = useState(0);
  const [selectedCar, setSelectedCar] = useState<VehiculoZeroKm | null>(null);
  const [carPhotoIndex, setCarPhotoIndex] = useState(0);

  // Auto-play del carrusel principal VW
  useEffect(() => {
    if (view !== "vw-0km") return;
    const timer = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % VW_CAROUSEL_SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [view]);

  // Resetear índice de foto al abrir un auto
  const handleOpenCar = (car: VehiculoZeroKm) => {
    setSelectedCar(car);
    setCarPhotoIndex(0);
  };

  const cleanWhatsapp = whatsapp.replace(/\D/g, "");

  if (view === "venta-automotor") {
    return (
      <section className="min-h-screen bg-[#000000] text-white px-4 sm:px-8 pt-24 pb-16">
        <div className="max-w-5xl mx-auto space-y-8">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={onBackToHub}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-slate-200 transition-colors"
            >
              <HiOutlineArrowLeft className="size-4" />
              Volver a Di Lo Center
            </button>
          </div>

          <div className="text-center space-y-2">
            <p className="text-[11px] uppercase tracking-[0.25em] text-slate-400 font-semibold">
              Di Lo Center · Venta Automotor
            </p>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
              Elegí una categoría
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
              Unidades 0 km oficiales Volkswagen y vehículos usados seleccionados.
            </p>
          </div>

          {/* Dos rectángulos del mismo tamaño que los de la página principal */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-4xl mx-auto">
            {/* 1. Volkswagen 0 km */}
            <button
              type="button"
              onClick={onSelectVw0km}
              className="group relative h-[380px] xs:h-[410px] sm:h-[440px] rounded-[28px] overflow-hidden border border-white/15 hover:border-white/40 flex flex-col justify-between p-6 text-left transition-all duration-300 cursor-pointer"
            >
              <img
                src="/di-lorenzo/vw/WEB_GTI_HeaderMobile_1080x1920.webp"
                alt="Volkswagen 0 km en Di Lo Center"
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-black/60" />

              <div className="relative z-10 flex items-center justify-between">
                <span className="text-[11px] uppercase font-bold tracking-widest text-white px-3 py-1 rounded-full bg-black/70 backdrop-blur-md border border-white/20">
                  0 km Oficial
                </span>
              </div>

              <div className="relative z-10 space-y-2">
                <h2 className="font-bold text-2xl text-white leading-tight">
                  Volkswagen 0 km
                </h2>
                <p className="text-xs text-slate-300 leading-relaxed font-light">
                  Toda la gama Volkswagen 0 km disponible para entrega inmediata y financiación.
                </p>
                <div className="pt-2">
                  <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold text-black bg-white group-hover:bg-slate-200 transition-colors">
                    Ver modelos 0 km
                    <HiOutlineArrowRight className="size-3.5" />
                  </span>
                </div>
              </div>
            </button>

            {/* 2. Usados Seleccionados (Próximamente) */}
            <div className="relative h-[380px] xs:h-[410px] sm:h-[440px] rounded-[28px] overflow-hidden border border-white/10 flex flex-col justify-between p-6 text-left opacity-75 select-none">
              <img
                src="/ec-detail/foto-1.jpg"
                alt="Usados Seleccionados en Di Lo Center"
                className="absolute inset-0 w-full h-full object-cover filter brightness-[0.45] contrast-105 pointer-events-none"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-black/70 pointer-events-none" />

              <div className="relative z-10 flex items-center justify-between">
                <span className="text-[11px] uppercase font-bold tracking-widest text-slate-300 px-3 py-1 rounded-full bg-black/75 backdrop-blur-md border border-white/15">
                  Próximamente
                </span>
              </div>

              <div className="relative z-10 space-y-2">
                <h2 className="font-bold text-2xl text-slate-200 leading-tight">
                  Usados Seleccionados
                </h2>
                <p className="text-xs text-slate-400 leading-relaxed font-light">
                  Vehículos seminuevos seleccionados, peritados mecánicamente y consignaciones.
                </p>
                <div className="pt-2">
                  <span className="inline-flex items-center px-4 py-2 rounded-full text-xs font-semibold text-slate-400 bg-white/5 border border-white/10">
                    En preparación
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Vista: "vw-0km"
  const activeSlide = VW_CAROUSEL_SLIDES[heroIndex];

  return (
    <section className="min-h-screen bg-[#000000] text-white pt-20 pb-16">
      {/* Barra superior de navegación */}
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-4 flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToVenta}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-slate-200 transition-colors"
        >
          <HiOutlineArrowLeft className="size-4" />
          Volver a Venta Automotor
        </button>
        <span className="text-xs font-semibold uppercase tracking-widest text-slate-400">
          Volkswagen 0 km
        </span>
      </div>

      {/* Carrusel principal estilo Volkswagen */}
      <div className="max-w-6xl mx-auto px-4 sm:px-8">
        <div className="relative h-[260px] sm:h-[400px] md:h-[460px] rounded-[24px] overflow-hidden border border-white/10 bg-[#0a0a0a]">
          <img
            src={activeSlide.image}
            alt={activeSlide.titulo}
            className="w-full h-full object-cover transition-all duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />

          {/* Texto abajo a la izquierda */}
          <div className="absolute bottom-6 left-6 right-16 z-10 space-y-1">
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
              {activeSlide.titulo}
            </h2>
            <p className="text-xs sm:text-base text-slate-200 font-light">
              {activeSlide.subtitulo}
            </p>
          </div>

          {/* Controles flechas */}
          <button
            type="button"
            aria-label="Anterior"
            onClick={() =>
              setHeroIndex(
                (prev) => (prev - 1 + VW_CAROUSEL_SLIDES.length) % VW_CAROUSEL_SLIDES.length
              )
            }
            className="absolute left-3 top-1/2 -translate-y-1/2 z-10 size-9 rounded-full bg-black/60 hover:bg-black/80 border border-white/20 flex items-center justify-center text-white transition-colors"
          >
            <HiOutlineChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            aria-label="Siguiente"
            onClick={() =>
              setHeroIndex((prev) => (prev + 1) % VW_CAROUSEL_SLIDES.length)
            }
            className="absolute right-3 top-1/2 -translate-y-1/2 z-10 size-9 rounded-full bg-black/60 hover:bg-black/80 border border-white/20 flex items-center justify-center text-white transition-colors"
          >
            <HiOutlineChevronRight className="size-5" />
          </button>

          {/* Dots */}
          <div className="absolute bottom-4 right-5 z-10 flex items-center gap-1.5">
            {VW_CAROUSEL_SLIDES.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                aria-label={`Ir a ${slide.titulo}`}
                onClick={() => setHeroIndex(idx)}
                className={`h-2 rounded-full transition-all ${
                  idx === heroIndex ? "w-6 bg-white" : "w-2 bg-white/40"
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Grilla de modelos: 2 columnas en mobile (8 por scroll), esquinas redondeadas, fondo negro, letras blancas */}
      <div className="max-w-6xl mx-auto px-4 sm:px-8 mt-8">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {VW_0KM_VEHICULOS.map((car) => (
            <button
              key={car.id}
              type="button"
              onClick={() => handleOpenCar(car)}
              className="group bg-[#0a0a0a] hover:bg-[#141414] border border-white/10 hover:border-white/30 rounded-2xl p-2.5 sm:p-3.5 flex flex-col items-center text-center transition-all duration-200 cursor-pointer"
            >
              <div className="w-full h-24 sm:h-32 flex items-center justify-center overflow-hidden rounded-xl">
                <img
                  src={car.imagenes[0]}
                  alt={car.modelo}
                  className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-300"
                  loading="lazy"
                />
              </div>
              <span className="mt-2 text-xs sm:text-sm font-semibold text-white tracking-tight">
                {car.modelo}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Modal de detalle del vehículo */}
      {selectedCar && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedCar(null)}
        >
          <div
            className="relative w-full max-w-lg bg-[#0d0d0d] border border-white/15 rounded-3xl overflow-hidden shadow-2xl max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Botón cerrar */}
            <button
              type="button"
              aria-label="Cerrar detalle"
              onClick={() => setSelectedCar(null)}
              className="absolute top-3 right-3 z-20 size-9 rounded-full bg-black/70 hover:bg-black border border-white/20 flex items-center justify-center text-white"
            >
              <HiOutlineXMark className="size-5" />
            </button>

            {/* Carrusel de fotos del modelo */}
            <div className="relative h-52 sm:h-64 bg-black flex items-center justify-center">
              <img
                src={selectedCar.imagenes[carPhotoIndex]}
                alt={`${selectedCar.modelo} foto ${carPhotoIndex + 1}`}
                className="w-full h-full object-contain p-4"
              />
              {selectedCar.imagenes.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Foto anterior"
                    onClick={() =>
                      setCarPhotoIndex(
                        (prev) =>
                          (prev - 1 + selectedCar.imagenes.length) %
                          selectedCar.imagenes.length
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 size-8 rounded-full bg-black/70 border border-white/20 flex items-center justify-center text-white"
                  >
                    <HiOutlineChevronLeft className="size-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Foto siguiente"
                    onClick={() =>
                      setCarPhotoIndex(
                        (prev) => (prev + 1) % selectedCar.imagenes.length
                      )
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 size-8 rounded-full bg-black/70 border border-white/20 flex items-center justify-center text-white"
                  >
                    <HiOutlineChevronRight className="size-4" />
                  </button>
                </>
              )}
            </div>

            {/* Info y Ficha Técnica */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
              <div>
                <h3 className="text-2xl font-bold text-white">{selectedCar.modelo}</h3>
                <p className="text-xs text-slate-400 mt-0.5">{selectedCar.version}</p>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                  Ficha Técnica
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {selectedCar.fichaTecnica.map((item) => (
                    <div
                      key={item.label}
                      className="bg-white/5 border border-white/10 rounded-xl px-3 py-2"
                    >
                      <p className="text-[10px] uppercase tracking-wider text-slate-400">
                        {item.label}
                      </p>
                      <p className="text-xs font-medium text-white mt-0.5">
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Botón CTA WhatsApp */}
              <a
                href={`https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(
                  `Hola! Quiero consultar por el Volkswagen ${selectedCar.modelo} (${selectedCar.version}) 0 km.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2.5 py-3.5 px-5 rounded-2xl bg-[#25D366] hover:bg-[#20bd5a] text-black font-bold text-sm transition-colors"
              >
                <FaWhatsapp className="size-5" />
                Consultar por {selectedCar.modelo}
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
