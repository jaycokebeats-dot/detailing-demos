"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FaWhatsapp, FaFilePdf, FaTrash, FaPlus, FaThumbtack, FaTimes, FaCamera, FaShareAlt, FaDownload, FaPrint } from "react-icons/fa";
import { supabase } from "@/lib/supabase";
import { buildPresupuestoMecanicaPdf, loadLogoAsPngDataUrl } from "./pdf-generator";

type Item = { id: number; nombre: string; cant: number; precio: number; desc: number };
type Fijo = { nombre: string; precio: number };
type Tipo = "Reparación" | "Mantenimiento" | "Garantía";

const INVENTARIO = [
  "Antenas", "Gata", "Pisos", "Botiquín", "Herramientas", "Rueda de repuesto",
  "Documentos", "Llave 1", "Tag", "Encendedor", "Llave 2", "Tapas de ruedas",
  "Extintor", "Llave de rueda", "Triángulos",
];

const LOGO = "/logo/the-zone-logo.png";
const DB_SLUG = "mecanica_the-zone-car-autospa-detailing";
const STORAGE_KEY = "presupuesto-mecanica-v2";
const FIJOS_KEY = "presupuesto-mecanica-fijos-v1";

const money = (n: number) =>
  "$" + (isFinite(n) ? n : 0).toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

let nextId = 1;
const newItem = (p: Partial<Item> = {}): Item => ({ id: nextId++, nombre: "", cant: 1, precio: 0, desc: 0, ...p });
const key = (s: string) => s.trim().toLowerCase();

export default function PresupuestoMecanica() {
  const [ready, setReady] = useState(false);
  const [numero, setNumero] = useState(1);
  const [cliente, setCliente] = useState("");
  const [telefono, setTelefono] = useState("");
  const [tipo, setTipo] = useState<Tipo>("Mantenimiento");
  const [falla, setFalla] = useState("");
  const [items, setItems] = useState<Item[]>([newItem()]);
  const [auto, setAuto] = useState({ marca: "", modelo: "", patente: "", anio: "", color: "" });
  const [km, setKm] = useState("");
  const [combustible, setCombustible] = useState(50);
  const [combustibleTocado, setCombustibleTocado] = useState(false); // tilde "incluir combustible"
  const [estado, setEstado] = useState("");
  const [fotos, setFotos] = useState<string[]>([]);
  const [inv, setInv] = useState<string[]>([]);
  const [conIva, setConIva] = useState(true);
  const [ivaPct] = useState(16);
  const [descGlobal, setDescGlobal] = useState(0);
  const [notas, setNotas] = useState("");
  const [fijos, setFijos] = useState<Fijo[]>([]);
  const [nube, setNube] = useState<"ok" | "guardando" | "error" | "local">("local");
  const [pdfOpen, setPdfOpen] = useState(false);
  const [pdfGenerating, setPdfGenerating] = useState(false);
  const [pdfReady, setPdfReady] = useState<{ file: File; blobUrl: string; filename: string } | null>(null);
  const [isIosStandalone, setIsIosStandalone] = useState(false);
  const logoCacheRef = useRef<string | null>(null);
  const taller = "The Zone Car Detailing";
  const fijosLoaded = useRef(false);


  const cloudDoc = useRef<any>({});
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const aplicar = (d: any) => {
    if (d.numero) setNumero(d.numero);
    setCliente(d.cliente || ""); setTelefono(d.telefono || "");
    setTipo(d.tipo || "Mantenimiento"); setFalla(d.falla || "");
    if (d.items?.length) {
      setItems(d.items);
      nextId = Math.max(...d.items.map((i: Item) => i.id)) + 1;
    }
    if (d.auto) setAuto(d.auto);
    setKm(d.km || ""); setCombustible(d.combustible ?? 50); setCombustibleTocado(!!d.combustibleTocado);
    setEstado(d.estado || ""); setFotos(Array.isArray(d.fotos) ? d.fotos : []); setInv(d.inv || []);
    setConIva(d.conIva ?? true); setDescGlobal(d.descGlobal ?? 0); setNotas(d.notas || "");
  };

  // Guarda en Supabase (fila única del taller): servicios fijos + borrador + historial
  const guardarNube = async (patch: Record<string, any>) => {
    cloudDoc.current = { ...cloudDoc.current, ...patch };
    setNube("guardando");
    try {
      const { error } = await supabase
        .from("businesses")
        .upsert({ slug: DB_SLUG, data: cloudDoc.current, updated_at: new Date().toISOString() }, { onConflict: "slug" });
      if (error) throw error;
      setNube("ok");
    } catch {
      setNube("error");
    }
  };

  // Carga: lo más nuevo entre borrador local y Supabase + servicios fijos
  useEffect(() => {
    let local: any = null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) local = JSON.parse(raw);
      const f = localStorage.getItem(FIJOS_KEY);
      if (f) setFijos(JSON.parse(f));
    } catch {}

    (async () => {
      let elegido = local;
      try {
        const { data, error } = await supabase.from("businesses").select("data").eq("slug", DB_SLUG).maybeSingle();
        if (error) throw error;
        if (data?.data) {
          cloudDoc.current = data.data;
          if (Array.isArray(data.data.servicios)) {
            setFijos(data.data.servicios);
            localStorage.setItem(FIJOS_KEY, JSON.stringify(data.data.servicios));
          }
          const nubeD = data.data.borrador;
          if (nubeD && (!local || (nubeD.ts || 0) > (local.ts || 0))) elegido = nubeD;
        }
        setNube("ok");
      } catch {
        setNube("local");
      }
      if (elegido) aplicar(elegido);
      setReady(true);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Borrador: local al instante, Supabase con pequeña espera
  useEffect(() => {
    if (!ready) return;
    const draft = { ts: Date.now(), numero, cliente, telefono, tipo, falla, items, auto, km, combustible, combustibleTocado, estado, fotos, inv, conIva, descGlobal, notas };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => guardarNube({ borrador: draft }), 1500);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, numero, cliente, telefono, tipo, falla, items, auto, km, combustible, combustibleTocado, estado, fotos, inv, conIva, descGlobal, notas]);

  const guardarFijos = async (lista: Fijo[]) => {
    setFijos(lista);
    localStorage.setItem(FIJOS_KEY, JSON.stringify(lista));
    await guardarNube({ servicios: lista });
  };

  // Historial de presupuestos emitidos (PDF / WhatsApp / Nuevo)
  const archivar = () => {
    if (!items.some((i) => i.nombre.trim())) return;
    const reg = {
      numero, fecha: new Date().toISOString(), cliente, telefono, tipo, falla, items, auto, km,
      combustible: combustibleTocado ? combustible : null, estado, fotos, inv, notas, conIva, descGlobal, total,
    };
    const prev: any[] = Array.isArray(cloudDoc.current.historial) ? cloudDoc.current.historial : [];
    const sin = prev.filter((h) => h.numero !== numero);
    guardarNube({ historial: [reg, ...sin].slice(0, 300) });
  };


  const esFijo = (nombre: string) => !!nombre.trim() && fijos.some((f) => key(f.nombre) === key(nombre));
  const toggleFijo = (i: Item) => {
    if (!i.nombre.trim()) return;
    if (esFijo(i.nombre)) guardarFijos(fijos.filter((f) => key(f.nombre) !== key(i.nombre)));
    else guardarFijos([...fijos, { nombre: i.nombre.trim(), precio: i.precio }].sort((a, b) => a.nombre.localeCompare(b.nombre)));
  };
  // Si cambia el precio de un servicio fijo, se actualiza al re-tildar; aquí lo mantenemos al día
  const syncPrecioFijo = (i: Item, precio: number) => {
    if (!esFijo(i.nombre)) return;
    guardarFijos(fijos.map((f) => (key(f.nombre) === key(i.nombre) ? { ...f, precio } : f)));
  };

  const agregarFijo = (f: Fijo) => {
    setItems((l) => {
      const vacio = l.length === 1 && !l[0].nombre.trim() && !l[0].precio;
      return vacio ? [newItem(f)] : [...l, newItem(f)];
    });
  };

  const lineTotal = (i: Item) => i.cant * i.precio * (1 - i.desc / 100);
  const { subtotal, ahorro, iva, total } = useMemo(() => {
    const bruto = items.reduce((a, i) => a + i.cant * i.precio, 0);
    const conDesc = items.reduce((a, i) => a + lineTotal(i), 0);
    const base = conDesc * (1 - descGlobal / 100);
    const iv = conIva ? base * (ivaPct / 100) : 0;
    return { subtotal: base, ahorro: bruto - base, iva: iv, total: base + iv };
  }, [items, descGlobal, conIva, ivaPct]);

  const upd = (id: number, patch: Partial<Item>) => setItems((l) => l.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  const toggleInv = (n: string) => setInv((l) => (l.includes(n) ? l.filter((x) => x !== n) : [...l, n]));

  const subirFotos = (files: FileList | null) => {
    if (!files) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxW = 800;
          const scale = img.width > maxW ? maxW / img.width : 1;
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext("2d");
          if (!ctx) return;
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL("image/jpeg", 0.72);
          setFotos((prev) => [...prev, dataUrl].slice(0, 8));
        };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });
  };

  const validItems = items.filter((i) => i.nombre.trim());
  const autoTxt = [auto.marca, auto.modelo, auto.anio].filter(Boolean).join(" ");
  const fecha = new Date().toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" });

  const mensaje = () => {
    const lineas = validItems.map((i) => `• ${i.nombre} x${i.cant} — ${money(lineTotal(i))}`).join("\n");
    return (
      `Hola ${cliente || ""}! 👋 Te paso tu presupuesto de *${taller}* 🔧\n\n` +
      (autoTxt ? `🚗 ${autoTxt}${auto.patente ? ` (${auto.patente})` : ""}\n` : "") +
      (falla ? `📝 ${falla}\n` : "") +
      `\n${lineas}\n\n` +
      (conIva ? `Subtotal: ${money(subtotal)}\nIVA ${ivaPct}%: ${money(iva)}\n` : "") +
      `*TOTAL: ${money(total)}*\n\n` +
      (notas ? `${notas}\n\n` : "") +
      `Cualquier duda avísame 🙌`
    );
  };

  const enviarWhatsapp = () => {
    let tel = telefono.replace(/\D/g, "");
    if (tel.length === 10) tel = "52" + tel;
    archivar();
    window.open(`https://wa.me/${tel}?text=${encodeURIComponent(mensaje())}`, "_blank");
  };

  const nuevo = () => {
    archivar();
    if (!confirm("¿Empezar un presupuesto nuevo? Se borra el actual (los servicios fijos se mantienen).")) return;
    setNumero((n) => n + 1);
    setCliente(""); setTelefono(""); setTipo("Mantenimiento"); setFalla("");
    setItems([newItem()]); setAuto({ marca: "", modelo: "", patente: "", anio: "", color: "" });
    setKm(""); setCombustible(50); setCombustibleTocado(false); setEstado(""); setFotos([]); setInv([]); setDescGlobal(0); setNotas("");
  };

  // Pre-carga logo en base64 y detecta si corre como PWA instalada en iPhone/iPad (donde Apple bloquea window.print)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const ua = window.navigator.userAgent || "";
    const isIOS = /iPad|iPhone|iPod/.test(ua) || (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);
    const isStandalone =
      (window.navigator as any).standalone === true ||
      window.matchMedia?.("(display-mode: standalone)")?.matches === true;
    setIsIosStandalone(Boolean(isIOS && isStandalone));

    loadLogoAsPngDataUrl(LOGO).then((dataUrl) => {
      if (dataUrl) logoCacheRef.current = dataUrl;
    });
  }, []);

  const cerrarModalPdf = () => {
    setPdfOpen(false);
    if (pdfReady?.blobUrl) {
      URL.revokeObjectURL(pdfReady.blobUrl);
    }
    setPdfReady(null);
  };

  // Abre vista previa instantánea y genera el archivo PDF real (100% compatible con PWA en iPhone)
  const abrirVistaPdf = async () => {
    archivar();
    setPdfOpen(true);
    setPdfGenerating(true);
    if (pdfReady?.blobUrl) {
      URL.revokeObjectURL(pdfReady.blobUrl);
      setPdfReady(null);
    }
    try {
      const logoDataUrl = logoCacheRef.current || (await loadLogoAsPngDataUrl(LOGO));
      if (logoDataUrl) logoCacheRef.current = logoDataUrl;

      const { blob, file, filename } = await buildPresupuestoMecanicaPdf({
        numero,
        fecha,
        taller,
        cliente,
        telefono,
        tipo,
        falla,
        autoTxt,
        patente: auto.patente,
        color: auto.color,
        km,
        combustible: combustibleTocado ? combustible : null,
        estado,
        items,
        subtotal,
        ahorro,
        conIva,
        ivaPct,
        iva,
        descGlobal,
        total,
        fotos,
        inv: INVENTARIO.filter((n) => inv.includes(n)),
        notas,
        logoDataUrl,
      });
      const blobUrl = URL.createObjectURL(blob);
      setPdfReady({ file, blobUrl, filename });
    } catch (err) {
      console.error("Error al generar PDF:", err);
    } finally {
      setPdfGenerating(false);
    }
  };

  // Comparte / Guarda en Archivos / Imprime con el menú nativo de iOS (navigator.share sin await previo)
  const compartirOGuardarPdf = async () => {
    if (!pdfReady) return;
    const nav = typeof navigator !== "undefined" ? (navigator as any) : null;
    if (nav?.share && nav?.canShare && nav.canShare({ files: [pdfReady.file] })) {
      try {
        await nav.share({
          files: [pdfReady.file],
          title: `Orden #${numero} — ${taller}`,
        });
        return;
      } catch (err: any) {
        if (err?.name === "AbortError") return;
      }
    }
    // Fallback PC / Android / navegadores sin Web Share de archivos
    const a = document.createElement("a");
    a.href = pdfReady.blobUrl;
    a.download = pdfReady.filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const descargarPdfDirecto = () => {
    if (!pdfReady) return;
    const a = document.createElement("a");
    a.href = pdfReady.blobUrl;
    a.download = pdfReady.filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const inputCls =
    "w-full rounded-lg border border-[#2c3b5c] bg-[#0a101c] px-3 py-2 text-sm text-white placeholder:text-slate-500 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-500/30";
  const labelCls = "text-[11px] font-bold uppercase tracking-wide text-sky-300 mb-1 block";
  const card = "min-w-0 rounded-2xl border border-[#1f2c48] bg-[#0f1626] p-4 sm:p-5 shadow-lg shadow-black/40";

  const nubeTxt = { ok: "☁️ Sincronizado", guardando: "⏳ Guardando…", error: "⚠️ Sin conexión (guardado local)", local: "💾 Guardado local" }[nube];

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#05070d] text-white p-3 sm:p-6 print:min-h-0 print:overflow-visible print:bg-white print:p-0 print:m-0">
      <style>{`
        @media print {
          @page { size: auto; margin: 10mm; }
          html, body, main {
            background: #fff !important;
            height: auto !important;
            min-height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: visible !important;
          }
          .screen-only { display: none !important; }
          .print-only { display: block !important; page-break-after: avoid !important; break-after: avoid-page !important; }
          * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
        .print-only { display: none; }
        input[type=number]::-webkit-inner-spin-button { opacity: .4; }
        input[type=checkbox], input[type=radio] { color-scheme: dark; }
      `}</style>

      {/* ============ PANTALLA ============ */}
      <div className="screen-only mx-auto max-w-6xl">
        <header className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1f2c48] bg-gradient-to-r from-[#0b1220] to-[#0f1d3a] px-5 py-3 shadow-lg shadow-black/40">
          <div className="flex items-center gap-4">
            <img src={LOGO} alt="The Zone Car Detailing" className="h-16 w-auto object-contain drop-shadow-[0_4px_16px_rgba(0,102,255,0.6)]" />
            <div>
              <div className="text-xl font-extrabold">Orden #{numero}</div>
              <div className="text-xs text-slate-300">{taller} · {fecha}</div>
              <div className="text-[11px] text-sky-300">{nubeTxt}</div>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={nuevo} className="rounded-full border border-[#2c3b5c] px-4 py-2 text-xs font-bold text-slate-200 hover:bg-white/10">Nuevo</button>
            <button onClick={abrirVistaPdf} className="inline-flex items-center gap-2 rounded-full bg-rose-500 px-4 py-2 text-xs font-bold text-white hover:bg-rose-600 active:scale-95 transition">
              <FaFilePdf /> PDF
            </button>
            <button onClick={enviarWhatsapp} className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-600">
              <FaWhatsapp /> Enviar
            </button>
          </div>
        </header>

        <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
          {/* IZQUIERDA */}
          <section className={card}>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Cliente</label>
                <input className={inputCls} value={cliente} onChange={(e) => setCliente(e.target.value)} placeholder="Nombre del cliente" />
              </div>
              <div>
                <label className={labelCls}>WhatsApp</label>
                <div className="flex gap-2">
                  <input className={inputCls} value={telefono} onChange={(e) => setTelefono(e.target.value)} placeholder="444 123 4567" inputMode="tel" />
                  <button onClick={enviarWhatsapp} title="Enviar presupuesto por WhatsApp" className="shrink-0 rounded-lg bg-emerald-500 px-3 text-white hover:bg-emerald-600">
                    <FaWhatsapp className="size-5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                <label className={labelCls + " !mb-0"}>Falla o requerimiento</label>
                <div className="flex gap-3 text-xs text-slate-200">
                  {(["Reparación", "Mantenimiento", "Garantía"] as Tipo[]).map((t) => (
                    <label key={t} className="flex cursor-pointer items-center gap-1">
                      <input type="radio" checked={tipo === t} onChange={() => setTipo(t)} className="accent-sky-400" /> {t}
                    </label>
                  ))}
                </div>
              </div>
              <textarea className={inputCls} rows={2} value={falla} onChange={(e) => setFalla(e.target.value)} placeholder="Ej: Mantenimiento 50,000 km" />
            </div>

            {/* Servicios fijos */}
            <div className="mt-5 rounded-xl border border-sky-500/20 bg-sky-500/5 p-3">
              <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-sky-300">
                <FaThumbtack /> Servicios fijos <span className="font-normal normal-case text-slate-400">(toca uno para agregarlo)</span>
              </div>
              {fijos.length === 0 ? (
                <p className="text-xs text-slate-400">Aún no hay. Escribe un servicio abajo y marca el 📌 para dejarlo fijo.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {fijos.map((f) => (
                    <span key={f.nombre} className="inline-flex items-center overflow-hidden rounded-full border border-sky-400/40 bg-[#0a101c] text-xs">
                      <button onClick={() => agregarFijo(f)} className="px-3 py-1.5 font-semibold text-white hover:bg-sky-500/20">
                        {f.nombre} <span className="text-sky-300">{money(f.precio)}</span>
                      </button>
                      <button
                        onClick={() => confirm(`¿Quitar "${f.nombre}" de los fijos?`) && guardarFijos(fijos.filter((x) => x.nombre !== f.nombre))}
                        className="border-l border-sky-400/20 px-2 py-1.5 text-slate-400 hover:text-rose-400"
                        aria-label="Quitar fijo"
                      >
                        <FaTimes className="size-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Servicios (cards en móvil, tabla en PC) */}
            <div className="mt-5 sm:hidden space-y-3">
              {items.map((i) => (
                <div key={i.id} className="rounded-xl border border-[#1f2c48] bg-[#0a101c] p-3 space-y-2.5">
                  <input className={inputCls} value={i.nombre} onChange={(e) => upd(i.id, { nombre: e.target.value })} placeholder="Servicio o producto (ej: Cambio de aceite)" />
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-sky-300 block mb-0.5">Cant</span>
                      <input type="number" min={1} className={inputCls} value={i.cant} onChange={(e) => upd(i.id, { cant: Number(e.target.value) || 0 })} />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-sky-300 block mb-0.5">Precio</span>
                      <input type="number" min={0} className={inputCls} value={i.precio || ""} placeholder="0" onChange={(e) => upd(i.id, { precio: Number(e.target.value) || 0 })} onBlur={(e) => syncPrecioFijo(i, Number(e.target.value) || 0)} />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-sky-300 block mb-0.5">Desc %</span>
                      <input type="number" min={0} max={100} className={inputCls} value={i.desc || ""} placeholder="0" onChange={(e) => upd(i.id, { desc: Math.min(100, Number(e.target.value) || 0) })} />
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-[#1f2c48]">
                    <span className="text-sm font-extrabold text-white">{money(lineTotal(i))}</span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleFijo(i)}
                        disabled={!i.nombre.trim()}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-bold transition ${esFijo(i.nombre) ? "bg-sky-500 text-white" : "border border-[#2c3b5c] text-slate-300"} disabled:opacity-30`}
                      >
                        <FaThumbtack className="size-3" /> Fijo
                      </button>
                      <button
                        onClick={() => setItems((l) => (l.length > 1 ? l.filter((x) => x.id !== i.id) : [newItem()]))}
                        className="rounded-md border border-rose-500/30 p-1.5 text-rose-400"
                        aria-label="Quitar"
                      >
                        <FaTrash className="size-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              <button onClick={() => setItems((l) => [...l, newItem()])} className="w-full rounded-xl border border-dashed border-sky-400/40 bg-sky-500/10 py-2.5 inline-flex items-center justify-center gap-2 text-xs font-bold text-sky-300 active:bg-sky-500/20">
                <FaPlus className="size-3" /> Agregar nuevo producto o servicio
              </button>
            </div>

            <div className="mt-5 hidden sm:block overflow-x-auto">
              <table className="w-full min-w-[580px] text-sm">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wide text-sky-300">
                    <th className="pb-2 font-bold">Servicio o producto</th>
                    <th className="pb-2 font-bold w-16">Cant</th>
                    <th className="pb-2 font-bold w-28">Precio</th>
                    <th className="pb-2 font-bold w-16">Desc</th>
                    <th className="pb-2 font-bold w-28 text-right">Total</th>
                    <th className="pb-2 font-bold w-16 text-center" title="Dejar fijo">Fijo</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((i) => (
                    <tr key={i.id} className="border-t border-[#1f2c48]">
                      <td className="py-2 pr-2">
                        <input className={inputCls} value={i.nombre} onChange={(e) => upd(i.id, { nombre: e.target.value })} placeholder="Ej: Cambio de aceite" />
                      </td>
                      <td className="py-2 pr-2">
                        <input type="number" min={1} className={inputCls} value={i.cant} onChange={(e) => upd(i.id, { cant: Number(e.target.value) || 0 })} />
                      </td>
                      <td className="py-2 pr-2">
                        <input
                          type="number" min={0} className={inputCls} value={i.precio || ""} placeholder="0"
                          onChange={(e) => upd(i.id, { precio: Number(e.target.value) || 0 })}
                          onBlur={(e) => syncPrecioFijo(i, Number(e.target.value) || 0)}
                        />
                      </td>
                      <td className="py-2 pr-2">
                        <div className="relative">
                          <input type="number" min={0} max={100} className={inputCls + " pr-5"} value={i.desc || ""} onChange={(e) => upd(i.id, { desc: Math.min(100, Number(e.target.value) || 0) })} placeholder="0" />
                          <span className="absolute right-2 top-2 text-xs text-slate-400">%</span>
                        </div>
                      </td>
                      <td className="py-2 pr-2 text-right font-bold text-white">{money(lineTotal(i))}</td>
                      <td className="py-2">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => toggleFijo(i)}
                            disabled={!i.nombre.trim()}
                            title={esFijo(i.nombre) ? "Es un servicio fijo (toca para quitar)" : "Dejar como servicio fijo"}
                            className={`rounded-md p-1.5 transition ${esFijo(i.nombre) ? "bg-sky-500 text-white" : "border border-[#2c3b5c] text-slate-400 hover:text-sky-300"} disabled:opacity-30`}
                          >
                            <FaThumbtack className="size-3.5" />
                          </button>
                          <button
                            onClick={() => setItems((l) => (l.length > 1 ? l.filter((x) => x.id !== i.id) : [newItem()]))}
                            className="text-rose-400 hover:text-rose-300"
                            aria-label="Quitar"
                          >
                            <FaTrash className="size-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <button onClick={() => setItems((l) => [...l, newItem()])} className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-sky-300 hover:text-sky-200">
                <FaPlus className="size-3" /> Agregar nuevo producto o servicio
              </button>
            </div>

            <div className="mt-4">
              <label className={labelCls}>Notas para el cliente (opcional)</label>
              <textarea className={inputCls} rows={2} value={notas} onChange={(e) => setNotas(e.target.value)} placeholder="Ej: Presupuesto válido por 7 días" />
            </div>

            {/* Totales */}
            <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-[#0a101c] p-3 sm:grid-cols-4">
              <div>
                <label className={labelCls}>Descuento %</label>
                <input type="number" min={0} max={100} className={inputCls} value={descGlobal || ""} onChange={(e) => setDescGlobal(Math.min(100, Number(e.target.value) || 0))} placeholder="0" />
              </div>
              <div>
                <label className={labelCls}>Subtotal</label>
                <div className="rounded-lg bg-[#131c30] px-3 py-2 text-sm font-bold text-white">{money(subtotal)}</div>
              </div>
              <div>
                <label className={labelCls + " flex items-center gap-1"}>
                  <input type="checkbox" checked={conIva} onChange={(e) => setConIva(e.target.checked)} className="accent-sky-400" /> IVA {ivaPct}%
                </label>
                <div className="rounded-lg bg-[#131c30] px-3 py-2 text-sm font-bold text-white">{money(iva)}</div>
              </div>
              <div>
                <label className={labelCls}>Total</label>
                <div className="rounded-lg border border-sky-400/40 bg-blue-900 px-3 py-2 text-sm font-extrabold text-white">{money(total)}</div>
              </div>
            </div>
          </section>

          {/* DERECHA */}
          <section className={card}>
            <div className="rounded-xl border border-[#2c3b5c] bg-[#0a101c] p-4">
              <div className="mb-3 text-sm font-extrabold text-white">🚗 Vehículo</div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className={labelCls}>Marca</label><input className={inputCls} value={auto.marca} onChange={(e) => setAuto({ ...auto, marca: e.target.value })} placeholder="Ford" /></div>
                <div><label className={labelCls}>Modelo</label><input className={inputCls} value={auto.modelo} onChange={(e) => setAuto({ ...auto, modelo: e.target.value })} placeholder="Explorer" /></div>
                <div><label className={labelCls}>Placas</label><input className={inputCls} value={auto.patente} onChange={(e) => setAuto({ ...auto, patente: e.target.value.toUpperCase() })} placeholder="JKP-81" /></div>
                <div><label className={labelCls}>Año</label><input className={inputCls} value={auto.anio} onChange={(e) => setAuto({ ...auto, anio: e.target.value })} placeholder="2022" inputMode="numeric" /></div>
                <div className="col-span-2"><label className={labelCls}>Color</label><input className={inputCls} value={auto.color} onChange={(e) => setAuto({ ...auto, color: e.target.value })} placeholder="Gris" /></div>
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Kilometraje actual</label>
                <input className={inputCls} value={km} onChange={(e) => setKm(e.target.value)} placeholder="51,141 km" />
              </div>
              <div>
                <label className={labelCls + " flex cursor-pointer items-center gap-2"}>
                  <input type="checkbox" checked={combustibleTocado} onChange={(e) => setCombustibleTocado(e.target.checked)} className="size-4 accent-sky-400" />
                  Combustible{combustibleTocado ? `: ${combustible}%` : " (incluir)"}
                </label>
                <input type="range" min={0} max={100} step={25} value={combustible} disabled={!combustibleTocado} onChange={(e) => setCombustible(Number(e.target.value))} className="w-full accent-emerald-400 disabled:opacity-30" />
                <div className="flex justify-between text-[10px] text-slate-300"><span>E</span><span>1/4</span><span>1/2</span><span>3/4</span><span>F</span></div>
              </div>
            </div>

            <div className="mt-4">
              <label className={labelCls}>Estado general del vehículo</label>
              <textarea className={inputCls} rows={3} value={estado} onChange={(e) => setEstado(e.target.value)} placeholder="Ej: Raya en puerta derecha" />
            </div>

            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between">
                <label className={labelCls + " !mb-0"}>Fotos del vehículo (golpes / estado)</label>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-sky-400/40 bg-sky-500/10 px-3 py-1 text-xs font-bold text-sky-300 hover:bg-sky-500/20">
                  <FaCamera className="size-3" /> Agregar fotos
                  <input type="file" accept="image/*" multiple capture="environment" className="hidden" onChange={(e) => { subirFotos(e.target.files); e.target.value = ""; }} />
                </label>
              </div>
              {fotos.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {fotos.map((src, idx) => (
                    <div key={idx} className="group relative aspect-square overflow-hidden rounded-lg border border-[#2c3b5c] bg-[#0a101c]">
                      <img src={src} alt={`Foto ${idx + 1}`} className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setFotos((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute right-1 top-1 rounded-full bg-black/75 p-1 text-white hover:bg-rose-600"
                        aria-label="Quitar foto"
                      >
                        <FaTimes className="size-2.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-4">
              <label className={labelCls}>Inventario del vehículo</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-2 text-sm text-white">
                {INVENTARIO.map((n) => (
                  <label key={n} className="flex cursor-pointer items-center gap-2">
                    <input type="checkbox" checked={inv.includes(n)} onChange={() => toggleInv(n)} className="size-4 accent-sky-400" /> {n}
                  </label>
                ))}
              </div>
            </div>

            <button onClick={abrirVistaPdf} className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-full border border-sky-400/40 bg-blue-900 py-3 text-sm font-extrabold text-white hover:bg-blue-800 active:scale-[0.99] transition">
              <FaFilePdf /> Ver / Guardar PDF
            </button>
          </section>
        </div>
      </div>

      {/* ============ MODAL VISTA PREVIA + GUARDAR/COMPARTIR PDF (100% COMPATIBLE CON APP iPHONE) ============ */}
      {pdfOpen && (
        <div className="screen-only fixed inset-0 z-50 flex flex-col bg-black/85 backdrop-blur-sm">
          {/* Barra superior fija con safe-area para iPhone */}
          <div
            className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1f2c48] bg-[#0b1220] px-4 py-3 shadow-lg"
            style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top))" }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                onClick={cerrarModalPdf}
                className="inline-flex items-center justify-center rounded-full border border-[#2c3b5c] bg-[#131d33] p-2 text-slate-200 hover:bg-white/10"
                aria-label="Cerrar vista previa"
              >
                <FaTimes className="size-4" />
              </button>
              <div className="min-w-0">
                <div className="truncate text-sm font-extrabold text-white">Vista Previa · Orden #{numero}</div>
                <div className="truncate text-[11px] text-sky-300">
                  {pdfGenerating ? "Preparando archivo PDF…" : "Listo para guardar, enviar o imprimir"}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {!isIosStandalone && (
                <button
                  onClick={() => window.print()}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#2c3b5c] bg-[#131d33] px-3.5 py-2 text-xs font-bold text-slate-200 hover:bg-white/10"
                >
                  <FaPrint className="size-3.5" /> Imprimir
                </button>
              )}
              {pdfReady && !isIosStandalone && (
                <button
                  onClick={descargarPdfDirecto}
                  className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/40 bg-[#13203d] px-3.5 py-2 text-xs font-bold text-sky-200 hover:bg-sky-500/20"
                >
                  <FaDownload className="size-3.5" /> Descargar
                </button>
              )}
              <button
                onClick={compartirOGuardarPdf}
                disabled={pdfGenerating || !pdfReady}
                className="inline-flex items-center gap-2 rounded-full bg-rose-500 px-4 py-2 text-xs font-extrabold text-white shadow-md shadow-rose-500/30 hover:bg-rose-600 disabled:opacity-50 active:scale-95 transition"
              >
                <FaShareAlt className="size-3.5" />
                {pdfGenerating ? "Generando…" : "Guardar / Enviar PDF"}
              </button>
            </div>
          </div>

          {/* Hoja A4 desplazable */}
          <div className="flex-1 overflow-y-auto p-3 sm:p-6">
            <div
              className="mx-auto max-w-[760px] rounded-2xl bg-white p-4 sm:p-7 shadow-2xl"
              style={{ fontFamily: "'Segoe UI', system-ui, -apple-system, Roboto, sans-serif", color: "#0f172a", fontSize: 12 }}
            >
              {/* Encabezado */}
              <div style={{ background: "#0b1530", borderRadius: 16, padding: "14px 18px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, borderBottom: "4px solid #38bdf8" }}>
                <div style={{ color: "#fff", minWidth: 0 }}>
                  <div style={{ fontSize: 10.5, letterSpacing: 2, color: "#7dd3fc", fontWeight: 700 }}>PRESUPUESTO</div>
                  <div style={{ fontSize: 20, fontWeight: 800, marginTop: 2 }}>{cliente ? `Hola, ${cliente.split(" ")[0]} 👋` : "¡Hola! 👋"}</div>
                  <div style={{ fontSize: 11, color: "#cbd5e1", marginTop: 4 }}>Orden #{numero} · {fecha}</div>
                </div>
                <img src={LOGO} alt="The Zone Car Detailing" style={{ height: 68, width: "auto", objectFit: "contain", flexShrink: 0 }} />
              </div>

              {/* Cliente y auto */}
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_1.3fr]">
                <div style={{ border: "1px solid #dbeafe", background: "#f0f9ff", borderRadius: 12, padding: "9px 14px" }}>
                  <div style={{ fontSize: 9.5, letterSpacing: 1.5, color: "#0369a1", fontWeight: 700 }}>CLIENTE</div>
                  <div style={{ fontSize: 14, fontWeight: 700, marginTop: 2 }}>{cliente || "—"}</div>
                  {telefono && <div style={{ fontSize: 11, color: "#475569" }}>{telefono}</div>}
                </div>
                <div style={{ border: "1px solid #dbeafe", background: "#f0f9ff", borderRadius: 12, padding: "9px 14px" }}>
                  <div style={{ fontSize: 9.5, letterSpacing: 1.5, color: "#0369a1", fontWeight: 700 }}>VEHÍCULO</div>
                  <div style={{ fontSize: 14, fontWeight: 700, marginTop: 2 }}>{autoTxt || "—"}</div>
                  {[auto.patente && `Placas ${auto.patente}`, auto.color].filter(Boolean).length > 0 && (
                    <div style={{ fontSize: 11, color: "#475569" }}>{[auto.patente && `Placas ${auto.patente}`, auto.color].filter(Boolean).join(" · ")}</div>
                  )}
                </div>
              </div>

              {/* Km y combustible */}
              {(km.trim() || combustibleTocado) && (
                <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
                  {km.trim() && (
                    <div style={{ flex: 1, border: "1px solid #e2e8f0", borderRadius: 12, padding: "8px 14px" }}>
                      <div style={{ fontSize: 9.5, letterSpacing: 1.5, color: "#64748b", fontWeight: 700 }}>KILOMETRAJE</div>
                      <div style={{ fontSize: 13, fontWeight: 700, marginTop: 2 }}>{km}{/km/i.test(km) ? "" : " km"}</div>
                    </div>
                  )}
                  {combustibleTocado && (
                    <div style={{ flex: 1, border: "1px solid #e2e8f0", borderRadius: 12, padding: "8px 14px" }}>
                      <div style={{ fontSize: 9.5, letterSpacing: 1.5, color: "#64748b", fontWeight: 700 }}>COMBUSTIBLE · {combustible}%</div>
                      <div style={{ display: "flex", gap: 3, marginTop: 7 }}>
                        {[0, 1, 2, 3].map((n) => (
                          <div key={n} style={{ flex: 1, height: 8, borderRadius: 4, background: combustible > n * 25 ? "#22c55e" : "#e2e8f0" }} />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Falla */}
              {falla.trim() && (
                <div style={{ marginTop: 10, background: "#fefce8", border: "1px solid #fde68a", borderRadius: 12, padding: "9px 14px" }}>
                  <div style={{ fontSize: 9.5, letterSpacing: 1.5, color: "#a16207", fontWeight: 700 }}>{tipo.toUpperCase()}</div>
                  <div style={{ fontSize: 12.5, marginTop: 2, whiteSpace: "pre-wrap" }}>{falla}</div>
                </div>
              )}

              {/* Estado general */}
              {estado.trim() && (
                <div style={{ marginTop: 10, border: "1px solid #e2e8f0", borderRadius: 12, padding: "9px 14px" }}>
                  <div style={{ fontSize: 9.5, letterSpacing: 1.5, color: "#64748b", fontWeight: 700 }}>ESTADO GENERAL DEL VEHÍCULO</div>
                  <div style={{ fontSize: 12.5, marginTop: 2, whiteSpace: "pre-wrap" }}>{estado}</div>
                </div>
              )}

              {/* Servicios */}
              <div style={{ marginTop: 14 }}>
                <div style={{ fontSize: 9.5, letterSpacing: 1.5, color: "#0369a1", fontWeight: 700, marginBottom: 6 }}>SERVICIOS</div>
                {validItems.length === 0 ? (
                  <div style={{ fontSize: 12, color: "#64748b", padding: "6px 2px" }}>Sin servicios cargados aún.</div>
                ) : (
                  validItems.map((i) => (
                    <div key={i.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "8px 2px", borderBottom: "1px solid #e2e8f0" }}>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{i.nombre}</div>
                        <div style={{ fontSize: 10.5, color: "#64748b", marginTop: 1 }}>
                          {i.cant} × {money(i.precio)}
                          {i.desc > 0 && <span style={{ color: "#15803d", fontWeight: 700 }}> · {i.desc}% de descuento</span>}
                        </div>
                      </div>
                      <div style={{ fontSize: 13.5, fontWeight: 700, whiteSpace: "nowrap" }}>{money(lineTotal(i))}</div>
                    </div>
                  ))
                )}
              </div>

              {/* Totales */}
              <div className="mt-3 ml-auto w-full sm:w-[60%]" style={{ border: "1px solid #bfdbfe", background: "#f0f9ff", borderRadius: 14, padding: "10px 16px" }}>
                {(conIva || descGlobal > 0) && (
                  <div style={{ fontSize: 11.5, color: "#475569", display: "flex", justifyContent: "space-between" }}>
                    <span>Subtotal{descGlobal > 0 ? ` (−${descGlobal}%)` : ""}</span><span>{money(subtotal)}</span>
                  </div>
                )}
                {conIva && (
                  <div style={{ fontSize: 11.5, color: "#475569", display: "flex", justifyContent: "space-between", marginTop: 2 }}>
                    <span>IVA {ivaPct}%</span><span>{money(iva)}</span>
                  </div>
                )}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 6 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 700 }}>Total</span>
                  <span style={{ fontSize: 22, fontWeight: 800, color: "#1d4ed8" }}>{money(total)}</span>
                </div>
                {ahorro > 0.5 && <div style={{ marginTop: 3, fontSize: 11, color: "#15803d", fontWeight: 700 }}>Ahorras {money(ahorro)} 🎉</div>}
              </div>

              {/* Fotos */}
              {fotos.length > 0 && (
                <div style={{ marginTop: 14 }}>
                  <div style={{ fontSize: 9.5, letterSpacing: 1.5, color: "#64748b", fontWeight: 700, marginBottom: 6 }}>FOTOS DEL VEHÍCULO</div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
                    {fotos.map((src, idx) => (
                      <img key={idx} src={src} alt={`Foto ${idx + 1}`} style={{ width: "100%", height: 96, objectFit: "cover", borderRadius: 10, border: "1px solid #cbd5e1" }} />
                    ))}
                  </div>
                </div>
              )}

              {/* Inventario */}
              {inv.length > 0 && (
                <div style={{ marginTop: 14 }}>
                  <div style={{ fontSize: 9.5, letterSpacing: 1.5, color: "#64748b", fontWeight: 700, marginBottom: 6 }}>INVENTARIO RECIBIDO</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {INVENTARIO.filter((n) => inv.includes(n)).map((n) => (
                      <span key={n} style={{ border: "1px solid #bbf7d0", background: "#f0fdf4", color: "#166534", borderRadius: 999, padding: "3px 10px", fontSize: 11, fontWeight: 600 }}>✓ {n}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* Notas */}
              {notas.trim() && (
                <div style={{ marginTop: 14, borderLeft: "3px solid #38bdf8", background: "#f8fafc", borderRadius: 8, padding: "8px 14px" }}>
                  <div style={{ fontSize: 9.5, letterSpacing: 1.5, color: "#0369a1", fontWeight: 700 }}>NOTAS</div>
                  <div style={{ fontSize: 12, marginTop: 2, whiteSpace: "pre-wrap" }}>{notas}</div>
                </div>
              )}

              {/* Pie */}
              <div style={{ marginTop: 18, background: "#0b1530", borderRadius: 14, padding: "10px 16px", color: "#fff", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                <div style={{ fontSize: 11.5, lineHeight: 1.5 }}>
                  Gracias por confiar en <b>{taller}</b> 💙<br />
                  <span style={{ color: "#bae6fd" }}>Cualquier duda, escríbenos por WhatsApp.</span>
                </div>
                <img src={LOGO} alt="" style={{ height: 42, width: "auto", objectFit: "contain", flexShrink: 0 }} />
              </div>
            </div>
          </div>

          {/* Barra inferior fija para pulgar en móvil / iPhone PWA */}
          <div
            className="border-t border-[#1f2c48] bg-[#0b1220] px-4 py-3 sm:hidden"
            style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
          >
            <button
              onClick={compartirOGuardarPdf}
              disabled={pdfGenerating || !pdfReady}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-rose-500 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-rose-500/30 active:scale-[0.99] disabled:opacity-50"
            >
              <FaShareAlt className="size-4" />
              {pdfGenerating ? "Preparando PDF…" : "Compartir / Guardar o Imprimir PDF"}
            </button>
            <p className="mt-1.5 text-center text-[11px] text-slate-400">
              Desde ahí podés mandarlo directo por WhatsApp, Guardar en Archivos o Imprimir.
            </p>
          </div>
        </div>
      )}

      {/* ============ PDF AMIGABLE ============ */}
      <div className="print-only" style={{ fontFamily: "'Segoe UI', system-ui, -apple-system, Roboto, sans-serif", color: "#0f172a", fontSize: 12 }}>
        {/* Encabezado */}
        <div style={{ background: "#0b1530", borderRadius: 16, padding: "14px 22px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "4px solid #38bdf8" }}>
          <div style={{ color: "#fff" }}>
            <div style={{ fontSize: 11, letterSpacing: 2, color: "#7dd3fc", fontWeight: 700 }}>PRESUPUESTO</div>
            <div style={{ fontSize: 22, fontWeight: 800, marginTop: 2 }}>{cliente ? `Hola, ${cliente.split(" ")[0]} 👋` : "¡Hola! 👋"}</div>
            <div style={{ fontSize: 11, color: "#cbd5e1", marginTop: 4 }}>Orden #{numero} · {fecha}</div>
          </div>
          <img src={LOGO} alt="The Zone Car Detailing" style={{ height: 84, width: "auto", objectFit: "contain" }} />
        </div>

        {/* Cliente y auto */}
        <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
          <div style={{ flex: 1, border: "1px solid #dbeafe", background: "#f0f9ff", borderRadius: 12, padding: "9px 14px" }}>
            <div style={{ fontSize: 9.5, letterSpacing: 1.5, color: "#0369a1", fontWeight: 700 }}>CLIENTE</div>
            <div style={{ fontSize: 14, fontWeight: 700, marginTop: 2 }}>{cliente || "—"}</div>
            {telefono && <div style={{ fontSize: 11, color: "#475569" }}>{telefono}</div>}
          </div>
          <div style={{ flex: 1.3, border: "1px solid #dbeafe", background: "#f0f9ff", borderRadius: 12, padding: "9px 14px" }}>
            <div style={{ fontSize: 9.5, letterSpacing: 1.5, color: "#0369a1", fontWeight: 700 }}>VEHÍCULO</div>
            <div style={{ fontSize: 14, fontWeight: 700, marginTop: 2 }}>{autoTxt || "—"}</div>
            {[auto.patente && `Placas ${auto.patente}`, auto.color].filter(Boolean).length > 0 && (
              <div style={{ fontSize: 11, color: "#475569" }}>{[auto.patente && `Placas ${auto.patente}`, auto.color].filter(Boolean).join(" · ")}</div>
            )}
          </div>
        </div>

        {/* Km y combustible (solo si se llenaron) */}
        {(km.trim() || combustibleTocado) && (
          <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
            {km.trim() && (
              <div style={{ flex: 1, border: "1px solid #e2e8f0", borderRadius: 12, padding: "8px 14px" }}>
                <div style={{ fontSize: 9.5, letterSpacing: 1.5, color: "#64748b", fontWeight: 700 }}>KILOMETRAJE</div>
                <div style={{ fontSize: 13, fontWeight: 700, marginTop: 2 }}>{km}{/km/i.test(km) ? "" : " km"}</div>
              </div>
            )}
            {combustibleTocado && (
              <div style={{ flex: 1, border: "1px solid #e2e8f0", borderRadius: 12, padding: "8px 14px" }}>
                <div style={{ fontSize: 9.5, letterSpacing: 1.5, color: "#64748b", fontWeight: 700 }}>COMBUSTIBLE · {combustible}%</div>
                <div style={{ display: "flex", gap: 3, marginTop: 7 }}>
                  {[0, 1, 2, 3].map((n) => (
                    <div key={n} style={{ flex: 1, height: 8, borderRadius: 4, background: combustible > n * 25 ? "#22c55e" : "#e2e8f0" }} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Falla */}
        {falla.trim() && (
          <div style={{ marginTop: 10, background: "#fefce8", border: "1px solid #fde68a", borderRadius: 12, padding: "9px 14px" }}>
            <div style={{ fontSize: 9.5, letterSpacing: 1.5, color: "#a16207", fontWeight: 700 }}>{tipo.toUpperCase()}</div>
            <div style={{ fontSize: 12.5, marginTop: 2, whiteSpace: "pre-wrap" }}>{falla}</div>
          </div>
        )}

        {/* Estado general */}
        {estado.trim() && (
          <div style={{ marginTop: 10, border: "1px solid #e2e8f0", borderRadius: 12, padding: "9px 14px" }}>
            <div style={{ fontSize: 9.5, letterSpacing: 1.5, color: "#64748b", fontWeight: 700 }}>ESTADO GENERAL DEL VEHÍCULO</div>
            <div style={{ fontSize: 12.5, marginTop: 2, whiteSpace: "pre-wrap" }}>{estado}</div>
          </div>
        )}

        {/* Servicios */}
        <div style={{ marginTop: 14 }}>
          <div style={{ fontSize: 9.5, letterSpacing: 1.5, color: "#0369a1", fontWeight: 700, marginBottom: 6 }}>SERVICIOS</div>
          {validItems.map((i) => (
            <div key={i.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 2px", borderBottom: "1px solid #e2e8f0", pageBreakInside: "avoid" }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{i.nombre}</div>
                <div style={{ fontSize: 10.5, color: "#64748b", marginTop: 1 }}>
                  {i.cant} × {money(i.precio)}
                  {i.desc > 0 && <span style={{ color: "#15803d", fontWeight: 700 }}> · {i.desc}% de descuento</span>}
                </div>
              </div>
              <div style={{ fontSize: 13.5, fontWeight: 700 }}>{money(lineTotal(i))}</div>
            </div>
          ))}
        </div>

        {/* Totales */}
        <div style={{ marginTop: 12, marginLeft: "auto", width: "58%", border: "1px solid #bfdbfe", background: "#f0f9ff", borderRadius: 14, padding: "10px 16px", pageBreakInside: "avoid" }}>
          {(conIva || descGlobal > 0) && (
            <div style={{ fontSize: 11.5, color: "#475569", display: "flex", justifyContent: "space-between" }}>
              <span>Subtotal{descGlobal > 0 ? ` (−${descGlobal}%)` : ""}</span><span>{money(subtotal)}</span>
            </div>
          )}
          {conIva && (
            <div style={{ fontSize: 11.5, color: "#475569", display: "flex", justifyContent: "space-between", marginTop: 2 }}>
              <span>IVA {ivaPct}%</span><span>{money(iva)}</span>
            </div>
          )}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 6 }}>
            <span style={{ fontSize: 12.5, fontWeight: 700 }}>Total</span>
            <span style={{ fontSize: 24, fontWeight: 800, color: "#1d4ed8" }}>{money(total)}</span>
          </div>
          {ahorro > 0.5 && <div style={{ marginTop: 3, fontSize: 11, color: "#15803d", fontWeight: 700 }}>Ahorras {money(ahorro)} 🎉</div>}
        </div>

        {/* Fotos del vehículo */}
        {fotos.length > 0 && (
          <div style={{ marginTop: 14, pageBreakInside: "avoid" }}>
            <div style={{ fontSize: 9.5, letterSpacing: 1.5, color: "#64748b", fontWeight: 700, marginBottom: 6 }}>FOTOS DEL VEHÍCULO</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
              {fotos.map((src, idx) => (
                <img key={idx} src={src} alt={`Foto ${idx + 1}`} style={{ width: "100%", height: 110, objectFit: "cover", borderRadius: 10, border: "1px solid #cbd5e1" }} />
              ))}
            </div>
          </div>
        )}

        {/* Inventario */}
        {inv.length > 0 && (
          <div style={{ marginTop: 14, pageBreakInside: "avoid" }}>
            <div style={{ fontSize: 9.5, letterSpacing: 1.5, color: "#64748b", fontWeight: 700, marginBottom: 6 }}>INVENTARIO RECIBIDO</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {INVENTARIO.filter((n) => inv.includes(n)).map((n) => (
                <span key={n} style={{ border: "1px solid #bbf7d0", background: "#f0fdf4", color: "#166534", borderRadius: 999, padding: "3px 10px", fontSize: 11, fontWeight: 600 }}>✓ {n}</span>
              ))}
            </div>
          </div>
        )}

        {/* Notas */}
        {notas.trim() && (
          <div style={{ marginTop: 14, borderLeft: "3px solid #38bdf8", background: "#f8fafc", borderRadius: 8, padding: "8px 14px", pageBreakInside: "avoid" }}>
            <div style={{ fontSize: 9.5, letterSpacing: 1.5, color: "#0369a1", fontWeight: 700 }}>NOTAS</div>
            <div style={{ fontSize: 12, marginTop: 2, whiteSpace: "pre-wrap" }}>{notas}</div>
          </div>
        )}

        {/* Pie */}
        <div style={{ marginTop: 18, background: "#0b1530", borderRadius: 14, padding: "10px 18px", color: "#fff", display: "flex", alignItems: "center", justifyContent: "space-between", pageBreakInside: "avoid" }}>
          <div style={{ fontSize: 11.5, lineHeight: 1.5 }}>
            Gracias por confiar en <b>{taller}</b> 💙<br />
            <span style={{ color: "#bae6fd" }}>Cualquier duda, escríbenos por WhatsApp.</span>
          </div>
          <img src={LOGO} alt="" style={{ height: 48, width: "auto", objectFit: "contain" }} />
        </div>
      </div>
    </main>
  );
}
