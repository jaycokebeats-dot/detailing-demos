"use client";

import { useEffect, useState, useMemo } from "react";
import QRCode from "qrcode";
import type { Business } from "@/data/business-helpers";
import { getBusinessData, resolveWorkshopSlug } from "@/lib/supabase";
import {
  OilChangeRecord,
  saveOilChangeRecord,
  fetchOilChangeHistory,
  deleteOilChangeRecord,
  encodeOilRecordFallback,
} from "@/lib/oil-service";
import {
  FaWhatsapp,
  FaFilePdf,
  FaQrcode,
  FaPrint,
  FaCar,
  FaUser,
  FaOilCan,
  FaTachometerAlt,
  FaCalendarCheck,
  FaHistory,
  FaPlus,
  FaTrash,
  FaCopy,
  FaCheck,
  FaExternalLinkAlt,
  FaSearch,
  FaDownload,
  FaSyncAlt,
} from "react-icons/fa";

const THE_ZONE_FALLBACK: Business = {
  slug: "the-zone-car-autospa-detailing",
  nombre: "The Zone Car Autospa & Detailing",
  ciudad: "San Luis Potosí, S.L.P.",
  direccion: "Fluorita 130, Albino García, San Luis Potosí, S.L.P.",
  telefono: "444 234 6440",
  whatsapp: "524442346440",
  instagram: "The_zone_car",
  rating: 5,
  reviews_count: 40,
  fotos: [],
  maps_url: "https://www.google.com/maps/search/?api=1&query=The%20Zone%20Car%20Autospa%20%26%20Detailing",
  pais: "MX",
  template: "mexico",
};

type StickerSizeId = "60x40" | "50x30" | "80x50" | "50x50";

const STICKER_SIZES: { id: StickerSizeId; label: string; widthMm: number; heightMm: number; desc: string }[] = [
  { id: "60x40", label: "60 × 40 mm (Estándar Auto)", widthMm: 60, heightMm: 40, desc: "Ideal parabrisas o marco de puerta" },
  { id: "50x30", label: "50 × 30 mm (Compacto)", widthMm: 50, heightMm: 30, desc: "Discreto esquina superior parabrisas" },
  { id: "80x50", label: "80 × 50 mm (Tarjeta Grande)", widthMm: 80, heightMm: 50, desc: "Tarjeta de guantera o sticker amplio" },
  { id: "50x50", label: "50 × 50 mm (Cuadrado QR)", widthMm: 50, heightMm: 50, desc: "Formato cuadrado moderno" },
];

const VISCOSIDADES_SUGERIDAS = [
  "5W-30 Sintético",
  "5W-40 Sintético",
  "0W-20 Sintético",
  "10W-30 Semisintético",
  "10W-40 Semisintético",
  "15W-40 Multigrado",
  "20W-50 Alto Kilometraje",
];

const MARCAS_ACEITE_SUGERIDAS = [
  "Mobil 1",
  "Castrol EDGE / GTX",
  "Liqui Moly",
  "Motul",
  "Quaker State",
  "Valvoline",
  "Shell Helix",
  "Pennzoil",
];

function getTodayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function addMonthsIso(isoDate: string, months: number): string {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return "";
  const dt = new Date(y, m - 1 + months, d);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
}

function formatFechaVisual(iso: string): string {
  if (!iso) return "-";
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function formatKm(num: number | string): string {
  const n = typeof num === "number" ? num : parseInt(String(num).replace(/\D/g, ""), 10);
  if (isNaN(n) || n <= 0) return "0";
  return n.toLocaleString("es-MX");
}

function generateRecordId(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `TZ-${code}`;
}

function generateFolio(): string {
  const yr = new Date().getFullYear().toString().slice(-2);
  const rnd = Math.floor(1000 + Math.random() * 9000);
  return `ACE-${yr}${rnd}`;
}

function cleanClientWhatsApp(phone: string, isMx: boolean): string {
  const digits = (phone || "").replace(/\D/g, "");
  if (!digits) return "";
  if (isMx) {
    if (digits.startsWith("521") && digits.length === 13) return `52${digits.slice(3)}`;
    if (digits.startsWith("52") && digits.length === 12) return digits;
    if (digits.length === 10) return `52${digits}`;
    return digits;
  }
  if (digits.startsWith("549")) return digits;
  if (digits.startsWith("0")) return `549${digits.slice(1)}`;
  if (digits.length === 10) return `549${digits}`;
  return digits;
}

export default function ControlAceitePage() {
  const [biz, setBiz] = useState<Business>(THE_ZONE_FALLBACK);
  const [currentSlug, setCurrentSlug] = useState<string>("the-zone-car-autospa-detailing");
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [savedInCloud, setSavedInCloud] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [copiedMsg, setCopiedMsg] = useState<boolean>(false);

  // Modo de impresión ("pdf" = Hoja A4 Certificado, "sticker" = Etiqueta Térmica / Sticker QR)
  const [printMode, setPrintMode] = useState<"pdf" | "sticker">("pdf");
  const [previewTab, setPreviewTab] = useState<"sticker" | "pdf" | "historial">("sticker");
  const [stickerSize, setStickerSize] = useState<StickerSizeId>("60x40");
  const [stickerTheme, setStickerTheme] = useState<"light" | "dark">("light");

  // Historial guardado en la nube
  const [historial, setHistorial] = useState<OilChangeRecord[]>([]);
  const [busquedaHistorial, setBusquedaHistorial] = useState<string>("");

  // Estado del formulario actual
  const [recordId, setRecordId] = useState<string>(() => generateRecordId());
  const [folio, setFolio] = useState<string>(() => generateFolio());

  const [clienteNombre, setClienteNombre] = useState<string>("");
  const [clienteTelefono, setClienteTelefono] = useState<string>("");

  const [patente, setPatente] = useState<string>("");
  const [vehiculoMarcaModelo, setVehiculoMarcaModelo] = useState<string>("");
  const [vehiculoAnio, setVehiculoAnio] = useState<string>("");
  const [vehiculoColor, setVehiculoColor] = useState<string>("");

  const [kmActualStr, setKmActualStr] = useState<string>("");
  const [intervaloKm, setIntervaloKm] = useState<number>(10000);
  const [proximoKmManual, setProximoKmManual] = useState<string>("");

  const [fechaCambio, setFechaCambio] = useState<string>(() => getTodayIso());
  const [mesesProximo, setMesesProximo] = useState<number>(6);
  const [proximaFecha, setProximaFecha] = useState<string>(() => addMonthsIso(getTodayIso(), 6));

  const [tipoAceite, setTipoAceite] = useState<string>("5W-30 Sintético");
  const [marcaAceite, setMarcaAceite] = useState<string>("Mobil 1");
  const [litrosAceite, setLitrosAceite] = useState<string>("4.5 L");

  const [filtroAceite, setFiltroAceite] = useState<boolean>(true);
  const [filtroAire, setFiltroAire] = useState<boolean>(true);
  const [filtroCabina, setFiltroCabina] = useState<boolean>(false);
  const [filtroCombustible, setFiltroCombustible] = useState<boolean>(false);
  const [revisionNiveles, setRevisionNiveles] = useState<boolean>(true);
  const [observaciones, setObservaciones] = useState<string>("");

  // QR generado en vivo
  const [qrDataLightUrl, setQrDataLightUrl] = useState<string>("");
  const [qrDataDarkUrl, setQrDataDarkUrl] = useState<string>("");
  const [originBase, setOriginBase] = useState<string>("https://thezonecardetailing.com");

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3800);
  };

  const isTheZone = useMemo(
    () =>
      currentSlug.includes("the-zone") ||
      currentSlug.includes("thezone") ||
      biz.slug === "the-zone-car-autospa-detailing",
    [currentSlug, biz.slug]
  );

  const isMx = useMemo(
    () => isTheZone || biz.pais === "MX" || biz.template === "mexico",
    [isTheZone, biz.pais, biz.template]
  );

  // Cargar exclusivamente The Zone Car Detailing e historial
  useEffect(() => {
    if (typeof window !== "undefined") {
      const host = window.location.hostname.toLowerCase();
      if (host.includes("localhost")) {
        setOriginBase(window.location.origin);
      } else {
        setOriginBase("https://thezonecardetailing.com");
      }

      const finalSlug = "the-zone-car-autospa-detailing";
      setCurrentSlug(finalSlug);

      async function load() {
        setLoading(true);
        try {
          const data = await getBusinessData(finalSlug);
          if (data && data.nombre) {
            setBiz(data);
          } else {
            setBiz(THE_ZONE_FALLBACK);
          }
          const hist = await fetchOilChangeHistory(finalSlug);
          setHistorial(hist);
        } catch (err) {
          console.warn("Error cargando datos de The Zone:", err);
        } finally {
          setLoading(false);
        }
      }
      load();
    }
  }, []);

  // Recalcular próxima fecha al cambiar fechaCambio o mesesProximo
  useEffect(() => {
    if (fechaCambio) {
      setProximaFecha(addMonthsIso(fechaCambio, mesesProximo));
    }
  }, [fechaCambio, mesesProximo]);

  const kmActualNum = useMemo(() => {
    const clean = kmActualStr.replace(/\D/g, "");
    return clean ? parseInt(clean, 10) : 0;
  }, [kmActualStr]);

  const proximoKmNum = useMemo(() => {
    if (proximoKmManual.trim()) {
      const clean = proximoKmManual.replace(/\D/g, "");
      return clean ? parseInt(clean, 10) : 0;
    }
    return kmActualNum > 0 ? kmActualNum + intervaloKm : intervaloKm;
  }, [kmActualNum, intervaloKm, proximoKmManual]);

  // Construir objeto OilChangeRecord vivo
  const currentRecord: OilChangeRecord = useMemo(
    () => ({
      id: recordId,
      folio,
      tallerSlug: currentSlug,
      tallerNombre: biz.nombre || "The Zone Car Autospa & Detailing",
      tallerTelefono: biz.telefono || "444 234 6440",
      tallerWhatsapp: biz.whatsapp || "524442346440",
      tallerDireccion: biz.direccion || "Fluorita 130, Albino García, San Luis Potosí, S.L.P.",
      tallerCiudad: biz.ciudad || "San Luis Potosí, S.L.P.",
      clienteNombre: clienteNombre.trim(),
      clienteTelefono: clienteTelefono.trim(),
      vehiculoMarcaModelo: vehiculoMarcaModelo.trim(),
      vehiculoAnio: vehiculoAnio.trim(),
      vehiculoColor: vehiculoColor.trim(),
      patente: patente.trim().toUpperCase(),
      kmActual: kmActualNum,
      intervaloKm,
      proximoKm: proximoKmNum,
      fechaCambio,
      proximaFecha,
      tipoAceite: tipoAceite.trim(),
      marcaAceite: marcaAceite.trim(),
      litrosAceite: litrosAceite.trim(),
      filtroAceite,
      filtroAire,
      filtroCabina,
      filtroCombustible,
      revisionNiveles,
      observaciones: observaciones.trim(),
      createdAt: new Date().toISOString(),
    }),
    [
      recordId,
      folio,
      currentSlug,
      biz,
      clienteNombre,
      clienteTelefono,
      vehiculoMarcaModelo,
      vehiculoAnio,
      vehiculoColor,
      patente,
      kmActualNum,
      intervaloKm,
      proximoKmNum,
      fechaCambio,
      proximaFecha,
      tipoAceite,
      marcaAceite,
      litrosAceite,
      filtroAceite,
      filtroAire,
      filtroCabina,
      filtroCombustible,
      revisionNiveles,
      observaciones,
    ]
  );

  // URL pública a la que apunta el QR (corta y limpia para impresión térmica nítida, y si aún no se guardó incluye fallback o se auto-guarda al imprimir)
  const publicQrUrl = useMemo(() => {
    const base = isTheZone && originBase.includes("thezonecardetailing.com")
      ? "https://thezonecardetailing.com"
      : originBase;
    return `${base}/carnet/${encodeURIComponent(recordId)}`;
  }, [isTheZone, originBase, recordId]);

  // Enlace con respaldo incluido para compartir por WhatsApp (funciona incluso sin internet a DB)
  const shareableCarnetUrl = useMemo(() => {
    if (savedInCloud) return publicQrUrl;
    const fb = encodeOilRecordFallback(currentRecord);
    return fb ? `${publicQrUrl}?d=${fb}` : publicQrUrl;
  }, [publicQrUrl, savedInCloud, currentRecord]);

  // Generar códigos QR de alta nitidez (nivel M, margen limpio para lectores de celular en stickers pequeños)
  useEffect(() => {
    let active = true;
    async function buildQr() {
      try {
        const light = await QRCode.toDataURL(publicQrUrl, {
          errorCorrectionLevel: "M",
          margin: 1,
          width: 420,
          color: {
            dark: "#061124",
            light: "#ffffff",
          },
        });
        const dark = await QRCode.toDataURL(publicQrUrl, {
          errorCorrectionLevel: "M",
          margin: 1,
          width: 420,
          color: {
            dark: "#000000",
            light: "#ffffff",
          },
        });
        if (active) {
          setQrDataLightUrl(light);
          setQrDataDarkUrl(dark);
        }
      } catch (e) {
        console.error("Error generando QR:", e);
      }
    }
    buildQr();
    return () => {
      active = false;
    };
  }, [publicQrUrl]);

  // Si modifica algún campo tras haber guardado, marcamos que hay cambios por sincronizar
  useEffect(() => {
    setSavedInCloud(false);
  }, [
    clienteNombre,
    clienteTelefono,
    patente,
    vehiculoMarcaModelo,
    vehiculoAnio,
    vehiculoColor,
    kmActualStr,
    intervaloKm,
    proximoKmManual,
    fechaCambio,
    proximaFecha,
    tipoAceite,
    marcaAceite,
    litrosAceite,
    filtroAceite,
    filtroAire,
    filtroCabina,
    filtroCombustible,
    revisionNiveles,
    observaciones,
  ]);

  // Autocompletar datos del vehículo si escribe una patente que ya visitó el taller antes
  const handlePatenteBlur = () => {
    const clean = patente.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
    if (!clean || clean.length < 4) return;
    const prev = historial.find(
      (h) => h.patente.replace(/[^a-zA-Z0-9]/g, "").toUpperCase() === clean
    );
    if (prev) {
      if (!vehiculoMarcaModelo && prev.vehiculoMarcaModelo) setVehiculoMarcaModelo(prev.vehiculoMarcaModelo);
      if (!vehiculoAnio && prev.vehiculoAnio) setVehiculoAnio(prev.vehiculoAnio);
      if (!vehiculoColor && prev.vehiculoColor) setVehiculoColor(prev.vehiculoColor);
      if (!clienteNombre && prev.clienteNombre) setClienteNombre(prev.clienteNombre);
      if (!clienteTelefono && prev.clienteTelefono) setClienteTelefono(prev.clienteTelefono);
      if (prev.tipoAceite) setTipoAceite(prev.tipoAceite);
      if (prev.marcaAceite) setMarcaAceite(prev.marcaAceite);
      if (prev.litrosAceite) setLitrosAceite(prev.litrosAceite);
      showToast(`⚡ Vehículo reconocido (${prev.vehiculoMarcaModelo}). Datos autocompletados.`);
    }
  };

  // Guardar en Supabase para que el QR quede 100% activo en la nube
  const persistCurrentRecord = async (silent = false): Promise<boolean> => {
    setSaving(true);
    const res = await saveOilChangeRecord(currentSlug, currentRecord);
    setSaving(false);
    if (res.success) {
      setSavedInCloud(true);
      const updatedHist = await fetchOilChangeHistory(currentSlug);
      setHistorial(updatedHist);
      if (!silent) {
        showToast("✅ ¡Servicio guardado y QR activado en la nube!");
      }
      return true;
    } else {
      if (!silent) {
        showToast(`⚠️ Guardado localmente (${res.error || "revisar conexión"})`);
      }
      return false;
    }
  };

  // Imprimir PDF A4 o Sticker Térmico (guarda automáticamente antes de imprimir para que el QR impreso funcione siempre)
  const handlePrintOutput = async (targetMode: "pdf" | "sticker") => {
    setPrintMode(targetMode);
    if (!savedInCloud) {
      await persistCurrentRecord(true);
    }
    setTimeout(() => {
      if (typeof window !== "undefined") {
        window.print();
      }
    }, 120);
  };

  // Exportar el Sticker como imagen PNG de alta resolución (300 DPI) por si la app de la impresora Bluetooth (Niimbot / Phomemo / Nelko) pide cargar imagen desde el celular
  const handleDownloadStickerPng = async () => {
    if (!savedInCloud) {
      await persistCurrentRecord(true);
    }
    try {
      const sizeObj = STICKER_SIZES.find((s) => s.id === stickerSize) || STICKER_SIZES[0];
      // Escala 12 px por mm (~305 DPI reales para impresora térmica)
      const scale = 12;
      const W = sizeObj.widthMm * scale;
      const H = sizeObj.heightMm * scale;

      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const isDark = stickerTheme === "dark";
      ctx.fillStyle = isDark ? "#070d19" : "#ffffff";
      ctx.fillRect(0, 0, W, H);

      // Borde
      ctx.strokeStyle = isDark ? "#38bdf8" : "#0f172a";
      ctx.lineWidth = Math.max(3, Math.round(W * 0.006));
      ctx.strokeRect(10, 10, W - 20, H - 20);

      // Cargar logo y QR
      const loadImg = (src: string) =>
        new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = src;
        });

      const qrImg = await loadImg(qrDataDarkUrl || qrDataLightUrl);
      let logoImg: HTMLImageElement | null = null;
      if (isTheZone) {
        try {
          logoImg = await loadImg("/logo/the-zone-logo.png");
        } catch {}
      }

      const pad = Math.round(W * 0.045);
      const headerH = Math.round(H * 0.24);

      // Barra superior
      ctx.fillStyle = isDark ? "#0d1b36" : "#071124";
      ctx.fillRect(12, 12, W - 24, headerH);

      if (logoImg) {
        const lh = headerH - 12;
        const lw = (logoImg.width / logoImg.height) * lh;
        ctx.drawImage(logoImg, pad, 18, lw, lh);
      } else {
        ctx.fillStyle = "#ffffff";
        ctx.font = `900 ${Math.round(headerH * 0.36)}px sans-serif`;
        ctx.fillText((biz.nombre || "THE ZONE").toUpperCase(), pad, 18 + headerH * 0.55);
      }

      // Derecha del header: Patente / Placas
      ctx.textAlign = "right";
      ctx.fillStyle = "#38bdf8";
      ctx.font = `bold ${Math.round(headerH * 0.22)}px sans-serif`;
      ctx.fillText(isMx ? "PLACAS / PATENTE" : "PATENTE", W - pad, 16 + headerH * 0.35);
      ctx.fillStyle = "#ffffff";
      ctx.font = `900 ${Math.round(headerH * 0.38)}px monospace`;
      ctx.fillText(patente.trim().toUpperCase() || "S/PLACA", W - pad, 16 + headerH * 0.78);
      ctx.textAlign = "left";

      // Cuerpo: Izquierda datos, Derecha QR
      const bodyTop = 18 + headerH + Math.round(H * 0.03);
      const bodyH = H - bodyTop - 18;
      const qrSize = Math.min(Math.round(bodyH * 0.82), Math.round(W * 0.34));
      const qrX = W - pad - qrSize;
      const qrY = bodyTop + Math.round((bodyH - qrSize) / 2) - 8;

      // Marco blanco para el QR
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(qrX - 6, qrY - 6, qrSize + 12, qrSize + 12);
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 2;
      ctx.strokeRect(qrX - 6, qrY - 6, qrSize + 12, qrSize + 12);
      ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

      ctx.textAlign = "center";
      ctx.fillStyle = isDark ? "#7dd3fc" : "#0f172a";
      ctx.font = `bold ${Math.max(13, Math.round(H * 0.035))}px sans-serif`;
      ctx.fillText("ESCANEA TU HISTORIAL", qrX + qrSize / 2, qrY + qrSize + Math.round(H * 0.048));
      ctx.textAlign = "left";

      // Textos a la izquierda
      const textMaxW = qrX - pad - 16;
      const fgMain = isDark ? "#ffffff" : "#0f172a";
      const fgMuted = isDark ? "#94a3b8" : "#475569";
      const fgAccent = isDark ? "#38bdf8" : "#0284c7";

      let yCursor = bodyTop + Math.round(H * 0.055);
      ctx.fillStyle = fgMuted;
      ctx.font = `bold ${Math.round(H * 0.036)}px sans-serif`;
      ctx.fillText(
        `${vehiculoMarcaModelo.trim() || "Vehículo"}${vehiculoAnio ? " " + vehiculoAnio : ""} • ${tipoAceite || "Sintético"}`.slice(0, 38),
        pad,
        yCursor,
        textMaxW
      );

      yCursor += Math.round(H * 0.075);
      ctx.fillStyle = fgMuted;
      ctx.font = `bold ${Math.round(H * 0.033)}px sans-serif`;
      ctx.fillText(`SERVICIO ACTUAL (${formatFechaVisual(fechaCambio)}):`, pad, yCursor, textMaxW);

      yCursor += Math.round(H * 0.075);
      ctx.fillStyle = fgMain;
      ctx.font = `900 ${Math.round(H * 0.062)}px monospace`;
      ctx.fillText(`${formatKm(kmActualNum)} KM`, pad, yCursor, textMaxW);

      // Caja destacada Próximo Cambio
      yCursor += Math.round(H * 0.045);
      const boxH = Math.round(H * 0.24);
      ctx.fillStyle = isDark ? "#0c213d" : "#f1f5f9";
      ctx.fillRect(pad, yCursor, textMaxW, boxH);
      ctx.strokeStyle = fgAccent;
      ctx.lineWidth = 3;
      ctx.strokeRect(pad, yCursor, textMaxW, boxH);

      ctx.fillStyle = fgAccent;
      ctx.font = `900 ${Math.round(H * 0.036)}px sans-serif`;
      ctx.fillText("PRÓXIMO CAMBIO DE ACEITE:", pad + 12, yCursor + Math.round(boxH * 0.34), textMaxW - 24);

      ctx.fillStyle = fgMain;
      ctx.font = `900 ${Math.round(H * 0.078)}px monospace`;
      ctx.fillText(`${formatKm(proximoKmNum)} KM`, pad + 12, yCursor + Math.round(boxH * 0.78), textMaxW - 24);

      yCursor += boxH + Math.round(H * 0.065);
      ctx.fillStyle = fgMuted;
      ctx.font = `bold ${Math.round(H * 0.033)}px sans-serif`;
      ctx.fillText(
        `O antes del ${formatFechaVisual(proximaFecha)} • Tel: ${biz.telefono || "444 234 6440"}`,
        pad,
        yCursor,
        textMaxW
      );

      const url = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      const cleanPlate = (patente || "AUTO").replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
      a.href = url;
      a.download = `Sticker_QR_${cleanPlate}_${recordId}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast("🏷️ ¡Imagen del Sticker HD descargada lista para tu impresora de etiquetas!");
    } catch (e) {
      console.error("Error exportando PNG de sticker:", e);
      showToast("⚠️ No se pudo descargar la imagen del sticker.");
    }
  };

  // Mensaje de WhatsApp listo para enviar al cliente junto con el PDF y su enlace QR interactivo
  const mensajeWhatsApp = useMemo(() => {
    const saludo = clienteNombre.trim() ? `¡Hola *${clienteNombre.trim()}*! 👋` : "¡Hola! 👋";
    const autoTxt = [vehiculoMarcaModelo.trim(), vehiculoAnio.trim(), vehiculoColor.trim()]
      .filter(Boolean)
      .join(" ") || "tu vehículo";
    const placaLabel = isMx ? "Placas" : "Patente";
    const placaVal = patente.trim().toUpperCase() || "S/D";

    const checklistItems = [
      filtroAceite ? "✔️ Filtro de aceite nuevo" : null,
      filtroAire ? "✔️ Filtro de aire de motor" : null,
      filtroCabina ? "✔️ Filtro de cabina / A/C" : null,
      filtroCombustible ? "✔️ Filtro de combustible" : null,
      revisionNiveles ? "✔️ Revisión de niveles y puntos de seguridad" : null,
    ]
      .filter(Boolean)
      .join("\n");

    return [
      `${saludo} Te compartimos el *Certificado Digital de Cambio de Aceite y Mantenimiento* de *${biz.nombre || "The Zone Car Detailing"}*:`,
      "",
      `🚘 *Vehículo:* ${autoTxt}`,
      `🪪 *${placaLabel}:* \`${placaVal}\``,
      `🛢️ *Aceite aplicado:* ${marcaAceite.trim() ? `${marcaAceite.trim()} ` : ""}${tipoAceite.trim() || "Sintético"}${litrosAceite.trim() ? ` (${litrosAceite.trim()})` : ""}`,
      "",
      `📍 *Kilometraje de entrega (${formatFechaVisual(fechaCambio)}):* *${formatKm(kmActualNum)} km*`,
      `🔔 *Próximo cambio sugerido (+${formatKm(intervaloKm)} km):* *${formatKm(proximoKmNum)} km* _(o el ${formatFechaVisual(proximaFecha)})_`,
      checklistItems ? `\n🛠️ *Incluyó:*\n${checklistItems}` : null,
      observaciones.trim() ? `\n📝 *Notas técnicas:* _${observaciones.trim()}_` : null,
      "",
      `📲 *Tu Carnet Digital QR (consúltalo cuando quieras):*`,
      shareableCarnetUrl,
      "",
      `_(También te adjuntamos tu comprobante en PDF por aquí. ¡Muchas gracias por tu confianza!)_ 🚗✨`,
    ]
      .filter((l) => l !== null)
      .join("\n");
  }, [
    clienteNombre,
    vehiculoMarcaModelo,
    vehiculoAnio,
    vehiculoColor,
    isMx,
    patente,
    biz.nombre,
    marcaAceite,
    tipoAceite,
    litrosAceite,
    fechaCambio,
    kmActualNum,
    intervaloKm,
    proximoKmNum,
    proximaFecha,
    filtroAceite,
    filtroAire,
    filtroCabina,
    filtroCombustible,
    revisionNiveles,
    observaciones,
    shareableCarnetUrl,
  ]);

  const handleEnviarWhatsApp = async () => {
    if (!savedInCloud) {
      await persistCurrentRecord(true);
    }
    const cleanPhone = cleanClientWhatsApp(clienteTelefono, isMx);
    const encoded = encodeURIComponent(mensajeWhatsApp);
    const url = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`;
    window.open(url, "_blank");
  };

  const handleCopiarWhatsApp = async () => {
    if (!savedInCloud) {
      await persistCurrentRecord(true);
    }
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(mensajeWhatsApp);
      setCopiedMsg(true);
      showToast("📋 ¡Mensaje y link del Carnet QR copiados para WhatsApp!");
      setTimeout(() => setCopiedMsg(false), 2500);
    }
  };

  const handleNuevoServicio = () => {
    setRecordId(generateRecordId());
    setFolio(generateFolio());
    setClienteNombre("");
    setClienteTelefono("");
    setPatente("");
    setVehiculoMarcaModelo("");
    setVehiculoAnio("");
    setVehiculoColor("");
    setKmActualStr("");
    setProximoKmManual("");
    setIntervaloKm(10000);
    const hoy = getTodayIso();
    setFechaCambio(hoy);
    setProximaFecha(addMonthsIso(hoy, mesesProximo));
    setObservaciones("");
    setSavedInCloud(false);
    showToast("✨ Formulario limpio para un nuevo vehículo.");
  };

  const handleCargarRegistro = (rec: OilChangeRecord) => {
    setRecordId(rec.id);
    setFolio(rec.folio);
    setClienteNombre(rec.clienteNombre);
    setClienteTelefono(rec.clienteTelefono);
    setPatente(rec.patente);
    setVehiculoMarcaModelo(rec.vehiculoMarcaModelo);
    setVehiculoAnio(rec.vehiculoAnio);
    setVehiculoColor(rec.vehiculoColor);
    setKmActualStr(rec.kmActual ? String(rec.kmActual) : "");
    setIntervaloKm(rec.intervaloKm || 10000);
    setProximoKmManual(rec.proximoKm ? String(rec.proximoKm) : "");
    setFechaCambio(rec.fechaCambio);
    setProximaFecha(rec.proximaFecha);
    setTipoAceite(rec.tipoAceite);
    setMarcaAceite(rec.marcaAceite);
    setLitrosAceite(rec.litrosAceite);
    setFiltroAceite(rec.filtroAceite);
    setFiltroAire(rec.filtroAire);
    setFiltroCabina(rec.filtroCabina);
    setFiltroCombustible(rec.filtroCombustible);
    setRevisionNiveles(rec.revisionNiveles);
    setObservaciones(rec.observaciones);
    setTimeout(() => setSavedInCloud(true), 50);
    setPreviewTab("sticker");
    showToast(`📂 Cargado registro ${rec.patente || rec.folio}`);
  };

  const handleEliminarRegistro = async (rec: OilChangeRecord) => {
    if (!confirm(`¿Eliminar el registro de ${rec.vehiculoMarcaModelo || rec.patente} (${rec.id})?`)) return;
    await deleteOilChangeRecord(currentSlug, rec.id);
    const updated = await fetchOilChangeHistory(currentSlug);
    setHistorial(updated);
    showToast("🗑️ Registro eliminado.");
  };

  const historialFiltrado = useMemo(() => {
    const q = busquedaHistorial.trim().toLowerCase();
    if (!q) return historial;
    return historial.filter(
      (r) =>
        (r.patente || "").toLowerCase().includes(q) ||
        (r.clienteNombre || "").toLowerCase().includes(q) ||
        (r.vehiculoMarcaModelo || "").toLowerCase().includes(q) ||
        (r.id || "").toLowerCase().includes(q)
    );
  }, [historial, busquedaHistorial]);

  const activeStickerDims = useMemo(
    () => STICKER_SIZES.find((s) => s.id === stickerSize) || STICKER_SIZES[0],
    [stickerSize]
  );

  // Regla CSS @page dinámica según si está imprimiendo el PDF A4 o el Sticker en impresora de etiquetas
  const dynamicPrintCss = useMemo(() => {
    if (printMode === "sticker") {
      return `
        @media print {
          @page {
            size: ${activeStickerDims.widthMm}mm ${activeStickerDims.heightMm}mm;
            margin: 0mm !important;
          }
          html, body {
            width: ${activeStickerDims.widthMm}mm !important;
            height: ${activeStickerDims.heightMm}mm !important;
            margin: 0 !important;
            padding: 0 !important;
            background: ${stickerTheme === "dark" ? "#070d19" : "#ffffff"} !important;
            overflow: hidden !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .screen-only, .print-pdf-only {
            display: none !important;
          }
          .print-sticker-only {
            display: flex !important;
            width: ${activeStickerDims.widthMm}mm !important;
            height: ${activeStickerDims.heightMm}mm !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: hidden !important;
            page-break-after: avoid !important;
            break-inside: avoid !important;
          }
        }
      `;
    }
    return `
      @media print {
        @page {
          size: A4 portrait;
          margin: 10mm 12mm;
        }
        html, body {
          background: #ffffff !important;
          color: #0f172a !important;
          margin: 0 !important;
          padding: 0 !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        .screen-only, .print-sticker-only {
          display: none !important;
        }
        .print-pdf-only {
          display: block !important;
          width: 100% !important;
          background: #ffffff !important;
          color: #0f172a !important;
        }
      }
    `;
  }, [printMode, activeStickerDims, stickerTheme]);

  return (
    <div className="admin-scope min-h-screen bg-[#050912] text-slate-100 font-sans selection:bg-sky-500/30 selection:text-sky-200 pb-24 print:min-h-0 print:p-0 print:m-0 print:bg-white">
      <style dangerouslySetInnerHTML={{ __html: dynamicPrintCss }} />

      {/* Toast */}
      {toastMsg && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-[#0c1629] border border-sky-400/50 text-white px-5 py-3 rounded-2xl shadow-[0_10px_35px_rgba(0,102,255,0.4)] flex items-center gap-2.5 text-xs sm:text-sm font-semibold backdrop-blur-md screen-only">
          <span>{toastMsg}</span>
        </div>
      )}

      {/* =========================================================================
          INTERFAZ DE PANTALLA (FORMULARIO + VISTAS PREVIAS INTERACTIVAS)
         ========================================================================= */}
      <div className="screen-only">
        {/* Top Header con Logo de The Zone */}
        <header className="sticky top-0 z-40 bg-[#060b16]/90 backdrop-blur-xl border-b border-sky-500/20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              {isTheZone ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src="/logo/the-zone-logo.png"
                  alt={biz.nombre}
                  className="h-11 sm:h-13 w-auto object-contain shrink-0 drop-shadow-[0_4px_14px_rgba(0,102,255,0.5)]"
                />
              ) : (
                <div className="w-11 h-11 rounded-2xl bg-sky-500/15 border border-sky-400/40 flex items-center justify-center text-sky-400 shrink-0">
                  <FaOilCan className="size-5" />
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-base sm:text-lg font-extrabold text-white truncate">
                    Control de Cambio de Aceite & Sticker QR
                  </h1>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/35 text-sky-300">
                    {recordId}
                  </span>
                </div>
                <p className="text-xs text-slate-400 truncate">
                  {biz.nombre} · Genera el PDF para WhatsApp y la etiqueta QR para pegar en el auto
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleNuevoServicio}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#0e1729] hover:bg-[#15223b] border border-white/10 hover:border-sky-400/40 text-slate-200 transition flex items-center gap-1.5 cursor-pointer"
              >
                <FaPlus className="size-3 text-sky-400" />
                <span>Nuevo Auto</span>
              </button>

              <button
                type="button"
                onClick={() => persistCurrentRecord(false)}
                disabled={saving}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 cursor-pointer ${
                  savedInCloud
                    ? "bg-emerald-500/20 border border-emerald-400/40 text-emerald-300"
                    : "btn-thezone text-white"
                }`}
              >
                {saving ? (
                  <FaSyncAlt className="size-3 animate-spin" />
                ) : savedInCloud ? (
                  <FaCheck className="size-3" />
                ) : (
                  <FaQrcode className="size-3.5" />
                )}
                <span>{saving ? "Guardando..." : savedInCloud ? "QR Activo en Nube" : "Guardar & Activar QR"}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Layout Principal 2 Columnas */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* COLUMNA IZQUIERDA: FORMULARIO DE CARGA RÁPIDA (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            {/* 1. DATOS DEL VEHÍCULO Y PATENTE */}
            <section className="bg-[#0a1120] border border-sky-500/20 rounded-3xl p-5 sm:p-6 space-y-4 shadow-[0_10px_30px_rgba(0,0,0,0.45)]">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-400">
                    <FaCar className="size-4" />
                  </div>
                  <div>
                    <h2 className="text-sm sm:text-base font-extrabold text-white">
                      1. Datos del Auto & {isMx ? "Placas / Patente" : "Patente"}
                    </h2>
                    <p className="text-[11px] text-slate-400">
                      Si el auto ya vino antes, al escribir la patente se rellenan solos sus datos.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                <div className="sm:col-span-5">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-sky-300 mb-1.5">
                    {isMx ? "Placas / Patente *" : "Patente / Dominio *"}
                  </label>
                  <input
                    type="text"
                    value={patente}
                    onChange={(e) => setPatente(e.target.value.toUpperCase())}
                    onBlur={handlePatenteBlur}
                    placeholder={isMx ? "Ej: VDE-482-B" : "Ej: AF 123 CD"}
                    className="w-full bg-[#060b14] border-2 border-sky-500/40 focus:border-sky-400 rounded-xl px-3.5 py-2.5 text-base font-mono font-black tracking-widest text-white uppercase placeholder:text-slate-600 placeholder:font-normal placeholder:tracking-normal focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-7">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    Marca y Modelo del Auto *
                  </label>
                  <input
                    type="text"
                    value={vehiculoMarcaModelo}
                    onChange={(e) => setVehiculoMarcaModelo(e.target.value)}
                    placeholder="Ej: Mazda 3 Sedán / VW Jetta / Hilux"
                    className="w-full bg-[#060b14] border border-white/15 focus:border-sky-400 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-4">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Año
                  </label>
                  <input
                    type="text"
                    value={vehiculoAnio}
                    onChange={(e) => setVehiculoAnio(e.target.value)}
                    placeholder="Ej: 2022"
                    className="w-full bg-[#060b14] border border-white/15 focus:border-sky-400 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-8">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Color / Motor (Opcional)
                  </label>
                  <input
                    type="text"
                    value={vehiculoColor}
                    onChange={(e) => setVehiculoColor(e.target.value)}
                    placeholder="Ej: Gris Oxford · 2.5L Turbo"
                    className="w-full bg-[#060b14] border border-white/15 focus:border-sky-400 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:outline-none"
                  />
                </div>
              </div>
            </section>

            {/* 2. DATOS DEL CLIENTE */}
            <section className="bg-[#0a1120] border border-sky-500/20 rounded-3xl p-5 sm:p-6 space-y-4 shadow-[0_10px_30px_rgba(0,0,0,0.45)]">
              <div className="flex items-center gap-2.5 border-b border-white/10 pb-3">
                <div className="p-2 rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-400">
                  <FaUser className="size-4" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-white">
                    2. Datos del Cliente
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Para personalizar el certificado PDF y abrir su chat de WhatsApp en 1 clic.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    Nombre del Cliente
                  </label>
                  <input
                    type="text"
                    value={clienteNombre}
                    onChange={(e) => setClienteNombre(e.target.value)}
                    placeholder="Ej: Carlos Hernández"
                    className="w-full bg-[#060b14] border border-white/15 focus:border-sky-400 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    WhatsApp / Teléfono del Cliente
                  </label>
                  <input
                    type="tel"
                    value={clienteTelefono}
                    onChange={(e) => setClienteTelefono(e.target.value)}
                    placeholder={isMx ? "Ej: 444 123 4567" : "Ej: 11 5544 3322"}
                    className="w-full bg-[#060b14] border border-white/15 focus:border-sky-400 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:outline-none"
                  />
                </div>
              </div>
            </section>

            {/* 3. KILOMETRAJE Y PRÓXIMA RENOVACIÓN (10.000 KM) */}
            <section className="bg-[#0a1120] border border-sky-500/25 rounded-3xl p-5 sm:p-6 space-y-4 shadow-[0_10px_30px_rgba(0,0,0,0.45)]">
              <div className="flex items-center gap-2.5 border-b border-white/10 pb-3">
                <div className="p-2 rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-400">
                  <FaTachometerAlt className="size-4" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-white">
                    3. Kilometraje & Próximo Cambio de Aceite
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Calcula automáticamente a qué kilometraje y fecha le toca renovar el cambio.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-sky-300 mb-1.5">
                    Kilómetros al entregar el auto *
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={kmActualStr}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, "");
                        setKmActualStr(digits);
                        setProximoKmManual("");
                      }}
                      placeholder="Ej: 65000"
                      className="w-full bg-[#060b14] border-2 border-sky-500/40 focus:border-sky-400 rounded-xl pl-3.5 pr-12 py-2.5 text-base font-mono font-black text-white placeholder:text-slate-600 focus:outline-none"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                      KM
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    Renovar cada (Intervalo)
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[5000, 7500, 10000, 15000].map((km) => {
                      const active = intervaloKm === km && !proximoKmManual;
                      return (
                        <button
                          key={km}
                          type="button"
                          onClick={() => {
                            setIntervaloKm(km);
                            setProximoKmManual("");
                          }}
                          className={`py-2.5 px-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                            active
                              ? "bg-sky-500/25 border-sky-400 text-white shadow-[0_0_12px_rgba(56,189,248,0.35)]"
                              : "bg-[#060b14] border-white/10 text-slate-300 hover:border-sky-500/40"
                          }`}
                        >
                          +{km / 1000}k km
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Tarjeta visual con el resultado del Próximo Cambio + Fechas */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div className="bg-gradient-to-br from-sky-950/60 to-blue-950/40 border border-sky-400/40 rounded-2xl p-3.5">
                  <label className="block text-[10px] font-extrabold uppercase tracking-wider text-sky-300 mb-1">
                    🔔 Próximo Cambio (KM)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={proximoKmManual !== "" ? proximoKmManual : String(proximoKmNum)}
                    onChange={(e) => setProximoKmManual(e.target.value.replace(/\D/g, ""))}
                    className="w-full bg-transparent text-lg font-mono font-black text-white focus:outline-none border-b border-sky-400/30 focus:border-sky-300"
                  />
                  <span className="text-[10px] text-sky-200/70 mt-1 block">
                    {formatKm(proximoKmNum)} km (editable)
                  </span>
                </div>

                <div className="bg-[#060b14] border border-white/10 rounded-2xl p-3.5">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    📅 Fecha del Cambio
                  </label>
                  <input
                    type="date"
                    value={fechaCambio}
                    onChange={(e) => setFechaCambio(e.target.value)}
                    className="w-full bg-transparent text-sm font-bold text-white focus:outline-none [color-scheme:dark]"
                  />
                </div>

                <div className="bg-[#060b14] border border-white/10 rounded-2xl p-3.5">
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                      🗓️ Fecha Sugerida
                    </label>
                    <div className="flex gap-1">
                      {[6, 12].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setMesesProximo(m)}
                          className={`text-[9px] font-bold px-1.5 py-0.5 rounded cursor-pointer ${
                            mesesProximo === m
                              ? "bg-emerald-500/25 text-emerald-300 border border-emerald-400/40"
                              : "bg-white/5 text-slate-400"
                          }`}
                        >
                          +{m}m
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type="date"
                    value={proximaFecha}
                    onChange={(e) => setProximaFecha(e.target.value)}
                    className="w-full bg-transparent text-sm font-bold text-white focus:outline-none [color-scheme:dark]"
                  />
                </div>
              </div>
            </section>

            {/* 4. ESPECIFICACIONES DEL ACEITE Y FILTROS CAMBIADOS */}
            <section className="bg-[#0a1120] border border-sky-500/20 rounded-3xl p-5 sm:p-6 space-y-4 shadow-[0_10px_30px_rgba(0,0,0,0.45)]">
              <div className="flex items-center gap-2.5 border-b border-white/10 pb-3">
                <div className="p-2 rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-400">
                  <FaOilCan className="size-4" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-white">
                    4. Aceite Utilizado, Filtros & Notas
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Todo este detalle aparece cuando el cliente escanea el QR de su sticker o abre el PDF.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                <div className="sm:col-span-5">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    Viscosidad / Tipo de Aceite
                  </label>
                  <input
                    type="text"
                    list="viscosidades-list"
                    value={tipoAceite}
                    onChange={(e) => setTipoAceite(e.target.value)}
                    placeholder="Ej: 5W-30 Sintético"
                    className="w-full bg-[#060b14] border border-white/15 focus:border-sky-400 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none"
                  />
                  <datalist id="viscosidades-list">
                    {VISCOSIDADES_SUGERIDAS.map((v) => (
                      <option key={v} value={v} />
                    ))}
                  </datalist>
                </div>

                <div className="sm:col-span-4">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    Marca de Aceite
                  </label>
                  <input
                    type="text"
                    list="marcas-aceite-list"
                    value={marcaAceite}
                    onChange={(e) => setMarcaAceite(e.target.value)}
                    placeholder="Ej: Mobil 1"
                    className="w-full bg-[#060b14] border border-white/15 focus:border-sky-400 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none"
                  />
                  <datalist id="marcas-aceite-list">
                    {MARCAS_ACEITE_SUGERIDAS.map((m) => (
                      <option key={m} value={m} />
                    ))}
                  </datalist>
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    Cantidad
                  </label>
                  <input
                    type="text"
                    value={litrosAceite}
                    onChange={(e) => setLitrosAceite(e.target.value)}
                    placeholder="Ej: 4.5 L"
                    className="w-full bg-[#060b14] border border-white/15 focus:border-sky-400 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Chips rápidos de viscosidad */}
              <div className="flex flex-wrap gap-1.5">
                {["0W-20 Sintético", "5W-30 Sintético", "5W-40 Sintético", "10W-40 Semisintético", "15W-40"].map(
                  (v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setTipoAceite(v)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                        tipoAceite === v
                          ? "bg-sky-500/20 border-sky-400 text-sky-200"
                          : "bg-white/5 border-white/10 text-slate-400 hover:text-white"
                      }`}
                    >
                      {v}
                    </button>
                  )
                )}
              </div>

              {/* Checkboxes de filtros */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-2">
                  Componentes reemplazados / revisados
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { label: "Filtro de Aceite", state: filtroAceite, setter: setFiltroAceite },
                    { label: "Filtro de Aire Motor", state: filtroAire, setter: setFiltroAire },
                    { label: "Filtro de Cabina A/C", state: filtroCabina, setter: setFiltroCabina },
                    { label: "Filtro Combustible", state: filtroCombustible, setter: setFiltroCombustible },
                    { label: "Revisión de Niveles", state: revisionNiveles, setter: setRevisionNiveles },
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => item.setter(!item.state)}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-bold text-left transition cursor-pointer ${
                        item.state
                          ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-300"
                          : "bg-[#060b14] border-white/10 text-slate-400 hover:border-white/20"
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center text-[10px] shrink-0 ${
                          item.state ? "bg-emerald-400 text-black font-black" : "border border-slate-600"
                        }`}
                      >
                        {item.state ? "✓" : ""}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Observaciones o Recomendaciones para el Cliente (Opcional)
                </label>
                <textarea
                  rows={2}
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.target.value)}
                  placeholder="Ej: Balatas delanteras al 40%, se sugiere revisar en el próximo servicio."
                  className="w-full bg-[#060b14] border border-white/15 focus:border-sky-400 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-slate-600 focus:outline-none resize-none"
                />
              </div>
            </section>
          </div>

          {/* COLUMNA DERECHA: LAS 2 SALIDAS (OPCIÓN 1 PDF WHATSAPP + OPCIÓN 2 STICKER QR) (5 cols) */}
          <div className="lg:col-span-5 space-y-5">
            {/* CAJA DE ACCIONES PRINCIPALES (LAS 2 OPCIONES PEDIDAS) */}
            <div className="bg-gradient-to-b from-[#0d182e] to-[#09101f] border border-sky-400/35 rounded-3xl p-5 space-y-4 shadow-[0_14px_40px_rgba(0,102,255,0.22)]">
              <div className="flex items-center justify-between">
                <span className="section-badge-thezone text-[10px]">Listo para entregar</span>
                <a
                  href={shareableCarnetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-300 hover:text-sky-200 underline underline-offset-4"
                >
                  <span>Probar escaneo QR</span>
                  <FaExternalLinkAlt className="size-2.5" />
                </a>
              </div>

              {/* OPCIÓN 1: PDF + WHATSAPP */}
              <div className="bg-[#060c18]/90 border border-white/10 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                    <FaWhatsapp className="size-4" />
                    Opción 1 · Enviar al Cliente por WhatsApp
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Descarga el Certificado PDF A4 con tu logo y mándalo por WhatsApp junto con el enlace directo a su Carnet QR.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handlePrintOutput("pdf")}
                    className="w-full py-3 px-3 rounded-xl font-extrabold text-xs bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-200 hover:text-white transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <FaFilePdf className="size-4 text-rose-400 shrink-0" />
                    <span>1. Descargar PDF</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleEnviarWhatsApp}
                    className="w-full py-3 px-3 rounded-xl font-extrabold text-xs bg-emerald-500 hover:bg-emerald-400 text-neutral-950 transition flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/50 cursor-pointer"
                  >
                    <FaWhatsapp className="size-4 shrink-0" />
                    <span>2. Enviar WhatsApp</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={handleCopiarWhatsApp}
                  className="w-full py-2 rounded-lg text-[11px] font-bold bg-white/5 hover:bg-white/10 text-slate-300 transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedMsg ? <FaCheck className="text-emerald-400" /> : <FaCopy />}
                  <span>{copiedMsg ? "¡Texto copiado!" : "Copiar mensaje con link del QR"}</span>
                </button>
              </div>

              {/* OPCIÓN 2: STICKER / TARJETITA QR PARA IMPRESORA DE ETIQUETAS */}
              <div className="bg-[#060c18]/90 border border-sky-400/30 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                    <FaQrcode className="size-4 text-sky-400" />
                    Opción 2 · Imprimir Sticker / Tarjetita QR
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Formato exacto para impresora de etiquetas/stickers térmicos o a color. El cliente lo pega en el parabrisas y al escanear ve toda su ficha.
                </p>

                {/* Selector de medida de etiqueta */}
                <div className="grid grid-cols-2 gap-1.5">
                  {STICKER_SIZES.map((sz) => (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => setStickerSize(sz.id)}
                      className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                        stickerSize === sz.id
                          ? "bg-sky-500/20 border-sky-400 text-white"
                          : "bg-[#0a1222] border-white/10 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      <div className="text-[11px] font-extrabold">{sz.label}</div>
                      <div className="text-[9.5px] opacity-75 truncate">{sz.desc}</div>
                    </button>
                  ))}
                </div>

                {/* Selector Fondo Blanco (Térmica) vs Oscuro (Color/Tarjeta) */}
                <div className="flex items-center justify-between gap-2 bg-[#0a1222] p-1.5 rounded-xl border border-white/10 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setStickerTheme("light")}
                    className={`flex-1 py-1.5 rounded-lg font-bold transition cursor-pointer ${
                      stickerTheme === "light"
                        ? "bg-white text-slate-950 shadow"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    ⚪ Fondo Blanco (Térmica)
                  </button>
                  <button
                    type="button"
                    onClick={() => setStickerTheme("dark")}
                    className={`flex-1 py-1.5 rounded-lg font-bold transition cursor-pointer ${
                      stickerTheme === "dark"
                        ? "bg-sky-500 text-white shadow"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    🔵 Dark The Zone (Color)
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => handlePrintOutput("sticker")}
                    className="btn-thezone w-full py-3 px-3 rounded-xl font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <FaPrint className="size-3.5 shrink-0" />
                    <span>Imprimir Sticker</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadStickerPng}
                    className="btn-outline-thezone w-full py-3 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
                    title="Ideal para apps Bluetooth de impresoras portátiles (Niimbot, Phomemo, Zebra, Brother)"
                  >
                    <FaDownload className="size-3.5 shrink-0" />
                    <span>Descargar PNG HD</span>
                  </button>
                </div>
              </div>
            </div>

            {/* PESTAÑAS DE VISTA PREVIA EN VIVO + HISTORIAL */}
            <div className="bg-[#0a1120] border border-sky-500/20 rounded-3xl p-4 sm:p-5 space-y-4">
              <div className="grid grid-cols-3 gap-1.5 bg-[#060b14] p-1 rounded-2xl border border-white/10">
                <button
                  type="button"
                  onClick={() => setPreviewTab("sticker")}
                  className={`py-2 px-2 rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                    previewTab === "sticker"
                      ? "bg-sky-500/25 text-sky-200 border border-sky-400/40"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <FaQrcode className="size-3" />
                  <span>Sticker QR</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab("pdf")}
                  className={`py-2 px-2 rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                    previewTab === "pdf"
                      ? "bg-sky-500/25 text-sky-200 border border-sky-400/40"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <FaFilePdf className="size-3" />
                  <span>Vista WhatsApp</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab("historial")}
                  className={`py-2 px-2 rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                    previewTab === "historial"
                      ? "bg-sky-500/25 text-sky-200 border border-sky-400/40"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <FaHistory className="size-3" />
                  <span>Historial ({historial.length})</span>
                </button>
              </div>

              {/* VISTA PREVIA 1: TARJETITA / STICKER QR EN VIVO */}
              {previewTab === "sticker" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
                    <span>Vista previa real del Sticker ({activeStickerDims.widthMm}×{activeStickerDims.heightMm} mm)</span>
                    <span className="font-mono text-sky-300">{recordId}</span>
                  </div>

                  {/* Tarjeta Sticker Renderizada */}
                  <div
                    className={`rounded-2xl overflow-hidden border-2 shadow-2xl transition-colors ${
                      stickerTheme === "dark"
                        ? "bg-[#070d19] border-sky-400/70 text-white"
                        : "bg-white border-slate-900 text-slate-950"
                    }`}
                  >
                    {/* Franja superior con Logo de The Zone + Patente */}
                    <div className="bg-[#071124] text-white px-4 py-2.5 flex items-center justify-between gap-3 border-b border-sky-500/30">
                      <div className="flex items-center gap-2 min-w-0">
                        {isTheZone ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src="/logo/the-zone-logo.png"
                            alt={biz.nombre}
                            className="h-9 w-auto object-contain shrink-0"
                          />
                        ) : (
                          <span className="font-black text-sm tracking-wide uppercase truncate">
                            {biz.nombre}
                          </span>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <span className="block text-[9px] font-extrabold uppercase tracking-widest text-sky-400">
                          {isMx ? "PLACAS / PATENTE" : "PATENTE"}
                        </span>
                        <span className="block text-sm font-mono font-black tracking-wider text-white">
                          {patente.trim().toUpperCase() || "S/PLACA"}
                        </span>
                      </div>
                    </div>

                    {/* Cuerpo del Sticker */}
                    <div className="p-4 flex items-center justify-between gap-3">
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="text-[11px] font-bold truncate opacity-80">
                          {vehiculoMarcaModelo.trim() || "Vehículo"}{" "}
                          {vehiculoAnio.trim() ? `(${vehiculoAnio.trim()})` : ""} ·{" "}
                          {tipoAceite.trim() || "Sintético"}
                        </div>

                        <div>
                          <span
                            className={`block text-[9.5px] font-extrabold uppercase tracking-wider ${
                              stickerTheme === "dark" ? "text-slate-400" : "text-slate-500"
                            }`}
                          >
                            Entrega ({formatFechaVisual(fechaCambio)}):
                          </span>
                          <span className="block text-sm font-mono font-black">
                            {formatKm(kmActualNum)} KM
                          </span>
                        </div>

                        <div
                          className={`rounded-xl p-2.5 border-2 ${
                            stickerTheme === "dark"
                              ? "bg-sky-950/50 border-sky-400 text-white"
                              : "bg-slate-100 border-slate-900 text-slate-950"
                          }`}
                        >
                          <span
                            className={`block text-[9.5px] font-black uppercase tracking-wider ${
                              stickerTheme === "dark" ? "text-sky-300" : "text-sky-700"
                            }`}
                          >
                            🔔 PRÓXIMO CAMBIO:
                          </span>
                          <span className="block text-lg font-mono font-black leading-tight">
                            {formatKm(proximoKmNum)} KM
                          </span>
                          <span className="block text-[10px] font-bold opacity-80">
                            o el {formatFechaVisual(proximaFecha)}
                          </span>
                        </div>
                      </div>

                      {/* QR Derecha */}
                      <div className="shrink-0 flex flex-col items-center">
                        <div className="bg-white p-1.5 rounded-xl border border-slate-300 shadow-sm">
                          {qrDataDarkUrl ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={qrDataDarkUrl}
                              alt="QR Cambio de Aceite"
                              className="w-24 h-24 sm:w-28 sm:h-28 object-contain block"
                            />
                          ) : (
                            <div className="w-24 h-24 flex items-center justify-center text-xs text-slate-400">
                              QR...
                            </div>
                          )}
                        </div>
                        <span
                          className={`text-[9px] font-extrabold uppercase tracking-wider mt-1.5 text-center ${
                            stickerTheme === "dark" ? "text-sky-300" : "text-slate-800"
                          }`}
                        >
                          Escanea tu ficha
                        </span>
                      </div>
                    </div>

                    {/* Pie del sticker */}
                    <div
                      className={`px-4 py-1.5 text-[9.5px] font-bold flex items-center justify-between border-t ${
                        stickerTheme === "dark"
                          ? "bg-[#050912] border-white/10 text-slate-400"
                          : "bg-slate-50 border-slate-200 text-slate-600"
                      }`}
                    >
                      <span>Citas WhatsApp: {biz.telefono || "444 234 6440"}</span>
                      <span className="font-mono">{folio}</span>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-400 text-center leading-relaxed">
                    Al escanear este QR con cualquier celular se abre el{" "}
                    <strong className="text-sky-300">Carnet Digital personalizado de The Zone</strong> con todos los datos y botón para agendar su próximo cambio.
                  </p>
                </div>
              )}

              {/* VISTA PREVIA 2: MENSAJE DE WHATSAPP */}
              {previewTab === "pdf" && (
                <div className="space-y-3">
                  <div className="text-[11px] text-slate-400">
                    Vista previa del mensaje que recibe el cliente en su WhatsApp:
                  </div>
                  <div className="bg-[#0b141a] border border-[#202c33] rounded-2xl p-3.5">
                    <div className="bg-[#005c4b] text-neutral-100 rounded-xl rounded-tr-none p-3.5 text-xs leading-relaxed whitespace-pre-wrap break-words shadow">
                      {mensajeWhatsApp}
                    </div>
                  </div>
                </div>
              )}

              {/* VISTA PREVIA 3: HISTORIAL DE AUTOS Y PATENTES */}
              {previewTab === "historial" && (
                <div className="space-y-3">
                  <div className="relative">
                    <FaSearch className="size-3.5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={busquedaHistorial}
                      onChange={(e) => setBusquedaHistorial(e.target.value)}
                      placeholder="Buscar por patente, cliente o auto..."
                      className="w-full bg-[#060b14] border border-white/10 focus:border-sky-400 rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none"
                    />
                  </div>

                  {loading ? (
                    <div className="py-8 text-center text-xs text-slate-400">Cargando historial...</div>
                  ) : historialFiltrado.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400">
                      Todavía no hay cambios de aceite guardados.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                      {historialFiltrado.map((item) => (
                        <div
                          key={item.id}
                          className="bg-[#060b14] border border-white/10 hover:border-sky-400/40 rounded-2xl p-3 flex items-center justify-between gap-2 transition"
                        >
                          <button
                            type="button"
                            onClick={() => handleCargarRegistro(item)}
                            className="flex-1 min-w-0 text-left cursor-pointer"
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-mono font-black px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-400/30">
                                {item.patente || "S/P"}
                              </span>
                              <span className="text-xs font-bold text-white truncate">
                                {item.vehiculoMarcaModelo || "Vehículo"}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-1 truncate">
                              {item.clienteNombre || "Cliente"} · Entrega: {formatKm(item.kmActual)} km → Próx:{" "}
                              <strong className="text-sky-300">{formatKm(item.proximoKm)} km</strong>
                            </div>
                          </button>

                          <div className="flex items-center gap-1 shrink-0">
                            <a
                              href={`/carnet/${item.id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-2 rounded-lg bg-sky-500/15 text-sky-300 hover:bg-sky-500/25"
                              title="Abrir Carnet QR"
                            >
                              <FaExternalLinkAlt className="size-3" />
                            </a>
                            <button
                              type="button"
                              onClick={() => handleEliminarRegistro(item)}
                              className="p-2 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/25 cursor-pointer"
                              title="Eliminar"
                            >
                              <FaTrash className="size-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* =========================================================================
          SALIDA IMPRIMIBLE A: CERTIFICADO PDF A4 OFICIAL PARA ENVIAR POR WHATSAPP
         ========================================================================= */}
      <div className="print-pdf-only hidden bg-white text-slate-900 font-sans">
        {/* Encabezado oscuro premium con Logo de The Zone */}
        <div className="bg-[#071124] text-white rounded-2xl p-6 flex items-center justify-between gap-6 mb-5 border-b-4 border-sky-500">
          <div className="flex items-center gap-4">
            {isTheZone && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src="/logo/the-zone-logo.png"
                alt={biz.nombre}
                className="h-20 w-auto object-contain"
              />
            )}
            <div>
              <div className="text-[10px] font-extrabold uppercase tracking-widest text-sky-400">
                Certificado de Mantenimiento & Lubricación
              </div>
              <div className="text-2xl font-black tracking-tight text-white mt-0.5">
                {biz.nombre}
              </div>
              <div className="text-xs text-slate-300 mt-1 space-y-0.5">
                {biz.direccion && <div>📍 {biz.direccion}</div>}
                <div>📞 Citas / WhatsApp: {biz.telefono || "444 234 6440"}</div>
              </div>
            </div>
          </div>

          <div className="text-right bg-white/10 border border-white/20 rounded-xl px-4 py-3 shrink-0">
            <div className="text-[9px] font-bold uppercase tracking-widest text-sky-300">
              Folio de Servicio
            </div>
            <div className="text-lg font-mono font-black text-white">{folio}</div>
            <div className="text-[10px] text-slate-300 mt-1">
              Código QR: <strong className="font-mono text-sky-300">{recordId}</strong>
            </div>
            <div className="text-[10px] text-slate-300">
              Fecha: <strong>{formatFechaVisual(fechaCambio)}</strong>
            </div>
          </div>
        </div>

        {/* Bloque Cliente + Vehículo */}
        <div className="grid grid-cols-2 gap-4 mb-5">
          <div className="border border-slate-300 rounded-xl p-4 bg-slate-50">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1.5 mb-2.5">
              Datos del Cliente
            </div>
            <div className="space-y-1.5 text-xs">
              <div>
                <span className="text-slate-500">Titular / Cliente: </span>
                <strong className="text-slate-900 text-sm">
                  {clienteNombre.trim() || "Cliente Particular"}
                </strong>
              </div>
              <div>
                <span className="text-slate-500">Teléfono / WhatsApp: </span>
                <strong className="text-slate-900">{clienteTelefono.trim() || "-"}</strong>
              </div>
            </div>
          </div>

          <div className="border border-slate-300 rounded-xl p-4 bg-slate-50">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1.5 mb-2.5">
              Identificación del Vehículo
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-slate-500 block text-[10px] uppercase">
                  {isMx ? "Placas / Patente" : "Patente"}
                </span>
                <span className="inline-block mt-0.5 font-mono font-black text-base px-2.5 py-0.5 rounded bg-slate-900 text-white tracking-wider">
                  {patente.trim().toUpperCase() || "S/D"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase">Vehículo</span>
                <strong className="text-slate-900 text-sm block mt-0.5">
                  {vehiculoMarcaModelo.trim() || "No especificado"}{" "}
                  {vehiculoAnio.trim() ? `(${vehiculoAnio.trim()})` : ""}
                </strong>
                {vehiculoColor.trim() && (
                  <span className="text-[11px] text-slate-600">{vehiculoColor.trim()}</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Bloque Principal Destacado: Kilometraje Actual vs Próximo Cambio */}
        <div className="grid grid-cols-2 gap-4 mb-5">
          <div className="border-2 border-slate-300 rounded-2xl p-5 bg-white">
            <div className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500">
              Kilometraje al Entregar el Vehículo
            </div>
            <div className="text-3xl font-mono font-black text-slate-900 mt-1">
              {formatKm(kmActualNum)} KM
            </div>
            <div className="text-xs text-slate-600 mt-1.5">
              Servicio realizado el <strong>{formatFechaVisual(fechaCambio)}</strong>
            </div>
          </div>

          <div className="border-2 border-sky-600 rounded-2xl p-5 bg-sky-50">
            <div className="text-[10px] font-extrabold uppercase tracking-widest text-sky-700">
              🔔 Próximo Cambio de Aceite (+{formatKm(intervaloKm)} km)
            </div>
            <div className="text-3xl font-mono font-black text-slate-950 mt-1">
              {formatKm(proximoKmNum)} KM
            </div>
            <div className="text-xs text-sky-900 font-semibold mt-1.5">
              O antes del <strong>{formatFechaVisual(proximaFecha)}</strong> (lo que ocurra primero)
            </div>
          </div>
        </div>

        {/* Especificaciones Técnicas del Lubricante y Checklist */}
        <div className="border border-slate-300 rounded-2xl p-5 mb-5 bg-white">
          <div className="text-xs font-extrabold uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-2 mb-3">
            Especificaciones del Cambio de Aceite & Filtros
          </div>

          <div className="grid grid-cols-3 gap-4 mb-4 text-xs">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">
                Viscosidad / Tipo
              </span>
              <strong className="text-sm text-slate-900">{tipoAceite || "Sintético"}</strong>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">
                Marca Aplicada
              </span>
              <strong className="text-sm text-slate-900">{marcaAceite || "Premium"}</strong>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">
                Capacidad / Litros
              </span>
              <strong className="text-sm text-slate-900">{litrosAceite || "-"}</strong>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-xs">
            {[
              { label: "Filtro de Aceite", ok: filtroAceite },
              { label: "Filtro de Aire de Motor", ok: filtroAire },
              { label: "Filtro de Cabina (A/C)", ok: filtroCabina },
              { label: "Filtro de Combustible", ok: filtroCombustible },
              { label: "Revisión General de Niveles", ok: revisionNiveles },
            ].map((it) => (
              <div
                key={it.label}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg border ${
                  it.ok
                    ? "bg-emerald-50 border-emerald-300 text-emerald-950 font-bold"
                    : "bg-slate-50 border-slate-200 text-slate-400"
                }`}
              >
                <span>{it.ok ? "☑" : "☐"}</span>
                <span>{it.label}</span>
              </div>
            ))}
          </div>

          {observaciones.trim() && (
            <div className="mt-4 pt-3 border-t border-slate-200 text-xs">
              <span className="font-bold uppercase text-[10px] text-slate-500 block mb-1">
                Observaciones y Recomendaciones Técnicas:
              </span>
              <p className="text-slate-800 leading-relaxed">{observaciones.trim()}</p>
            </div>
          )}
        </div>

        {/* Tarjeta inferior con QR Escaneable en el PDF */}
        <div className="border-2 border-slate-900 rounded-2xl p-4 bg-slate-50 flex items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="text-xs font-black uppercase tracking-wider text-slate-900">
              📲 Carnet Digital de Mantenimiento con Código QR
            </div>
            <p className="text-xs text-slate-600 leading-relaxed max-w-md">
              Escanea el código QR con la cámara de tu celular (o desde el sticker pegado en tu parabrisas) para consultar en cualquier momento cuándo te toca tu próximo cambio de aceite y agendar tu cita por WhatsApp.
            </p>
            <div className="text-[10px] font-mono text-sky-700 font-bold pt-1">{publicQrUrl}</div>
          </div>
          {qrDataDarkUrl && (
            <div className="bg-white p-2 rounded-xl border border-slate-300 shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */
              <img src={qrDataDarkUrl} alt="QR Carnet Digital" className="w-28 h-28 object-contain" />}
            </div>
          )}
        </div>
      </div>

      {/* =========================================================================
          SALIDA IMPRIMIBLE B: STICKER / TARJETITA QR PARA IMPRESORA DE ETIQUETAS
         ========================================================================= */}
      <div
        className={`print-sticker-only hidden flex-col justify-between box-border ${
          stickerTheme === "dark" ? "bg-[#070d19] text-white" : "bg-white text-slate-950"
        }`}
        style={{
          border: stickerTheme === "dark" ? "0.6mm solid #38bdf8" : "0.6mm solid #0f172a",
        }}
      >
        {/* Cabecera del Sticker */}
        <div
          className="bg-[#071124] text-white flex items-center justify-between px-[2.2mm] py-[1.2mm]"
          style={{ height: "24%" }}
        >
          {isTheZone ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src="/logo/the-zone-logo.png"
              alt={biz.nombre}
              style={{ height: "100%", width: "auto", objectFit: "contain" }}
            />
          ) : (
            <span className="font-black uppercase text-[8pt] truncate">{biz.nombre}</span>
          )}
          <div className="text-right leading-none">
            <div className="text-[4.8pt] font-extrabold uppercase tracking-wider text-sky-300">
              {isMx ? "PLACAS" : "PATENTE"}
            </div>
            <div className="text-[8.5pt] font-mono font-black text-white">
              {patente.trim().toUpperCase() || "S/PLACA"}
            </div>
          </div>
        </div>

        {/* Cuerpo del Sticker: Datos Izquierda + QR Derecha */}
        <div
          className="flex-1 flex items-center justify-between px-[2.2mm] py-[1mm] gap-[1.8mm]"
          style={{ height: "64%" }}
        >
          <div className="flex-1 min-w-0 flex flex-col justify-between h-full py-[0.4mm]">
            <div className="text-[5.5pt] font-bold truncate opacity-85 leading-tight">
              {vehiculoMarcaModelo.trim() || "Vehículo"} · {tipoAceite.trim() || "Sintético"}
            </div>

            <div className="leading-tight">
              <span className="text-[4.8pt] font-bold uppercase opacity-75 block">
                ACTUAL ({formatFechaVisual(fechaCambio)}):
              </span>
              <span className="text-[7.5pt] font-mono font-black block">
                {formatKm(kmActualNum)} KM
              </span>
            </div>

            <div
              className="rounded-[1.2mm] px-[1.5mm] py-[0.8mm] leading-tight"
              style={{
                background: stickerTheme === "dark" ? "#0c213d" : "#f1f5f9",
                border: stickerTheme === "dark" ? "0.35mm solid #38bdf8" : "0.35mm solid #0f172a",
              }}
            >
              <span
                className="text-[4.8pt] font-black uppercase block"
                style={{ color: stickerTheme === "dark" ? "#7dd3fc" : "#0369a1" }}
              >
                PRÓXIMO CAMBIO:
              </span>
              <span className="text-[9.5pt] font-mono font-black block">
                {formatKm(proximoKmNum)} KM
              </span>
              <span className="text-[4.8pt] font-bold opacity-80 block">
                o {formatFechaVisual(proximaFecha)}
              </span>
            </div>
          </div>

          {/* Código QR Nítido */}
          <div className="shrink-0 flex flex-col items-center justify-center h-full">
            <div className="bg-white p-[0.8mm] rounded-[1mm] border border-slate-300">
              {qrDataDarkUrl && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={qrDataDarkUrl}
                  alt="QR"
                  style={{
                    width: `${Math.round(Math.min(activeStickerDims.widthMm * 0.34, activeStickerDims.heightMm * 0.52))}mm`,
                    height: `${Math.round(Math.min(activeStickerDims.widthMm * 0.34, activeStickerDims.heightMm * 0.52))}mm`,
                    display: "block",
                  }}
                />
              )}
            </div>
            <span className="text-[4.3pt] font-black uppercase tracking-tight mt-[0.5mm]">
              ESCANEA TU FICHA
            </span>
          </div>
        </div>

        {/* Pie del Sticker */}
        <div
          className="px-[2.2mm] flex items-center justify-between text-[4.8pt] font-bold"
          style={{
            height: "12%",
            borderTop: stickerTheme === "dark" ? "0.2mm solid rgba(255,255,255,0.15)" : "0.2mm solid #cbd5e1",
          }}
        >
          <span>WhatsApp: {biz.telefono || "444 234 6440"}</span>
          <span className="font-mono">{recordId}</span>
        </div>
      </div>
    </div>
  );
}
