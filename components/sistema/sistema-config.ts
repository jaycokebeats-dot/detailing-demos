import type { Business, ServiceItem } from "@/data/business-helpers";
import type { TallerStoreData } from "@/lib/taller-sync";

export type SuiteCountryCode = "AR" | "MX" | "CO";

export interface SuiteCountryConfig {
  code: SuiteCountryCode;
  nombrePais: string;
  bandera: string;
  locale: string;
  monedaCodigo: string;
  monedaSimbolo: string;
  codigoTelefonico: string;
  placeholderTelefono: string;
  ciudadDemo: string;
  direccionDemo: string;
  telefonoDemo: string;
  terminoCotizacion: string; // "Presupuesto" / "Cotización"
  terminoCotizacionPlural: string; // "Presupuestos" / "Cotizaciones"
  terminoVehiculo: string; // "Auto" / "Vehículo"
  terminoTurno: string; // "Turno" / "Cita"
  terminoTurnoPlural: string; // "Turnos" / "Citas"
  terminoSenia: string; // "Seña" / "Anticipo" / "Abono"
  terminoSeniaPlural: string; // "Señas" / "Anticipos" / "Abonos"
  esSeniaFemenino: boolean; // true para "Seña" ("recibidas"), false para "Anticipo"/"Abono" ("recibidos")
  terminoPatente: string; // "Patente" / "Placas" / "Placa"
  placeholderPatente: string;
  terminoCombustible: string;
  terminoRuedaAuxilio: string;
  terminoBaul: string;
  terminoCapo: string;
  tamanios: {
    id: string;
    label: string;
    ejemplos: string;
  }[];
  tiemposSugeridos: string[];
  formasPagoSugeridas: string[];
  serviciosDemo: ServiceItem[];
}

export const SUITE_COUNTRIES: Record<SuiteCountryCode, SuiteCountryConfig> = {
  AR: {
    code: "AR",
    nombrePais: "Argentina",
    bandera: "🇦🇷",
    locale: "es-AR",
    monedaCodigo: "ARS",
    monedaSimbolo: "$",
    codigoTelefonico: "549",
    placeholderTelefono: "Ej: 11 5482 9104",
    ciudadDemo: "Palermo, Buenos Aires",
    direccionDemo: "Av. del Libertador 4850, Palermo",
    telefonoDemo: "+54 9 11 5584-9200",
    terminoCotizacion: "Presupuesto",
    terminoCotizacionPlural: "Presupuestos",
    terminoVehiculo: "Auto",
    terminoTurno: "Turno",
    terminoTurnoPlural: "Turnos",
    terminoSenia: "Seña",
    terminoSeniaPlural: "Señas",
    esSeniaFemenino: true,
    terminoPatente: "Patente",
    placeholderPatente: "AF 482 CD",
    terminoCombustible: "Nafta",
    terminoRuedaAuxilio: "Rueda de auxilio",
    terminoBaul: "Baúl",
    terminoCapo: "Capó",
    tamanios: [
      { id: "chico", label: "Chico / Hatch", ejemplos: "208, Gol, Onix, Yaris, Polo" },
      { id: "mediano", label: "Mediano / Sedán", ejemplos: "Corolla, Vento, Cruze, Cronos, Serie 3" },
      { id: "grande", label: "Pick-up / SUV", ejemplos: "Hilux, Amarok, Ranger, SW4, Taos" },
    ],
    tiemposSugeridos: [
      "En el día (8 a 10 hs)",
      "24 a 48 hs hábiles",
      "48 a 72 hs (Curado cerámico)",
    ],
    formasPagoSugeridas: [
      "Efectivo o Transferencia",
      "10% OFF abonando en efectivo",
      "Tarjeta de crédito / Cuotas",
    ],
    serviciosDemo: [
      {
        nombre: "Tratamiento Cerámico 9H (3 Años)",
        descripcion:
          "Corrección de barniz + sellado cerámico nanotecnológico 9H de alto brillo espejo y máxima repelencia al agua.",
        precio: "220000",
        proteccion: "Protección 36 meses",
      },
      {
        nombre: "PPF Frontal Full (Paint Protection Film)",
        descripcion:
          "Lámina de poliuretano transparente autorregenerable en capó, paragolpes, ópticas, guardabarros y espejos.",
        precio: "850000",
        proteccion: "Film TPU Autorregenerable",
      },
      {
        nombre: "Limpieza Profunda de Interior & Tapizados",
        descripcion:
          "Desinfección integral del habitáculo a vapor e inyección-extracción con nutrición de cueros y plásticos.",
        precio: "95000",
        proteccion: "Sanitizado & Nutrición UV",
      },
      {
        nombre: "Abrillantado + Sellador Acrílico",
        descripcion:
          "Realce de brillo en 1 paso de pulido fino para eliminar microrrayas superficiales y sellado sintético.",
        precio: "135000",
        proteccion: "Duración 6 a 8 meses",
      },
      {
        nombre: "Detallado Técnico de Motor",
        descripcion:
          "Limpieza segura con vapor controlado y acondicionamiento satinado sin siliconas grasosas.",
        precio: "55000",
        proteccion: "Acondicionado Dieléctrico",
      },
    ],
  },
  MX: {
    code: "MX",
    nombrePais: "México",
    bandera: "🇲🇽",
    locale: "es-MX",
    monedaCodigo: "MXN",
    monedaSimbolo: "$",
    codigoTelefonico: "52",
    placeholderTelefono: "Ej: 55 4821 9034",
    ciudadDemo: "Monterrey, N.L.",
    direccionDemo: "Av. Vasconcelos 420, San Pedro Garza García",
    telefonoDemo: "+52 81 2490 8810",
    terminoCotizacion: "Cotización",
    terminoCotizacionPlural: "Cotizaciones",
    terminoVehiculo: "Vehículo",
    terminoTurno: "Cita",
    terminoTurnoPlural: "Citas",
    terminoSenia: "Anticipo",
    terminoSeniaPlural: "Anticipos",
    esSeniaFemenino: false,
    terminoPatente: "Placas",
    placeholderPatente: "SRX-48-21",
    terminoCombustible: "Gasolina",
    terminoRuedaAuxilio: "Llanta de refacción",
    terminoBaul: "Cajuela",
    terminoCapo: "Cofre",
    tamanios: [
      { id: "chico", label: "Compacto / Hatch", ejemplos: "Mazda 2, Ibiza, Swift, March" },
      { id: "mediano", label: "Sedán / Mediano", ejemplos: "Mazda 3, Jetta, Civic, Sentra, Serie 3" },
      { id: "grande", label: "SUV / Pick-up", ejemplos: "Tacoma, Lobo, RAV4, Cheyenne, Tiguan" },
    ],
    tiemposSugeridos: [
      "Mismo día (8 a 10 hrs)",
      "24 a 48 hrs hábiles",
      "48 a 72 hrs (Curado cerámico)",
    ],
    formasPagoSugeridas: [
      "Efectivo o Transferencia SPEI",
      "Tarjeta de crédito / Meses disponibles",
      "10% de descuento pago de contado",
    ],
    serviciosDemo: [
      {
        nombre: "Recubrimiento Cerámico 9H (3 Años)",
        descripcion:
          "Corrección de pintura + sellado cerámico 9H con brillo espejo e hidrofobia extrema contra sol y lluvia ácida.",
        precio: "5800",
        proteccion: "Garantía 36 meses",
      },
      {
        nombre: "PPF Frente Completo (Paint Protection Film)",
        descripcion:
          "Película transparente autorregenerable contra impactos de piedra en cofre, fascia, salpicaderas, faros y espejos.",
        precio: "18500",
        proteccion: "TPU Self-Healing 7 años",
      },
      {
        nombre: "Detallado Interior Profundo & Piel",
        descripcion:
          "Lavado por inyección-extracción, vapor en ductos y reacondicionamiento de asientos de piel y plásticos.",
        precio: "2400",
        proteccion: "Sanitizado Completo",
      },
      {
        nombre: "Corrección de Pintura 1 Paso + Sellador",
        descripcion:
          "Eliminación de remolinos ligeros (swirls), recuperación de brillo profundo y sellador sintético.",
        precio: "3200",
        proteccion: "Protección 8 meses",
      },
      {
        nombre: "Detallado de Motor a Vapor",
        descripcion:
          "Desengrase dieléctrico seguro y humectación de plásticos y mangueras con acabado original.",
        precio: "1100",
        proteccion: "Acabado Satinado",
      },
    ],
  },
  CO: {
    code: "CO",
    nombrePais: "Colombia",
    bandera: "🇨🇴",
    locale: "es-CO",
    monedaCodigo: "COP",
    monedaSimbolo: "$",
    codigoTelefonico: "57",
    placeholderTelefono: "Ej: 310 482 9104",
    ciudadDemo: "El Poblado, Medellín",
    direccionDemo: "Cra. 43A #11-85, El Poblado",
    telefonoDemo: "+57 310 584 9200",
    terminoCotizacion: "Cotización",
    terminoCotizacionPlural: "Cotizaciones",
    terminoVehiculo: "Vehículo",
    terminoTurno: "Cita",
    terminoTurnoPlural: "Citas",
    terminoSenia: "Abono",
    terminoSeniaPlural: "Abonos",
    esSeniaFemenino: false,
    terminoPatente: "Placa",
    placeholderPatente: "KMV 482",
    terminoCombustible: "Gasolina",
    terminoRuedaAuxilio: "Llanta de repuesto",
    terminoBaul: "Baúl",
    terminoCapo: "Capó",
    tamanios: [
      { id: "chico", label: "Automóvil / Hatch", ejemplos: "Mazda 2, Onix, Swift, Picanto, Polo" },
      { id: "mediano", label: "Sedán / Crossover", ejemplos: "Mazda 3, Corolla, CX-30, Jetta, Serie 3" },
      { id: "grande", label: "Camioneta / SUV", ejemplos: "TXL, Fortuner, Hilux, CX-5, Prado" },
    ],
    tiemposSugeridos: [
      "Mismo día (8 a 10 horas)",
      "24 a 48 horas hábiles",
      "48 a 72 horas (Curado cerámico)",
    ],
    formasPagoSugeridas: [
      "Transferencia Bancolombia / Nequi / Efectivo",
      "Tarjeta de crédito o débito",
      "10% de descuento pago de contado",
    ],
    serviciosDemo: [
      {
        nombre: "Tratamiento Cerámico 9H (3 Años)",
        descripcion:
          "Corrección de barniz + recubrimiento cerámico nanotecnológico 9H con brillo espejo y repelencia extrema.",
        precio: "1150000",
        proteccion: "Protección 36 meses",
      },
      {
        nombre: "PPF Frontal Completo (Paint Protection Film)",
        descripcion:
          "Película de poliuretano autorregenerable en capó, bomper delantero, farolas, guardabarros y espejos.",
        precio: "3900000",
        proteccion: "Film TPU Autorregenerable",
      },
      {
        nombre: "Detallado Interior & Cojinería",
        descripcion:
          "Limpieza profunda con inyección-extracción, vapor seco y humectación UV para cuero y tableros.",
        precio: "380000",
        proteccion: "Desinfección Integral",
      },
      {
        nombre: "Porcelanizado / Brillo 1 Paso + Sellador",
        descripcion:
          "Realce de brillo eliminando microrrayones de lavadero y aplicación de sellador sintético hidrofóbico.",
        precio: "580000",
        proteccion: "Duración 6 a 8 meses",
      },
      {
        nombre: "Detallado Técnico de Motor",
        descripcion:
          "Limpieza segura en seco/vapor e hidratación satinada de plásticos y mangueras.",
        precio: "180000",
        proteccion: "Protección Dieléctrica",
      },
    ],
  },
};

export interface SuiteCustomBranding {
  nombre: string;
  logo_url: string;
  logo_pdf_url?: string;
  direccion: string;
  ciudad: string;
  telefono: string;
  whatsapp: string;
  instagram?: string | null;
  manifest?: string;
  favicon?: string;
  appleTouchIcon?: string;
}

export const SUITE_CUSTOM_ACCOUNTS: Record<string, SuiteCustomBranding> = {
  "fechi-car-detail-paint": {
    nombre: "Fechi Detailing & Paint",
    logo_url: "/logo/fechi-logo.png",
    logo_pdf_url: "/logo/fechi-logo-pdf.png",
    direccion: "Av. Dardo Rocha 1012, Berazategui",
    ciudad: "Berazategui, Buenos Aires",
    telefono: "11 3062-8079",
    whatsapp: "5491130628079",
    instagram: null,
    manifest: "/manifest-sistema-fechi.json",
    favicon: "/favicon-fechi-32.png",
    appleTouchIcon: "/apple-touch-icon-fechi.png",
  },
  fechi: {
    nombre: "Fechi Detailing & Paint",
    logo_url: "/logo/fechi-logo.png",
    logo_pdf_url: "/logo/fechi-logo-pdf.png",
    direccion: "Av. Dardo Rocha 1012, Berazategui",
    ciudad: "Berazategui, Buenos Aires",
    telefono: "11 3062-8079",
    whatsapp: "5491130628079",
    instagram: null,
    manifest: "/manifest-sistema-fechi.json",
    favicon: "/favicon-fechi-32.png",
    appleTouchIcon: "/apple-touch-icon-fechi.png",
  },
};

export function resolveSuiteCustomAccount(
  rawCuentaOrSlug?: string | null,
  rawName?: string | null
): SuiteCustomBranding | null {
  const key = (rawCuentaOrSlug || "")
    .toLowerCase()
    .replace(/^(sistema-cuenta-|cuenta-|agenda-cuenta-)/, "")
    .trim();
  if (key && SUITE_CUSTOM_ACCOUNTS[key]) {
    return SUITE_CUSTOM_ACCOUNTS[key];
  }
  const normName = (rawName || "").toLowerCase();
  if (normName.includes("fechi")) {
    return SUITE_CUSTOM_ACCOUNTS["fechi-car-detail-paint"];
  }
  return null;
}

export function getApexDemoBusiness(country: SuiteCountryCode): Business {
  const c = SUITE_COUNTRIES[country];
  return {
    slug: "apex-detail-demo",
    nombre: "Apex Detail Studio",
    logo_url: "/logo/apex-detail-logo.svg",
    telefono: c.telefonoDemo,
    whatsapp: c.telefonoDemo.replace(/\D/g, ""),
    instagram: "apexdetail.studio",
    direccion: c.direccionDemo,
    ciudad: c.ciudadDemo,
    rating: 5.0,
    reviews_count: 142,
    horario: "Lunes a Sábados: 08:30 a 18:30",
    fotos: [],
    maps_url: "https://maps.google.com",
    pais: country,
    template: country === "MX" ? "mexico" : country === "CO" ? "colombia" : "argentina_pro",
    servicios: c.serviciosDemo,
  };
}

export function cleanSuitePhone(phone: string, country: SuiteCountryCode): string {
  let digits = (phone || "").replace(/\D/g, "");
  if (!digits) return "";

  if (country === "AR") {
    if (digits.startsWith("549")) return digits;
    if (digits.startsWith("54") && !digits.startsWith("549")) return "549" + digits.slice(2);
    if (digits.startsWith("0")) digits = digits.slice(1);
    digits = digits.replace(/^(11|[23]\d{1,3})15(\d+)$/, "$1$2");
    return `549${digits}`;
  }
  if (country === "MX") {
    if (digits.startsWith("52")) return digits;
    return `52${digits}`;
  }
  if (country === "CO") {
    if (digits.startsWith("57")) return digits;
    return `57${digits}`;
  }
  return digits;
}

export function formatSuiteMoney(
  amount: number,
  country: SuiteCountryCode,
  hidden: boolean = false
): string {
  if (hidden) return "$ ••••••";
  const cfg = SUITE_COUNTRIES[country];
  return `${cfg.monedaSimbolo}${Math.round(amount || 0).toLocaleString(cfg.locale)}`;
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function getInitialSuiteTallerData(country: SuiteCountryCode): TallerStoreData {
  const now = new Date();
  const today = toIsoDate(now);

  // Si hoy es lunes (1), ponemos el 2do auto el miércoles de esta misma semana
  // para que ambos ejemplos se vean en la pizarra semanal dejando MAÑANA libre para grabar el video.
  const secondDayDate = new Date(now);
  secondDayDate.setDate(now.getDate() + (now.getDay() === 1 ? 2 : -1));
  const secondDay = toIsoDate(secondDayDate);

  const twoDaysAgoDate = new Date(now);
  twoDaysAgoDate.setDate(now.getDate() - 2);
  const twoDaysAgo = toIsoDate(twoDaysAgoDate);

  // Multiplicadores realistas por moneda (AR vs MX vs CO)
  const prices =
    country === "MX"
      ? {
          ceramico: 5800,
          seniaCeramico: 1500,
          ppf: 18500,
          interior: 2400,
          pulido: 3200,
          insumos: 2100,
          luz: 1450,
        }
      : country === "CO"
      ? {
          ceramico: 1150000,
          seniaCeramico: 300000,
          ppf: 3900000,
          interior: 380000,
          pulido: 580000,
          insumos: 420000,
          luz: 260000,
        }
      : {
          ceramico: 220000,
          seniaCeramico: 50000,
          ppf: 850000,
          interior: 95000,
          pulido: 135000,
          insumos: 85000,
          luz: 48000,
        };

  const telDemo1 =
    country === "MX" ? "8123456789" : country === "CO" ? "3104567890" : "1154829104";
  const telDemo2 =
    country === "MX" ? "5541239876" : country === "CO" ? "3149876543" : "1162348901";

  return {
    version: 1,
    trabajos: [
      {
        id: "suite-en-taller-1",
        fecha: today,
        vehiculo: "BMW 330i M Sport",
        cliente: "Lucas Fernández",
        telefono: telDemo2,
        servicios: ["PPF Frontal Completo", "Detallado Interior"],
        serviciosDetalle: [
          { nombre: "PPF Frontal Completo", precio: prices.ppf },
          { nombre: "Detallado Interior", precio: prices.interior },
        ],
        monto: prices.ppf + prices.interior,
        medioPago: "transferencia",
        estadoPago: "cobrado",
        estadoTrabajo: "en_taller",
        notas: "En cabina de aplicación.",
      },
      {
        id: "suite-en-taller-2",
        fecha: secondDay,
        horaTurno: now.getDay() === 1 ? "10:00" : undefined,
        vehiculo: country === "CO" ? "Mazda CX-30 Grand Touring" : "VW Amarok V6 Extreme",
        cliente: "Andrés Morales",
        telefono: telDemo1,
        servicios: ["Abrillantado + Sellador Acrílico"],
        serviciosDetalle: [
          { nombre: "Abrillantado + Sellador Acrílico", precio: prices.pulido },
        ],
        monto: prices.pulido,
        medioPago: "efectivo",
        estadoPago: "cobrado",
        estadoTrabajo: now.getDay() === 1 ? "agendado" : "en_taller",
      },
    ],
    gastos: [
      {
        id: "suite-gasto-alquiler",
        fecha: today,
        categoria: "alquiler",
        concepto: "Alquiler mensual del local",
        monto: country === "MX" ? 14000 : country === "CO" ? 2800000 : 450000,
        medioPago: "transferencia",
      },
      {
        id: "suite-gasto-insumos",
        fecha: twoDaysAgo,
        categoria: "insumos",
        concepto: "Selladores cerámicos, pads y microfibras",
        monto: prices.insumos,
        medioPago: "transferencia",
      },
    ],
    presupuestos: [],
    clientes: [],
  };
}
