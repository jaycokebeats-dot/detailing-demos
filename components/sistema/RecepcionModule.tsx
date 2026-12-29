"use client";

import { useMemo, useRef, useState } from "react";
import type { Business } from "@/data/business-helpers";
import {
  SUITE_COUNTRIES,
  SuiteCountryCode,
  cleanSuitePhone,
} from "./sistema-config";

interface DamagePoint {
  id: string;
  x: number;
  y: number;
  zone: string;
  typeId: string;
  severity: "leve" | "medio" | "grave";
  nota?: string;
}

const DAMAGE_TYPES = [
  {
    id: "rayon",
    label: "Rayón / Arañazo",
    color: "#ef4444",
    icon: "🔴",
    badgeBg: "bg-red-500/15 text-red-400 border-red-500/30",
  },
  {
    id: "bollo",
    label: "Bollo / Hundimiento",
    color: "#eab308",
    icon: "🟡",
    badgeBg: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
  },
  {
    id: "llanta",
    label: "Llanta / Rin Raspado",
    color: "#f97316",
    icon: "🟠",
    badgeBg: "bg-orange-500/15 text-orange-400 border-orange-500/30",
  },
  {
    id: "optica",
    label: "Óptica / Cristal",
    color: "#06b6d4",
    icon: "🔵",
    badgeBg: "bg-cyan-500/15 text-cyan-400 border-cyan-500/30",
  },
  {
    id: "desgaste",
    label: "Desgaste de Laca",
    color: "#a855f7",
    icon: "🟣",
    badgeBg: "bg-purple-500/15 text-purple-400 border-purple-500/30",
  },
  {
    id: "otro",
    label: "Otro Detalle",
    color: "#ec4899",
    icon: "📍",
    badgeBg: "bg-pink-500/15 text-pink-400 border-pink-500/30",
  },
];

function detectDamageZone(x: number, y: number, country: SuiteCountryCode): string {
  const isLeft = x < 35;
  const isRight = x > 65;

  if (y < 12) {
    return country === "MX"
      ? "Fascia Delantera"
      : country === "CO"
      ? "Bomper Delantero"
      : "Paragolpes Delantero";
  }
  if (y >= 12 && y < 32) {
    if (isLeft)
      return country === "MX"
        ? "Salpicadera Del. Izq. / Rin"
        : "Guardabarros Del. Izq. / Llanta";
    if (isRight)
      return country === "MX"
        ? "Salpicadera Del. Der. / Rin"
        : "Guardabarros Del. Der. / Llanta";
    return country === "MX" ? "Cofre" : "Capó";
  }
  if (y >= 32 && y < 45) {
    if (isLeft) return "Puerta Delantera Izq. / Espejo";
    if (isRight) return "Puerta Delantera Der. / Espejo";
    return "Parabrisas";
  }
  if (y >= 45 && y < 65) {
    if (isLeft) return "Puerta Trasera Izquierda";
    if (isRight) return "Puerta Trasera Derecha";
    return "Techo";
  }
  if (y >= 65 && y < 78) {
    if (isLeft)
      return country === "MX"
        ? "Salpicadera Tras. Izq. / Rin"
        : "Guardabarros Tras. Izq. / Llanta";
    if (isRight)
      return country === "MX"
        ? "Salpicadera Tras. Der. / Rin"
        : "Guardabarros Tras. Der. / Llanta";
    return country === "MX" ? "Medallón Trasero" : "Luneta Trasera";
  }
  if (y >= 78 && y < 90) {
    if (isLeft) return "Lateral Trasero Izquierdo";
    if (isRight) return "Lateral Trasero Derecho";
    return country === "MX" ? "Cajuela" : "Baúl / Portón";
  }
  return country === "MX"
    ? "Fascia Trasera"
    : country === "CO"
    ? "Bomper Trasero"
    : "Paragolpes Trasero";
}

interface RecepcionModuleProps {
  biz: Business;
  country: SuiteCountryCode;
  onShowToast: (msg: string) => void;
}

export default function RecepcionModule({
  biz,
  country,
  onShowToast,
}: RecepcionModuleProps) {
  const config = SUITE_COUNTRIES[country];

  const [folio] = useState<string>(() => {
    const random = Math.floor(1000 + Math.random() * 9000);
    const yr = new Date().getFullYear().toString().slice(-2);
    return `REC-${yr}${random}`;
  });

  const [fechaIngreso] = useState<string>(() => {
    return new Date().toLocaleDateString("es-ES", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  });

  const [clienteNombre, setClienteNombre] = useState("");
  const [clienteTelefono, setClienteTelefono] = useState("");
  const [vehiculoModelo, setVehiculoModelo] = useState("");
  const [vehiculoColor, setVehiculoColor] = useState("");
  const [vehiculoPatente, setVehiculoPatente] = useState("");
  const [vehiculoKm, setVehiculoKm] = useState("");
  const [nivelCombustible, setNivelCombustible] = useState<string>("1/2");

  const [tuercaSeguridad, setTuercaSeguridad] = useState<"si" | "no" | "no_aplica">("si");
  const [ruedaAuxilio, setRuedaAuxilio] = useState<boolean>(true);
  const [objetosRetirados, setObjetosRetirados] = useState<boolean>(true);
  const [llavesEntregadas, setLlavesEntregadas] = useState<string>("1 juego");
  const [pertenenciasNotas, setPertenenciasNotas] = useState("");

  const [serviciosSolicitados, setServiciosSolicitados] = useState("");
  const [fechaEntregaEstimada, setFechaEntregaEstimada] = useState("");

  const [damages, setDamages] = useState<DamagePoint[]>([]);
  const [pendingPoint, setPendingPoint] = useState<{ x: number; y: number; zone: string } | null>(
    null
  );
  const [pendingType, setPendingType] = useState<string>("rayon");
  const [pendingSeverity, setPendingSeverity] = useState<"leve" | "medio" | "grave">("leve");
  const [pendingNota, setPendingNota] = useState<string>("");
  const [fotosDanios, setFotosDanios] = useState<string[]>([]);

  const carContainerRef = useRef<HTMLDivElement>(null);
  const carSvgRef = useRef<SVGSVGElement>(null);
  const [generatingImage, setGeneratingImage] = useState(false);

  const handleCarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!carContainerRef.current) return;
    const rect = carContainerRef.current.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    const zone = detectDamageZone(x, y, country);
    setPendingPoint({ x, y, zone });
    setPendingType("rayon");
    setPendingSeverity("leve");
    setPendingNota("");
  };

  const handleConfirmDamage = () => {
    if (!pendingPoint) return;
    const newPoint: DamagePoint = {
      id: Date.now().toString(),
      x: pendingPoint.x,
      y: pendingPoint.y,
      zone: pendingPoint.zone,
      typeId: pendingType,
      severity: pendingSeverity,
      nota: pendingNota.trim() || undefined,
    };
    setDamages((prev) => [...prev, newPoint]);
    setPendingPoint(null);
    onShowToast(`📍 Detalle #${damages.length + 1} marcado en ${pendingPoint.zone}`);
  };

  const handleDeleteDamage = (id: string) => {
    setDamages((prev) => prev.filter((d) => d.id !== id));
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setFotosDanios((prev) => [...prev, event.target!.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
    onShowToast("📷 Foto adjuntada a la ficha");
  };

  const mensajeWhatsApp = useMemo(() => {
    const nombreTaller = biz.nombre || "Apex Detail Studio";
    const saludo = clienteNombre.trim() ? `¡Hola ${clienteNombre.trim()}! 👋` : `¡Hola! 👋`;
    const autoText = vehiculoModelo.trim() || "Vehículo recibido";
    const patenteText = vehiculoPatente.trim().toUpperCase() || "S/D";
    const colorText = vehiculoColor.trim() ? ` (${vehiculoColor.trim()})` : "";
    const kmText = vehiculoKm.trim() ? `${vehiculoKm.trim()} km` : "S/D";

    const lineasDanios =
      damages.length === 0
        ? "✅ *Sin detalles previos visibles al ingreso.*"
        : damages
            .map((d, i) => {
              const t = DAMAGE_TYPES.find((dt) => dt.id === d.typeId);
              const notaText = d.nota ? ` — _${d.nota}_` : "";
              return `${i + 1}. ${t?.icon || "📍"} *${d.zone}:* ${t?.label || "Detalle"} (${d.severity})${notaText}`;
            })
            .join("\n");

    return [
      `${saludo} Te compartimos la *Ficha de Recepción* de tu vehículo en *${nombreTaller}*:\n`,
      `🚘 *${autoText}${colorText}*`,
      `• *${config.terminoPatente}:* \`${patenteText}\` | *Km:* ${kmText} | *${config.terminoCombustible}:* ${nivelCombustible}`,
      serviciosSolicitados.trim() ? `• *Trabajo a realizar:* ${serviciosSolicitados.trim()}` : null,
      fechaEntregaEstimada.trim() ? `• *Entrega estimada:* ${fechaEntregaEstimada.trim()}` : null,
      `\n🔍 *ESTADO VISUAL DE INGRESO (${damages.length}):*`,
      lineasDanios,
      `\n🔑 *PERTENENCIAS:* Llaves: ${llavesEntregadas} · ${config.terminoRuedaAuxilio}: ${
        ruedaAuxilio ? "Sí" : "No"
      } · Objetos personales retirados: ${objetosRetirados ? "Sí" : "Declarados"}`,
      pertenenciasNotas.trim() ? `• Nota: _${pertenenciasNotas.trim()}_` : null,
      `\n¡Muchas gracias por confiar en *${nombreTaller}*! Te avisamos apenas esté listo ✨`,
    ]
      .filter(Boolean)
      .join("\n");
  }, [
    biz.nombre,
    clienteNombre,
    vehiculoModelo,
    vehiculoPatente,
    vehiculoColor,
    vehiculoKm,
    nivelCombustible,
    config,
    serviciosSolicitados,
    fechaEntregaEstimada,
    damages,
    llavesEntregadas,
    ruedaAuxilio,
    objetosRetirados,
    pertenenciasNotas,
  ]);

  const handleEnviarWhatsApp = () => {
    const cleaned = cleanSuitePhone(clienteTelefono, country);
    const url = cleaned
      ? `https://wa.me/${cleaned}?text=${encodeURIComponent(mensajeWhatsApp)}`
      : `https://wa.me/?text=${encodeURIComponent(mensajeWhatsApp)}`;
    window.open(url, "_blank");
  };

  const handleCopiarMensaje = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(mensajeWhatsApp);
      onShowToast("📋 ¡Ficha copiada para enviar por WhatsApp!");
    }
  };

  const handleImprimirPdf = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const handleLimpiar = () => {
    setClienteNombre("");
    setClienteTelefono("");
    setVehiculoModelo("");
    setVehiculoColor("");
    setVehiculoPatente("");
    setVehiculoKm("");
    setNivelCombustible("1/2");
    setDamages([]);
    setFotosDanios([]);
    setPertenenciasNotas("");
    setServiciosSolicitados("");
    setFechaEntregaEstimada("");
    onShowToast("🧹 Ficha limpia para recibir un nuevo vehículo.");
  };

  const handleExportPng = async () => {
    if (!carSvgRef.current) return;
    setGeneratingImage(true);
    try {
      const svgElement = carSvgRef.current.cloneNode(true) as SVGSVGElement;
      svgElement.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      svgElement.setAttribute("width", "500");
      svgElement.setAttribute("height", "875");

      const svgXml = new XMLSerializer().serializeToString(svgElement);
      const svgBlob = new Blob([svgXml], { type: "image/svg+xml;charset=utf-8" });
      const blobURL = URL.createObjectURL(svgBlob);

      const carImg = new Image();
      await new Promise<void>((resolve, reject) => {
        carImg.onload = () => resolve();
        carImg.onerror = () => reject(new Error("SVG load error"));
        carImg.src = blobURL;
      });

      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1520;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("No 2D context");

      ctx.fillStyle = "#0b101b";
      ctx.fillRect(0, 0, 1080, 1520);

      ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
      ctx.lineWidth = 3;
      ctx.strokeRect(28, 28, 1024, 1464);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 36px sans-serif";
      ctx.fillText((biz.nombre || "APEX DETAIL STUDIO").toUpperCase(), 60, 95);

      ctx.fillStyle = "#38bdf8";
      ctx.font = "bold 16px sans-serif";
      ctx.fillText("FICHA DE RECEPCIÓN VEHICULAR", 60, 128);

      ctx.textAlign = "right";
      ctx.fillStyle = "#38bdf8";
      ctx.font = "bold 24px monospace";
      ctx.fillText(folio, 1020, 95);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "15px sans-serif";
      ctx.fillText(fechaIngreso, 1020, 125);
      ctx.textAlign = "left";

      ctx.fillStyle = "#131c2e";
      ctx.fillRect(60, 155, 960, 115);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "bold 13px sans-serif";
      ctx.fillText("CLIENTE", 85, 188);
      ctx.fillText("VEHÍCULO", 400, 188);
      ctx.fillText(config.terminoPatente.toUpperCase(), 820, 188);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 20px sans-serif";
      ctx.fillText(clienteNombre.trim() || "Cliente", 85, 222);
      ctx.fillText(vehiculoModelo.trim() || "Unidad en custodia", 400, 222);
      ctx.fillStyle = "#38bdf8";
      ctx.font = "bold 22px monospace";
      ctx.fillText(vehiculoPatente.trim() || "S/D", 820, 222);

      ctx.drawImage(carImg, 330, 290, 420, 735);
      URL.revokeObjectURL(blobURL);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 20px sans-serif";
      ctx.fillText(`DETALLES PREVIOS MARCADOS (${damages.length})`, 60, 1070);

      if (damages.length === 0) {
        ctx.fillStyle = "#34d399";
        ctx.font = "bold 18px sans-serif";
        ctx.fillText("✓ Sin detalles ni daños previos visibles al ingreso.", 60, 1115);
      } else {
        damages.slice(0, 6).forEach((d, i) => {
          const col = i % 2;
          const row = Math.floor(i / 2);
          const x = 60 + col * 490;
          const y = 1095 + row * 76;
          ctx.fillStyle = "#131c2e";
          ctx.fillRect(x, y, 465, 64);
          const t = DAMAGE_TYPES.find((dt) => dt.id === d.typeId);
          ctx.fillStyle = t?.color || "#ef4444";
          ctx.beginPath();
          ctx.arc(x + 26, y + 32, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = "bold 14px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(`${i + 1}`, x + 26, y + 37);
          ctx.textAlign = "left";
          ctx.font = "bold 15px sans-serif";
          ctx.fillText(d.zone, x + 52, y + 27);
          ctx.fillStyle = "#94a3b8";
          ctx.font = "13px sans-serif";
          ctx.fillText(`${t?.label || "Detalle"} (${d.severity})`, x + 52, y + 48);
        });
      }

      canvas.toBlob((blob) => {
        if (!blob) {
          setGeneratingImage(false);
          return;
        }
        const dlUrl = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = dlUrl;
        a.download = `Recepcion_${folio}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(dlUrl), 1500);
        onShowToast("📸 Imagen de recepción descargada");
        setGeneratingImage(false);
      }, "image/png");
    } catch (err) {
      console.error(err);
      onShowToast("⚠️ No se pudo exportar la imagen");
      setGeneratingImage(false);
    }
  };

  return (
    <div>
      {/* =========================================================================
          VISTA INTERACTIVA EN PANTALLA
         ========================================================================= */}
      <div className="screen-only print:hidden max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <div className="bg-[#111726] border border-sky-500/20 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                Módulo 3 · Ficha de Recepción & Inspección
              </span>
              <span className="text-xs text-slate-400 font-mono">{folio}</span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-white mt-1">
              Control Visual de Ingreso del {config.terminoVehiculo}
            </h2>
            <p className="text-xs text-slate-400">
              Marcá rayones o detalles previos tocando el dibujo del auto y mandale la constancia en PDF o WhatsApp al cliente.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={handleLimpiar}
              className="bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition-all cursor-pointer"
            >
              🧹 Nueva Ficha
            </button>
            <button
              type="button"
              onClick={handleImprimirPdf}
              className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs px-4 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-lg shadow-amber-500/20"
            >
              <span>📄</span>
              <span>Ver / Descargar PDF</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* COLUMNA IZQUIERDA (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            {/* 1. DATOS CLIENTE Y AUTO */}
            <div className="bg-[#111726] border border-white/10 rounded-3xl p-5 sm:p-6 space-y-4 shadow-md">
              <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                <span className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-300 text-xs font-extrabold flex items-center justify-center border border-amber-500/30">
                  1
                </span>
                <span className="font-bold text-sm text-white">
                  Cliente y {config.terminoVehiculo}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Nombre del Cliente
                  </label>
                  <input
                    type="text"
                    value={clienteNombre}
                    onChange={(e) => setClienteNombre(e.target.value)}
                    placeholder="Ej: Marcelo Morales"
                    className="w-full bg-[#0b101b] border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    WhatsApp del Cliente
                  </label>
                  <input
                    type="tel"
                    value={clienteTelefono}
                    onChange={(e) => setClienteTelefono(e.target.value)}
                    placeholder={config.placeholderTelefono}
                    className="w-full bg-[#0b101b] border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    {config.terminoVehiculo} (Marca y Modelo)
                  </label>
                  <input
                    type="text"
                    value={vehiculoModelo}
                    onChange={(e) => setVehiculoModelo(e.target.value)}
                    placeholder="Ej: BMW 330i M Sport"
                    className="w-full bg-[#0b101b] border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-white font-semibold focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Color</label>
                    <input
                      type="text"
                      value={vehiculoColor}
                      onChange={(e) => setVehiculoColor(e.target.value)}
                      placeholder="Ej: Gris Nardo"
                      className="w-full bg-[#0b101b] border border-slate-700/80 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      {config.terminoPatente}
                    </label>
                    <input
                      type="text"
                      value={vehiculoPatente}
                      onChange={(e) => setVehiculoPatente(e.target.value.toUpperCase())}
                      placeholder={config.placeholderPatente}
                      className="w-full bg-[#0b101b] border border-slate-700/80 rounded-xl px-3 py-2.5 text-xs text-white font-mono font-bold uppercase text-center focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Kilometraje
                  </label>
                  <input
                    type="text"
                    value={vehiculoKm}
                    onChange={(e) => setVehiculoKm(e.target.value)}
                    placeholder="Ej: 34.500"
                    className="w-full bg-[#0b101b] border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Nivel de {config.terminoCombustible}
                  </label>
                  <div className="grid grid-cols-5 gap-1">
                    {["Reserva", "1/4", "1/2", "3/4", "Lleno"].map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setNivelCombustible(lvl)}
                        className={`text-[11px] py-2 rounded-lg font-bold border transition-all cursor-pointer ${
                          nivelCombustible === lvl
                            ? "bg-amber-500/20 text-amber-300 border-amber-500/50"
                            : "bg-[#0b101b] border-slate-800 text-slate-400 hover:text-white"
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* 2. SILUETA INTERACTIVA DE DAÑOS */}
            <div className="bg-[#111726] border border-white/10 rounded-3xl p-5 sm:p-6 space-y-4 shadow-md">
              <div className="flex items-center justify-between border-b border-white/10 pb-3 flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-300 text-xs font-extrabold flex items-center justify-center border border-amber-500/30">
                    2
                  </span>
                  <span className="font-bold text-sm text-white">
                    Mapeo Visual de Detalles Previos ({damages.length})
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportPng}
                    disabled={generatingImage}
                    className="bg-slate-900 hover:bg-slate-800 text-amber-300 text-xs font-bold px-3 py-1.5 rounded-xl border border-amber-500/30 cursor-pointer"
                  >
                    {generatingImage ? "Generando..." : "📸 Descargar Imagen"}
                  </button>
                  <span className="text-[11px] text-slate-400 bg-[#0b101b] border border-slate-800 px-2.5 py-1 rounded-full">
                    👆 Tocá el auto
                  </span>
                </div>
              </div>

              <div className="flex flex-col items-center">
                <div className="relative w-full max-w-[330px] aspect-[400/700] bg-[#0b101b] border border-slate-800 rounded-2xl p-2 select-none">
                  <div
                    ref={carContainerRef}
                    onClick={handleCarClick}
                    className="w-full h-full relative cursor-crosshair"
                  >
                    <svg
                      ref={carSvgRef}
                      viewBox="0 0 400 700"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      className="w-full h-full pointer-events-none"
                    >
                      <ellipse cx="200" cy="355" rx="145" ry="305" fill="black" opacity="0.55" />
                      <rect x="58" y="145" width="28" height="75" rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" />
                      <rect x="314" y="145" width="28" height="75" rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" />
                      <rect x="58" y="490" width="28" height="75" rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" />
                      <rect x="314" y="490" width="28" height="75" rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" />
                      <path d="M 80 255 Q 60 260 55 245 Q 60 235 85 240 Z" fill="#1e293b" stroke="#64748b" strokeWidth="1.5" />
                      <path d="M 320 255 Q 340 260 345 245 Q 340 235 315 240 Z" fill="#1e293b" stroke="#64748b" strokeWidth="1.5" />
                      <path
                        d="M 125 70 C 160 45, 240 45, 275 70 C 300 85, 315 115, 315 145 C 315 155, 305 160, 305 210 C 305 230, 320 250, 320 320 C 320 420, 320 470, 322 490 C 325 510, 308 525, 308 565 C 308 600, 295 625, 275 640 C 240 660, 160 660, 125 640 C 105 625, 92 600, 92 565 C 92 525, 75 510, 78 490 C 80 470, 80 420, 80 320 C 80 250, 95 230, 95 210 C 95 160, 85 155, 85 145 C 85 115, 100 85, 125 70 Z"
                        fill="#131c2e"
                        stroke="#38bdf8"
                        strokeWidth="2.5"
                      />
                      <path d="M 140 100 Q 200 115 260 100" stroke="#334155" strokeWidth="1.5" />
                      <path d="M 110 80 Q 140 75 145 95 Q 120 100 110 80 Z" fill="#38bdf8" opacity="0.35" stroke="#38bdf8" strokeWidth="1.5" />
                      <path d="M 290 80 Q 260 75 255 95 Q 280 100 290 80 Z" fill="#38bdf8" opacity="0.35" stroke="#38bdf8" strokeWidth="1.5" />
                      <path d="M 125 235 Q 200 220 275 235 L 260 310 Q 200 300 140 310 Z" fill="#090d16" stroke="#475569" strokeWidth="2" />
                      <rect x="135" y="325" width="130" height="150" rx="10" fill="#0f172a" stroke="#334155" strokeWidth="1.5" />
                      <path d="M 140 490 Q 200 500 260 490 L 275 555 Q 200 565 125 555 Z" fill="#090d16" stroke="#475569" strokeWidth="2" />
                      <path d="M 115 635 Q 145 640 150 625 Q 125 620 115 635 Z" fill="#ef4444" opacity="0.5" stroke="#ef4444" strokeWidth="1.5" />
                      <path d="M 285 635 Q 255 640 250 625 Q 275 620 285 635 Z" fill="#ef4444" opacity="0.5" stroke="#ef4444" strokeWidth="1.5" />
                      <text x="200" y="165" textAnchor="middle" fill="#64748b" fontSize="11" fontWeight="bold">
                        {config.terminoCapo.toUpperCase()}
                      </text>
                      <text x="200" y="410" textAnchor="middle" fill="#64748b" fontSize="11" fontWeight="bold">
                        TECHO
                      </text>
                      <text x="200" y="605" textAnchor="middle" fill="#64748b" fontSize="11" fontWeight="bold">
                        {config.terminoBaul.toUpperCase()}
                      </text>

                      {damages.map((d, index) => {
                        const typeObj = DAMAGE_TYPES.find((t) => t.id === d.typeId);
                        const cx = (d.x / 100) * 400;
                        const cy = (d.y / 100) * 700;
                        const pinColor = typeObj?.color || "#ef4444";
                        return (
                          <g key={`pin-${d.id}`}>
                            <circle cx={cx} cy={cy} r="16" fill={pinColor} stroke="#ffffff" strokeWidth="2.5" />
                            <text
                              x={cx}
                              y={cy + 4}
                              textAnchor="middle"
                              fill="#ffffff"
                              fontSize="12"
                              fontWeight="900"
                            >
                              {index + 1}
                            </text>
                          </g>
                        );
                      })}
                    </svg>

                    {damages.map((d, index) => {
                      const typeObj = DAMAGE_TYPES.find((t) => t.id === d.typeId);
                      return (
                        <button
                          key={d.id}
                          type="button"
                          style={{ left: `${d.x}%`, top: `${d.y}%`, backgroundColor: typeObj?.color || "#ef4444" }}
                          onClick={(ev) => {
                            ev.stopPropagation();
                            handleDeleteDamage(d.id);
                          }}
                          title={`#${index + 1} ${d.zone} (tocar para borrar)`}
                          className="absolute -translate-x-1/2 -translate-y-1/2 z-10 w-6 h-6 rounded-full text-white font-bold text-[11px] border-2 border-white shadow-lg cursor-pointer"
                        >
                          {index + 1}
                        </button>
                      );
                    })}

                    {pendingPoint && (
                      <div
                        style={{ left: `${pendingPoint.x}%`, top: `${pendingPoint.y}%` }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 z-20 w-7 h-7 rounded-full bg-white text-slate-950 font-black text-xs flex items-center justify-center border-2 border-amber-400 animate-bounce pointer-events-none"
                      >
                        +
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {pendingPoint && (
                <div className="bg-[#0b101b] border border-amber-400/40 rounded-2xl p-4 space-y-3 shadow-xl">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-xs font-bold text-amber-300">
                      📍 Zona: {pendingPoint.zone}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPendingPoint(null)}
                      className="text-xs text-slate-400 hover:text-white cursor-pointer"
                    >
                      ✕ Cancelar
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {DAMAGE_TYPES.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setPendingType(t.id)}
                        className={`text-xs px-2.5 py-2 rounded-xl border text-left flex items-center gap-1.5 cursor-pointer ${
                          pendingType === t.id
                            ? "bg-slate-800 text-white border-amber-400 font-bold"
                            : "bg-[#111726] border-slate-800 text-slate-400"
                        }`}
                      >
                        <span>{t.icon}</span>
                        <span className="text-[11px] truncate">{t.label}</span>
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="grid grid-cols-3 gap-1">
                      {(["leve", "medio", "grave"] as const).map((sev) => (
                        <button
                          key={sev}
                          type="button"
                          onClick={() => setPendingSeverity(sev)}
                          className={`text-xs py-1.5 rounded-lg border font-bold capitalize cursor-pointer ${
                            pendingSeverity === sev
                              ? "bg-amber-500/20 text-amber-300 border-amber-400"
                              : "bg-[#111726] border-slate-800 text-slate-400"
                          }`}
                        >
                          {sev}
                        </button>
                      ))}
                    </div>

                    <input
                      type="text"
                      value={pendingNota}
                      onChange={(e) => setPendingNota(e.target.value)}
                      placeholder="Nota opcional (ej: rayón de 6 cm)"
                      className="w-full bg-[#111726] border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleConfirmDamage}
                      className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs px-5 py-2 rounded-xl cursor-pointer"
                    >
                      ✓ Guardar Detalle #{damages.length + 1}
                    </button>
                  </div>
                </div>
              )}

              {damages.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-white/10">
                  {damages.map((d, index) => {
                    const t = DAMAGE_TYPES.find((dt) => dt.id === d.typeId);
                    return (
                      <div
                        key={d.id}
                        className="bg-[#0b101b] border border-slate-800 rounded-xl p-2.5 flex items-start justify-between gap-2 text-xs"
                      >
                        <div>
                          <div className="font-bold text-white">
                            #{index + 1} · {d.zone}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {t?.label} ({d.severity}){d.nota ? ` — "${d.nota}"` : ""}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteDamage(d.id)}
                          className="text-slate-500 hover:text-red-400 px-1 cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Fotos */}
              <div className="pt-2 border-t border-white/10">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-300">
                    📷 Fotos de respaldo (opcional)
                  </span>
                  <label className="bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-700 cursor-pointer">
                    <span>➕ Adjuntar Foto</span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      multiple
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {fotosDanios.length > 0 && (
                  <div className="flex gap-2 overflow-x-auto pt-1">
                    {fotosDanios.map((img, i) => (
                      <div
                        key={i}
                        className="relative w-20 h-20 rounded-xl overflow-hidden border border-slate-700 shrink-0"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={img} alt="Evidencia" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() =>
                            setFotosDanios((prev) => prev.filter((_, idx) => idx !== i))
                          }
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-600 text-white text-[10px] cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* 3. PERTENENCIAS Y SERVICIO */}
            <div className="bg-[#111726] border border-white/10 rounded-3xl p-5 sm:p-6 space-y-4 shadow-md">
              <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                <span className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-300 text-xs font-extrabold flex items-center justify-center border border-amber-500/30">
                  3
                </span>
                <span className="font-bold text-sm text-white">
                  Pertenencias & Servicio Acordado
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <button
                  type="button"
                  onClick={() => setRuedaAuxilio(!ruedaAuxilio)}
                  className={`p-3 rounded-2xl border font-bold text-left cursor-pointer ${
                    ruedaAuxilio
                      ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-300"
                      : "bg-[#0b101b] border-slate-800 text-slate-400"
                  }`}
                >
                  <span className="block text-[10px] uppercase text-slate-400">
                    {config.terminoRuedaAuxilio}
                  </span>
                  <span>{ruedaAuxilio ? "✓ Presente" : "✗ No posee"}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setTuercaSeguridad(
                      tuercaSeguridad === "si" ? "no" : tuercaSeguridad === "no" ? "no_aplica" : "si"
                    )
                  }
                  className="p-3 rounded-2xl border bg-[#0b101b] border-slate-800 text-white font-bold text-left cursor-pointer"
                >
                  <span className="block text-[10px] uppercase text-slate-400">
                    Tuerca Antirrobo
                  </span>
                  <span>
                    {tuercaSeguridad === "si"
                      ? "✓ Presente"
                      : tuercaSeguridad === "no"
                      ? "✗ No dejó"
                      : "No aplica"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setObjetosRetirados(!objetosRetirados)}
                  className={`p-3 rounded-2xl border font-bold text-left cursor-pointer ${
                    objetosRetirados
                      ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-300"
                      : "bg-[#0b101b] border-slate-800 text-amber-300"
                  }`}
                >
                  <span className="block text-[10px] uppercase text-slate-400">
                    Objetos de Valor
                  </span>
                  <span>{objetosRetirados ? "✓ Retirados" : "Quedan en auto"}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={serviciosSolicitados}
                  onChange={(e) => setServiciosSolicitados(e.target.value)}
                  placeholder="Trabajo a realizar (ej: Cerámico 9H + Interior)"
                  className="w-full bg-[#0b101b] border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                />
                <input
                  type="text"
                  value={fechaEntregaEstimada}
                  onChange={(e) => setFechaEntregaEstimada(e.target.value)}
                  placeholder="Entrega estimada (ej: Mañana 18:00 hs)"
                  className="w-full bg-[#0b101b] border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="grid grid-cols-2 gap-2">
                  {["1 juego", "2 juegos"].map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setLlavesEntregadas(k)}
                      className={`text-xs py-2 rounded-xl font-bold border cursor-pointer ${
                        llavesEntregadas === k
                          ? "bg-slate-800 text-white border-amber-400/60"
                          : "bg-[#0b101b] border-slate-800 text-slate-400"
                      }`}
                    >
                      🔑 {k}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={pertenenciasNotas}
                  onChange={(e) => setPertenenciasNotas(e.target.value)}
                  placeholder="Notas u objetos declarados (opcional)"
                  className="w-full bg-[#0b101b] border border-slate-700/80 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>
          </div>

          {/* COLUMNA DERECHA: ENVÍO Y PDF (5 cols) */}
          <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-24">
            <div className="bg-[#111726] border border-amber-500/25 rounded-3xl p-5 sm:p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-300 uppercase tracking-wider">
                  Constancia Lista
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  {damages.length} detalle(s)
                </span>
              </div>

              <button
                type="button"
                onClick={handleImprimirPdf}
                className="w-full py-3.5 rounded-2xl font-black text-sm sm:text-base bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-xl cursor-pointer flex items-center justify-center gap-2"
              >
                <span>📄</span>
                <span>Generar Ficha PDF (con Logo)</span>
              </button>

              <button
                type="button"
                onClick={handleEnviarWhatsApp}
                className="w-full py-3.5 rounded-2xl font-black text-sm bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg cursor-pointer flex items-center justify-center gap-2"
              >
                <span>💬</span>
                <span>Enviar Ficha por WhatsApp</span>
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleCopiarMensaje}
                  className="py-2.5 px-3 rounded-xl font-bold text-xs bg-[#0b101b] hover:bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer"
                >
                  📋 Copiar Texto
                </button>
                <button
                  type="button"
                  onClick={handleExportPng}
                  disabled={generatingImage}
                  className="py-2.5 px-3 rounded-xl font-bold text-xs bg-[#0b101b] hover:bg-slate-800 border border-amber-500/30 text-amber-300 cursor-pointer"
                >
                  📸 Boceto PNG
                </button>
              </div>
            </div>

            <div className="bg-[#0b141a] border border-[#202c33] rounded-3xl p-4 sm:p-5 shadow-xl">
              <div className="flex items-center justify-between border-b border-[#202c33] pb-2.5 mb-3 text-xs">
                <span className="font-bold text-emerald-400">📱 Vista Previa en WhatsApp</span>
                <span className="text-[10px] text-slate-400">Sin papeles ni firmas</span>
              </div>
              <div className="bg-[#005c4b] text-neutral-100 rounded-2xl rounded-tr-none p-3.5 text-xs leading-relaxed whitespace-pre-wrap max-h-[380px] overflow-y-auto">
                {mensajeWhatsApp}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================================
          PDF REDISEÑADO DE FICHA DE RECEPCIÓN: AMIGABLE, CON LOGO Y SIN FIRMAS
         ========================================================================= */}
      <div className="print-document hidden print:block bg-white text-slate-900 font-sans">
        {/* ENCABEZADO CON LOGO */}
        <div className="flex items-center justify-between gap-6 pb-4 mb-5 border-b-2 border-slate-200">
          <div className="flex items-center gap-4">
            {(biz.logo_pdf_url || biz.logo_url) && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={biz.logo_pdf_url || biz.logo_url}
                alt={biz.nombre}
                className="h-16 w-auto max-w-[240px] object-contain"
              />
            )}
            <div>
              {!(biz.logo_pdf_url || biz.logo_url) && (
                <h1 className="text-2xl font-black text-slate-900">{biz.nombre}</h1>
              )}
              <p className="text-xs font-bold text-sky-700 uppercase tracking-wider">
                Ficha de Recepción Vehicular
              </p>
              <div className="text-[11px] text-slate-500 mt-1">
                {biz.direccion && <span>📍 {biz.direccion} </span>}
                {biz.telefono && <span>· 📞 {biz.telefono}</span>}
              </div>
            </div>
          </div>

          <div className="text-right bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5 min-w-[165px]">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Ficha N°
            </span>
            <span className="text-base font-black font-mono text-slate-900 block">{folio}</span>
            <span className="text-[11px] text-slate-500 block">{fechaIngreso}</span>
          </div>
        </div>

        {/* DATOS DE LA UNIDAD */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 mb-5 grid grid-cols-4 gap-4">
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Cliente</span>
            <span className="text-sm font-extrabold text-slate-900 block mt-0.5">
              {clienteNombre.trim() || "Cliente"}
            </span>
            {clienteTelefono.trim() && (
              <span className="text-[11px] text-slate-500">{clienteTelefono.trim()}</span>
            )}
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-400 block">
              {config.terminoVehiculo}
            </span>
            <span className="text-sm font-extrabold text-slate-900 block mt-0.5">
              {vehiculoModelo.trim() || "A detallar"}
            </span>
            {vehiculoColor.trim() && (
              <span className="text-[11px] text-slate-500">Color: {vehiculoColor.trim()}</span>
            )}
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-400 block">
              {config.terminoPatente}
            </span>
            <span className="text-sm font-mono font-black text-slate-900 bg-white border border-slate-300 px-2.5 py-0.5 rounded-lg inline-block mt-0.5">
              {vehiculoPatente.trim() || "S/D"}
            </span>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-400 block">
              Km & {config.terminoCombustible}
            </span>
            <span className="text-sm font-bold text-slate-900 block mt-0.5">
              {vehiculoKm.trim() || "-"} km
            </span>
            <span className="text-[11px] text-slate-500">Nivel: {nivelCombustible}</span>
          </div>
        </div>

        {/* RELEVAMIENTO VISUAL LIMPIO */}
        <div className="print-page-break-avoid border border-slate-200 rounded-2xl p-4 mb-5">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
              Relevamiento Visual al Ingreso
            </span>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
              {damages.length === 0
                ? "Sin detalles previos"
                : `${damages.length} detalle(s) marcado(s)`}
            </span>
          </div>

          <div className="grid grid-cols-12 gap-5 items-center">
            <div className="col-span-5 flex flex-col items-center bg-slate-50 rounded-2xl p-3 border border-slate-200">
              <div className="w-[165px] h-[285px]">
                <svg viewBox="0 0 400 700" fill="none" className="w-full h-full">
                  <ellipse cx="200" cy="355" rx="145" ry="305" fill="#e2e8f0" opacity="0.5" />
                  <rect x="58" y="145" width="28" height="75" rx="12" fill="#475569" />
                  <rect x="314" y="145" width="28" height="75" rx="12" fill="#475569" />
                  <rect x="58" y="490" width="28" height="75" rx="12" fill="#475569" />
                  <rect x="314" y="490" width="28" height="75" rx="12" fill="#475569" />
                  <path
                    d="M 125 70 C 160 45, 240 45, 275 70 C 300 85, 315 115, 315 145 C 315 155, 305 160, 305 210 C 305 230, 320 250, 320 320 C 320 420, 320 470, 322 490 C 325 510, 308 525, 308 565 C 308 600, 295 625, 275 640 C 240 660, 160 660, 125 640 C 105 625, 92 600, 92 565 C 92 525, 75 510, 78 490 C 80 470, 80 420, 80 320 C 80 250, 95 230, 95 210 C 95 160, 85 155, 85 145 C 85 115, 100 85, 125 70 Z"
                    fill="#ffffff"
                    stroke="#0f172a"
                    strokeWidth="2.5"
                  />
                  <path d="M 125 235 Q 200 220 275 235 L 260 310 Q 200 300 140 310 Z" fill="#f1f5f9" stroke="#64748b" strokeWidth="1.5" />
                  <rect x="135" y="325" width="130" height="150" rx="10" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.5" />
                  <path d="M 140 490 Q 200 500 260 490 L 275 555 Q 200 565 125 555 Z" fill="#f1f5f9" stroke="#64748b" strokeWidth="1.5" />
                  <text x="200" y="165" textAnchor="middle" fill="#64748b" fontSize="11" fontWeight="bold">
                    {config.terminoCapo.toUpperCase()}
                  </text>
                  <text x="200" y="408" textAnchor="middle" fill="#64748b" fontSize="11" fontWeight="bold">
                    TECHO
                  </text>
                  <text x="200" y="605" textAnchor="middle" fill="#64748b" fontSize="11" fontWeight="bold">
                    {config.terminoBaul.toUpperCase()}
                  </text>
                  {damages.map((d, index) => {
                    const typeObj = DAMAGE_TYPES.find((t) => t.id === d.typeId);
                    const cx = (d.x / 100) * 400;
                    const cy = (d.y / 100) * 700;
                    return (
                      <g key={`print-${d.id}`}>
                        <circle
                          cx={cx}
                          cy={cy}
                          r="15"
                          fill={typeObj?.color || "#ef4444"}
                          stroke="#ffffff"
                          strokeWidth="2.5"
                        />
                        <text
                          x={cx}
                          y={cy + 4}
                          textAnchor="middle"
                          fill="#ffffff"
                          fontSize="11"
                          fontWeight="900"
                        >
                          {index + 1}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            <div className="col-span-7 space-y-2">
              {damages.length === 0 ? (
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-emerald-900">
                  <div className="font-extrabold text-sm">
                    ✓ Sin detalles ni daños visibles al momento de recibir la unidad
                  </div>
                  <p className="text-xs text-emerald-800/80 mt-1 m-0">
                    La superficie exterior e interior se recibe sin observaciones previas destacadas.
                  </p>
                </div>
              ) : (
                damages.map((d, i) => {
                  const t = DAMAGE_TYPES.find((dt) => dt.id === d.typeId);
                  return (
                    <div
                      key={d.id}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-5 h-5 rounded-full text-white text-[10px] font-black flex items-center justify-center shrink-0"
                          style={{ backgroundColor: t?.color || "#ef4444" }}
                        >
                          {i + 1}
                        </span>
                        <div>
                          <span className="font-bold text-slate-900">{d.zone}</span>
                          <span className="text-slate-500"> · {t?.label}</span>
                          {d.nota && (
                            <span className="text-slate-600 italic block text-[11px]">
                              &ldquo;{d.nota}&rdquo;
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-white border border-slate-300 text-slate-700">
                        {d.severity}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* RESUMEN DE SERVICIO Y PERTENENCIAS */}
        <div className="print-page-break-avoid bg-slate-50 border border-slate-200 rounded-2xl p-4 mb-5 grid grid-cols-2 gap-4 text-xs">
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-400 block">
              Trabajo Acordado & Entrega
            </span>
            <span className="font-bold text-slate-900 block mt-0.5">
              {serviciosSolicitados.trim() || "Servicio de Estética Vehicular"}
            </span>
            {fechaEntregaEstimada.trim() && (
              <span className="text-slate-600 block mt-0.5">
                Entrega estimada: {fechaEntregaEstimada.trim()}
              </span>
            )}
          </div>

          <div>
            <span className="text-[10px] font-bold uppercase text-slate-400 block">
              Checklist Rápido de Ingreso
            </span>
            <div className="text-slate-700 mt-0.5 space-y-0.5">
              <div>
                🔑 Llaves: <strong>{llavesEntregadas}</strong> · {config.terminoRuedaAuxilio}:{" "}
                <strong>{ruedaAuxilio ? "Presente" : "No posee"}</strong>
              </div>
              <div>
                🔒 Tuerca antirrobo:{" "}
                <strong>
                  {tuercaSeguridad === "si"
                    ? "Sí"
                    : tuercaSeguridad === "no"
                    ? "No"
                    : "N/A"}
                </strong>{" "}
                · Objetos personales:{" "}
                <strong>{objetosRetirados ? "Retirados" : "En vehículo"}</strong>
              </div>
              {pertenenciasNotas.trim() && <div>Nota: {pertenenciasNotas.trim()}</div>}
            </div>
          </div>
        </div>

        {/* FOTOS SI ADJUNTÓ */}
        {fotosDanios.length > 0 && (
          <div className="print-page-break-avoid mb-5">
            <span className="text-[10px] font-bold uppercase text-slate-400 block mb-2">
              Registro Fotográfico de Ingreso
            </span>
            <div className="grid grid-cols-4 gap-2.5">
              {fotosDanios.slice(0, 4).map((f, i) => (
                <div
                  key={i}
                  className="rounded-xl overflow-hidden border border-slate-200 aspect-video bg-slate-100"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={f} alt={`Foto ${i + 1}`} className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PIE AMIGABLE SIN FIRMAS */}
        <div className="print-page-break-avoid pt-3 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
          <span>
            Constancia digital de ingreso emitida por <strong className="text-slate-800">{biz.nombre}</strong>. Te avisaremos por WhatsApp apenas tu unidad esté lista.
          </span>
          <span className="font-mono text-[10px] text-slate-400">{folio}</span>
        </div>
      </div>
    </div>
  );
}
