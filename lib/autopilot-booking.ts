import { supabase } from "./supabase";
import type { SuiteCountryCode } from "@/components/sistema/sistema-config";
import { SUITE_COUNTRIES } from "@/components/sistema/sistema-config";

export type VehicleSizeId = "chico" | "mediano" | "grande" | "xl";

export interface AutopilotVehicleSize {
  id: VehicleSizeId;
  label: string;
  ejemplos: string;
  recargoPct: number; // 0, 15, 30, 45
}

export interface AutopilotPackage {
  id: string;
  nombre: string;
  descripcion: string;
  precioBase: number; // Precio para tamaño "chico"
  duracionMin: number; // ej. 120, 240, 480
  destacado?: boolean;
  badge?: string;
  activo: boolean;
}

export interface AutopilotAddon {
  id: string;
  nombre: string;
  descripcion: string;
  precio: number;
  duracionExtraMin: number;
  activo: boolean;
}

export type AutopilotBookingMode = "instant_deposit" | "manual_approval";
export type AutopilotDepositType = "percent" | "fixed";

export interface AutopilotBookingConfig {
  version: number;
  country: SuiteCountryCode;
  nombreTaller: string;
  ciudadTaller: string;
  direccionTaller: string;
  whatsappTaller: string;
  bookingMode: AutopilotBookingMode;
  depositType: AutopilotDepositType;
  depositValue: number; // ej. 20 (%) o 500 ($ fijo)
  capacidadSimultanea: number; // Autos por franja horaria (ej. 1 o 2)
  diasLaborales: number[]; // 1=Lun .. 6=Sab (0=Dom)
  horariosDisponibles: string[]; // ["09:00", "11:30", "14:00", "16:30"]
  permitirTarjetaOnline: boolean;
  permitirTransferencia: boolean;
  datosTransferencia: string; // CLABE en MX, Alias/CBU en AR, Llave/Nequi en CO
  checkoutExternoUrl?: string; // Link opcional de Stripe / MercadoPago real si el dueño lo pega
  tamanios: AutopilotVehicleSize[];
  paquetes: AutopilotPackage[];
  extras: AutopilotAddon[];
}

export function sanitizeAutopilotSlug(raw: string): string {
  return (raw || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 44);
}

/**
 * Convierte cualquier identificador público (ej. "francisco", "autopilot-cuenta-francisco", "autopilot-visitante-abc123")
 * en el cloudSlug exacto donde viven los trabajos (`taller_<cloudSlug>`) y las suscripciones push (`push_<cloudSlug>`).
 */
export function normalizeAutopilotCloudSlug(raw: string): string {
  const clean = sanitizeAutopilotSlug(raw);
  if (!clean || clean === "demo" || clean === "autopilot-demo") {
    return "autopilot-demo";
  }
  if (
    clean.startsWith("autopilot-cuenta-") ||
    clean.startsWith("autopilot-visitante-")
  ) {
    return clean;
  }
  if (clean.startsWith("cuenta-")) {
    return `autopilot-${clean}`;
  }
  if (clean.startsWith("visitante-")) {
    return `autopilot-${clean}`;
  }
  return `autopilot-cuenta-${clean.slice(0, 32)}`;
}

/**
 * Devuelve el identificador corto y prolijo para compartir en el link público `/reservar?taller=...`
 */
export function getPublicShareIdFromCloudSlug(cloudSlug: string): string {
  if (cloudSlug.startsWith("autopilot-cuenta-")) {
    return cloudSlug.replace(/^autopilot-cuenta-/, "");
  }
  return cloudSlug;
}

export function getAutopilotConfigDbKey(cloudSlug: string): string {
  const normalized = normalizeAutopilotCloudSlug(cloudSlug);
  return `autopilot_cfg_${normalized}`;
}

export function getAutopilotConfigLocalKey(cloudSlug: string): string {
  const normalized = normalizeAutopilotCloudSlug(cloudSlug);
  return `autopilot_local_cfg_${normalized}`;
}

export function calculatePackagePriceForSize(
  precioBase: number,
  recargoPct: number,
  country: SuiteCountryCode
): number {
  const raw = precioBase * (1 + (recargoPct || 0) / 100);
  if (country === "MX") return Math.round(raw / 50) * 50;
  if (country === "AR") return Math.round(raw / 1000) * 1000;
  if (country === "CO") return Math.round(raw / 10000) * 10000;
  return Math.round(raw);
}

export function calculateDepositAmount(
  total: number,
  depositType: AutopilotDepositType,
  depositValue: number,
  country: SuiteCountryCode
): number {
  if (total <= 0) return 0;
  if (depositType === "fixed") {
    return Math.min(total, Math.max(0, Math.round(depositValue)));
  }
  const pct = Math.min(100, Math.max(5, depositValue || 20));
  const raw = (total * pct) / 100;
  if (country === "MX") return Math.max(100, Math.round(raw / 50) * 50);
  if (country === "AR") return Math.max(5000, Math.round(raw / 1000) * 1000);
  if (country === "CO") return Math.max(20000, Math.round(raw / 5000) * 5000);
  return Math.round(raw);
}

export function formatDurationLabel(mins: number): string {
  if (!mins || mins <= 0) return "1 h";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} ${h === 1 ? "hora" : "horas"}`;
  return `${h}h ${m}m`;
}

export function getDefaultAutopilotConfig(
  country: SuiteCountryCode = "MX",
  customName?: string | null
): AutopilotBookingConfig {
  const c = SUITE_COUNTRIES[country];
  const nombreTaller = (customName || "").trim() || "Apex Detail Studio";

  if (country === "MX") {
    return {
      version: 1,
      country: "MX",
      nombreTaller,
      ciudadTaller: "Monterrey, N.L.",
      direccionTaller: "Av. Vasconcelos 420, San Pedro Garza García",
      whatsappTaller: "528124908810",
      bookingMode: "instant_deposit",
      depositType: "percent",
      depositValue: 20,
      capacidadSimultanea: 1,
      diasLaborales: [1, 2, 3, 4, 5, 6],
      horariosDisponibles: ["09:00", "11:30", "14:30", "17:00"],
      permitirTarjetaOnline: true,
      permitirTransferencia: true,
      datosTransferencia: "BBVA México · CLABE: 012580001948201943 · Titular: Apex Detail Studio",
      tamanios: [
        {
          id: "chico",
          label: "Compacto / Coupé",
          ejemplos: "Mazda 2, Ibiza, Swift, Mini, March",
          recargoPct: 0,
        },
        {
          id: "mediano",
          label: "Sedán / Mediano",
          ejemplos: "Mazda 3, Jetta, Civic, Sentra, Serie 3",
          recargoPct: 15,
        },
        {
          id: "grande",
          label: "SUV 2 Filas / Pick-up",
          ejemplos: "RAV4, Tiguan, CX-5, Tacoma, Hilux",
          recargoPct: 30,
        },
        {
          id: "xl",
          label: "SUV 3 Filas / XL (Third-Row)",
          ejemplos: "Suburban, Tahoe, Lobo, Cheyenne, Explorer",
          recargoPct: 45,
        },
      ],
      paquetes: [
        {
          id: "pkg-interior-pro",
          nombre: "Detallado Interior Profundo & Piel",
          descripcion:
            "Inyección-extracción en asientos y alfombra, vapor en ductos de A/C y acondicionamiento UV de piel y plásticos.",
          precioBase: 2200,
          duracionMin: 240,
          badge: "Más reservado",
          destacado: true,
          activo: true,
        },
        {
          id: "pkg-brillo-1paso",
          nombre: "Corrección 1 Paso + Sellador Sintético",
          descripcion:
            "Descontaminado con clay bar, pulido de realce para eliminar microrrayas (swirls) y sellado hidrofóbico 8 meses.",
          precioBase: 3200,
          duracionMin: 300,
          activo: true,
        },
        {
          id: "pkg-ceramico-3y",
          nombre: "Recubrimiento Cerámico 9H (3 Años)",
          descripcion:
            "Corrección de barniz + recubrimiento nanotecnológico 9H de brillo espejo, repelencia extrema y protección UV.",
          precioBase: 5600,
          duracionMin: 480,
          badge: "Premium 9H",
          activo: true,
        },
        {
          id: "pkg-lavado-vip",
          nombre: "Lavado Detallado de Mantenimiento",
          descripcion:
            "Espuma activa pH neutro, rines y tolvas a detalle, aspirado profundo y cera cerámica líquida de alto brillo.",
          precioBase: 850,
          duracionMin: 90,
          activo: true,
        },
      ],
      extras: [
        {
          id: "add-motor",
          nombre: "Detallado de Motor a Vapor",
          descripcion: "Limpieza dieléctrica segura y humectación satinada de mangueras y plásticos.",
          precio: 650,
          duracionExtraMin: 45,
          activo: true,
        },
        {
          id: "add-lluvia",
          nombre: "Repelente Cerámico en Parabrisas",
          descripcion: "Tratamiento hidrofóbico anti-lluvia para máxima visibilidad en carretera.",
          precio: 550,
          duracionExtraMin: 30,
          activo: true,
        },
        {
          id: "add-faros",
          nombre: "Restauración y Pulido de Faros",
          descripcion: "Eliminación de amarillamiento con sellador UV transparente.",
          precio: 700,
          duracionExtraMin: 40,
          activo: true,
        },
        {
          id: "add-ozono",
          nombre: "Eliminación de Olores con Ozono",
          descripcion: "Sanitización molecular contra olor a humedad, mascota o tabaco.",
          precio: 450,
          duracionExtraMin: 30,
          activo: true,
        },
      ],
    };
  }

  if (country === "CO") {
    return {
      version: 1,
      country: "CO",
      nombreTaller,
      ciudadTaller: c.ciudadDemo,
      direccionTaller: c.direccionDemo,
      whatsappTaller: "573105849200",
      bookingMode: "instant_deposit",
      depositType: "percent",
      depositValue: 20,
      capacidadSimultanea: 1,
      diasLaborales: [1, 2, 3, 4, 5, 6],
      horariosDisponibles: ["08:30", "11:00", "14:00", "16:30"],
      permitirTarjetaOnline: true,
      permitirTransferencia: true,
      datosTransferencia: "Bancolombia Ahorros 412-884920-11 · Nequi: 310 584 9200 · Apex Detail Studio",
      tamanios: [
        {
          id: "chico",
          label: "Automóvil / Hatch",
          ejemplos: "Mazda 2, Onix, Swift, Picanto, Polo",
          recargoPct: 0,
        },
        {
          id: "mediano",
          label: "Sedán / Crossover",
          ejemplos: "Mazda 3, Corolla, CX-30, Jetta, Serie 3",
          recargoPct: 15,
        },
        {
          id: "grande",
          label: "Camioneta / SUV 5 Puestos",
          ejemplos: "CX-5, Tucson, RAV4, Hilux, Ranger",
          recargoPct: 30,
        },
        {
          id: "xl",
          label: "Camioneta XL / 7 Puestos",
          ejemplos: "TXL, Prado, Fortuner, Tahoe, 4Runner",
          recargoPct: 45,
        },
      ],
      paquetes: [
        {
          id: "pkg-interior-pro",
          nombre: "Detallado Interior & Cojinería",
          descripcion:
            "Limpieza profunda por inyección-extracción, vapor seco y humectación UV de cuero y cartera.",
          precioBase: 350000,
          duracionMin: 240,
          badge: "Más reservado",
          destacado: true,
          activo: true,
        },
        {
          id: "pkg-brillo-1paso",
          nombre: "Porcelanizado 1 Paso + Sellador",
          descripcion:
            "Descontaminado de pintura, pulido de realce de brillo y sellador sintético hidrofóbico 8 meses.",
          precioBase: 550000,
          duracionMin: 300,
          activo: true,
        },
        {
          id: "pkg-ceramico-3y",
          nombre: "Tratamiento Cerámico 9H (3 Años)",
          descripcion:
            "Corrección de barniz + recubrimiento cerámico nanotecnológico 9H con brillo espejo.",
          precioBase: 1100000,
          duracionMin: 480,
          badge: "Premium 9H",
          activo: true,
        },
        {
          id: "pkg-lavado-vip",
          nombre: "Spa Detallado de Mantenimiento",
          descripcion:
            "Espuma pH neutro, rines y guardapolvos a detalle, aspirado completo y sellador rápido.",
          precioBase: 140000,
          duracionMin: 90,
          activo: true,
        },
      ],
      extras: [
        {
          id: "add-motor",
          nombre: "Detallado Técnico de Motor",
          descripcion: "Limpieza segura con vapor controlado e hidratación satinada.",
          precio: 120000,
          duracionExtraMin: 45,
          activo: true,
        },
        {
          id: "add-lluvia",
          nombre: "Sellado Antilluvia en Parabrisas",
          descripcion: "Repelencia hidrofóbica para conducción segura bajo lluvia.",
          precio: 95000,
          duracionExtraMin: 30,
          activo: true,
        },
        {
          id: "add-faros",
          nombre: "Restauración de Farolas UV",
          descripcion: "Pulido óptico y sellado contra sol.",
          precio: 130000,
          duracionExtraMin: 40,
          activo: true,
        },
      ],
    };
  }

  // Argentina (AR)
  return {
    version: 1,
    country: "AR",
    nombreTaller,
    ciudadTaller: c.ciudadDemo,
    direccionTaller: c.direccionDemo,
    whatsappTaller: "5491155849200",
    bookingMode: "instant_deposit",
    depositType: "percent",
    depositValue: 20,
    capacidadSimultanea: 1,
    diasLaborales: [1, 2, 3, 4, 5, 6],
    horariosDisponibles: ["09:00", "11:30", "14:30", "17:00"],
    permitirTarjetaOnline: true,
    permitirTransferencia: true,
    datosTransferencia: "Alias: APEX.DETAIL.MP · Banco Galicia · Titular: Apex Detail Studio",
    tamanios: [
      {
        id: "chico",
        label: "Chico / Hatch",
        ejemplos: "208, Gol, Onix, Yaris, Polo",
        recargoPct: 0,
      },
      {
        id: "mediano",
        label: "Mediano / Sedán",
        ejemplos: "Corolla, Vento, Cruze, Cronos, Serie 3",
        recargoPct: 15,
      },
      {
        id: "grande",
        label: "SUV / Crossover",
        ejemplos: "Taos, Compass, Corolla Cross, Tiguan",
        recargoPct: 30,
      },
      {
        id: "xl",
        label: "Pick-up / SUV 3 Filas",
        ejemplos: "Hilux, Amarok, Ranger, SW4, RAM",
        recargoPct: 45,
      },
    ],
    paquetes: [
      {
        id: "pkg-interior-pro",
        nombre: "Limpieza Profunda de Interior & Tapizados",
        descripcion:
          "Inyección-extracción en butacas y alfombras, vapor en conductos y nutrición UV de cueros y plásticos.",
        precioBase: 90000,
        duracionMin: 240,
        badge: "Más reservado",
        destacado: true,
        activo: true,
      },
      {
        id: "pkg-brillo-1paso",
        nombre: "Abrillantado 1 Paso + Sellador Acrílico",
        descripcion:
          "Descontaminado completo, pulido fino para eliminar microrrayas y sellado sintético por 6 a 8 meses.",
        precioBase: 130000,
        duracionMin: 300,
        activo: true,
      },
      {
        id: "pkg-ceramico-3y",
        nombre: "Tratamiento Cerámico 9H (3 Años)",
        descripcion:
          "Corrección de barniz + sellado cerámico nanotecnológico 9H de alto brillo espejo y máxima repelencia.",
        precioBase: 215000,
        duracionMin: 480,
        badge: "Premium 9H",
        activo: true,
      },
      {
        id: "pkg-lavado-vip",
        nombre: "Lavado Detallado VIP de Mantenimiento",
        descripcion:
          "Espuma activa pH neutro, llantas y pasarruedas al detalle, aspirado completo y quick detailer cerámico.",
        precioBase: 36000,
        duracionMin: 90,
        activo: true,
      },
    ],
    extras: [
      {
        id: "add-motor",
        nombre: "Detallado Técnico de Motor",
        descripcion: "Limpieza segura a vapor controlado y acondicionado satinado sin siliconas grasas.",
        precio: 38000,
        duracionExtraMin: 45,
        activo: true,
      },
      {
        id: "add-lluvia",
        nombre: "Sellador Hidrofóbico en Parabrisas",
        descripcion: "Repelente de lluvia de larga duración para ruta.",
        precio: 28000,
        duracionExtraMin: 30,
        activo: true,
      },
      {
        id: "add-opticas",
        nombre: "Restauración y Pulido de Ópticas",
        descripcion: "Recuperación de transparencia con protección UV.",
        precio: 35000,
        duracionExtraMin: 40,
        activo: true,
      },
    ],
  };
}

export async function fetchAutopilotConfig(
  cloudSlug: string,
  fallbackCountry: SuiteCountryCode = "MX",
  customName?: string | null
): Promise<AutopilotBookingConfig> {
  const dbKey = getAutopilotConfigDbKey(cloudSlug);
  const localKey = getAutopilotConfigLocalKey(cloudSlug);

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("businesses")
        .select("data")
        .eq("slug", dbKey)
        .maybeSingle();

      if (!error && data?.data) {
        const cfg = data.data as AutopilotBookingConfig;
        if (cfg && Array.isArray(cfg.paquetes) && Array.isArray(cfg.tamanios)) {
          if (typeof window !== "undefined") {
            try {
              localStorage.setItem(localKey, JSON.stringify(cfg));
            } catch {}
          }
          return cfg;
        }
      }
    } catch (err) {
      console.warn("[AutopilotSync] Error leyendo config en Supabase:", err);
    }
  }

  if (typeof window !== "undefined") {
    try {
      const cached = localStorage.getItem(localKey);
      if (cached) {
        const parsed = JSON.parse(cached) as AutopilotBookingConfig;
        if (parsed && Array.isArray(parsed.paquetes)) return parsed;
      }
    } catch {}
  }

  return getDefaultAutopilotConfig(fallbackCountry, customName);
}

export async function saveAutopilotConfig(
  cloudSlug: string,
  config: AutopilotBookingConfig
): Promise<{ success: boolean; error?: string }> {
  const dbKey = getAutopilotConfigDbKey(cloudSlug);
  const localKey = getAutopilotConfigLocalKey(cloudSlug);

  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(localKey, JSON.stringify(config));
    } catch {}
  }

  if (supabase) {
    try {
      const { error } = await supabase.from("businesses").upsert(
        {
          slug: dbKey,
          data: config,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "slug" }
      );
      if (error) {
        return { success: false, error: error.message };
      }
    } catch (err: any) {
      return { success: false, error: err?.message || "Error guardando configuración" };
    }
  }

  return { success: true };
}
