"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import {
  ESTADO_STAGES,
  EstadoAutoRecord,
  EstadoMediaItem,
  fetchEstadoAutoById,
  fetchEstadoMediaDataUrl,
} from "@/lib/estado-auto-service";
import {
  FaWhatsapp,
  FaCar,
  FaCheckCircle,
  FaClock,
  FaTools,
  FaPlay,
  FaTimes,
  FaMapMarkerAlt,
  FaSyncAlt,
  FaCamera,
  FaVideo,
  FaClipboardCheck,
  FaTachometerAlt,
  FaExpand,
} from "react-icons/fa";

function formatDateTimeEs(iso: string): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("es-MX", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function MediaCardPublic({
  item,
  index,
  onOpenImage,
}: {
  item: EstadoMediaItem;
  index: number;
  onOpenImage: (src: string, caption: string) => void;
}) {
  const [fullUrl, setFullUrl] = useState<string | null>(null);
  const [loadingMedia, setLoadingMedia] = useState<boolean>(item.type === "image");
  const [videoFailed, setVideoFailed] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    // Las imágenes se cargan automáticamente en HD; los videos pueden cargarse al tocar Play o en segundo plano si son livianos
    if (item.type === "image") {
      setLoadingMedia(true);
      fetchEstadoMediaDataUrl(item.id, item.chunkCount || 1)
        .then((res) => {
          if (active) setFullUrl(res || item.thumbDataUrl || null);
        })
        .finally(() => {
          if (active) setLoadingMedia(false);
        });
    }
    return () => {
      active = false;
    };
  }, [item.id, item.chunkCount, item.type, item.thumbDataUrl]);

  const handleLoadVideo = async () => {
    if (fullUrl || loadingMedia) return;
    setLoadingMedia(true);
    setVideoFailed(false);
    const res = await fetchEstadoMediaDataUrl(item.id, item.chunkCount || 1);
    if (res) {
      setFullUrl(res);
    } else {
      setVideoFailed(true);
    }
    setLoadingMedia(false);
  };

  return (
    <div className="rounded-2xl overflow-hidden bg-[#0a1222] border border-sky-500/20 shadow-lg flex flex-col">
      {/* Cabecera / Etapa */}
      <div className="px-3.5 py-2 bg-[#070d19] border-b border-white/5 flex items-center justify-between text-[11px]">
        <div className="flex items-center gap-1.5 font-bold text-slate-300">
          {item.type === "video" ? (
            <span className="inline-flex items-center gap-1 text-rose-400">
              <FaVideo className="size-3" /> Video #{index + 1}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-sky-400">
              <FaCamera className="size-3" /> Foto #{index + 1}
            </span>
          )}
          {item.etapa && (
            <span className="ml-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-sky-500/15 text-sky-300 border border-sky-400/30">
              {item.etapa}
            </span>
          )}
        </div>
        <span className="text-[10px] text-slate-500">{formatDateTimeEs(item.createdAt)}</span>
      </div>

      {/* Contenedor visual */}
      <div className="relative bg-black aspect-video flex items-center justify-center overflow-hidden">
        {item.type === "image" ? (
          <>
            {(fullUrl || item.thumbDataUrl) ? (
              <button
                type="button"
                onClick={() => onOpenImage(fullUrl || item.thumbDataUrl || "", item.caption)}
                className="w-full h-full relative group cursor-pointer"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={fullUrl || item.thumbDataUrl}
                  alt={item.caption || `Evidencia ${index + 1}`}
                  className={`w-full h-full object-cover transition duration-300 group-hover:scale-[1.02] ${
                    loadingMedia && !fullUrl ? "blur-[2px] opacity-80" : ""
                  }`}
                />
                <span className="absolute bottom-2.5 right-2.5 bg-black/70 backdrop-blur-sm text-white text-[11px] font-bold px-2.5 py-1 rounded-full inline-flex items-center gap-1.5 border border-white/15">
                  <FaExpand className="size-2.5" /> Ampliar
                </span>
              </button>
            ) : (
              <div className="text-xs text-slate-400 animate-pulse">Cargando foto HD…</div>
            )}
          </>
        ) : (
          <>
            {fullUrl ? (
              <video
                src={fullUrl}
                controls
                autoPlay
                playsInline
                className="w-full h-full object-contain bg-black"
              />
            ) : (
              <button
                type="button"
                onClick={handleLoadVideo}
                disabled={loadingMedia}
                className="w-full h-full relative flex flex-col items-center justify-center group cursor-pointer"
              >
                {item.thumbDataUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={item.thumbDataUrl}
                    alt="Vista previa de video"
                    className="absolute inset-0 w-full h-full object-cover opacity-55 group-hover:opacity-70 transition"
                  />
                )}
                <div className="relative z-10 flex flex-col items-center gap-2 px-4 text-center">
                  <div className="w-14 h-14 rounded-full bg-sky-500 text-slate-950 flex items-center justify-center shadow-xl shadow-sky-500/40 group-hover:scale-105 transition">
                    {loadingMedia ? (
                      <FaSyncAlt className="size-5 animate-spin" />
                    ) : (
                      <FaPlay className="size-5 ml-0.5" />
                    )}
                  </div>
                  <span className="text-xs font-extrabold text-white bg-black/70 backdrop-blur-sm px-3 py-1 rounded-full border border-white/15">
                    {loadingMedia
                      ? "Cargando video…"
                      : item.durationSec
                      ? `Reproducir video (${item.durationSec}s)`
                      : "Tocar para reproducir video"}
                  </span>
                  {videoFailed && (
                    <span className="text-[11px] text-rose-300 bg-rose-950/80 px-2.5 py-0.5 rounded-lg">
                      No se pudo cargar. Tocá para reintentar.
                    </span>
                  )}
                </div>
              </button>
            )}
          </>
        )}
      </div>

      {/* Detalle escrito por Diego para esa foto/video */}
      {item.caption && item.caption.trim() && (
        <div className="p-3.5 text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-wrap border-t border-white/5 bg-[#0b1426]">
          {item.caption}
        </div>
      )}
    </div>
  );
}

export default function EstadoAutoClientePage() {
  const params = useParams<{ id: string }>();
  const rawId = (params?.id || "").toString().trim().toUpperCase();

  const [record, setRecord] = useState<EstadoAutoRecord | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [lightbox, setLightbox] = useState<{ src: string; caption: string } | null>(null);

  const loadData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const found = await fetchEstadoAutoById(rawId);
      if (found) setRecord(found);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void loadData(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawId]);

  const currentStageIndex = useMemo(() => {
    if (!record) return 0;
    const idx = ESTADO_STAGES.findIndex((s) => s.id === record.estadoActual);
    return idx >= 0 ? idx : 0;
  }, [record]);

  const currentStage = ESTADO_STAGES[currentStageIndex] || ESTADO_STAGES[0];

  if (loading) {
    return (
      <main className="min-h-screen bg-[#050811] text-white flex flex-col items-center justify-center p-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo/the-zone-logo.png"
          alt="The Zone Car Detailing"
          className="h-16 w-auto object-contain mb-4 animate-pulse"
        />
        <div className="flex items-center gap-2.5 text-sm text-sky-300 font-bold">
          <FaSyncAlt className="size-4 animate-spin" />
          <span>Cargando estado de tu vehículo…</span>
        </div>
      </main>
    );
  }

  if (!record) {
    return (
      <main className="min-h-screen bg-[#050811] text-white flex flex-col items-center justify-center p-6 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo/the-zone-logo.png"
          alt="The Zone Car Detailing"
          className="h-16 w-auto object-contain mb-5"
        />
        <div className="max-w-md bg-[#0a1222] border border-white/10 rounded-3xl p-6 space-y-3 shadow-2xl">
          <h1 className="text-lg font-extrabold text-white">Reporte no encontrado</h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            No encontramos una orden activa con el código{" "}
            <span className="font-mono text-sky-300 font-bold">{rawId || "—"}</span>. Verificá que el enlace esté completo o consultanos por WhatsApp.
          </p>
          <a
            href="https://wa.me/524442346440"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs transition"
          >
            <FaWhatsapp className="size-4" />
            <span>Consultar a The Zone Car Detailing</span>
          </a>
        </div>
      </main>
    );
  }

  const cleanWa = (record.tallerWhatsapp || "524442346440").replace(/\D/g, "");
  const waText = `Hola Diego! 👋 Estoy viendo el reporte de mi auto${
    record.patente ? ` (${record.patente})` : ""
  } — Orden ${record.folio || record.id}.`;

  return (
    <main className="min-h-screen bg-[#050811] text-slate-100 pb-24">
      {/* Header con identidad The Zone */}
      <header className="sticky top-0 z-30 backdrop-blur-xl bg-[#050811]/90 border-b border-sky-500/20">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo/the-zone-logo.png"
              alt={record.tallerNombre || "The Zone Car Detailing"}
              className="h-10 sm:h-11 w-auto object-contain shrink-0"
            />
            <div className="min-w-0">
              <div className="text-[10px] font-extrabold uppercase tracking-widest text-sky-400">
                REPORTE EN VIVO DEL VEHÍCULO
              </div>
              <div className="text-xs sm:text-sm font-bold text-white truncate">
                {record.tallerNombre || "The Zone Car Autospa & Detailing"}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 border border-sky-400/30 text-sky-300 text-xs font-bold transition cursor-pointer"
            title="Actualizar estado"
          >
            <FaSyncAlt className={`size-3 ${refreshing ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Actualizar</span>
          </button>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 pt-5 space-y-5">
        {/* Tarjeta Principal: Saludo + Patente + Estado Actual */}
        <section className="rounded-3xl bg-gradient-to-br from-[#0b162c] via-[#091224] to-[#060b16] border border-sky-500/30 p-5 shadow-2xl shadow-sky-950/30 space-y-4">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <span className="text-[11px] text-sky-300/90 font-bold">
                {record.clienteNombre ? `Hola, ${record.clienteNombre} 👋` : "¡Hola! 👋"}
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight mt-0.5 flex items-center gap-2 flex-wrap">
                <span>{record.vehiculoMarcaModelo || "Tu Vehículo"}</span>
                {record.vehiculoColor && (
                  <span className="text-xs font-bold text-slate-400">· {record.vehiculoColor}</span>
                )}
              </h1>
            </div>

            {/* Placa / Patente destacada */}
            {record.patente && (
              <div className="bg-[#040812] border-2 border-sky-400/60 rounded-xl px-3.5 py-1.5 text-right shadow-inner">
                <span className="block text-[9px] font-extrabold uppercase tracking-widest text-sky-400">
                  PLACAS / PATENTE
                </span>
                <span className="block font-mono text-base sm:text-lg font-black tracking-widest text-white">
                  {record.patente.toUpperCase()}
                </span>
              </div>
            )}
          </div>

          {/* Barra de progreso de etapas */}
          <div className="bg-[#050a14]/80 border border-white/10 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span
                className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-extrabold border ${currentStage.badgeClass}`}
              >
                <span
                  className="w-2 h-2 rounded-full animate-pulse"
                  style={{ backgroundColor: currentStage.dotColor }}
                />
                {currentStage.label}
              </span>
              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                <FaClock className="size-3 text-slate-500" />
                Act: {formatDateTimeEs(record.updatedAt)}
              </span>
            </div>

            <p className="text-xs text-slate-300">{currentStage.desc}</p>

            {/* Stepper visual de 5 pasos */}
            <div className="grid grid-cols-5 gap-1.5 pt-1">
              {ESTADO_STAGES.map((st, idx) => {
                const done = idx <= currentStageIndex;
                const isCurrent = idx === currentStageIndex;
                return (
                  <div key={st.id} className="space-y-1.5 text-center">
                    <div
                      className={`h-2 rounded-full transition-all ${
                        done
                          ? "bg-gradient-to-r from-sky-400 to-emerald-400 shadow-sm shadow-sky-400/40"
                          : "bg-slate-800"
                      }`}
                    />
                    <span
                      className={`block text-[9.5px] sm:text-[10px] font-bold leading-tight ${
                        isCurrent
                          ? "text-sky-300 font-extrabold"
                          : done
                          ? "text-slate-300"
                          : "text-slate-600"
                      }`}
                    >
                      {st.shortLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Datos extra rápidos (Km / Folio / Entrega estimada) */}
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-300">
            <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 font-mono">
              Orden: <strong className="text-white">{record.folio || record.id}</strong>
            </span>
            {record.kilometraje && (
              <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 inline-flex items-center gap-1.5">
                <FaTachometerAlt className="size-3 text-sky-400" />
                <span>{record.kilometraje} km</span>
              </span>
            )}
            {record.entregaEstimada && (
              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-400/30 text-emerald-300 font-bold">
                Entrega est.: {record.entregaEstimada}
              </span>
            )}
          </div>
        </section>

        {/* Motivo de Ingreso / Reparación */}
        {record.motivoReparacion && record.motivoReparacion.trim() && (
          <section className="rounded-2xl bg-[#0a1222] border border-white/10 p-4 sm:p-5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-300">
              <FaTools className="size-3.5" />
              <span>Motivo de Ingreso / Reparación</span>
            </div>
            <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">
              {record.motivoReparacion}
            </p>
          </section>
        )}

        {/* Detalle de lo que se realizó */}
        {record.detalleTrabajo && record.detalleTrabajo.trim() && (
          <section className="rounded-2xl bg-[#0a1222] border border-sky-500/25 p-4 sm:p-5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-sky-300">
              <FaClipboardCheck className="size-3.5" />
              <span>Detalle del Trabajo Realizado</span>
            </div>
            <p className="text-sm text-slate-100 leading-relaxed whitespace-pre-wrap">
              {record.detalleTrabajo}
            </p>
          </section>
        )}

        {/* Evidencia Fotográfica y Videos */}
        <section className="space-y-3.5">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-sky-300 flex items-center gap-2">
              <FaCamera className="size-3.5" />
              <span>Fotos y Videos de tu Auto ({record.media?.length || 0})</span>
            </h2>
          </div>

          {!record.media || record.media.length === 0 ? (
            <div className="rounded-2xl bg-[#0a1222] border border-white/10 p-6 text-center text-xs text-slate-400">
              Todavía no se cargaron fotos o videos en esta orden. Volvé a revisar este mismo enlace en unos minutos.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {record.media.map((item, idx) => (
                <MediaCardPublic
                  key={item.id}
                  item={item}
                  index={idx}
                  onOpenImage={(src, caption) => setLightbox({ src, caption })}
                />
              ))}
            </div>
          )}
        </section>

        {/* Tarjeta de Ubicación y Contacto The Zone */}
        <section className="rounded-2xl bg-[#09101f] border border-white/10 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-400">
          <div className="space-y-1">
            <div className="font-extrabold text-white flex items-center gap-1.5">
              <FaCheckCircle className="text-sky-400 size-3.5" />
              <span>{record.tallerNombre || "The Zone Car Autospa & Detailing"}</span>
            </div>
            {record.tallerDireccion && (
              <div className="flex items-center gap-1.5">
                <FaMapMarkerAlt className="text-sky-400 size-3 shrink-0" />
                <span>{record.tallerDireccion}</span>
              </div>
            )}
          </div>
          <a
            href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(waText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs transition shrink-0"
          >
            <FaWhatsapp className="size-4" />
            <span>Escribir al Taller</span>
          </a>
        </section>
      </div>

      {/* Barra fija inferior móvil para WhatsApp rápido */}
      <div
        className="fixed bottom-0 inset-x-0 z-30 bg-[#050811]/95 backdrop-blur-md border-t border-white/10 px-4 py-2.5 sm:hidden"
        style={{ paddingBottom: "max(0.65rem, env(safe-area-inset-bottom))" }}
      >
        <a
          href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(waText)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs shadow-lg shadow-emerald-500/20"
        >
          <FaWhatsapp className="size-4" />
          <span>Consultar por WhatsApp sobre mi auto</span>
        </a>
      </div>

      {/* Lightbox pantalla completa para fotos */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col items-center justify-center p-3"
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            onClick={() => setLightbox(null)}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
            aria-label="Cerrar"
          >
            <FaTimes className="size-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightbox.src}
            alt={lightbox.caption || "Foto ampliada"}
            className="max-w-full max-h-[80vh] object-contain rounded-xl"
            onClick={(e) => e.stopPropagation()}
          />
          {lightbox.caption && (
            <p
              className="mt-3 max-w-xl text-center text-xs sm:text-sm text-slate-200 bg-white/10 px-4 py-2 rounded-xl"
              onClick={(e) => e.stopPropagation()}
            >
              {lightbox.caption}
            </p>
          )}
        </div>
      )}
    </main>
  );
}
