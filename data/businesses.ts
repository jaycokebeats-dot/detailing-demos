import fs from "node:fs";
import path from "node:path";
import placeholder from "./businesses.json";
import type { Business } from "./business-helpers";

export * from "./business-helpers";

// data/businesses.local.json (gitignored) tiene el dataset local opcional.
const localPath = path.join(process.cwd(), "data", "businesses.local.json");
let raw: Business[] = placeholder as Business[];
if (fs.existsSync(localPath)) {
  try {
    const localData = JSON.parse(fs.readFileSync(localPath, "utf-8"));
    if (Array.isArray(localData) && localData.length >= placeholder.length) {
      raw = localData as Business[];
    }
  } catch (e) {
    raw = placeholder as Business[];
  }
}

import { DEFAULT_DEMO_BUSINESS } from "./demo-business";
import { BORGES_BUSINESS } from "./borges-data";
import { JDS_DETAILING_BUSINESS } from "./jds-data";
import { SHALOM_BUSINESS } from "./shalom-data";
import { MC_DETAIL_BUSINESS } from "./mc-detail-data";
import { DI_LORENZO_BUSINESS } from "./di-lorenzo-data";

const JDS_ALIAS: Business = {
  ...JDS_DETAILING_BUSINESS,
  slug: "jds-detailing-car-estudio",
};

const TALLER_DEMO_BUSINESS: Business = {
  ...DEFAULT_DEMO_BUSINESS,
  slug: "taller-demo",
  nombre: "Taller Piloto Detail Studio",
};

const DEMO_COLOMBIA_BUSINESS: Business = {
  slug: "demo-colombia",
  nombre: "Poblado Auto Studio & PPF",
  telefono: "+57 300 412 8890",
  whatsapp: "573004128890",
  instagram: null,
  direccion: "Cra. 43A #11Sur-45, El Poblado, Medellín, Antioquia",
  ciudad: "El Poblado, Medellín",
  pais: "CO",
  provincia: "Antioquia",
  template: "colombia",
  nicho: "wrapping",
  rating: 4.9,
  reviews_count: 64,
  horario: "Lun a Sáb 8:00 a. m. – 6:00 p. m.",
  fotos: [],
  maps_url: "https://www.google.com/maps/search/?api=1&query=El+Poblado+Medellin",
};

const rawList: Business[] = [
  DEFAULT_DEMO_BUSINESS,
  TALLER_DEMO_BUSINESS,
  DEMO_COLOMBIA_BUSINESS,
  BORGES_BUSINESS,
  JDS_DETAILING_BUSINESS,
  JDS_ALIAS,
  SHALOM_BUSINESS,
  MC_DETAIL_BUSINESS,
  DI_LORENZO_BUSINESS,
  ...raw,
];
const businessesMap = new Map<string, Business>();

for (const b of rawList) {
  if (b && b.slug && !businessesMap.has(b.slug)) {
    businessesMap.set(b.slug, b);
  }
}

const businesses: Business[] = Array.from(businessesMap.values());

export function getAllBusinesses(): Business[] {
  return businesses;
}

export function getBusiness(slug: string): Business | undefined {
  if (slug === "demo") return DEFAULT_DEMO_BUSINESS;
  if (slug === "taller-demo") return TALLER_DEMO_BUSINESS;
  if (slug === "demo-colombia") return DEMO_COLOMBIA_BUSINESS;
  if (slug === "borges-ppf-y-detailing") return BORGES_BUSINESS;
  if (slug === "jds-detailing" || slug === "jds-detailing-car-estudio" || slug === "jds") return JDS_DETAILING_BUSINESS;
  if (slug === "shalom" || slug === "shalom-estetica-automotriz" || slug === "shalom-detailing") return SHALOM_BUSINESS;
  if (slug === "thezone" || slug === "the-zone") return businessesMap.get("the-zone-car-autospa-detailing");
  if (slug === "sanders" || slug === "sanders-car-detail") return businessesMap.get("sanders-car-detail") ?? businessesMap.get("sanders");
  if (slug === "mazzu" || slug === "mazzu-detail") return businessesMap.get("mazzu-detail");
  if (slug === "strongcar" || slug === "strong-car") return businessesMap.get("strong-car");
  if (slug === "dtf" || slug === "dtf-detail") return businessesMap.get("dtf-detail");
  if (slug === "nobile" || slug === "nobile-detail") return businessesMap.get("nobile-detail");
  if (slug === "ch" || slug === "ch-detailing") return businessesMap.get("ch-detailing");
  if (slug === "work-style" || slug === "workstyle") return businessesMap.get("work-style");
  if (slug === "bd" || slug === "bd-car-wash") return businessesMap.get("bd-car-wash");
  if (slug === "mc-detail" || slug === "mc-detail-detailing") return MC_DETAIL_BUSINESS;
  if (slug === "di-lorenzo" || slug === "di-lorenzo-detailing") return DI_LORENZO_BUSINESS;
  if (slug === "am-centro" || slug === "am-centro-de-estetica-vehicular") return businessesMap.get("am-centro-de-estetica-vehicular");
  return businessesMap.get(slug);
}
