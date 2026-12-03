import type { Business, ServiceItem } from "./business-helpers";

export type DiLorenzoServiceItem = ServiceItem & {
  subtitulo?: string;
  bullets?: string[];
  opciones?: {
    titulo: string;
    precio: string;
    tiempo?: string;
    duracion?: string;
  }[];
  duracion?: string;
  tiempo?: string;
  ubicacion?: string;
  nota?: string;
};

export const DI_LORENZO_SERVICIOS: DiLorenzoServiceItem[] = [
  {
    nombre: "Pulido y Restauración de Ópticas",
    descripcion:
      "Mejorá la visibilidad, estética y pasá la VTV sin desarmar.",
    ideal_si: "Ópticas amarillentas, opacas o con visibilidad reducida.",
    precio: "Desde $30.000 c/u",
    proteccion: "Sellado UV Polimérico de Alta Duración",
    img: "/ec-detail/opticas_full.jpg",
    video: "/videos/di-lorenzo/opticas.mp4",
    bullets: [
      "Mejorá la visibilidad, estética y pasá la VTV sin desarmar",
    ],
    opciones: [
      {
        titulo: "Pulido convencional",
        precio: "$30.000 c/u",
        duracion: "Duración: 8 meses",
        tiempo: "Tiempo: 1 hs aprox.",
      },
      {
        titulo: "Con polímero líquido",
        precio: "$40.000 c/u",
        duracion: "Duración: 2 años",
        tiempo: "Tiempo: 2 a 3 hs",
      },
    ],
    ubicacion: "A domicilio sin cargo (consultar zonas) o en taller (El Palomar)",
    nota: "Pagos: Efectivo o MercadoPago",
  },
  {
    nombre: "Abrillantado Premium",
    subtitulo: "Pulido Intermedio",
    descripcion:
      "Elimina 70% a 80% de rayas reales con terminación espejo, brillo intenso y color profundo.",
    ideal_si: "Mantenerlo o revalorizarlo antes de vender.",
    precio: "Desde $165.000",
    proteccion: "Sellado con cera de carnauba sin cargo",
    img: "/ec-detail/abrillantado.jpg",
    video: "/videos/di-lorenzo/abrillantado.mp4",
    bullets: [
      "Elimina 70% a 80% de rayas reales",
      "Terminación espejo, brillo intenso y color profundo",
      "Sellado con cera de carnauba sin cargo",
      "Opcional: Sellado híbrido +$80.000 (máxima repelencia)",
      "Ideal para mantenerlo o revalorizarlo antes de vender",
    ],
    ubicacion: "Taller en El Palomar – Productos de primera línea",
  },
  {
    nombre: "Servicio Pre-Venta",
    subtitulo: "Particulares y Agencias",
    descripcion:
      "Acondicionamiento integral de carrocería, motor e interior para revalorizar el vehículo y venderlo más rápido.",
    ideal_si: "Vas a publicar tu auto para la venta y querés que se destaque.",
    precio: "Desde $445.000",
    proteccion: "Preparación Comercial Showroom",
    img: "/ec-detail/foto-7.jpg",
    bullets: [
      "Lavado profundo de carrocería y repasada suave al motor",
      "Limpieza integral de tapizados e interior",
      "Abrillantado exterior y acondicionado de plásticos",
      "Ideal para revalorizar el vehículo y venderlo más rápido",
    ],
    ubicacion: "Taller en El Palomar",
    nota: "Consultar valores según estado y tamaño del vehículo",
  },
  {
    nombre: "Limpieza de Tapizados e Interior Completo",
    descripcion:
      "Limpieza profunda al detalle en todo el habitáculo con máquina de inyección y aspiración.",
    ideal_si: "Recuperar la textura, higiene y protección de plásticos interiores.",
    precio: "$280.000",
    proteccion: "Desinfección & Acondicionado Profundo",
    img: "/ec-detail/tapizado.jpg",
    video: "/videos/di-lorenzo/tapizados.mp4",
    bullets: [
      "Limpieza profunda al detalle en todo el habitáculo",
      "Desinfección y extracción con máquina de inyección y aspiración",
      "Acondicionado y protección de plásticos interiores",
    ],
    tiempo: "Tiempo de trabajo: 2 días aprox.",
  },
  {
    nombre: "Tratamiento Acrílico o Cerámico",
    descripcion:
      "Lavado al detalle, descontaminado y pulido intensivo (máxima corrección sin comprometer la pintura).",
    ideal_si: "Brillo extremo espejo y protección a largo plazo.",
    precio: "Desde $250.000",
    proteccion: "Sellado Acrílico o Cerámico a elección",
    img: "/servicios/ceramico-real.jpg",
    video: "/videos/di-lorenzo/acrilico.mp4",
    bullets: [
      "Lavado al detalle, descontaminado y pulido intensivo",
      "Máxima corrección sin comprometer la pintura",
    ],
    opciones: [
      {
        titulo: "Acrílico",
        precio: "Desde $250.000",
        duracion: "Protección: 6 meses",
      },
      {
        titulo: "Cerámico",
        precio: "Desde $360.000",
        duracion: "Protección: 2 a 3 años",
      },
    ],
    tiempo: "Tiempo: 3 días aprox. (0km: de un día para el otro)",
    nota: "Valores base para vehículo mediano sin baúl",
  },
  {
    nombre: "Tratamiento Detailing para Motos",
    descripcion:
      "Lavado al detalle, pulido intensivo y Tratamiento Cerámico Gtechniq para máximo brillo y repelencia.",
    ideal_si: "Máximo brillo, profundidad y repelencia al agua y suciedad.",
    precio: "$180.000",
    proteccion: "Tratamiento Cerámico Gtechniq",
    img: "/ec-detail/foto-3.jpg",
    video: "/videos/di-lorenzo/motos.mp4",
    bullets: [
      "Lavado al detalle",
      "Pulido intensivo + Tratamiento Cerámico Gtechniq",
      "Máximo brillo, profundidad y repelencia al agua y suciedad",
    ],
    duracion: "Duración: 18 a 24 meses (con mantenimiento)",
    tiempo: "Tiempo: de un día para el otro (según estado)",
    ubicacion: "Taller en El Palomar – Productos de primera línea",
    nota: "Efectivo o Transferencia",
  },
];

export const DI_LORENZO_BUSINESS: Business = {
  slug: "di-lorenzo-detailing",
  nombre: "Di Lo Center",
  nombreCorto: "Di Lo Center",
  telefono: "011 15-3376-7004",
  whatsapp: "5491133767004",
  instagram: "dilorenzodetailing",
  direccion: "Orense 711, El Palomar",
  ciudad: "El Palomar",
  provincia: "Buenos Aires",
  rating: 4.9,
  reviews_count: 40,
  horario: "Lunes a Sábado: 09:00 a 19:00 hs (Con Turno Previo)",
  fotos: [],
  maps_url:
    "https://www.google.com/maps/place/Di+Lorenzo+Detailing/@-34.6272522,-58.6188327,14z/data=!4m11!1m3!2m2!1scar+detailing+haedo+buenos+aires!6e2!3m6!1s0x95bcb904aeabe823:0x4b6d0a9a5eecf773!8m2!3d-34.6272522!4d-58.5827838!15sCiBjYXIgZGV0YWlsaW5nIGhhZWRvIGJ1ZW5vcyBhaXJlc1oiIiBjYXIgZGV0YWlsaW5nIGhhZWRvIGJ1ZW5vcyBhaXJlc5IBFWNhcl9kZXRhaWxpbmdfc2VydmljZZoBJENoZERTVWhOTUc5blMwVkpRMEZuU1VOcWVUazNlbkIzUlJBQuABAPoBBAgQEEI!16s%2Fg%2F11g1x1gjy6?entry=ttu&g_ep=EgoyMDI2MDkyNy4wIKXMDSoASAFQAw%3D%3D",
  pais: "AR",
  template: "argentina",
  video_hero: "/videos/hero-compilado-blanco.mp4",
  hero_titulo: "Centro Integral Automotor en El Palomar,",
  hero_titulo_gold: "Detailing, Venta y Mecánica Ligera.",
  hero_subtitulo:
    "Tratamientos cerámicos, corrección de laca, restauración de ópticas, compra-venta de unidades seleccionadas y service preventivo artesanal.",
  servicios: DI_LORENZO_SERVICIOS,
};
