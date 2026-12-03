export interface FichaTecnicaItem {
  label: string;
  value: string;
}

export interface VehiculoZeroKm {
  id: string;
  modelo: string;
  version: string;
  imagenes: string[];
  fichaTecnica: FichaTecnicaItem[];
}

export interface VwCarouselSlide {
  id: string;
  titulo: string;
  subtitulo: string;
  image: string;
}

export const VW_CAROUSEL_SLIDES: VwCarouselSlide[] = [
  {
    id: "golf-gti",
    titulo: "Nuevo Golf GTI",
    subtitulo: "Vuelve la leyenda",
    image: "/di-lorenzo/vw/WEB_GTI_HeaderMobile_1080x1920.webp",
  },
  {
    id: "tera",
    titulo: "Tera",
    subtitulo: "El nuevo ícono de Volkswagen",
    image: "/di-lorenzo/vw/TERA.webp",
  },
  {
    id: "amarok",
    titulo: "Amarok",
    subtitulo: "Potencia y robustez sin límites",
    image: "/di-lorenzo/vw/AMAROK.webp",
  },
];

export const VW_0KM_VEHICULOS: VehiculoZeroKm[] = [
  {
    id: "taos",
    modelo: "Taos",
    version: "Highline 250 TSI",
    imagenes: [
      "/di-lorenzo/vw/TERA.webp",
      "/di-lorenzo/vw/AMAROK.webp",
    ],
    fichaTecnica: [
      { label: "Motor", value: "1.4 TSI Turbo 150 CV" },
      { label: "Transmisión", value: "Automática Tiptronic 6 vel." },
      { label: "Tracción", value: "Delantera" },
      { label: "Combustible", value: "Nafta" },
      { label: "Seguridad", value: "6 Airbags + Control de estabilidad + ADAS" },
      { label: "Multimedia", value: "VW Play 10\" táctil inalámbrico" },
    ],
  },
  {
    id: "tiguan",
    modelo: "Tiguan",
    version: "Allspace Life 350 TSI",
    imagenes: [
      "/di-lorenzo/vw/AMAROK.webp",
      "/di-lorenzo/vw/TERA.webp",
    ],
    fichaTecnica: [
      { label: "Motor", value: "2.0 TSI Turbo 220 CV" },
      { label: "Transmisión", value: "Automática DSG 7 vel." },
      { label: "Tracción", value: "4Motion Integral" },
      { label: "Capacidad", value: "7 pasajeros (3 filas)" },
      { label: "Seguridad", value: "6 Airbags + Frenado autónomo" },
      { label: "Confort", value: "Techo panorámico + Climatizador tri-zona" },
    ],
  },
  {
    id: "saveiro",
    modelo: "Saveiro",
    version: "Extreme Cabina Doble",
    imagenes: [
      "/di-lorenzo/vw/AMAROK.webp",
      "/di-lorenzo/vw/WEB_GTI_HeaderMobile_1080x1920.webp",
    ],
    fichaTecnica: [
      { label: "Motor", value: "1.6 MSI 110 CV" },
      { label: "Transmisión", value: "Manual 5 velocidades" },
      { label: "Tracción", value: "Delantera" },
      { label: "Carga útil", value: "668 kg" },
      { label: "Seguridad", value: "ABS + ESP + Asistente en pendiente" },
      { label: "Multimedia", value: "App-Connect + Cámara de retroceso" },
    ],
  },
  {
    id: "vento",
    modelo: "Vento",
    version: "GLI 350 TSI",
    imagenes: [
      "/di-lorenzo/vw/WEB_GTI_HeaderMobile_1080x1920.webp",
      "/di-lorenzo/vw/TERA.webp",
    ],
    fichaTecnica: [
      { label: "Motor", value: "2.0 TSI Turbo 230 CV" },
      { label: "Transmisión", value: "Automática DSG 7 vel." },
      { label: "Tracción", value: "Delantera con diferencial autoblocante" },
      { label: "Aceleración", value: "0 a 100 km/h en 6.7 seg" },
      { label: "Seguridad", value: "6 Airbags + Control crucero adaptativo" },
      { label: "Interior", value: "Butacas deportivas en cuero con costura roja" },
    ],
  },
  {
    id: "t-cross",
    modelo: "T-Cross",
    version: "Highline 200 TSI",
    imagenes: [
      "/di-lorenzo/vw/TERA.webp",
      "/di-lorenzo/vw/WEB_GTI_HeaderMobile_1080x1920.webp",
    ],
    fichaTecnica: [
      { label: "Motor", value: "1.0 TSI Turbo 116 CV" },
      { label: "Transmisión", value: "Automática Tiptronic 6 vel." },
      { label: "Tracción", value: "Delantera" },
      { label: "Baúl", value: "373 a 420 litros" },
      { label: "Seguridad", value: "6 Airbags + 5 estrellas Latin NCAP" },
      { label: "Multimedia", value: "VW Play 10\" + Tablero Active Info Display" },
    ],
  },
  {
    id: "nivus",
    modelo: "Nivus",
    version: "Highline 200 TSI",
    imagenes: [
      "/di-lorenzo/vw/TERA.webp",
      "/di-lorenzo/vw/AMAROK.webp",
    ],
    fichaTecnica: [
      { label: "Motor", value: "1.0 TSI Turbo 116 CV" },
      { label: "Transmisión", value: "Automática Tiptronic 6 vel." },
      { label: "Tracción", value: "Delantera" },
      { label: "Baúl", value: "415 litros" },
      { label: "Seguridad", value: "Control crucero adaptativo + Frenado autónomo" },
      { label: "Diseño", value: "SUV Coupé + Faros Full LED" },
    ],
  },
  {
    id: "polo-track",
    modelo: "Polo Track",
    version: "1.6 MSI",
    imagenes: [
      "/di-lorenzo/vw/WEB_GTI_HeaderMobile_1080x1920.webp",
      "/di-lorenzo/vw/TERA.webp",
    ],
    fichaTecnica: [
      { label: "Motor", value: "1.6 MSI 110 CV" },
      { label: "Transmisión", value: "Manual 5 velocidades" },
      { label: "Tracción", value: "Delantera" },
      { label: "Baúl", value: "300 litros" },
      { label: "Seguridad", value: "4 Airbags + Control de estabilidad (ESP)" },
      { label: "Confort", value: "Aire acondicionado + Dirección eléctrica" },
    ],
  },
  {
    id: "amarok-v6",
    modelo: "Amarok V6",
    version: "Extreme 3.0 TDI",
    imagenes: [
      "/di-lorenzo/vw/AMAROK.webp",
      "/di-lorenzo/vw/TERA.webp",
    ],
    fichaTecnica: [
      { label: "Motor", value: "3.0 V6 Turbodiesel 258 CV" },
      { label: "Transmisión", value: "Automática ZF 8 velocidades" },
      { label: "Tracción", value: "4Motion Permanente" },
      { label: "Torque", value: "580 Nm" },
      { label: "Seguridad", value: "6 Airbags + Asistente de mantenimiento de carril" },
      { label: "Llantas", value: "Aleación 20\" diseño Extreme" },
    ],
  },
];
