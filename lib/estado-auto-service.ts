import { supabase, normalizeSlug } from "./supabase";

export type EstadoAutoStage =
  | "recibido"
  | "revision"
  | "en_proceso"
  | "terminado"
  | "entregado";

export const ESTADO_STAGES: {
  id: EstadoAutoStage;
  label: string;
  shortLabel: string;
  badgeClass: string;
  dotColor: string;
  desc: string;
}[] = [
  {
    id: "recibido",
    label: "Vehículo Recibido",
    shortLabel: "Recibido",
    badgeClass: "bg-sky-500/15 text-sky-300 border-sky-400/40",
    dotColor: "#38bdf8",
    desc: "Tu vehículo ya ingresó al taller y quedó registrado.",
  },
  {
    id: "revision",
    label: "En Diagnóstico / Revisión",
    shortLabel: "En Revisión",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-400/40",
    dotColor: "#f59e0b",
    desc: "Estamos inspeccionando a detalle los puntos solicitados.",
  },
  {
    id: "en_proceso",
    label: "En Proceso de Trabajo",
    shortLabel: "En Proceso",
    badgeClass: "bg-indigo-500/15 text-indigo-300 border-indigo-400/40",
    dotColor: "#818cf8",
    desc: "Nuestro equipo está trabajando actualmente en tu vehículo.",
  },
  {
    id: "terminado",
    label: "Listo para Entregar",
    shortLabel: "Listo",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-400/40",
    dotColor: "#10b981",
    desc: "¡Trabajo finalizado! Tu auto ya está listo para retirar.",
  },
  {
    id: "entregado",
    label: "Vehículo Entregado",
    shortLabel: "Entregado",
    badgeClass: "bg-slate-500/20 text-slate-300 border-slate-400/40",
    dotColor: "#94a3b8",
    desc: "Servicio completado y unidad entregada al cliente.",
  },
];

export interface EstadoMediaItem {
  id: string; // ej. "m_17123456_abc"
  type: "image" | "video";
  caption: string; // Qué se hizo / detalle de esa foto o video
  etapa?: string; // Opcional: "Antes" | "Proceso" | "Terminado"
  createdAt: string;
  mimeType: string;
  sizeBytes?: number;
  durationSec?: number;
  /** Miniatura liviana para listados rápidos (solo imágenes o frame de video) */
  thumbDataUrl?: string;
  /** Cantidad de chunks guardados en Supabase (`estado_media_<mediaId>_0..N-1`) */
  chunkCount: number;
}

export interface EstadoAutoRecord {
  id: string; // código público corto ej. "TZ-E84K2P"
  folio: string; // ej. "ORD-264819"
  tallerSlug: string;
  tallerNombre: string;
  tallerTelefono: string;
  tallerWhatsapp: string;
  tallerDireccion: string;
  tallerCiudad: string;
  // Datos principales pedidos por Diego
  patente: string; // Placas / Patente
  clienteNombre: string;
  clienteTelefono: string;
  vehiculoMarcaModelo: string; // Ej: "VW Jetta GLI 2021" (opcional pero muy útil)
  vehiculoColor: string;
  kilometraje: string;
  motivoReparacion: string; // Motivo de ingreso / reparación
  detalleTrabajo: string; // Qué es lo que se hizo / reporte general detallado
  estadoActual: EstadoAutoStage;
  entregaEstimada?: string;
  media: EstadoMediaItem[];
  createdAt: string;
  updatedAt: string;
}

/** Resumen liviano para el listado histórico del taller (sin cargar binarios pesados) */
export interface EstadoAutoSummary {
  id: string;
  folio: string;
  patente: string;
  clienteNombre: string;
  clienteTelefono: string;
  vehiculoMarcaModelo: string;
  vehiculoColor: string;
  motivoReparacion: string;
  detalleTrabajo: string;
  estadoActual: EstadoAutoStage;
  mediaCount: number;
  videoCount: number;
  photoCount: number;
  coverThumb?: string;
  createdAt: string;
  updatedAt: string;
}

interface EstadoIndexPayload {
  items: EstadoAutoSummary[];
  updatedAt: string;
}

const CHUNK_CHAR_SIZE = 1_500_000; // ~1.5 MB por fila JSONB (probado OK en Supabase)
export const MAX_VIDEO_BYTES = 18 * 1024 * 1024; // 18 MB máx por clip de video (~25-45 seg de celular)

export function generateEstadoId(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `TZ-${code}`;
}

export function generateEstadoFolio(): string {
  const yr = new Date().getFullYear().toString().slice(-2);
  const rnd = Math.floor(1000 + Math.random() * 9000);
  return `EST-${yr}${rnd}`;
}

export function getEstadoDocKey(id: string): string {
  return `estado_doc_${id.trim().toUpperCase()}`;
}

export function getEstadoIndexKey(slug: string): string {
  const norm = normalizeSlug(slug || "the-zone-car-autospa-detailing");
  return `estado_index_${norm}`;
}

export function getEstadoMediaChunkKey(mediaId: string, idx: number): string {
  return `estado_media_${mediaId}_${idx}`;
}

export function getEstadoLocalIndexKey(slug: string): string {
  const norm = normalizeSlug(slug || "the-zone-car-autospa-detailing");
  return `thezone_estado_index_${norm}_v1`;
}

export function getEstadoLocalDocKey(id: string): string {
  return `thezone_estado_doc_${id.trim().toUpperCase()}_v1`;
}

export function toEstadoSummary(rec: EstadoAutoRecord): EstadoAutoSummary {
  const videoCount = rec.media.filter((m) => m.type === "video").length;
  const photoCount = rec.media.filter((m) => m.type === "image").length;
  const firstWithThumb = rec.media.find((m) => m.thumbDataUrl);
  return {
    id: rec.id,
    folio: rec.folio,
    patente: rec.patente,
    clienteNombre: rec.clienteNombre,
    clienteTelefono: rec.clienteTelefono,
    vehiculoMarcaModelo: rec.vehiculoMarcaModelo,
    vehiculoColor: rec.vehiculoColor,
    motivoReparacion: rec.motivoReparacion,
    detalleTrabajo: rec.detalleTrabajo,
    estadoActual: rec.estadoActual,
    mediaCount: rec.media.length,
    videoCount,
    photoCount,
    coverThumb: firstWithThumb?.thumbDataUrl,
    createdAt: rec.createdAt,
    updatedAt: rec.updatedAt,
  };
}

/**
 * Comprime una foto a HD (1280px) + genera miniatura liviana (280px) para listados rápidos.
 */
export function processImageForEstado(
  file: File,
  maxWidth = 1280,
  quality = 0.8
): Promise<{ dataUrl: string; thumbDataUrl: string; mimeType: string; sizeBytes: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Formato de imagen no soportado."));
      img.onload = () => {
        // Imagen HD principal
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          const raw = String(reader.result);
          resolve({ dataUrl: raw, thumbDataUrl: raw, mimeType: file.type || "image/jpeg", sizeBytes: raw.length });
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", quality);

        // Miniatura liviana
        const tScale = Math.min(1, 280 / img.width);
        const tCanvas = document.createElement("canvas");
        tCanvas.width = Math.max(1, Math.round(img.width * tScale));
        tCanvas.height = Math.max(1, Math.round(img.height * tScale));
        const tCtx = tCanvas.getContext("2d");
        let thumbDataUrl = dataUrl;
        if (tCtx) {
          tCtx.drawImage(img, 0, 0, tCanvas.width, tCanvas.height);
          thumbDataUrl = tCanvas.toDataURL("image/jpeg", 0.62);
        }

        resolve({
          dataUrl,
          thumbDataUrl,
          mimeType: "image/jpeg",
          sizeBytes: Math.round((dataUrl.length * 3) / 4),
        });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Lee un video como DataURL y extrae automáticamente un fotograma miniatura + duración.
 */
export function processVideoForEstado(file: File): Promise<{
  dataUrl: string;
  thumbDataUrl?: string;
  mimeType: string;
  sizeBytes: number;
  durationSec?: number;
}> {
  return new Promise((resolve, reject) => {
    if (file.size > MAX_VIDEO_BYTES) {
      const mb = (file.size / (1024 * 1024)).toFixed(1);
      reject(
        new Error(
          `El video pesa ${mb} MB. Subí clips cortos de hasta 18 MB (aprox. 20 a 40 seg en WhatsApp/cámara normal) para que cargue rápido en el celular del cliente.`
        )
      );
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("No se pudo leer el archivo de video."));
    reader.onload = () => {
      const dataUrl = String(reader.result);
      // Intentar extraer un frame de portada
      try {
        const video = document.createElement("video");
        video.preload = "metadata";
        video.muted = true;
        video.playsInline = true;
        const blobUrl = URL.createObjectURL(file);
        let settled = false;

        const finish = (thumb?: string, duration?: number) => {
          if (settled) return;
          settled = true;
          URL.revokeObjectURL(blobUrl);
          resolve({
            dataUrl,
            thumbDataUrl: thumb,
            mimeType: file.type || "video/mp4",
            sizeBytes: file.size,
            durationSec: duration && isFinite(duration) ? Math.round(duration) : undefined,
          });
        };

        const timer = setTimeout(() => finish(undefined, undefined), 3500);

        video.onloadedmetadata = () => {
          const targetTime = Math.min(0.6, (video.duration || 1) * 0.25);
          video.currentTime = targetTime > 0 ? targetTime : 0.1;
        };

        video.onseeked = () => {
          clearTimeout(timer);
          try {
            const w = video.videoWidth || 480;
            const h = video.videoHeight || 270;
            const scale = Math.min(1, 320 / w);
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.round(w * scale));
            canvas.height = Math.max(1, Math.round(h * scale));
            const ctx = canvas.getContext("2d");
            if (ctx) {
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              const thumb = canvas.toDataURL("image/jpeg", 0.65);
              finish(thumb, video.duration);
              return;
            }
          } catch {}
          finish(undefined, video.duration);
        };

        video.onerror = () => {
          clearTimeout(timer);
          finish(undefined, undefined);
        };

        video.src = blobUrl;
      } catch {
        resolve({
          dataUrl,
          mimeType: file.type || "video/mp4",
          sizeBytes: file.size,
        });
      }
    };
    reader.readAsDataURL(file);
  });
}

// Cache en memoria durante la sesión para no re-descargar fotos/videos ya abiertos
const memoryMediaCache = new Map<string, string>();

/**
 * Sube un dataUrl (foto o video) partido en bloques seguros de ~1.5 MB a Supabase.
 */
export async function uploadEstadoMediaDataUrl(
  mediaId: string,
  dataUrl: string,
  onProgress?: (doneChunks: number, totalChunks: number) => void
): Promise<{ chunkCount: number; error?: string }> {
  const chunks: string[] = [];
  for (let i = 0; i < dataUrl.length; i += CHUNK_CHAR_SIZE) {
    chunks.push(dataUrl.slice(i, i + CHUNK_CHAR_SIZE));
  }
  if (chunks.length === 0) chunks.push("");

  memoryMediaCache.set(mediaId, dataUrl);

  for (let idx = 0; idx < chunks.length; idx++) {
    const key = getEstadoMediaChunkKey(mediaId, idx);
    const { error } = await supabase.from("businesses").upsert(
      {
        slug: key,
        data: { mediaId, idx, total: chunks.length, chunk: chunks[idx] },
        updated_at: new Date().toISOString(),
      },
      { onConflict: "slug" }
    );
    if (error) {
      return { chunkCount: chunks.length, error: error.message };
    }
    onProgress?.(idx + 1, chunks.length);
  }

  return { chunkCount: chunks.length };
}

/**
 * Reconstruye el dataUrl completo de una foto o video desde sus chunks en Supabase.
 */
export async function fetchEstadoMediaDataUrl(
  mediaId: string,
  chunkCount: number
): Promise<string | null> {
  if (!mediaId || chunkCount <= 0) return null;
  const cached = memoryMediaCache.get(mediaId);
  if (cached) return cached;

  try {
    const keys = Array.from({ length: chunkCount }, (_, idx) =>
      getEstadoMediaChunkKey(mediaId, idx)
    );
    const { data, error } = await supabase
      .from("businesses")
      .select("slug, data")
      .in("slug", keys);

    if (error || !data || data.length === 0) return null;

    const byIdx = new Map<number, string>();
    for (const row of data) {
      const d = row.data as { idx?: number; chunk?: string };
      if (typeof d?.idx === "number" && typeof d?.chunk === "string") {
        byIdx.set(d.idx, d.chunk);
      }
    }

    if (byIdx.size < chunkCount) return null;

    let full = "";
    for (let i = 0; i < chunkCount; i++) {
      full += byIdx.get(i) || "";
    }
    if (full) {
      memoryMediaCache.set(mediaId, full);
    }
    return full || null;
  } catch (e) {
    console.warn("[EstadoService] Error descargando media:", e);
    return null;
  }
}

export async function deleteEstadoMediaChunks(
  mediaId: string,
  chunkCount: number
): Promise<void> {
  memoryMediaCache.delete(mediaId);
  if (!mediaId || chunkCount <= 0) return;
  try {
    const keys = Array.from({ length: chunkCount }, (_, idx) =>
      getEstadoMediaChunkKey(mediaId, idx)
    );
    await supabase.from("businesses").delete().in("slug", keys);
  } catch {}
}

/**
 * Guarda o actualiza una orden de Estado del Auto en Supabase y actualiza el índice del taller.
 */
export async function saveEstadoAutoRecord(
  slug: string,
  record: EstadoAutoRecord
): Promise<{ success: boolean; error?: string }> {
  const normSlug = normalizeSlug(slug || record.tallerSlug || "the-zone-car-autospa-detailing");
  const docKey = getEstadoDocKey(record.id);
  const indexKey = getEstadoIndexKey(normSlug);
  const stamped: EstadoAutoRecord = {
    ...record,
    tallerSlug: normSlug,
    updatedAt: new Date().toISOString(),
  };

  // Guardar copia rápida en localStorage
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(getEstadoLocalDocKey(stamped.id), JSON.stringify(stamped));
    } catch {}
  }

  try {
    // 1. Documento individual para el enlace del cliente (/estado/[id])
    const { error: docErr } = await supabase.from("businesses").upsert(
      {
        slug: docKey,
        data: stamped,
        updated_at: stamped.updatedAt,
      },
      { onConflict: "slug" }
    );
    if (docErr) {
      return { success: false, error: docErr.message };
    }

    // 2. Actualizar listado resumen del taller
    const currentIndex = await fetchEstadoAutoIndex(normSlug);
    const summary = toEstadoSummary(stamped);
    const merged = new Map<string, EstadoAutoSummary>();
    merged.set(summary.id, summary);
    for (const item of currentIndex) {
      if (!merged.has(item.id)) merged.set(item.id, item);
    }
    const finalItems = Array.from(merged.values()).sort((a, b) =>
      (b.updatedAt || b.createdAt).localeCompare(a.updatedAt || a.createdAt)
    );

    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(getEstadoLocalIndexKey(normSlug), JSON.stringify(finalItems));
      } catch {}
    }

    const { error: idxErr } = await supabase.from("businesses").upsert(
      {
        slug: indexKey,
        data: { items: finalItems, updatedAt: stamped.updatedAt } as EstadoIndexPayload,
        updated_at: stamped.updatedAt,
      },
      { onConflict: "slug" }
    );

    if (idxErr) {
      return { success: false, error: idxErr.message };
    }

    return { success: true };
  } catch (e: any) {
    return { success: false, error: e?.message || "Error guardando en la nube" };
  }
}

/**
 * Trae el listado de órdenes de Estado del Auto de un taller.
 */
export async function fetchEstadoAutoIndex(slug: string): Promise<EstadoAutoSummary[]> {
  const normSlug = normalizeSlug(slug || "the-zone-car-autospa-detailing");
  const indexKey = getEstadoIndexKey(normSlug);

  try {
    const { data, error } = await supabase
      .from("businesses")
      .select("data")
      .eq("slug", indexKey)
      .maybeSingle();

    if (!error && data?.data) {
      const payload = data.data as EstadoIndexPayload;
      if (Array.isArray(payload.items)) {
        if (typeof window !== "undefined") {
          try {
            localStorage.setItem(getEstadoLocalIndexKey(normSlug), JSON.stringify(payload.items));
          } catch {}
        }
        return payload.items;
      }
    }
  } catch (e) {
    console.warn("[EstadoService] Error leyendo índice:", e);
  }

  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(getEstadoLocalIndexKey(normSlug));
      if (raw) return JSON.parse(raw) as EstadoAutoSummary[];
    } catch {}
  }

  return [];
}

/**
 * Trae una orden completa por su código corto (ej. "TZ-A8K92M") para el cliente o para editarla.
 */
export async function fetchEstadoAutoById(id: string): Promise<EstadoAutoRecord | null> {
  if (!id) return null;
  const cleanId = id.trim().toUpperCase();
  const docKey = getEstadoDocKey(cleanId);

  try {
    const { data, error } = await supabase
      .from("businesses")
      .select("data")
      .eq("slug", docKey)
      .maybeSingle();

    if (!error && data?.data && (data.data as EstadoAutoRecord).id) {
      const rec = data.data as EstadoAutoRecord;
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(getEstadoLocalDocKey(cleanId), JSON.stringify(rec));
        } catch {}
      }
      return rec;
    }
  } catch (e) {
    console.warn("[EstadoService] Error leyendo documento:", e);
  }

  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(getEstadoLocalDocKey(cleanId));
      if (raw) return JSON.parse(raw) as EstadoAutoRecord;
    } catch {}
  }

  return null;
}

/**
 * Elimina una orden de Estado del Auto y limpia todos sus bloques de fotos/videos en Supabase.
 */
export async function deleteEstadoAutoRecord(slug: string, id: string): Promise<void> {
  const normSlug = normalizeSlug(slug || "the-zone-car-autospa-detailing");
  const cleanId = id.trim().toUpperCase();
  const docKey = getEstadoDocKey(cleanId);
  const indexKey = getEstadoIndexKey(normSlug);

  // Borrar chunks de fotos/videos asociados
  const existing = await fetchEstadoAutoById(cleanId);
  if (existing && Array.isArray(existing.media)) {
    for (const m of existing.media) {
      await deleteEstadoMediaChunks(m.id, m.chunkCount || 1);
    }
  }

  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(getEstadoLocalDocKey(cleanId));
    } catch {}
  }

  const currentIndex = await fetchEstadoAutoIndex(normSlug);
  const filtered = currentIndex.filter((item) => item.id.toUpperCase() !== cleanId);

  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(getEstadoLocalIndexKey(normSlug), JSON.stringify(filtered));
    } catch {}
  }

  try {
    await supabase.from("businesses").delete().eq("slug", docKey);
    await supabase.from("businesses").upsert(
      {
        slug: indexKey,
        data: { items: filtered, updatedAt: new Date().toISOString() },
        updated_at: new Date().toISOString(),
      },
      { onConflict: "slug" }
    );
  } catch {}
}
