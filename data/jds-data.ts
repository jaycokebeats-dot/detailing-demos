import type { Business } from "./business-helpers";

export const JDS_DETAILING_BUSINESS: Business = {
  slug: "jds-detailing",
  nombre: "JDS Detailing Car Studio",
  nombreCorto: "JDS Detailing Car Studio",
  telefono: "011 15-5451-4393",
  whatsapp: "5491154514393",
  instagram: "jdscardetail_",
  direccion: "Lynch Pueyrredón 4386, Villa Ballester",
  ciudad: "Villa Ballester",
  provincia: "Buenos Aires",
  rating: 5,
  reviews_count: 350,
  horario: "Lunes a Viernes: 10:00 a 18:00 | Sábados: 10:00 a 16:00 (Turno previo)",
  color_theme: "rojo",
  logo_url: "/logo/jds/jds-logo-transparent.png",
  fotos: [],
  maps_url: "https://www.google.com/maps/place/Jds+detailing+Car+estudio/data=!4m7!3m6!1s0x95bcb9e9ff10fe3b:0xf29f5d44d22954a1!8m2!3d-34.5652775!4d-58.5639934!16s%2Fg%2F11nwvzb3zw!19sChIJO_4Q_-m5vJURoVQp0kRdn_I?authuser=0&hl=es-419&g_ep=EgoyMDI2MTAwNS4wIJJjKgBIAVAD&rclk=1",
  pais: "AR",
  template: "argentina",
  video_hero: "/videos/hero-compilado-blanco.mp4",
  hero_titulo: "Detailing Profesional & Estética del Automotor",
  hero_titulo_gold: "Tu Auto, en las Mejores Manos",
  hero_subtitulo: "",
  servicios: [
    // === 4 SERVICIOS PRINCIPALES (CARDS GRANDES EN ESTE ORDEN) ===
    {
      nombre: "Tratamiento Cerámico / Acrílico / Abrillantado",
      precio: "A Cotizar / Presupuesto",
      descripcion:
        "Tres opciones de sellado y protección a elección: Cerámico (máxima duración de años, brillo espejo y efecto hidrofóbico que repele agua y suciedad), Acrílico (protección intermedia de meses contra el sol y marcas de lavado) y Abrillantado (sellado rápido para revivir el color y darle un brillo impecable).",
      ideal_si: "Elegir el nivel de protección, brillo y duración ideal según el uso de tu auto y presupuesto.",
      proteccion: "Cerámico · Acrílico · Abrillantado",
      antes_img: "/servicios/ceramico-antes.png",
      despues_img: "/servicios/ceramico-despues.png",
      destacado: true,
    },
    {
      nombre: "Limpieza de Motor a Vapor",
      precio: "Presupuesto Previo",
      descripcion:
        "Lavado cuidadoso del motor usando vapor a temperatura y productos especiales que no dañan cables ni partes eléctricas. Limpia la grasa y la tierra acumulada, dejando plásticos y mangueras protegidos y con terminación original.",
      ideal_si: "Tener el vano motor impecable y cuidado sin correr ningún riesgo eléctrico.",
      proteccion: "Limpieza Segura a Vapor",
      antes_img: "/before-after/motor-antes.jpg",
      despues_img: "/before-after/motor-despues.jpg",
      destacado: true,
    },
    {
      nombre: "PPF Brillante | Paint Protection Film",
      precio: "Consultar Presupuesto",
      descripcion:
        "Un film transparente de alta resistencia que se coloca sobre la pintura para blindar el auto contra piedrazos en la ruta, rayones de estacionamiento y rozaduras. Si se marca con el calor del sol se regenera solo.",
      ideal_si: "Cuidar la pintura original de piedras en la ruta y toques de estacionamiento.",
      proteccion: "Escudo Anti-Piedrazos Autorregenerable",
      antes_img: "/servicios/ppf-brilloso-antes.png",
      despues_img: "/servicios/ppf-brilloso-despues.png",
      destacado: true,
    },
    {
      nombre: "Lavado Premium",
      precio: "A Cotizar / Presupuesto",
      descripcion:
        "Lavado detallado a mano con shampoo especial y técnica que no raya la pintura. Limpiamos a fondo llantas, pasarruedas, marcos de puerta y terminamos con un secado suave y cera rápida para darle un brillo extra.",
      ideal_si: "Un lavado a fondo superior al lavadero común que cuida la pintura de tu auto.",
      proteccion: "Lavado Artesanal Sin Rayas",
      antes_img: "/before-after/platinum-full-detail-antes.jpg",
      despues_img: "/before-after/platinum-full-detail-despues.jpg",
      destacado: true,
    },

    // === 5 SERVICIOS SECUNDARIOS (ÍTEMS COMPACTOS CON DETALLE ANTES/DESPUÉS AL CLICKEAR) ===
    {
      nombre: "Sacabollos Artesanal (PDR)",
      precio: "Presupuesto según Inspección",
      descripcion:
        "Reparamos bollos de estacionamiento, toques cotidianos y granizo con herramientas artesanales sin masillar ni pintar. Mantiene el auto 100% con su pintura de fábrica y conserva su valor original.",
      ideal_si: "Sacar bollos manteniendo intacta la pintura original del auto.",
      proteccion: "100% Pintura Original de Fábrica",
      antes_img: "/servicios/sacabollos-antes.png",
      despues_img: "/servicios/sacabollos-despues.png",
      destacado: false,
    },
    {
      nombre: "Lavado de Interiores",
      precio: "Presupuesto según Vehículo",
      descripcion:
        "Limpieza profunda y desinfección completa del habitáculo. Lavamos y desmanchamos asientos de tela o acondicionamos cuero, limpiamos techo, alfombras, plásticos y desinfectamos los conductos del aire para eliminar olores y dejar olor a limpio.",
      ideal_si: "Dejar el interior como nuevo, desinfectado, sin manchas ni malos olores.",
      proteccion: "Desinfección Total & Habitáculo Impecable",
      antes_img: "/servicios/limpieza-tapizado-antes.png",
      despues_img: "/servicios/limpieza-tapizado-despues.png",
      destacado: false,
    },
    {
      nombre: "Restauración de Ópticas",
      precio: "A Cotizar / Presupuesto",
      descripcion:
        "Pulido y sellado protector para ópticas opacas, gastadas o amarillentas por el sol. Vuelven a quedar totalmente transparentes, mejorando la facha del auto y permitiendo ver mucho mejor de noche para viajar seguro y pasar la VTV.",
      ideal_si: "Recuperar la transparencia de los faros sin tener que cambiarlos por unos nuevos.",
      proteccion: "Ópticas Transparentes & Protección UV",
      antes_img: "/before-after/faros-antes.jpg",
      despues_img: "/before-after/faros-despues.jpg",
      destacado: false,
    },
    {
      nombre: "Preparación para la Venta",
      precio: "Presupuesto Previo",
      descripcion:
        "Acondicionamiento estético integral pensado para destacar al máximo el auto en fotos y visitas de compradores: lavado al detalle, abrillantado exterior y limpieza profunda del habitáculo para venderlo más rápido y al mejor precio del mercado.",
      ideal_si: "Dejar el auto impecable para publicar en plataformas o entregarlo al comprador.",
      proteccion: "Revalorización Total del Vehículo",
      antes_img: "/servicios/jds/venta-antes.jpg",
      despues_img: "/servicios/jds/venta-despues.jpg",
      destacado: false,
    },
    {
      nombre: "Limpieza de Chasis",
      precio: "A Cotizar / Presupuesto",
      descripcion:
        "Lavado a fondo de los bajos del vehículo, pasarruedas, suspensión y partes inferiores. Remueve barro seco, grasa acumulada, tierra y salpicaduras del asfalto para proteger los componentes mecánicos y mantener el chasis libre de suciedad pesada.",
      ideal_si: "Limpiar a fondo la parte inferior del auto después de viajes, barro o para mantenimiento preventivo.",
      proteccion: "Chasis & Bajos Descontaminados",
      antes_img: "/servicios/jds/chasis-antes.jpg",
      despues_img: "/servicios/jds/chasis-despues.jpg",
      destacado: false,
    },
  ],
};
