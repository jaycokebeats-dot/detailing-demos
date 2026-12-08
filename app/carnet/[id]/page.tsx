"use client";

import { Suspense, useEffect, useState, useMemo } from "react";
import { useParams, useSearchParams } from "next/navigation";
import {
  OilChangeRecord,
  fetchOilChangeById,
  fetchVehicleOilHistory,
  decodeOilRecordFallback,
} from "@/lib/oil-service";
import {
  FaWhatsapp,
  FaCar,
  FaOilCan,
  FaTachometerAlt,
  FaCalendarAlt,
  FaCheckCircle,
  FaMapMarkerAlt,
  FaHistory,
  FaExclamationTriangle,
  FaShieldAlt,
} from "react-icons/fa";

function formatFechaLarga(iso: string): string {
  if (!iso) return "-";
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  const meses = [
    "Ene",
    "Feb",
    "Mar",
    "Abr",
    "May",
    "Jun",
    "Jul",
    "Ago",
    "Sep",
    "Oct",
    "Nov",
    "Dic",
  ];
  const m = parseInt(parts[1], 10);
  return `${parts[2]} ${meses[m - 1] || parts[1]} ${parts[0]}`;
}

function formatKm(num: number): string {
  if (!num || isNaN(num)) return "0";
  return num.toLocaleString("es-MX");
}

function CarnetDigitalQrContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const rawId = (params?.id || "").toString();
  const fallbackParam = searchParams?.get("d") || "";

  const [record, setRecord] = useState<OilChangeRecord | null>(null);
  const [vehicleHistory, setVehicleHistory] = useState<OilChangeRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [kmSimulado, setKmSimulado] = useState<string>("");

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      try {
        // 1. Buscar en Supabase por código QR
        let found = await fetchOilChangeById(rawId);

        // 2. Si aún no estaba en Supabase pero venía el respaldo en el parámetro ?d=
        if (!found && fallbackParam) {
          found = decodeOilRecordFallback(fallbackParam);
        }

        if (mounted && found) {
          setRecord(found);
          if (found.patente) {
            const hist = await fetchVehicleOilHistory(found.tallerSlug, found.patente);
            if (mounted && hist.length > 0) {
              setVehicleHistory(hist);
            }
          }
        }
      } catch (e) {
        console.error("Error cargando carnet QR:", e);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [rawId, fallbackParam]);

  const isTheZone = useMemo(() => {
    if (!record) return true;
    const s = (record.tallerSlug || "").toLowerCase();
    const n = (record.tallerNombre || "").toLowerCase();
    return s.includes("the-zone") || s.includes("thezone") || n.includes("the zone");
  }, [record]);

  // Calculadora rápida para que el cliente ponga cuántos km tiene su tablero hoy y vea cuánto le falta
  const estadoKmCliente = useMemo(() => {
    if (!record || !kmSimulado.trim()) return null;
    const actualTablero = parseInt(kmSimulado.replace(/\D/g, ""), 10);
    if (isNaN(actualTablero) || actualTablero <= 0) return null;
    const restantes = record.proximoKm - actualTablero;
    const recorridos = Math.max(0, actualTablero - record.kmActual);
    const totalIntervalo = Math.max(1, record.proximoKm - record.kmActual);
    const pct = Math.min(100, Math.max(0, Math.round((recorridos / totalIntervalo) * 100)));
    return {
      actualTablero,
      restantes,
      pct,
      vencido: restantes <= 0,
      proximoAVencer: restantes > 0 && restantes <= 1000,
    };
  }, [record, kmSimulado]);

  if (loading) {
    return (
      <main className="admin-scope min-h-screen bg-[#050913] text-white flex flex-col items-center justify-center p-6">
        <div className="w-12 h-12 rounded-full border-3 border-sky-400 border-t-transparent animate-spin mb-4" />
        <p className="text-sm text-sky-200 font-semibold">Cargando tu Carnet Digital de Mantenimiento...</p>
      </main>
    );
  }

  if (!record) {
    return (
      <main className="admin-scope min-h-screen bg-[#050913] text-white flex flex-col items-center justify-center p-6 text-center">
        <img
          src="/logo/the-zone-logo.png"
          alt="The Zone Car Detailing"
          className="h-20 w-auto object-contain mb-5 drop-shadow-[0_6px_24px_rgba(0,102,255,0.5)]"
        />
        <div className="max-w-md bg-[#0b1324] border border-sky-500/25 rounded-3xl p-6 space-y-4 shadow-2xl">
          <FaExclamationTriangle className="size-8 text-amber-400 mx-auto" />
          <h1 className="text-lg font-extrabold text-white">Código QR no encontrado ({rawId})</h1>
          <p className="text-xs text-slate-300 leading-relaxed">
            No encontramos un servicio asociado a este código o todavía no fue sincronizado por el taller. Escríbenos por WhatsApp para ayudarte de inmediato.
          </p>
          <a
            href="https://wa.me/524442346440?text=Hola!%20Escane%C3%A9%20mi%20sticker%20QR%20de%20cambio%20de%20aceite%20y%20quisiera%20consultar%20mi%20pr%C3%B3ximo%20servicio."
            target="_blank"
            rel="noopener noreferrer"
            className="btn-thezone w-full py-3.5 rounded-2xl text-xs font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-2"
          >
            <FaWhatsapp className="size-4" />
            <span>Consultar por WhatsApp</span>
          </a>
        </div>
      </main>
    );
  }

  const waTaller = (record.tallerWhatsapp || "524442346440").replace(/\D/g, "") || "524442346440";
  const msgAgendarProximo = `¡Hola ${record.tallerNombre}! Escaneé el código QR de mi *${
    record.vehiculoMarcaModelo || "vehículo"
  }* (${record.patente || "Folio " + record.folio}) y quiero agendar mi próximo cambio de aceite sugerido a los *${formatKm(
    record.proximoKm
  )} km*.`;
  const waAgendarHref = `https://wa.me/${waTaller}?text=${encodeURIComponent(msgAgendarProximo)}`;

  const filtrosIncluidos = [
    { label: "Filtro de Aceite Nuevo", ok: record.filtroAceite },
    { label: "Filtro de Aire de Motor", ok: record.filtroAire },
    { label: "Filtro de Cabina (A/C)", ok: record.filtroCabina },
    { label: "Filtro de Combustible", ok: record.filtroCombustible },
    { label: "Revisión de Niveles y Puntos de Seguridad", ok: record.revisionNiveles },
  ].filter((f) => f.ok);

  return (
    <main className="admin-scope min-h-screen bg-[#040811] text-slate-100 pb-16 relative overflow-hidden">
      {/* Glow ambiental The Zone */}
      <div
        className="absolute -top-28 left-1/2 -translate-x-1/2 w-[520px] h-[340px] rounded-full pointer-events-none blur-[130px] opacity-35"
        style={{ background: "radial-gradient(circle, #0066ff 0%, #38bdf8 45%, transparent 75%)" }}
      />

      <div className="relative z-10 max-w-lg mx-auto px-4 pt-6 space-y-5">
        {/* Cabecera con Logo Oficial de The Zone */}
        <header className="text-center space-y-2">
          {isTheZone && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src="/logo/the-zone-logo.png"
              alt={record.tallerNombre}
              className="h-20 sm:h-24 w-auto object-contain mx-auto drop-shadow-[0_8px_28px_rgba(0,102,255,0.55)]"
            />
          )}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/15 border border-sky-400/35 text-[10px] font-extrabold uppercase tracking-widest text-sky-300">
            <FaShieldAlt className="size-3 text-sky-400" />
            <span>Carnet Digital Verificado · {record.id}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Control de Cambio de Aceite
          </h1>
        </header>

        {/* TARJETA 1: IDENTIFICACIÓN DEL AUTO Y PATENTE */}
        <section className="bg-gradient-to-b from-[#0c162b] to-[#080f1e] border border-sky-400/35 rounded-3xl p-5 shadow-[0_14px_40px_rgba(0,0,0,0.6)] space-y-4">
          <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-widest text-sky-400 block">
                Vehículo Registrado
              </span>
              <h2 className="text-lg sm:text-xl font-extrabold text-white leading-snug mt-0.5">
                {record.vehiculoMarcaModelo || "Vehículo"}
                {record.vehiculoAnio ? ` (${record.vehiculoAnio})` : ""}
              </h2>
              {record.vehiculoColor && (
                <p className="text-xs text-slate-400 mt-0.5">{record.vehiculoColor}</p>
              )}
              {record.clienteNombre && (
                <p className="text-xs text-slate-300 mt-1.5">
                  Titular: <strong className="text-white">{record.clienteNombre}</strong>
                </p>
              )}
            </div>

            {/* Chapa / Placa estilo matrícula */}
            <div className="shrink-0 bg-[#050a14] border-2 border-sky-400/70 rounded-2xl px-3.5 py-2 text-center shadow-[0_0_20px_rgba(56,189,248,0.2)]">
              <span className="block text-[8.5px] font-extrabold uppercase tracking-widest text-sky-300">
                PLACAS / PATENTE
              </span>
              <span className="block text-base sm:text-lg font-mono font-black tracking-widest text-white mt-0.5">
                {record.patente || "S/D"}
              </span>
            </div>
          </div>

          {/* BLOQUE PRINCIPAL: CUÁNDO FUE Y CUÁNDO TOCA RENOVAR */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Servicio Realizado */}
            <div className="bg-[#060b16] border border-white/10 rounded-2xl p-4">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <FaTachometerAlt className="size-3 text-slate-400" />
                <span>Entrega / Servicio Realizado</span>
              </div>
              <div className="text-2xl font-mono font-black text-white mt-1">
                {formatKm(record.kmActual)} <span className="text-xs font-sans text-slate-400">KM</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-300 mt-1.5">
                <FaCalendarAlt className="size-3 text-sky-400" />
                <span>{formatFechaLarga(record.fechaCambio)}</span>
              </div>
            </div>

            {/* Próximo Cambio Sugerido */}
            <div className="bg-gradient-to-br from-sky-600/25 via-blue-700/20 to-sky-900/30 border-2 border-sky-400 rounded-2xl p-4 shadow-[0_0_25px_rgba(0,102,255,0.28)]">
              <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-sky-300">
                <span>🔔</span>
                <span>Próximo Cambio (+{formatKm(record.intervaloKm)} km)</span>
              </div>
              <div className="text-2xl font-mono font-black text-white mt-1">
                {formatKm(record.proximoKm)} <span className="text-xs font-sans text-sky-200">KM</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-sky-100 font-semibold mt-1.5">
                <FaCalendarAlt className="size-3 text-sky-300" />
                <span>O antes del {formatFechaLarga(record.proximaFecha)}</span>
              </div>
            </div>
          </div>

          {/* CALCULADORA INTERACTIVA PARA EL CLIENTE */}
          <div className="bg-[#060b16]/90 border border-sky-500/20 rounded-2xl p-3.5 space-y-2.5">
            <label className="block text-[11px] font-bold text-sky-200">
              🧮 ¿Cuántos kilómetros marca tu tablero hoy?
            </label>
            <div className="relative">
              <input
                type="text"
                inputMode="numeric"
                value={kmSimulado}
                onChange={(e) => setKmSimulado(e.target.value.replace(/\D/g, ""))}
                placeholder={`Escribe tu km actual (ej: ${record.kmActual + 4500})`}
                className="w-full bg-[#0a1326] border border-white/15 focus:border-sky-400 rounded-xl pl-3.5 pr-12 py-2.5 text-sm font-mono font-bold text-white placeholder:text-slate-500 placeholder:font-sans placeholder:font-normal focus:outline-none"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                KM
              </span>
            </div>

            {estadoKmCliente && (
              <div className="pt-1 space-y-2">
                <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      estadoKmCliente.vencido
                        ? "bg-rose-500"
                        : estadoKmCliente.proximoAVencer
                          ? "bg-amber-400"
                          : "bg-gradient-to-r from-blue-500 to-sky-400"
                    }`}
                    style={{ width: `${estadoKmCliente.pct}%` }}
                  />
                </div>
                {estadoKmCliente.vencido ? (
                  <p className="text-xs font-extrabold text-rose-400">
                    ⚠️ ¡Ya alcanzaste el kilometraje de cambio! Te pasaste por{" "}
                    {formatKm(Math.abs(estadoKmCliente.restantes))} km. Agenda tu cita abajo.
                  </p>
                ) : estadoKmCliente.proximoAVencer ? (
                  <p className="text-xs font-extrabold text-amber-300">
                    🔔 ¡Estás cerca! Te quedan solo {formatKm(estadoKmCliente.restantes)} km para tu cambio de aceite.
                  </p>
                ) : (
                  <p className="text-xs font-semibold text-emerald-300">
                    ✅ Todo en orden: todavía te quedan{" "}
                    <strong>{formatKm(estadoKmCliente.restantes)} km</strong> para tu próximo cambio.
                  </p>
                )}
              </div>
            )}
          </div>
        </section>

        {/* TARJETA 2: DETALLE TÉCNICO DEL ACEITE Y FILTROS */}
        <section className="bg-[#0a1222] border border-white/10 rounded-3xl p-5 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-white/10 pb-3">
            <div className="p-2 rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-400">
              <FaOilCan className="size-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white">Detalle del Aceite & Servicio</h3>
              <p className="text-[11px] text-slate-400">Folio #{record.folio}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="bg-[#060b16] border border-white/10 rounded-2xl p-3">
              <span className="text-[9.5px] uppercase font-bold text-slate-400 block">Viscosidad</span>
              <strong className="text-xs sm:text-sm text-white font-extrabold mt-0.5 block">
                {record.tipoAceite || "Sintético"}
              </strong>
            </div>
            <div className="bg-[#060b16] border border-white/10 rounded-2xl p-3">
              <span className="text-[9.5px] uppercase font-bold text-slate-400 block">Marca</span>
              <strong className="text-xs sm:text-sm text-white font-extrabold mt-0.5 block">
                {record.marcaAceite || "Premium"}
              </strong>
            </div>
            <div className="bg-[#060b16] border border-white/10 rounded-2xl p-3">
              <span className="text-[9.5px] uppercase font-bold text-slate-400 block">Cantidad</span>
              <strong className="text-xs sm:text-sm text-white font-extrabold mt-0.5 block">
                {record.litrosAceite || "-"}
              </strong>
            </div>
          </div>

          {filtrosIncluidos.length > 0 && (
            <div className="space-y-2 pt-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Trabajos realizados en esta visita:
              </span>
              <div className="grid grid-cols-1 gap-1.5">
                {filtrosIncluidos.map((f) => (
                  <div
                    key={f.label}
                    className="flex items-center gap-2.5 bg-emerald-500/10 border border-emerald-500/25 rounded-xl px-3 py-2 text-xs font-semibold text-emerald-200"
                  >
                    <FaCheckCircle className="size-3.5 text-emerald-400 shrink-0" />
                    <span>{f.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {record.observaciones && (
            <div className="bg-amber-500/10 border border-amber-400/30 rounded-2xl p-3.5 text-xs text-amber-100 space-y-1">
              <span className="font-extrabold uppercase tracking-wider text-[10px] text-amber-300 block">
                📝 Observaciones del Taller:
              </span>
              <p className="leading-relaxed">{record.observaciones}</p>
            </div>
          )}
        </section>

        {/* HISTORIAL DEL VEHÍCULO (SI TIENE MÁS DE 1 VISITA) */}
        {vehicleHistory.length > 1 && (
          <section className="bg-[#0a1222] border border-white/10 rounded-3xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-sky-300">
              <FaHistory className="size-3.5" />
              <span>Historial de Mantenimientos ({vehicleHistory.length})</span>
            </div>
            <div className="space-y-2">
              {vehicleHistory.map((h) => {
                const isCurrent = h.id === record.id;
                return (
                  <a
                    key={h.id}
                    href={`/carnet/${h.id}`}
                    className={`block rounded-2xl p-3 border transition ${
                      isCurrent
                        ? "bg-sky-500/15 border-sky-400/50"
                        : "bg-[#060b16] border-white/10 hover:border-sky-400/30"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-white">{formatFechaLarga(h.fechaCambio)}</span>
                      <span className="font-mono font-black text-sky-300">{formatKm(h.kmActual)} km</span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {h.marcaAceite} {h.tipoAceite} · Próx: {formatKm(h.proximoKm)} km
                    </div>
                  </a>
                );
              })}
            </div>
          </section>
        )}

        {/* BOTÓN DE CONTACTO Y AGENDAR CITA EN THE ZONE */}
        <section className="bg-gradient-to-b from-[#0d1930] to-[#081020] border border-sky-400/30 rounded-3xl p-5 text-center space-y-3.5 shadow-xl">
          <h3 className="text-base font-extrabold text-white">
            ¿Ya te toca renovar tu cambio de aceite?
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Agenda tu cita directamente por WhatsApp con <strong>{record.tallerNombre}</strong> y mantenemos al día el historial de tu auto.
          </p>

          <a
            href={waAgendarHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-thezone w-full py-4 px-5 rounded-2xl text-xs sm:text-sm font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-2.5 shadow-[0_8px_28px_rgba(0,102,255,0.5)]"
          >
            <FaWhatsapp className="size-5" />
            <span>Agendar Cita por WhatsApp</span>
          </a>

          {record.tallerDireccion && (
            <div className="pt-2 text-[11px] text-slate-400 flex items-center justify-center gap-1.5">
              <FaMapMarkerAlt className="size-3 text-sky-400 shrink-0" />
              <span>{record.tallerDireccion}</span>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export default function CarnetDigitalQrPage() {
  return (
    <Suspense
      fallback={
        <main className="admin-scope min-h-screen bg-[#050913] text-white flex flex-col items-center justify-center p-6">
          <div className="w-12 h-12 rounded-full border-3 border-sky-400 border-t-transparent animate-spin mb-4" />
          <p className="text-sm text-sky-200 font-semibold">Cargando tu Carnet Digital...</p>
        </main>
      }
    >
      <CarnetDigitalQrContent />
    </Suspense>
  );
}
