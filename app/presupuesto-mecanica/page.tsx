"use client";

import { useEffect, useMemo, useState } from "react";
import { FaWhatsapp, FaFilePdf, FaTrash, FaPlus } from "react-icons/fa";

type Item = { id: number; nombre: string; cant: number; precio: number; desc: number };
type Tipo = "Reparación" | "Mantenimiento" | "Garantía";

const INVENTARIO = [
  "Antenas", "Gata", "Pisos", "Botiquín", "Herramientas", "Rueda de repuesto",
  "Documentos", "Llave 1", "Tag", "Encendedor", "Llave 2", "Tapas de ruedas",
  "Extintor", "Llave de rueda", "Triángulos",
];

const STORAGE_KEY = "presupuesto-mecanica-v1";
const money = (n: number) =>
  "$" + (isFinite(n) ? n : 0).toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

let nextId = 1;
const newItem = (): Item => ({ id: nextId++, nombre: "", cant: 1, precio: 0, desc: 0 });

export default function PresupuestoMecanica() {
  const [ready, setReady] = useState(false);
  const [taller, setTaller] = useState("The Zone Car Detailing");
  const [numero, setNumero] = useState(1);
  const [cliente, setCliente] = useState("");
  const [telefono, setTelefono] = useState("");
  const [tipo, setTipo] = useState<Tipo>("Mantenimiento");
  const [falla, setFalla] = useState("");
  const [items, setItems] = useState<Item[]>([newItem()]);
  const [auto, setAuto] = useState({ marca: "", modelo: "", patente: "", anio: "", color: "" });
  const [km, setKm] = useState("");
  const [combustible, setCombustible] = useState(50);
  const [estado, setEstado] = useState("");
  const [inv, setInv] = useState<string[]>([]);
  const [conIva, setConIva] = useState(true);
  const [ivaPct, setIvaPct] = useState(16);
  const [descGlobal, setDescGlobal] = useState(0);
  const [notas, setNotas] = useState("");

  // Persistencia local
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (d.taller) setTaller(d.taller);
        if (d.numero) setNumero(d.numero);
        setCliente(d.cliente || "");
        setTelefono(d.telefono || "");
        setTipo(d.tipo || "Mantenimiento");
        setFalla(d.falla || "");
        if (d.items?.length) {
          setItems(d.items);
          nextId = Math.max(...d.items.map((i: Item) => i.id)) + 1;
        }
        if (d.auto) setAuto(d.auto);
        setKm(d.km || "");
        setCombustible(d.combustible ?? 50);
        setEstado(d.estado || "");
        setInv(d.inv || []);
        setConIva(d.conIva ?? true);
        setIvaPct(d.ivaPct ?? 16);
        setDescGlobal(d.descGlobal ?? 0);
        setNotas(d.notas || "");
      }
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ taller, numero, cliente, telefono, tipo, falla, items, auto, km, combustible, estado, inv, conIva, ivaPct, descGlobal, notas })
    );
  }, [ready, taller, numero, cliente, telefono, tipo, falla, items, auto, km, combustible, estado, inv, conIva, ivaPct, descGlobal, notas]);

  const lineTotal = (i: Item) => i.cant * i.precio * (1 - i.desc / 100);
  const { subtotal, ahorro, iva, total } = useMemo(() => {
    const bruto = items.reduce((a, i) => a + i.cant * i.precio, 0);
    const conDesc = items.reduce((a, i) => a + lineTotal(i), 0);
    const base = conDesc * (1 - descGlobal / 100);
    const iv = conIva ? base * (ivaPct / 100) : 0;
    return { subtotal: base, ahorro: bruto - base, iva: iv, total: base + iv };
  }, [items, descGlobal, conIva, ivaPct]);

  const upd = (id: number, patch: Partial<Item>) =>
    setItems((l) => l.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  const toggleInv = (n: string) => setInv((l) => (l.includes(n) ? l.filter((x) => x !== n) : [...l, n]));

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
    window.open(`https://wa.me/${tel}?text=${encodeURIComponent(mensaje())}`, "_blank");
  };

  const nuevo = () => {
    if (!confirm("¿Empezar un presupuesto nuevo? Se borra el actual.")) return;
    setNumero((n) => n + 1);
    setCliente(""); setTelefono(""); setTipo("Mantenimiento"); setFalla("");
    setItems([newItem()]); setAuto({ marca: "", modelo: "", patente: "", anio: "", color: "" });
    setKm(""); setCombustible(50); setEstado(""); setInv([]); setDescGlobal(0); setNotas("");
  };

  const inputCls =
    "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100";
  const labelCls = "text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-1 block";

  return (
    <main className="min-h-screen bg-slate-100 text-slate-800 p-3 sm:p-6 print:bg-white print:p-0">
      <style>{`
        @media print {
          @page { size: A4; margin: 10mm; }
          .screen-only { display: none !important; }
          .print-only { display: block !important; }
          body { background: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
        .print-only { display: none; }
      `}</style>

      {/* ============ PANTALLA ============ */}
      <div className="screen-only mx-auto max-w-6xl">
        <header className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white px-5 py-3 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="text-lg font-bold">Orden #{numero}</div>
            <input
              value={taller}
              onChange={(e) => setTaller(e.target.value)}
              className="rounded-lg border border-transparent px-2 py-1 text-sm text-slate-500 hover:border-slate-200 focus:border-blue-300 outline-none"
            />
            <span className="text-xs text-slate-400">{fecha}</span>
          </div>
          <div className="flex gap-2">
            <button onClick={nuevo} className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-50">
              Nuevo
            </button>
            <button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-full bg-rose-500 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-600">
              <FaFilePdf /> PDF
            </button>
            <button onClick={enviarWhatsapp} className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-600">
              <FaWhatsapp /> Enviar
            </button>
          </div>
        </header>

        <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
          {/* IZQUIERDA */}
          <section className="rounded-2xl bg-white p-5 shadow-sm">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Cliente</label>
                <input className={inputCls} value={cliente} onChange={(e) => setCliente(e.target.value)} placeholder="Nombre del cliente" />
              </div>
              <div>
                <label className={labelCls}>WhatsApp</label>
                <div className="flex gap-2">
                  <input className={inputCls} value={telefono} onChange={(e) => setTelefono(e.target.value)} placeholder="444 123 4567" inputMode="tel" />
                  <button
                    onClick={enviarWhatsapp}
                    title="Enviar presupuesto por WhatsApp"
                    className="shrink-0 rounded-lg bg-emerald-500 px-3 text-white hover:bg-emerald-600"
                  >
                    <FaWhatsapp className="size-5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-1 flex items-center justify-between">
                <label className={labelCls + " !mb-0"}>Falla o requerimiento</label>
                <div className="flex gap-3 text-xs text-slate-500">
                  {(["Reparación", "Mantenimiento", "Garantía"] as Tipo[]).map((t) => (
                    <label key={t} className="flex cursor-pointer items-center gap-1">
                      <input type="radio" checked={tipo === t} onChange={() => setTipo(t)} className="accent-blue-600" /> {t}
                    </label>
                  ))}
                </div>
              </div>
              <textarea className={inputCls} rows={2} value={falla} onChange={(e) => setFalla(e.target.value)} placeholder="Ej: Mantenimiento 50,000 km" />
            </div>

            {/* Tabla */}
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wide text-slate-400">
                    <th className="pb-2 font-semibold">Servicio o producto</th>
                    <th className="pb-2 font-semibold w-16">Cant</th>
                    <th className="pb-2 font-semibold w-28">Precio</th>
                    <th className="pb-2 font-semibold w-16">Desc</th>
                    <th className="pb-2 font-semibold w-28 text-right">Total</th>
                    <th className="w-8" />
                  </tr>
                </thead>
                <tbody>
                  {items.map((i) => (
                    <tr key={i.id} className="border-t border-slate-100">
                      <td className="py-2 pr-2">
                        <input className={inputCls} value={i.nombre} onChange={(e) => upd(i.id, { nombre: e.target.value })} placeholder="Ej: Cambio de aceite" />
                      </td>
                      <td className="py-2 pr-2">
                        <input type="number" min={1} className={inputCls} value={i.cant} onChange={(e) => upd(i.id, { cant: Number(e.target.value) || 0 })} />
                      </td>
                      <td className="py-2 pr-2">
                        <input type="number" min={0} className={inputCls} value={i.precio || ""} onChange={(e) => upd(i.id, { precio: Number(e.target.value) || 0 })} placeholder="0" />
                      </td>
                      <td className="py-2 pr-2">
                        <div className="relative">
                          <input type="number" min={0} max={100} className={inputCls + " pr-5"} value={i.desc || ""} onChange={(e) => upd(i.id, { desc: Math.min(100, Number(e.target.value) || 0) })} placeholder="0" />
                          <span className="absolute right-2 top-2 text-xs text-slate-400">%</span>
                        </div>
                      </td>
                      <td className="py-2 pr-2 text-right font-semibold">{money(lineTotal(i))}</td>
                      <td className="py-2">
                        <button
                          onClick={() => setItems((l) => (l.length > 1 ? l.filter((x) => x.id !== i.id) : [newItem()]))}
                          className="text-rose-400 hover:text-rose-600"
                          aria-label="Quitar"
                        >
                          <FaTrash className="size-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <button onClick={() => setItems((l) => [...l, newItem()])} className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700">
                <FaPlus className="size-3" /> Agregar nuevo producto o servicio
              </button>
            </div>

            <div className="mt-4">
              <label className={labelCls}>Notas para el cliente (opcional)</label>
              <textarea className={inputCls} rows={2} value={notas} onChange={(e) => setNotas(e.target.value)} placeholder="Ej: Presupuesto válido por 7 días" />
            </div>

            {/* Totales */}
            <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-4">
              <div>
                <label className={labelCls}>Descuento %</label>
                <input type="number" min={0} max={100} className={inputCls} value={descGlobal || ""} onChange={(e) => setDescGlobal(Math.min(100, Number(e.target.value) || 0))} placeholder="0" />
              </div>
              <div>
                <label className={labelCls}>Subtotal</label>
                <div className="rounded-lg bg-white px-3 py-2 text-sm font-bold">{money(subtotal)}</div>
              </div>
              <div>
                <label className={labelCls + " flex items-center gap-1"}>
                  <input type="checkbox" checked={conIva} onChange={(e) => setConIva(e.target.checked)} className="accent-blue-600" /> IVA {ivaPct}%
                </label>
                <div className="rounded-lg bg-white px-3 py-2 text-sm font-bold">{money(iva)}</div>
              </div>
              <div>
                <label className={labelCls}>Total</label>
                <div className="rounded-lg bg-blue-100 px-3 py-2 text-sm font-extrabold text-blue-700">{money(total)}</div>
              </div>
            </div>
          </section>

          {/* DERECHA */}
          <section className="rounded-2xl bg-white p-5 shadow-sm">
            <div className="rounded-xl border border-slate-200 p-4">
              <div className="mb-3 text-sm font-bold">🚗 Vehículo</div>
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
                <label className={labelCls}>Nivel de combustible: {combustible}%</label>
                <input type="range" min={0} max={100} step={25} value={combustible} onChange={(e) => setCombustible(Number(e.target.value))} className="w-full accent-emerald-500" />
                <div className="flex justify-between text-[10px] text-slate-400"><span>E</span><span>1/4</span><span>1/2</span><span>3/4</span><span>F</span></div>
              </div>
            </div>

            <div className="mt-4">
              <label className={labelCls}>Estado general del vehículo</label>
              <textarea className={inputCls} rows={3} value={estado} onChange={(e) => setEstado(e.target.value)} placeholder="Ej: Raya en puerta derecha" />
            </div>

            <div className="mt-4">
              <label className={labelCls}>Inventario del vehículo</label>
              <div className="grid grid-cols-3 gap-x-3 gap-y-2 text-sm">
                {INVENTARIO.map((n) => (
                  <label key={n} className="flex cursor-pointer items-center gap-2">
                    <input type="checkbox" checked={inv.includes(n)} onChange={() => toggleInv(n)} className="size-4 accent-blue-600" /> {n}
                  </label>
                ))}
              </div>
            </div>

            <button onClick={() => window.print()} className="mt-6 w-full rounded-full bg-blue-500 py-3 text-sm font-semibold text-white hover:bg-blue-600">
              Imprimir / Guardar PDF
            </button>
          </section>
        </div>
      </div>

      {/* ============ PDF AMIGABLE ============ */}
      <div className="print-only" style={{ fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", color: "#1e293b" }}>
        <div style={{ background: "linear-gradient(135deg,#2563eb,#38bdf8)", borderRadius: 20, padding: "22px 26px", color: "#fff" }}>
          <div style={{ fontSize: 13, opacity: 0.9 }}>🔧 {taller}</div>
          <div style={{ fontSize: 30, fontWeight: 800, marginTop: 4 }}>¡Tu presupuesto está listo!</div>
          <div style={{ fontSize: 13, marginTop: 6, opacity: 0.95 }}>
            Orden #{numero} · {fecha}
          </div>
        </div>

        <div style={{ display: "flex", gap: 12, marginTop: 14 }}>
          <div style={{ flex: 1, background: "#f1f5f9", borderRadius: 16, padding: "12px 16px" }}>
            <div style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>👤 CLIENTE</div>
            <div style={{ fontSize: 16, fontWeight: 700, marginTop: 2 }}>{cliente || "—"}</div>
            {telefono && <div style={{ fontSize: 12, color: "#64748b" }}>{telefono}</div>}
          </div>
          <div style={{ flex: 1, background: "#f1f5f9", borderRadius: 16, padding: "12px 16px" }}>
            <div style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>🚗 TU AUTO</div>
            <div style={{ fontSize: 16, fontWeight: 700, marginTop: 2 }}>{autoTxt || "—"}</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>
              {[auto.patente, auto.color, km && `${km} km`].filter(Boolean).join(" · ")}
            </div>
          </div>
        </div>

        {falla && (
          <div style={{ marginTop: 12, background: "#fef9c3", borderRadius: 16, padding: "10px 16px", fontSize: 13 }}>
            📝 <b>{tipo}:</b> {falla}
          </div>
        )}

        <div style={{ marginTop: 16 }}>
          {validItems.map((i) => (
            <div
              key={i.id}
              style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "11px 16px", marginBottom: 8, borderRadius: 14, background: "#f8fafc", border: "1px solid #e2e8f0", pageBreakInside: "avoid" }}
            >
              <div>
                <div style={{ fontSize: 15, fontWeight: 700 }}>✅ {i.nombre}</div>
                <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>
                  {i.cant} × {money(i.precio)}
                  {i.desc > 0 && <span style={{ color: "#16a34a", fontWeight: 700 }}> · {i.desc}% off 🎉</span>}
                </div>
              </div>
              <div style={{ fontSize: 16, fontWeight: 800 }}>{money(lineTotal(i))}</div>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 14, borderRadius: 20, padding: "16px 22px", background: "#eff6ff", border: "2px solid #bfdbfe", pageBreakInside: "avoid" }}>
          {(conIva || descGlobal > 0) && (
            <div style={{ fontSize: 13, color: "#475569", display: "flex", justifyContent: "space-between" }}>
              <span>Subtotal{descGlobal > 0 ? ` (con ${descGlobal}% de descuento)` : ""}</span>
              <span>{money(subtotal)}</span>
            </div>
          )}
          {conIva && (
            <div style={{ fontSize: 13, color: "#475569", display: "flex", justifyContent: "space-between", marginTop: 3 }}>
              <span>IVA {ivaPct}%</span>
              <span>{money(iva)}</span>
            </div>
          )}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
            <span style={{ fontSize: 15, fontWeight: 700 }}>Total</span>
            <span style={{ fontSize: 30, fontWeight: 900, color: "#2563eb" }}>{money(total)}</span>
          </div>
          {ahorro > 0.5 && (
            <div style={{ marginTop: 6, fontSize: 12, color: "#16a34a", fontWeight: 700 }}>🎉 ¡Te ahorras {money(ahorro)}!</div>
          )}
        </div>

        {notas && <div style={{ marginTop: 12, fontSize: 12, color: "#475569" }}>💬 {notas}</div>}

        <div style={{ marginTop: 20, textAlign: "center", fontSize: 13, color: "#64748b" }}>
          Gracias por confiar en <b>{taller}</b> 💙<br />
          Cualquier duda, escríbenos por WhatsApp 🙌
        </div>
      </div>
    </main>
  );
}

