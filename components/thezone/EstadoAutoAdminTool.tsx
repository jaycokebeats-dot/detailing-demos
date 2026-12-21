"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import {
  ESTADO_STAGES,
  EstadoAutoRecord,
  EstadoAutoStage,
  EstadoAutoSummary,
  EstadoMediaItem,
  deleteEstadoAutoRecord,
  deleteEstadoMediaChunks,
  fetchEstadoAutoById,
  fetchEstadoAutoIndex,
  generateEstadoFolio,
  generateEstadoId,
  processImageForEstado,
  processVideoForEstado,
  saveEstadoAutoRecord,
  uploadEstadoMediaDataUrl,
} from "@/lib/estado-auto-service";
import {
  FaWhatsapp,
  FaCamera,
  FaVideo,
  FaPlus,
  FaTrash,
  FaCopy,
  FaCheck,
  FaExternalLinkAlt,
  FaSearch,
  FaHistory,
  FaCar,
  FaUser,
  FaTools,
  FaSyncAlt,
  FaQrcode,
  FaCloudUploadAlt,
  FaEdit,
} from "react-icons/fa";

const THE_ZONE_INFO = {
  slug: "the-zone-car-autospa-detailing",
  nombre: "The Zone Car Autospa & Detailing",
  ciudad: "San Luis Potosí, S.L.P.",
  direccion: "Fluorita 130, Albino García, San Luis Potosí, S.L.P.",
  telefono: "444 234 6440",
  whatsapp: "524442346440",
};

const ETAPAS_MEDIA = ["Ingreso / Antes", "En Proceso", "Terminado / Final"];

export default function EstadoAutoAdminTool() {
  const [recordId, setRecordId] = useState<string>("");
  const [folio, setFolio] = useState<string>("");
  const [createdAt, setCreatedAt] = useState<string>("");

  // Campos pedidos por Diego
  const [patente, setPatente] = useState<string>("");
  const [clienteNombre, setClienteNombre] = useState<string>("");
  const [clienteTelefono, setClienteTelefono] = useState<string>("");
  const [vehiculoMarcaModelo, setVehiculoMarcaModelo] = useState<string>("");
  const [vehiculoColor, setVehiculoColor] = useState<string>("");
  const [kilometraje, setKilometraje] = useState<string>("");
  const [motivoReparacion, setMotivoReparacion] = useState<string>("");
  const [detalleTrabajo, setDetalleTrabajo] = useState<string>("");
  const [estadoActual, setEstadoActual] = useState<EstadoAutoStage>("en_proceso");
  const [entregaEstimada, setEntregaEstimada] = useState<string>("");
  const [media, setMedia] = useState<EstadoMediaItem[]>([]);

  // Estados de subida y guardado
  const [uploadingStatus, setUploadingStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState<boolean>(false);
  const [savedOk, setSavedOk] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [qrUrl, setQrUrl] = useState<string>("");

  // Historial de autos con link activo
  const [historial, setHistorial] = useState<EstadoAutoSummary[]>([]);
  const [busqueda, setBusqueda] = useState<string>("");
  const [rightTab, setRightTab] = useState<"enlace" | "historial">("enlace");

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);

  // Inicialización
  useEffect(() => {
    setRecordId(generateEstadoId());
    setFolio(generateEstadoFolio());
    setCreatedAt(new Date().toISOString());

    void fetchEstadoAutoIndex(THE_ZONE_INFO.slug).then((items) => {
      setHistorial(items);
    });
  }, []);

  const publicLink = useMemo(() => {
    if (!recordId) return "";
    if (typeof window !== "undefined") {
      const host = window.location.hostname.toLowerCase();
      if (host.includes("thezonecardetailing.com")) {
        return `https://thezonecardetailing.com/estado/${recordId}`;
      }
      return `${window.location.origin}/estado/${recordId}`;
    }
    return `https://thezonecardetailing.com/estado/${recordId}`;
  }, [recordId]);

  useEffect(() => {
    if (!publicLink) return;
    QRCode.toDataURL(publicLink, {
      width: 240,
      margin: 1,
      color: { dark: "#050811", light: "#ffffff" },
    })
      .then((url) => setQrUrl(url))
      .catch(() => {});
  }, [publicLink]);

  const stageObj = useMemo(
    () => ESTADO_STAGES.find((s) => s.id === estadoActual) || ESTADO_STAGES[0],
    [estadoActual]
  );

  const buildCurrentRecord = (overrideMedia?: EstadoMediaItem[]): EstadoAutoRecord => ({
    id: recordId || generateEstadoId(),
    folio: folio || generateEstadoFolio(),
    tallerSlug: THE_ZONE_INFO.slug,
    tallerNombre: THE_ZONE_INFO.nombre,
    tallerTelefono: THE_ZONE_INFO.telefono,
    tallerWhatsapp: THE_ZONE_INFO.whatsapp,
    tallerDireccion: THE_ZONE_INFO.direccion,
    tallerCiudad: THE_ZONE_INFO.ciudad,
    patente: patente.trim().toUpperCase(),
    clienteNombre: clienteNombre.trim(),
    clienteTelefono: clienteTelefono.trim(),
    vehiculoMarcaModelo: vehiculoMarcaModelo.trim(),
    vehiculoColor: vehiculoColor.trim(),
    kilometraje: kilometraje.trim(),
    motivoReparacion: motivoReparacion.trim(),
    detalleTrabajo: detalleTrabajo.trim(),
    estadoActual,
    entregaEstimada: entregaEstimada.trim(),
    media: overrideMedia ?? media,
    createdAt: createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  const handleGuardar = async (overrideMedia?: EstadoMediaItem[], silent = false): Promise<boolean> => {
    setErrorMsg(null);
    const rec = buildCurrentRecord(overrideMedia);
    if (!rec.patente && !rec.clienteNombre && !rec.vehiculoMarcaModelo) {
      if (!silent) {
        setErrorMsg("Completá al menos la Patente / Placas o el Nombre del Cliente antes de generar el enlace.");
      }
      return false;
    }

    setSaving(true);
    const res = await saveEstadoAutoRecord(THE_ZONE_INFO.slug, rec);
    setSaving(false);

    if (!res.success) {
      setErrorMsg(res.error || "No se pudo guardar en la nube. Revisá tu conexión.");
      return false;
    }

    setSavedOk(true);
    setTimeout(() => setSavedOk(false), 2600);
    const items = await fetchEstadoAutoIndex(THE_ZONE_INFO.slug);
    setHistorial(items);
    return true;
  };

  // Subir una o varias fotos o videos
  const handleFilesSelected = async (files: FileList | null, forcedType?: "image" | "video") => {
    if (!files || files.length === 0) return;
    setErrorMsg(null);

    const list = Array.from(files);
    const addedItems: EstadoMediaItem[] = [];

    for (let i = 0; i < list.length; i++) {
      const file = list[i];
      const isVid = forcedType === "video" || file.type.startsWith("video/");
      const mediaId = `m_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

      try {
        if (isVid) {
          setUploadingStatus(`Procesando video ${i + 1}/${list.length}…`);
          const processed = await processVideoForEstado(file);
          const up = await uploadEstadoMediaDataUrl(
            mediaId,
            processed.dataUrl,
            (done, total) => {
              setUploadingStatus(
                `Subiendo video ${i + 1}/${list.length} (${Math.round((done / total) * 100)}%)…`
              );
            }
          );
          if (up.error) throw new Error(up.error);

          addedItems.push({
            id: mediaId,
            type: "video",
            caption: "",
            etapa: "En Proceso",
            createdAt: new Date().toISOString(),
            mimeType: processed.mimeType,
            sizeBytes: processed.sizeBytes,
            durationSec: processed.durationSec,
            thumbDataUrl: processed.thumbDataUrl,
            chunkCount: up.chunkCount,
          });
        } else {
          setUploadingStatus(`Subiendo foto HD ${i + 1}/${list.length}…`);
          const processed = await processImageForEstado(file);
          const up = await uploadEstadoMediaDataUrl(mediaId, processed.dataUrl);
          if (up.error) throw new Error(up.error);

          addedItems.push({
            id: mediaId,
            type: "image",
            caption: "",
            etapa: "En Proceso",
            createdAt: new Date().toISOString(),
            mimeType: processed.mimeType,
            sizeBytes: processed.sizeBytes,
            thumbDataUrl: processed.thumbDataUrl,
            chunkCount: up.chunkCount,
          });
        }
      } catch (err: any) {
        setErrorMsg(err?.message || "Error subiendo archivo multimedia.");
      }
    }

    setUploadingStatus(null);

    if (addedItems.length > 0) {
      const nextMedia = [...media, ...addedItems];
      setMedia(nextMedia);
      // Si ya cargó patente o cliente, auto-guardar en la nube para que el enlace del cliente se actualice solo
      if (patente.trim() || clienteNombre.trim() || vehiculoMarcaModelo.trim()) {
        await handleGuardar(nextMedia, true);
      }
    }
  };

  const handleUpdateMediaField = (id: string, patch: Partial<EstadoMediaItem>) => {
    setMedia((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  };

  const handleRemoveMedia = async (item: EstadoMediaItem) => {
    if (!window.confirm("¿Quitar esta foto/video del reporte?")) return;
    const nextMedia = media.filter((m) => m.id !== item.id);
    setMedia(nextMedia);
    await deleteEstadoMediaChunks(item.id, item.chunkCount || 1);
    if (patente.trim() || clienteNombre.trim()) {
      await handleGuardar(nextMedia, true);
    }
  };

  const mensajeWhatsApp = useMemo(() => {
    const saludo = clienteNombre.trim() ? `Hola *${clienteNombre.trim()}*! 👋` : "Hola! 👋";
    const autoLinea = [
      vehiculoMarcaModelo.trim(),
      patente.trim() ? `(*${patente.trim().toUpperCase()}*)` : "",
    ]
      .filter(Boolean)
      .join(" ");

    return (
      `${saludo} Te compartimos el enlace en vivo de *${THE_ZONE_INFO.nombre}* con el estado actual, fotos y avances de tu vehículo:\n\n` +
      (autoLinea ? `🚗 *Vehículo:* ${autoLinea}\n` : "") +
      `📌 *Estado:* ${stageObj.label}\n` +
      (motivoReparacion.trim() ? `🔧 *Motivo:* ${motivoReparacion.trim()}\n` : "") +
      `\n🔗 *Ver estado, fotos y videos aquí:*\n${publicLink}\n\n` +
      `Cualquier consulta estamos a tus órdenes 🙌`
    );
  }, [clienteNombre, vehiculoMarcaModelo, patente, stageObj.label, motivoReparacion, publicLink]);

  const copyTextReliable = async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {}
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  };

  const handleCopyLink = async () => {
    if (!patente.trim() && !clienteNombre.trim() && !vehiculoMarcaModelo.trim()) {
      setErrorMsg("Completá al menos la Patente / Placas o el Nombre del Cliente antes de generar el enlace.");
      return;
    }
    // Copiar inmediatamente dentro del evento de clic para que iOS/Safari no bloquee el portapapeles
    const copied = await copyTextReliable(publicLink);
    if (copied) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
    await handleGuardar();
  };

  const handleSendWhatsApp = () => {
    if (!patente.trim() && !clienteNombre.trim() && !vehiculoMarcaModelo.trim()) {
      setErrorMsg("Completá al menos la Patente / Placas o el Nombre del Cliente antes de enviar por WhatsApp.");
      return;
    }
    // Guardar en segundo plano y abrir WhatsApp en el mismo tick del clic para evitar bloqueo de popups en iOS/PWA
    void handleGuardar(undefined, true);
    let tel = clienteTelefono.replace(/\D/g, "");
    if (tel.length === 10) tel = "52" + tel;
    const url = tel
      ? `https://wa.me/${tel}?text=${encodeURIComponent(mensajeWhatsApp)}`
      : `https://wa.me/?text=${encodeURIComponent(mensajeWhatsApp)}`;
    const win = window.open(url, "_blank");
    if (!win) {
      window.location.href = url;
    }
  };

  const handleNuevoAuto = () => {
    if (
      (patente.trim() || clienteNombre.trim() || media.length > 0) &&
      !window.confirm("¿Empezar una ficha nueva para otro vehículo? (La actual ya guardada queda en el Historial).")
    ) {
      return;
    }
    setRecordId(generateEstadoId());
    setFolio(generateEstadoFolio());
    setCreatedAt(new Date().toISOString());
    setPatente("");
    setClienteNombre("");
    setClienteTelefono("");
    setVehiculoMarcaModelo("");
    setVehiculoColor("");
    setKilometraje("");
    setMotivoReparacion("");
    setDetalleTrabajo("");
    setEstadoActual("en_proceso");
    setEntregaEstimada("");
    setMedia([]);
    setErrorMsg(null);
  };

  const handleCargarDesdeHistorial = async (id: string) => {
    setErrorMsg(null);
    const full = await fetchEstadoAutoById(id);
    if (!full) {
      setErrorMsg("No se pudo abrir esa orden.");
      return;
    }
    setRecordId(full.id);
    setFolio(full.folio);
    setCreatedAt(full.createdAt);
    setPatente(full.patente || "");
    setClienteNombre(full.clienteNombre || "");
    setClienteTelefono(full.clienteTelefono || "");
    setVehiculoMarcaModelo(full.vehiculoMarcaModelo || "");
    setVehiculoColor(full.vehiculoColor || "");
    setKilometraje(full.kilometraje || "");
    setMotivoReparacion(full.motivoReparacion || "");
    setDetalleTrabajo(full.detalleTrabajo || "");
    setEstadoActual(full.estadoActual || "en_proceso");
    setEntregaEstimada(full.entregaEstimada || "");
    setMedia(Array.isArray(full.media) ? full.media : []);
    setRightTab("enlace");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleEliminarHistorial = async (id: string, placa: string) => {
    if (!window.confirm(`¿Eliminar definitivamente el reporte de ${placa || id} y sus fotos/videos?`)) return;
    await deleteEstadoAutoRecord(THE_ZONE_INFO.slug, id);
    const items = await fetchEstadoAutoIndex(THE_ZONE_INFO.slug);
    setHistorial(items);
    if (recordId === id) {
      handleNuevoAuto();
    }
  };

  const historialFiltrado = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return historial;
    return historial.filter(
      (h) =>
        (h.patente || "").toLowerCase().includes(q) ||
        (h.clienteNombre || "").toLowerCase().includes(q) ||
        (h.vehiculoMarcaModelo || "").toLowerCase().includes(q) ||
        (h.motivoReparacion || "").toLowerCase().includes(q) ||
        (h.folio || "").toLowerCase().includes(q)
    );
  }, [historial, busqueda]);

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-5 py-5 pb-28 text-slate-100">
      {/* Barra superior de la herramienta */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 bg-[#0a1222] border border-sky-500/20 rounded-2xl px-4 py-3">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo/the-zone-logo.png"
            alt="The Zone"
            className="h-10 w-auto object-contain shrink-0"
          />
          <div>
            <h1 className="text-sm sm:text-base font-black text-white tracking-tight">
              Estado del Auto & Enlace para Cliente
            </h1>
            <p className="text-[11px] text-slate-400">
              Subí fotos o videos, detallá lo realizado y mandale el link en vivo por WhatsApp ·{" "}
              <span className="font-mono text-sky-300">{folio}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleNuevoAuto}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-200 transition cursor-pointer"
          >
            <FaPlus className="size-3 text-sky-400" />
            <span>Nuevo Auto</span>
          </button>
          <button
            type="button"
            onClick={() => handleGuardar()}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-extrabold shadow-lg shadow-sky-500/20 transition cursor-pointer disabled:opacity-50"
          >
            {saving ? (
              <FaSyncAlt className="size-3 animate-spin" />
            ) : savedOk ? (
              <FaCheck className="size-3" />
            ) : (
              <FaCloudUploadAlt className="size-3.5" />
            )}
            <span>{saving ? "Guardando…" : savedOk ? "¡Guardado!" : "Guardar / Actualizar Link"}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-4 rounded-2xl bg-rose-500/15 border border-rose-400/40 px-4 py-3 text-xs font-bold text-rose-200">
          ⚠️ {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* COLUMNA IZQUIERDA (7 cols): DATOS + FOTOS/VIDEOS */}
        <div className="lg:col-span-7 space-y-4">
          {/* 1. Estado del Vehículo */}
          <div className="bg-[#0a1120] border border-sky-500/20 rounded-3xl p-4 sm:p-5 space-y-3">
            <label className="block text-xs font-extrabold uppercase tracking-wider text-sky-300">
              1. Etapa Actual del Vehículo
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {ESTADO_STAGES.map((st) => {
                const active = estadoActual === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setEstadoActual(st.id)}
                    className={`py-2.5 px-2.5 rounded-xl text-xs font-extrabold border transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      active
                        ? `${st.badgeClass} shadow-md scale-[1.01]`
                        : "bg-[#060b14] border-white/10 text-slate-400 hover:text-white"
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: st.dotColor }}
                    />
                    <span className="truncate">{st.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Patente, Cliente y Vehículo */}
          <div className="bg-[#0a1120] border border-sky-500/20 rounded-3xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-sky-300">
              <FaCar className="size-3.5" />
              <span>2. Patente / Placas y Cliente</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Patente / Placas *
                </label>
                <input
                  type="text"
                  value={patente}
                  onChange={(e) => setPatente(e.target.value.toUpperCase())}
                  placeholder="Ej: UWC-482-A"
                  className="w-full bg-[#050912] border border-sky-400/40 focus:border-sky-400 rounded-xl px-3.5 py-2.5 text-sm font-mono font-black tracking-wider uppercase text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Nombre del Cliente *
                </label>
                <div className="relative">
                  <FaUser className="size-3 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={clienteNombre}
                    onChange={(e) => setClienteNombre(e.target.value)}
                    placeholder="Ej: Carlos Méndez"
                    className="w-full bg-[#050912] border border-white/10 focus:border-sky-400 rounded-xl pl-9 pr-3 py-2.5 text-sm text-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  WhatsApp del Cliente (10 dígitos)
                </label>
                <input
                  type="tel"
                  value={clienteTelefono}
                  onChange={(e) => setClienteTelefono(e.target.value)}
                  placeholder="Ej: 444 123 4567"
                  className="w-full bg-[#050912] border border-white/10 focus:border-sky-400 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Vehículo (Marca / Modelo / Año)
                </label>
                <input
                  type="text"
                  value={vehiculoMarcaModelo}
                  onChange={(e) => setVehiculoMarcaModelo(e.target.value)}
                  placeholder="Ej: Mazda 3 Sedán 2022"
                  className="w-full bg-[#050912] border border-white/10 focus:border-sky-400 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Color (opcional)
                </label>
                <input
                  type="text"
                  value={vehiculoColor}
                  onChange={(e) => setVehiculoColor(e.target.value)}
                  placeholder="Ej: Gris Polimetal"
                  className="w-full bg-[#050912] border border-white/10 focus:border-sky-400 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Kilometraje
                  </label>
                  <input
                    type="text"
                    value={kilometraje}
                    onChange={(e) => setKilometraje(e.target.value)}
                    placeholder="45,200"
                    className="w-full bg-[#050912] border border-white/10 focus:border-sky-400 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Entrega est.
                  </label>
                  <input
                    type="text"
                    value={entregaEstimada}
                    onChange={(e) => setEntregaEstimada(e.target.value)}
                    placeholder="Hoy 6:00 PM"
                    className="w-full bg-[#050912] border border-white/10 focus:border-sky-400 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 3. Motivo de reparación y Detalle de lo realizado */}
          <div className="bg-[#0a1120] border border-sky-500/20 rounded-3xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-sky-300">
              <FaTools className="size-3.5" />
              <span>3. Motivo de Reparación / Servicio y Qué se Hizo</span>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-300 mb-1">
                Motivo de Reparación o Ingreso
              </label>
              <textarea
                rows={2}
                value={motivoReparacion}
                onChange={(e) => setMotivoReparacion(e.target.value)}
                placeholder="Ej: Ruido en tren delantero + cambio de balatas y corrección cerámica..."
                className="w-full bg-[#050912] border border-white/10 focus:border-sky-400 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none resize-y"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-300 mb-1">
                Detalle de lo que se hizo (Reporte para el cliente)
              </label>
              <textarea
                rows={4}
                value={detalleTrabajo}
                onChange={(e) => setDetalleTrabajo(e.target.value)}
                placeholder="Ej: Se reemplazaron balatas cerámicas delanteras, rectificado de discos, purgado de líquido de frenos y lavado detallado de cortesía..."
                className="w-full bg-[#050912] border border-white/10 focus:border-sky-400 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none resize-y"
              />
            </div>
          </div>

          {/* 4. Subida de Fotos y Videos con descripción */}
          <div className="bg-[#0a1120] border border-sky-500/20 rounded-3xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-sky-300">
                <FaCamera className="size-3.5" />
                <span>4. Fotos y Videos del Proceso ({media.length})</span>
              </div>
              <span className="text-[11px] text-slate-400">
                Fotos HD ilimitadas · Videos hasta 18 MB c/u
              </span>
            </div>

            {/* Inputs ocultos */}
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                void handleFilesSelected(e.target.files, "image");
                e.target.value = "";
              }}
            />
            <input
              ref={videoInputRef}
              type="file"
              accept="video/*"
              className="hidden"
              onChange={(e) => {
                void handleFilesSelected(e.target.files, "video");
                e.target.value = "";
              }}
            />

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={!!uploadingStatus}
                onClick={() => photoInputRef.current?.click()}
                className="py-3.5 px-4 rounded-2xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-200 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
              >
                <FaCamera className="size-4 text-sky-400" />
                <span>Subir / Tomar Fotos</span>
              </button>

              <button
                type="button"
                disabled={!!uploadingStatus}
                onClick={() => videoInputRef.current?.click()}
                className="py-3.5 px-4 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-200 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
              >
                <FaVideo className="size-4 text-rose-400" />
                <span>Subir / Grabar Video</span>
              </button>
            </div>

            {uploadingStatus && (
              <div className="rounded-xl bg-sky-500/15 border border-sky-400/40 px-3.5 py-2.5 text-xs font-bold text-sky-200 flex items-center gap-2.5">
                <FaSyncAlt className="size-3.5 animate-spin text-sky-400 shrink-0" />
                <span>{uploadingStatus}</span>
              </div>
            )}

            {/* Lista de fotos/videos cargados con campo individual para explicar qué se hizo */}
            {media.length > 0 && (
              <div className="space-y-3 pt-1">
                {media.map((item, idx) => (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-[#060b14] border border-white/10 p-3 flex flex-col sm:flex-row gap-3"
                  >
                    {/* Preview miniatura */}
                    <div className="relative w-full sm:w-36 h-32 sm:h-28 rounded-xl overflow-hidden bg-black shrink-0 border border-white/10 flex items-center justify-center">
                      {item.thumbDataUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={item.thumbDataUrl}
                          alt={`Media ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="text-xs text-slate-400 flex flex-col items-center gap-1">
                          {item.type === "video" ? <FaVideo className="size-5 text-rose-400" /> : <FaCamera className="size-5 text-sky-400" />}
                          <span>{item.type === "video" ? "Video cargado" : "Foto cargada"}</span>
                        </div>
                      )}
                      <span
                        className={`absolute top-1.5 left-1.5 px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${
                          item.type === "video"
                            ? "bg-rose-600 text-white"
                            : "bg-sky-500 text-slate-950"
                        }`}
                      >
                        {item.type === "video"
                          ? `VIDEO${item.durationSec ? ` · ${item.durationSec}s` : ""}`
                          : "FOTO"}
                      </span>
                    </div>

                    {/* Etapa + Comentario + Borrar */}
                    <div className="flex-1 space-y-2 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1">
                          {ETAPAS_MEDIA.map((et) => (
                            <button
                              key={et}
                              type="button"
                              onClick={() => handleUpdateMediaField(item.id, { etapa: et })}
                              className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                                item.etapa === et
                                  ? "bg-sky-500/20 border-sky-400/50 text-sky-200"
                                  : "bg-white/5 border-white/10 text-slate-400 hover:text-white"
                              }`}
                            >
                              {et}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveMedia(item)}
                          className="text-rose-400 hover:text-rose-300 p-1.5 rounded-lg bg-rose-500/10 cursor-pointer"
                          title="Eliminar archivo"
                        >
                          <FaTrash className="size-3" />
                        </button>
                      </div>

                      <textarea
                        rows={2}
                        value={item.caption}
                        onChange={(e) =>
                          handleUpdateMediaField(item.id, { caption: e.target.value })
                        }
                        placeholder="Explicá qué se ve en esta foto o video (ej: Así estaban las balatas viejas / Pieza nueva ya instalada)..."
                        className="w-full bg-[#0a1222] border border-white/10 focus:border-sky-400 rounded-xl px-3 py-2 text-xs text-white focus:outline-none resize-none"
                      />
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => handleGuardar()}
                  disabled={saving}
                  className="w-full py-2.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 text-xs font-extrabold transition cursor-pointer"
                >
                  {saving ? "Guardando descripciones…" : "💾 Guardar textos de fotos/videos en el enlace"}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* COLUMNA DERECHA (5 cols): ENLACE EN VIVO + WHATSAPP + HISTORIAL */}
        <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-20">
          <div className="bg-[#0a1120] border border-sky-500/25 rounded-3xl p-4 sm:p-5 space-y-4 shadow-2xl">
            <div className="grid grid-cols-2 gap-1.5 bg-[#060b14] p-1 rounded-2xl border border-white/10">
              <button
                type="button"
                onClick={() => setRightTab("enlace")}
                className={`py-2 px-3 rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  rightTab === "enlace"
                    ? "bg-sky-500/25 text-sky-200 border border-sky-400/40"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <FaQrcode className="size-3" />
                <span>Enlace del Cliente</span>
              </button>
              <button
                type="button"
                onClick={() => setRightTab("historial")}
                className={`py-2 px-3 rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  rightTab === "historial"
                    ? "bg-sky-500/25 text-sky-200 border border-sky-400/40"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <FaHistory className="size-3" />
                <span>Autos ({historial.length})</span>
              </button>
            </div>

            {rightTab === "enlace" ? (
              <div className="space-y-4">
                {/* Caja del link generado */}
                <div className="rounded-2xl bg-[#050912] border border-sky-500/30 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-extrabold uppercase tracking-wider text-sky-400">
                      ENLACE ÚNICO DEL AUTO
                    </span>
                    <span className="font-mono text-slate-400">{recordId}</span>
                  </div>
                  <div className="text-xs font-mono text-sky-200 break-all bg-sky-950/30 border border-sky-500/20 rounded-xl px-3 py-2">
                    {publicLink}
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      {copiedLink ? (
                        <>
                          <FaCheck className="size-3 text-emerald-400" />
                          <span>¡Link Copiado!</span>
                        </>
                      ) : (
                        <>
                          <FaCopy className="size-3 text-sky-300" />
                          <span>Guardar y Copiar</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await handleGuardar();
                        if (ok) window.open(publicLink, "_blank");
                      }}
                      className="py-2.5 px-3 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-sky-200 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <FaExternalLinkAlt className="size-3" />
                      <span>Abrir como Cliente</span>
                    </button>
                  </div>
                </div>

                {/* Botón grande WhatsApp */}
                <button
                  type="button"
                  onClick={handleSendWhatsApp}
                  disabled={saving}
                  className="w-full py-3.5 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 transition cursor-pointer disabled:opacity-50"
                >
                  <FaWhatsapp className="size-5" />
                  <span>Guardar y Enviar Enlace por WhatsApp</span>
                </button>

                {/* Preview burbuja WhatsApp */}
                <div className="space-y-1.5">
                  <span className="text-[11px] text-slate-400">
                    Vista previa del WhatsApp para el cliente:
                  </span>
                  <div className="bg-[#0b141a] border border-[#202c33] rounded-2xl p-3">
                    <div className="bg-[#005c4b] text-neutral-100 rounded-xl rounded-tr-none p-3 text-xs leading-relaxed whitespace-pre-wrap break-words">
                      {mensajeWhatsApp}
                    </div>
                  </div>
                </div>

                {/* QR por si el cliente está en el mostrador */}
                {qrUrl && (
                  <div className="rounded-2xl bg-[#060b14] border border-white/10 p-3 flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={qrUrl}
                      alt="QR Estado del Auto"
                      className="w-20 h-20 rounded-xl bg-white p-1 shrink-0"
                    />
                    <div className="text-[11px] text-slate-300 leading-relaxed">
                      <strong className="text-white block mb-0.5">
                        El enlace es en vivo 🔄
                      </strong>
                      Podés mandarle el link ahora cuando entra el auto y después seguir subiendo más fotos o cambiar el estado a{" "}
                      <span className="text-emerald-300 font-bold">Listo para Entregar</span>: el cliente verá todo actualizado en el mismo enlace.
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* PESTAÑA HISTORIAL DE AUTOS */
              <div className="space-y-3">
                <div className="relative">
                  <FaSearch className="size-3.5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    placeholder="Buscar por placas, cliente o auto..."
                    className="w-full bg-[#060b14] border border-white/10 focus:border-sky-400 rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>

                {historialFiltrado.length === 0 ? (
                  <div className="text-center py-8 text-xs text-slate-500">
                    Todavía no hay autos guardados.
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
                    {historialFiltrado.map((item) => {
                      const st =
                        ESTADO_STAGES.find((s) => s.id === item.estadoActual) ||
                        ESTADO_STAGES[0];
                      const isCurrent = item.id === recordId;
                      return (
                        <div
                          key={item.id}
                          className={`rounded-2xl p-3 border transition ${
                            isCurrent
                              ? "bg-sky-500/10 border-sky-400/50"
                              : "bg-[#060b14] border-white/10 hover:border-white/20"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              {item.coverThumb ? (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img
                                  src={item.coverThumb}
                                  alt=""
                                  className="w-12 h-12 rounded-xl object-cover shrink-0 border border-white/10"
                                />
                              ) : (
                                <div className="w-12 h-12 rounded-xl bg-sky-950/50 border border-sky-500/20 flex items-center justify-center shrink-0">
                                  <FaCar className="text-sky-400 size-4" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-mono text-xs font-black text-white bg-white/10 px-2 py-0.5 rounded">
                                    {item.patente || "S/PLACA"}
                                  </span>
                                  <span
                                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${st.badgeClass}`}
                                  >
                                    {st.shortLabel}
                                  </span>
                                </div>
                                <div className="text-xs font-bold text-slate-200 truncate mt-1">
                                  {item.clienteNombre || "Sin nombre"}{" "}
                                  {item.vehiculoMarcaModelo ? `· ${item.vehiculoMarcaModelo}` : ""}
                                </div>
                                <div className="text-[10px] text-slate-400 truncate">
                                  📷 {item.photoCount} · 🎥 {item.videoCount} ·{" "}
                                  {item.motivoReparacion || item.folio}
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 mt-2.5 pt-2 border-t border-white/5">
                            <button
                              type="button"
                              onClick={() => handleCargarDesdeHistorial(item.id)}
                              className="flex-1 py-1.5 px-2.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 text-[11px] font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <FaEdit className="size-3" />
                              <span>Editar / Subir más fotos</span>
                            </button>
                            <a
                              href={`/estado/${item.id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="py-1.5 px-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 text-[11px] font-bold flex items-center gap-1"
                            >
                              <FaExternalLinkAlt className="size-2.5" />
                              <span>Ver</span>
                            </a>
                            <button
                              type="button"
                              onClick={() => handleEliminarHistorial(item.id, item.patente)}
                              className="py-1.5 px-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 cursor-pointer"
                              title="Borrar"
                            >
                              <FaTrash className="size-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
