"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FaCopy, FaExternalLinkAlt } from "react-icons/fa";
import TallerModule from "@/components/sistema/TallerModule";
import AutopilotConfigModule from "@/components/sistema/AutopilotConfigModule";
import PublicBookingPortal from "@/components/sistema/PublicBookingPortal";
import {
  getApexDemoBusiness,
  getInitialSuiteTallerData,
  SUITE_COUNTRIES,
  SuiteCountryCode,
} from "@/components/sistema/sistema-config";
import {
  fetchTallerCloudData,
  Gasto,
  PresupuestoGuardado,
  saveTallerCloudData,
  subscribeToTallerRealtime,
  Trabajo,
} from "@/lib/taller-sync";
import {
  AutopilotBookingConfig,
  fetchAutopilotConfig,
  getDefaultAutopilotConfig,
  getPublicShareIdFromCloudSlug,
  saveAutopilotConfig,
  sanitizeAutopilotSlug,
} from "@/lib/autopilot-booking";

type AutopilotTab = "pizarra" | "menu" | "cliente";

function resolveAutopilotSession(): {
  cloudSlug: string;
  customName: string | null;
  initialCountry: SuiteCountryCode;
  startEmpty: boolean;
  initialTab: AutopilotTab;
} {
  if (typeof window === "undefined") {
    return {
      cloudSlug: "autopilot-demo",
      customName: null,
      initialCountry: "MX",
      startEmpty: false,
      initialTab: "pizarra",
    };
  }

  const params = new URLSearchParams(window.location.search);
  const forceDemo = params.get("demo") === "1";
  const cuentaParam = sanitizeAutopilotSlug(
    params.get("cuenta") || params.get("cliente") || ""
  ).slice(0, 32);
  const nombreParam = (params.get("nombre") || "").trim();
  const paisParam = (params.get("pais") || "").toUpperCase();
  const startEmpty = params.get("vacia") === "1";
  const tabRaw = (params.get("tab") || "").toLowerCase();
  const initialTab: AutopilotTab =
    tabRaw === "menu" || tabRaw === "config"
      ? "menu"
      : tabRaw === "cliente" || tabRaw === "reservar"
      ? "cliente"
      : "pizarra";

  let savedCountry: SuiteCountryCode = "MX";
  try {
    if (forceDemo) {
      localStorage.removeItem("autopilot_active_cuenta");
      localStorage.removeItem("autopilot_active_nombre");
    }
    if (paisParam === "AR" || paisParam === "MX" || paisParam === "CO") {
      localStorage.setItem("autopilot_active_pais", paisParam);
      savedCountry = paisParam as SuiteCountryCode;
    } else {
      const prevPais = localStorage.getItem("autopilot_active_pais");
      if (prevPais === "AR" || prevPais === "MX" || prevPais === "CO") {
        savedCountry = prevPais as SuiteCountryCode;
      }
    }

    if (cuentaParam.length >= 2) {
      localStorage.setItem("autopilot_active_cuenta", cuentaParam);
      if (nombreParam) {
        localStorage.setItem("autopilot_active_nombre", nombreParam);
      }
      const effectiveName =
        nombreParam || localStorage.getItem("autopilot_active_nombre") || null;
      return {
        cloudSlug: `autopilot-cuenta-${cuentaParam}`,
        customName: effectiveName,
        initialCountry: savedCountry,
        startEmpty,
        initialTab,
      };
    }

    const prevCuenta = !forceDemo
      ? localStorage.getItem("autopilot_active_cuenta")
      : null;
    if (prevCuenta && prevCuenta.length >= 2) {
      return {
        cloudSlug: `autopilot-cuenta-${prevCuenta}`,
        customName: localStorage.getItem("autopilot_active_nombre") || null,
        initialCountry: savedCountry,
        startEmpty: false,
        initialTab,
      };
    }

    let visitorId = localStorage.getItem("autopilot_visitor_id");
    if (!visitorId || !/^[a-z0-9]{6,20}$/.test(visitorId)) {
      visitorId =
        Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
      localStorage.setItem("autopilot_visitor_id", visitorId);
    }

    return {
      cloudSlug: `autopilot-visitante-${visitorId}`,
      customName: null,
      initialCountry: savedCountry,
      startEmpty: false,
      initialTab,
    };
  } catch {
    return {
      cloudSlug: "autopilot-demo",
      customName: null,
      initialCountry: "MX",
      startEmpty: false,
      initialTab: "pizarra",
    };
  }
}

export default function AutopilotDemoPage() {
  const [activeTab, setActiveTab] = useState<AutopilotTab>("pizarra");
  const [cloudSlug, setCloudSlug] = useState<string>("autopilot-demo");
  const [customName, setCustomName] = useState<string | null>(null);
  const [country, setCountry] = useState<SuiteCountryCode>("MX");
  const [origin, setOrigin] = useState<string>("https://detailing-demos-three.vercel.app");

  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<"synced" | "saving" | "offline">("synced");
  const [reminderTrigger, setReminderTrigger] = useState(0);

  const [trabajos, setTrabajos] = useState<Trabajo[]>([]);
  const [gastos, setGastos] = useState<Gasto[]>([]);
  const [presupuestos, setPresupuestos] = useState<PresupuestoGuardado[]>([]);
  const [bookingConfig, setBookingConfig] = useState<AutopilotBookingConfig>(() =>
    getDefaultAutopilotConfig("MX")
  );

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3800);
  };

  const biz = useMemo(() => {
    const base = getApexDemoBusiness(country);
    if (!customName) return base;
    return {
      ...base,
      nombre: customName,
      logo_url: undefined,
    };
  }, [country, customName]);

  const initials = useMemo(() => {
    if (!customName) return "AD";
    return customName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || "")
      .join("");
  }, [customName]);

  const publicUrl = useMemo(() => {
    const shareId = getPublicShareIdFromCloudSlug(cloudSlug);
    return `${origin}/reservar?taller=${encodeURIComponent(shareId)}&pais=${country}`;
  }, [origin, cloudSlug, country]);

  useEffect(() => {
    let mounted = true;
    const session = resolveAutopilotSession();
    setCloudSlug(session.cloudSlug);
    setCustomName(session.customName);
    setCountry(session.initialCountry);
    setActiveTab(session.initialTab);
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get("recordatorio") === "1") {
      setActiveTab("pizarra");
      setReminderTrigger((n) => n + 1);
    }

    async function init() {
      setLoading(true);
      try {
        const [cloudTaller, cloudCfg] = await Promise.all([
          fetchTallerCloudData(session.cloudSlug),
          fetchAutopilotConfig(
            session.cloudSlug,
            session.initialCountry,
            session.customName
          ),
        ]);

        if (mounted) {
          setBookingConfig(cloudCfg);
        }

        // Persistir la config inicial en Supabase para que el link público `/reservar` la lea de inmediato
        await saveAutopilotConfig(session.cloudSlug, cloudCfg);

        if (cloudTaller !== null) {
          if (mounted) {
            setTrabajos(cloudTaller.trabajos || []);
            setGastos(cloudTaller.gastos || []);
            setPresupuestos(cloudTaller.presupuestos || []);
            setSyncStatus("synced");
          }
        } else {
          const seed = session.startEmpty
            ? { trabajos: [], gastos: [], presupuestos: [], clientes: [], version: 1 }
            : getInitialSuiteTallerData(session.initialCountry);
          if (mounted) {
            setTrabajos(seed.trabajos);
            setGastos(seed.gastos);
            setPresupuestos(seed.presupuestos || []);
          }
          const res = await saveTallerCloudData(session.cloudSlug, seed);
          if (mounted) setSyncStatus(res.success ? "synced" : "offline");
        }
      } catch {
        const fresh = getInitialSuiteTallerData(session.initialCountry);
        if (mounted) {
          setTrabajos(fresh.trabajos);
          setGastos(fresh.gastos);
          setPresupuestos(fresh.presupuestos || []);
          setBookingConfig(
            getDefaultAutopilotConfig(session.initialCountry, session.customName)
          );
          setSyncStatus("offline");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    init();

    const unsubscribe = subscribeToTallerRealtime(session.cloudSlug, (data) => {
      if (!mounted) return;
      setTrabajos((prev) => {
        const incoming = data.trabajos || [];
        if (incoming.length > prev.length && incoming[0]?.id?.startsWith("online-")) {
          showToast(
            `⚡ ¡Nueva reserva online agendada! ${incoming[0].cliente} · ${incoming[0].vehiculo}`
          );
        }
        return incoming;
      });
      setGastos(data.gastos || []);
      setPresupuestos(data.presupuestos || []);
      setSyncStatus("synced");
    });

    const handleVisibility = async () => {
      if (document.visibilityState === "visible") {
        const latest = await fetchTallerCloudData(session.cloudSlug);
        if (latest && mounted) {
          setTrabajos(latest.trabajos || []);
          setGastos(latest.gastos || []);
          setPresupuestos(latest.presupuestos || []);
          setSyncStatus("synced");
        }
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      mounted = false;
      if (unsubscribe) unsubscribe();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  const persistToCloud = (
    nextTrabajos: Trabajo[],
    nextGastos: Gasto[],
    nextPresupuestos: PresupuestoGuardado[]
  ) => {
    setSyncStatus("saving");
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      const res = await saveTallerCloudData(cloudSlug, {
        trabajos: nextTrabajos,
        gastos: nextGastos,
        presupuestos: nextPresupuestos,
        version: 1,
      });
      setSyncStatus(res.success ? "synced" : "offline");
    }, 300);
  };

  const handleTrabajosChange = (next: Trabajo[]) => {
    setTrabajos(next);
    persistToCloud(next, gastos, presupuestos);
  };

  const handleGastosChange = (next: Gasto[]) => {
    setGastos(next);
    persistToCloud(trabajos, next, presupuestos);
  };

  const handlePresupuestosChange = (next: PresupuestoGuardado[]) => {
    setPresupuestos(next);
    persistToCloud(trabajos, gastos, next);
  };

  const handleSaveBookingConfig = async (next: AutopilotBookingConfig) => {
    setBookingConfig(next);
    setSyncStatus("saving");
    const res = await saveAutopilotConfig(cloudSlug, next);
    setSyncStatus(res.success ? "synced" : "offline");
  };

  const handleChangeCountry = async (nextCountry: SuiteCountryCode) => {
    setCountry(nextCountry);
    try {
      localStorage.setItem("autopilot_active_pais", nextCountry);
    } catch {}
    const freshCfg = getDefaultAutopilotConfig(nextCountry, customName);
    setBookingConfig(freshCfg);
    const freshData = getInitialSuiteTallerData(nextCountry);
    setTrabajos(freshData.trabajos);
    setGastos(freshData.gastos);
    setPresupuestos(freshData.presupuestos || []);
    await Promise.all([
      saveAutopilotConfig(cloudSlug, freshCfg),
      saveTallerCloudData(cloudSlug, freshData),
    ]);
    showToast(
      `${SUITE_COUNTRIES[nextCountry].bandera} Menú online y moneda adaptados a ${SUITE_COUNTRIES[nextCountry].nombrePais}`
    );
  };

  const onlineBookingsCount = useMemo(
    () => trabajos.filter((t) => t.id.startsWith("online-")).length,
    [trabajos]
  );

  return (
    <div className="admin-scope min-h-screen bg-[#090d16] text-slate-100 font-sans">
      {toast && (
        <div className="fixed top-4 right-4 z-50 bg-slate-900 border border-emerald-400/50 text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2.5 text-xs sm:text-sm font-semibold">
          <span>{toast}</span>
        </div>
      )}

      {/* Cabecera Autopilot */}
      <header className="sticky top-0 z-40 bg-[#090d16]/95 backdrop-blur-md border-b border-white/10 shadow-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-3 pb-2.5 space-y-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3 min-w-0">
              {customName ? (
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 font-black text-sm flex items-center justify-center shrink-0">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <span className="font-extrabold text-sm sm:text-base text-white block truncate">
                      {customName}
                    </span>
                    <span className="text-[11px] text-emerald-400 font-bold block">
                      ⚡ Autopilot 24/7 ·{" "}
                      {syncStatus === "synced"
                        ? "Sincronizado en vivo"
                        : syncStatus === "saving"
                        ? "Guardando..."
                        : "Modo local"}
                    </span>
                  </div>
                </div>
              ) : (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/logo/apex-detail-logo.svg"
                    alt={biz.nombre}
                    className="h-10 w-auto object-contain shrink-0"
                  />
                  <div className="hidden sm:block">
                    <span className="text-[11px] font-black text-emerald-400 uppercase tracking-wider block">
                      ⚡ Autopilot — Reservas Online 24/7 + Taller & Caja
                    </span>
                    <span className="text-xs text-slate-400">
                      {syncStatus === "synced"
                        ? "🟢 Conectado en tiempo real con tu link de reservas"
                        : syncStatus === "saving"
                        ? "🟡 Guardando cambios..."
                        : "🟠 Modo local"}
                    </span>
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Botón rápido para abrir el Link Público en otra pestaña */}
              <a
                href={publicUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-300 text-xs font-extrabold"
                title="Abrir la página pública que ven tus clientes"
              >
                <FaExternalLinkAlt className="text-[10px]" />
                <span>Abrir Link Cliente</span>
              </a>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(publicUrl).catch(() => {});
                  showToast("🔗 Link público copiado al portapapeles");
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-slate-200 text-xs font-extrabold cursor-pointer"
                title="Copiar link de reservas"
              >
                <FaCopy className="text-[11px]" />
                <span className="hidden sm:inline">Copiar Link</span>
              </button>

              {/* Selector de país MX / AR / CO */}
              <div className="flex items-center bg-[#111726] p-1 rounded-xl border border-white/10">
                {(["MX", "AR", "CO"] as SuiteCountryCode[]).map((code) => {
                  const item = SUITE_COUNTRIES[code];
                  const active = country === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => handleChangeCountry(code)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1.5 ${
                        active
                          ? "bg-emerald-400 text-slate-950 shadow-sm"
                          : "text-slate-300 hover:text-white"
                      }`}
                    >
                      <span>{item.bandera}</span>
                      <span>{code}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Navegación de 3 pestañas: Pizarra & Caja | Mi Menú Online | Vista del Cliente */}
          <nav className="grid grid-cols-3 gap-1.5 sm:gap-2 bg-[#111726] p-1.5 rounded-2xl border border-white/10">
            <button
              type="button"
              onClick={() => setActiveTab("pizarra")}
              className={`py-2.5 px-2 sm:px-4 rounded-xl font-extrabold text-[11px] sm:text-sm transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === "pizarra"
                  ? "bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-400/20"
                  : "text-slate-300 hover:text-white hover:bg-white/5"
              }`}
            >
              <span>📅</span>
              <span className="truncate">1. Pizarra & Caja</span>
              {onlineBookingsCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-slate-950/20">
                  {onlineBookingsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("menu")}
              className={`py-2.5 px-2 sm:px-4 rounded-xl font-extrabold text-[11px] sm:text-sm transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === "menu"
                  ? "bg-sky-400 text-slate-950 shadow-lg shadow-sky-400/20"
                  : "text-slate-300 hover:text-white hover:bg-white/5"
              }`}
            >
              <span>⚙️</span>
              <span className="truncate">2. Menú & {SUITE_COUNTRIES[country].terminoSenia}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("cliente")}
              className={`py-2.5 px-2 sm:px-4 rounded-xl font-extrabold text-[11px] sm:text-sm transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === "cliente"
                  ? "bg-violet-400 text-slate-950 shadow-lg shadow-violet-400/20"
                  : "text-slate-300 hover:text-white hover:bg-white/5"
              }`}
            >
              <span>📱</span>
              <span className="truncate">3. Vista Cliente</span>
            </button>
          </nav>
        </div>
      </header>

      {loading ? (
        <div className="py-24 text-center text-slate-400 text-sm flex flex-col items-center gap-3">
          <span className="w-7 h-7 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
          <span>Cargando tu taller Autopilot...</span>
        </div>
      ) : (
        <main>
          {activeTab === "pizarra" && (
            <TallerModule
              biz={biz}
              country={country}
              trabajos={trabajos}
              gastos={gastos}
              presupuestos={presupuestos}
              onChangeTrabajos={handleTrabajosChange}
              onChangeGastos={handleGastosChange}
              onChangePresupuestos={handlePresupuestosChange}
              onShowToast={showToast}
              externalOpenReminderTrigger={reminderTrigger}
              pushSlug={cloudSlug}
            />
          )}

          {activeTab === "menu" && (
            <AutopilotConfigModule
              config={bookingConfig}
              country={country}
              publicUrl={publicUrl}
              onSaveConfig={handleSaveBookingConfig}
              onOpenClientPreview={() => setActiveTab("cliente")}
              onShowToast={showToast}
            />
          )}

          {activeTab === "cliente" && (
            <div>
              <div className="max-w-2xl mx-auto px-4 pt-4">
                <div className="bg-violet-500/15 border border-violet-400/35 rounded-2xl px-4 py-2.5 flex items-center justify-between gap-2 flex-wrap text-xs">
                  <span className="text-violet-200 font-bold">
                    👀 Así ven tus clientes tu link público. Si completás una reserva acá, cae en
                    vivo en la pestaña 1 (Pizarra & Caja).
                  </span>
                  <a
                    href={publicUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-violet-300 hover:text-white font-extrabold underline shrink-0"
                  >
                    Abrir link limpio ↗
                  </a>
                </div>
              </div>
              <PublicBookingPortal
                cloudSlug={cloudSlug}
                overrideCountry={country}
                embeddedPreview
                liveConfig={bookingConfig}
                liveTrabajos={trabajos}
                onBookingCreated={(nuevo) => {
                  setTrabajos((prev) =>
                    prev.some((t) => t.id === nuevo.id) ? prev : [nuevo, ...prev]
                  );
                  showToast(
                    `🎉 ¡Reserva creada! Mirá la pestaña "1. Pizarra & Caja": ya está bloqueado el horario.`
                  );
                }}
              />
            </div>
          )}
        </main>
      )}
    </div>
  );
}
