import { supabase, normalizeSlug } from "./supabase";

export interface OilChangeRecord {
  id: string; // código corto ej. "TZ-849201"
  folio: string; // ej. "ACE-268492"
  tallerSlug: string; // ej. "the-zone-car-autospa-detailing"
  tallerNombre: string;
  tallerTelefono: string;
  tallerWhatsapp: string;
  tallerDireccion: string;
  tallerCiudad: string;
  // Datos del cliente
  clienteNombre: string;
  clienteTelefono: string;
  // Datos del auto
  vehiculoMarcaModelo: string;
  vehiculoAnio: string;
  vehiculoColor: string;
  patente: string; // Patente / Placas
  // Kilometraje y fechas
  kmActual: number; // Km cuando se entregó / hizo el cambio
  intervaloKm: number; // Default 10000 km
  proximoKm: number; // kmActual + intervaloKm
  fechaCambio: string; // YYYY-MM-DD
  proximaFecha: string; // YYYY-MM-DD (ej. +6 meses o 12 meses)
  // Detalles técnicos del cambio
  tipoAceite: string; // Ej: "5W-30 Sintético"
  marcaAceite: string; // Ej: "Mobil 1 / Castrol / Liqui Moly"
  litrosAceite: string; // Ej: "4.5 L"
  filtroAceite: boolean;
  filtroAire: boolean;
  filtroCabina: boolean;
  filtroCombustible: boolean;
  revisionNiveles: boolean;
  observaciones: string;
  createdAt: string;
}

export interface OilStorePayload {
  registros: OilChangeRecord[];
  updatedAt?: string;
}

export function getOilStoreDbKey(slug: string): string {
  const norm = normalizeSlug(slug || "the-zone-car-autospa-detailing");
  return `aceite_store_${norm}`;
}

export function getOilSingleDbKey(recordId: string): string {
  return `aceite_qr_${recordId.trim().toUpperCase()}`;
}

export function getOilLocalKey(slug: string): string {
  const norm = normalizeSlug(slug || "the-zone-car-autospa-detailing");
  return `black_line_oil_records_${norm}_v1`;
}

/**
 * Codifica un registro de forma compacta en Base64 URL-safe como respaldo infalible
 * para que el QR funcione SIEMPRE incluso si se escanea offline o antes de sincronizar.
 */
export function encodeOilRecordFallback(rec: OilChangeRecord): string {
  try {
    const min = {
      i: rec.id,
      f: rec.folio,
      s: rec.tallerSlug,
      tn: rec.tallerNombre,
      tw: rec.tallerWhatsapp,
      td: rec.tallerDireccion,
      tc: rec.tallerCiudad,
      cn: rec.clienteNombre,
      ct: rec.clienteTelefono,
      v: rec.vehiculoMarcaModelo,
      va: rec.vehiculoAnio,
      vc: rec.vehiculoColor,
      p: rec.patente,
      ka: rec.kmActual,
      ik: rec.intervaloKm,
      pk: rec.proximoKm,
      fc: rec.fechaCambio,
      pf: rec.proximaFecha,
      ta: rec.tipoAceite,
      ma: rec.marcaAceite,
      la: rec.litrosAceite,
      fl: [
        rec.filtroAceite ? 1 : 0,
        rec.filtroAire ? 1 : 0,
        rec.filtroCabina ? 1 : 0,
        rec.filtroCombustible ? 1 : 0,
        rec.revisionNiveles ? 1 : 0,
      ],
      o: rec.observaciones ? rec.observaciones.slice(0, 140) : "",
    };
    const json = JSON.stringify(min);
    if (typeof window !== "undefined") {
      const bytes = new TextEncoder().encode(json);
      let binary = "";
      bytes.forEach((b) => (binary += String.fromCharCode(b)));
      return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    }
    return Buffer.from(json, "utf-8").toString("base64url");
  } catch {
    return "";
  }
}

export function decodeOilRecordFallback(encoded: string): OilChangeRecord | null {
  if (!encoded) return null;
  try {
    let base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
    while (base64.length % 4) base64 += "=";
    let json = "";
    if (typeof window !== "undefined") {
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      json = new TextDecoder().decode(bytes);
    } else {
      json = Buffer.from(base64, "base64").toString("utf-8");
    }
    const m = JSON.parse(json);
    if (!m || !m.i) return null;
    const fl = Array.isArray(m.fl) ? m.fl : [1, 0, 0, 0, 1];
    return {
      id: m.i,
      folio: m.f || m.i,
      tallerSlug: m.s || "the-zone-car-autospa-detailing",
      tallerNombre: m.tn || "The Zone Car Autospa & Detailing",
      tallerTelefono: m.tw || "444 234 6440",
      tallerWhatsapp: m.tw || "524442346440",
      tallerDireccion: m.td || "",
      tallerCiudad: m.tc || "San Luis Potosí, S.L.P.",
      clienteNombre: m.cn || "",
      clienteTelefono: m.ct || "",
      vehiculoMarcaModelo: m.v || "",
      vehiculoAnio: m.va || "",
      vehiculoColor: m.vc || "",
      patente: m.p || "",
      kmActual: Number(m.ka) || 0,
      intervaloKm: Number(m.ik) || 10000,
      proximoKm: Number(m.pk) || 0,
      fechaCambio: m.fc || "",
      proximaFecha: m.pf || "",
      tipoAceite: m.ta || "",
      marcaAceite: m.ma || "",
      litrosAceite: m.la || "",
      filtroAceite: Boolean(fl[0]),
      filtroAire: Boolean(fl[1]),
      filtroCabina: Boolean(fl[2]),
      filtroCombustible: Boolean(fl[3]),
      revisionNiveles: Boolean(fl[4]),
      observaciones: m.o || "",
      createdAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

/**
 * Guarda un registro de cambio de aceite en Supabase:
 * 1) Ficha individual `aceite_qr_<ID>` para lectura pública instantánea al escanear el QR (un QR cortito y ultra limpio).
 * 2) Historial del taller `aceite_store_<slug>` para que el dueño vea todos los autos atendidos y busque por patente.
 */
export async function saveOilChangeRecord(
  slug: string,
  record: OilChangeRecord
): Promise<{ success: boolean; error?: string }> {
  const normSlug = normalizeSlug(slug || record.tallerSlug || "the-zone-car-autospa-detailing");
  const singleKey = getOilSingleDbKey(record.id);
  const storeKey = getOilStoreDbKey(normSlug);

  // 1. Actualizar caché local del taller
  let updatedList: OilChangeRecord[] = [record];
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(getOilLocalKey(normSlug));
      const existing: OilChangeRecord[] = raw ? JSON.parse(raw) : [];
      const filtered = existing.filter((r) => r.id !== record.id);
      updatedList = [record, ...filtered];
      localStorage.setItem(getOilLocalKey(normSlug), JSON.stringify(updatedList));
    } catch (e) {
      console.warn("[OilService] Error guardando en localStorage:", e);
    }
  }

  // 2. Guardar en Supabase
  if (supabase) {
    try {
      // 2a. Registro individual para el QR corto (/carnet/[id])
      const { error: singleErr } = await supabase.from("businesses").upsert(
        {
          slug: singleKey,
          data: record,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "slug" }
      );

      // 2b. Historial completo del taller
      const currentCloud = await fetchOilChangeHistory(normSlug);
      const mergedMap = new Map<string, OilChangeRecord>();
      mergedMap.set(record.id, record);
      for (const item of [...updatedList, ...currentCloud]) {
        if (!mergedMap.has(item.id)) {
          mergedMap.set(item.id, item);
        }
      }
      const finalList = Array.from(mergedMap.values()).sort((a, b) =>
        (b.createdAt || b.fechaCambio).localeCompare(a.createdAt || a.fechaCambio)
      );

      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(getOilLocalKey(normSlug), JSON.stringify(finalList));
        } catch {}
      }

      const { error: storeErr } = await supabase.from("businesses").upsert(
        {
          slug: storeKey,
          data: {
            registros: finalList,
            updatedAt: new Date().toISOString(),
          } as OilStorePayload,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "slug" }
      );

      if (singleErr || storeErr) {
        return {
          success: false,
          error: singleErr?.message || storeErr?.message || "Error guardando en nube",
        };
      }
    } catch (err: any) {
      return { success: false, error: err?.message || "Error de conexión" };
    }
  }

  return { success: true };
}

/**
 * Obtiene el historial de cambios de aceite de un taller
 */
export async function fetchOilChangeHistory(slug: string): Promise<OilChangeRecord[]> {
  const normSlug = normalizeSlug(slug || "the-zone-car-autospa-detailing");
  const storeKey = getOilStoreDbKey(normSlug);

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("businesses")
        .select("data")
        .eq("slug", storeKey)
        .maybeSingle();

      if (!error && data?.data) {
        const payload = data.data as OilStorePayload;
        if (Array.isArray(payload.registros)) {
          if (typeof window !== "undefined") {
            try {
              localStorage.setItem(getOilLocalKey(normSlug), JSON.stringify(payload.registros));
            } catch {}
          }
          return payload.registros;
        }
      }
    } catch (e) {
      console.warn("[OilService] Error leyendo historial:", e);
    }
  }

  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(getOilLocalKey(normSlug));
      if (raw) return JSON.parse(raw) as OilChangeRecord[];
    } catch {}
  }

  return [];
}

/**
 * Elimina un registro del historial del taller y de Supabase
 */
export async function deleteOilChangeRecord(slug: string, recordId: string): Promise<void> {
  const normSlug = normalizeSlug(slug || "the-zone-car-autospa-detailing");
  const storeKey = getOilStoreDbKey(normSlug);
  const singleKey = getOilSingleDbKey(recordId);

  const current = await fetchOilChangeHistory(normSlug);
  const filtered = current.filter((r) => r.id !== recordId);

  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(getOilLocalKey(normSlug), JSON.stringify(filtered));
    } catch {}
  }

  if (supabase) {
    try {
      await supabase.from("businesses").delete().eq("slug", singleKey);
      await supabase.from("businesses").upsert(
        {
          slug: storeKey,
          data: { registros: filtered, updatedAt: new Date().toISOString() },
          updated_at: new Date().toISOString(),
        },
        { onConflict: "slug" }
      );
    } catch {}
  }
}

/**
 * Busca un registro individual por su código QR (ej. "TZ-849201")
 */
export async function fetchOilChangeById(recordId: string): Promise<OilChangeRecord | null> {
  if (!recordId) return null;
  const cleanId = recordId.trim().toUpperCase();
  const singleKey = getOilSingleDbKey(cleanId);

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("businesses")
        .select("data")
        .eq("slug", singleKey)
        .maybeSingle();

      if (!error && data?.data && (data.data as OilChangeRecord).id) {
        return data.data as OilChangeRecord;
      }
    } catch (e) {
      console.warn("[OilService] Error buscando QR individual:", e);
    }
  }

  // Fallback local si se abrió en el mismo dispositivo
  if (typeof window !== "undefined") {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith("black_line_oil_records_")) {
          const list = JSON.parse(localStorage.getItem(k) || "[]") as OilChangeRecord[];
          const found = list.find((r) => r.id.toUpperCase() === cleanId);
          if (found) return found;
        }
      }
    } catch {}
  }

  return null;
}

/**
 * Obtiene todos los cambios de aceite históricos de una misma patente en ese taller
 * para mostrarle al cliente el historial de mantenimientos de su vehículo al escanear el QR.
 */
export async function fetchVehicleOilHistory(
  tallerSlug: string,
  patente: string
): Promise<OilChangeRecord[]> {
  if (!patente || !patente.trim()) return [];
  const normPlate = patente.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  if (!normPlate) return [];

  const all = await fetchOilChangeHistory(tallerSlug);
  return all.filter(
    (r) => (r.patente || "").replace(/[^a-zA-Z0-9]/g, "").toUpperCase() === normPlate
  );
}
