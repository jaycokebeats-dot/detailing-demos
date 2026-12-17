import type { FichaTecnicaItem } from "@/data/di-lorenzo-vehiculos";
import { supabase } from "@/lib/supabase";

const SUPABASE_USADOS_SLUG = "di-lorenzo-usados";

export interface UsadoMediaItem {
  type: "image" | "video";
  url: string;
}

export interface VehiculoUsado {
  id: string;
  nombre: string;
  descripcion: string;
  fotoPrincipal: string;
  media: UsadoMediaItem[];
  fichaTecnica: FichaTecnicaItem[];
}

export interface UsadoCarouselSlide {
  id: string;
  titulo: string;
  subtitulo: string;
  image: string;
  type?: "image" | "video";
}

export const USADOS_STORAGE_KEY = "di_lorenzo_usados_v1";
export const USADOS_SLIDES_STORAGE_KEY = "di_lorenzo_usados_slides_v1";

// Placeholder SVG oscuro genérico para que se vea limpio sin depender de fotos reales aún
export const GENERIC_CAR_PLACEHOLDER =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" fill="none">
      <rect width="800" height="500" fill="#0d0d0d"/>
      <rect x="1" y="1" width="798" height="498" stroke="#262626" stroke-width="2"/>
      <path d="M220 300 L265 230 C275 215 292 205 312 205 H488 C508 205 525 215 535 230 L580 300 H615 C628 300 638 310 638 323 V345 C638 353 631 360 623 360 H585 C580 382 560 398 536 398 C512 398 492 382 487 360 H313 C308 382 288 398 264 398 C240 398 220 382 215 360 H177 C169 360 162 353 162 345 V323 C162 310 172 300 185 300 H220 Z" fill="#1a1a1a" stroke="#404040" stroke-width="4"/>
      <circle cx="264" cy="355" r="28" fill="#0d0d0d" stroke="#525252" stroke-width="5"/>
      <circle cx="536" cy="355" r="28" fill="#0d0d0d" stroke="#525252" stroke-width="5"/>
      <text x="400" y="135" text-anchor="middle" fill="#525252" font-family="sans-serif" font-size="22" font-weight="600" letter-spacing="4">FOTO DEL VEHÍCULO</text>
    </svg>`
  );

export const DEFAULT_USADOS_SLIDES: UsadoCarouselSlide[] = [
  {
    id: "slide-1",
    titulo: "Usados Seleccionados",
    subtitulo: "Unidades peritadas mecánicamente y listas para transferir",
    image: "/di-lorenzo/usados/carrusel1.mp4",
    type: "video",
  },
  {
    id: "slide-2",
    titulo: "Garantía y Confianza",
    subtitulo: "Financiación a medida y toma de tu usado en parte de pago",
    image: "/di-lorenzo/usados/carrusel2.jpeg",
    type: "image",
  },
];

export const DEFAULT_USADOS_VEHICULOS: VehiculoUsado[] = [
  {
    id: "usado-1",
    nombre: "Usado 1",
    descripcion: "Unidad seleccionada en excelente estado general, lista para transferir.",
    fotoPrincipal: GENERIC_CAR_PLACEHOLDER,
    media: [{ type: "image", url: GENERIC_CAR_PLACEHOLDER }],
    fichaTecnica: [
      { label: "Año", value: "2022" },
      { label: "Kilometraje", value: "42.000 km" },
      { label: "Motor", value: "1.6 Nafta" },
      { label: "Transmisión", value: "Automática" },
    ],
  },
  {
    id: "usado-2",
    nombre: "Usado 2",
    descripcion: "Único dueño, todos los services oficiales al día.",
    fotoPrincipal: GENERIC_CAR_PLACEHOLDER,
    media: [{ type: "image", url: GENERIC_CAR_PLACEHOLDER }],
    fichaTecnica: [
      { label: "Año", value: "2021" },
      { label: "Kilometraje", value: "58.000 km" },
      { label: "Motor", value: "2.0 Turbo" },
      { label: "Transmisión", value: "Manual 6 vel." },
    ],
  },
  {
    id: "usado-3",
    nombre: "Usado 3",
    descripcion: "Impecable estado, peritado por nuestro equipo técnico.",
    fotoPrincipal: GENERIC_CAR_PLACEHOLDER,
    media: [{ type: "image", url: GENERIC_CAR_PLACEHOLDER }],
    fichaTecnica: [
      { label: "Año", value: "2023" },
      { label: "Kilometraje", value: "19.500 km" },
      { label: "Motor", value: "1.4 TSI" },
      { label: "Transmisión", value: "Automática" },
    ],
  },
  {
    id: "usado-4",
    nombre: "Usado 4",
    descripcion: "Excelente oportunidad, financiación disponible.",
    fotoPrincipal: GENERIC_CAR_PLACEHOLDER,
    media: [{ type: "image", url: GENERIC_CAR_PLACEHOLDER }],
    fichaTecnica: [
      { label: "Año", value: "2020" },
      { label: "Kilometraje", value: "67.000 km" },
      { label: "Motor", value: "1.8 Nafta" },
      { label: "Transmisión", value: "Manual" },
    ],
  },
];

export function loadUsadosVehiculos(): VehiculoUsado[] {
  if (typeof window === "undefined") return DEFAULT_USADOS_VEHICULOS;
  try {
    const raw = window.localStorage.getItem(USADOS_STORAGE_KEY);
    if (!raw) return DEFAULT_USADOS_VEHICULOS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
    return DEFAULT_USADOS_VEHICULOS;
  } catch {
    return DEFAULT_USADOS_VEHICULOS;
  }
}

export function saveUsadosVehiculos(vehiculos: VehiculoUsado[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(USADOS_STORAGE_KEY, JSON.stringify(vehiculos));
  window.dispatchEvent(new Event("di-lorenzo-usados-updated"));
}

export function loadUsadosSlides(): UsadoCarouselSlide[] {
  if (typeof window === "undefined") return DEFAULT_USADOS_SLIDES;
  try {
    const raw = window.localStorage.getItem(USADOS_SLIDES_STORAGE_KEY);
    if (!raw) return DEFAULT_USADOS_SLIDES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      // Si todavía tiene los placeholders genéricos anteriores, actualizar automáticamente a carrusel1.mp4 y carrusel2.jpeg
      const hasOnlyPlaceholders = parsed.every(
        (s: UsadoCarouselSlide) =>
          !s.image || s.image === GENERIC_CAR_PLACEHOLDER
      );
      if (hasOnlyPlaceholders) {
        window.localStorage.setItem(
          USADOS_SLIDES_STORAGE_KEY,
          JSON.stringify(DEFAULT_USADOS_SLIDES)
        );
        return DEFAULT_USADOS_SLIDES;
      }
      return parsed;
    }
    return DEFAULT_USADOS_SLIDES;
  } catch {
    return DEFAULT_USADOS_SLIDES;
  }
}

export function saveUsadosSlides(slides: UsadoCarouselSlide[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(USADOS_SLIDES_STORAGE_KEY, JSON.stringify(slides));
  window.dispatchEvent(new Event("di-lorenzo-usados-updated"));
}

export async function fetchUsadosFromSupabase(): Promise<{
  vehiculos: VehiculoUsado[];
  slides: UsadoCarouselSlide[];
} | null> {
  try {
    const { data, error } = await supabase
      .from("businesses")
      .select("data")
      .eq("slug", SUPABASE_USADOS_SLUG)
      .maybeSingle();

    if (error || !data?.data) return null;
    const payload = data.data as {
      vehiculos?: VehiculoUsado[];
      slides?: UsadoCarouselSlide[];
    };
    const vehiculos = Array.isArray(payload.vehiculos)
      ? payload.vehiculos
      : DEFAULT_USADOS_VEHICULOS;
    let slides =
      Array.isArray(payload.slides) && payload.slides.length > 0
        ? payload.slides
        : DEFAULT_USADOS_SLIDES;

    if (
      slides.every(
        (s: UsadoCarouselSlide) => !s.image || s.image === GENERIC_CAR_PLACEHOLDER
      )
    ) {
      slides = DEFAULT_USADOS_SLIDES;
    }

    if (typeof window !== "undefined") {
      window.localStorage.setItem(USADOS_STORAGE_KEY, JSON.stringify(vehiculos));
      window.localStorage.setItem(USADOS_SLIDES_STORAGE_KEY, JSON.stringify(slides));
    }
    return { vehiculos, slides };
  } catch {
    return null;
  }
}

export async function saveUsadosToSupabase(
  vehiculos: VehiculoUsado[],
  slides: UsadoCarouselSlide[]
): Promise<boolean> {
  try {
    const { error } = await supabase
      .from("businesses")
      .upsert(
        {
          slug: SUPABASE_USADOS_SLUG,
          data: { vehiculos, slides },
          updated_at: new Date().toISOString(),
        },
        { onConflict: "slug" }
      );
    return !error;
  } catch {
    return false;
  }
}
