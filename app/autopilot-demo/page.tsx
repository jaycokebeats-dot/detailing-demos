"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  FiCalendar,
  FiCheck,
  FiCopy,
  FiExternalLink,
  FiSliders,
  FiSmartphone,
} from "react-icons/fi";
import AutopilotBoardModule from "@/components/sistema/AutopilotBoardModule";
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
  sanitizeAutopilotSlug,
  saveAutopilotConfig,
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
  const [copiedHeaderLink, setCopiedHeaderLink] = useState(false);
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
    setTimeout(() => setToast(null), 3500);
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
            `Nueva reserva online: ${incoming[0].cliente} · ${incoming[0].vehiculo}`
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
      `Moneda y catálogo adaptados a ${SUITE_COUNTRIES[nextCountry].nombrePais} (${SUITE_COUNTRIES[nextCountry].monedaCodigo})`
    );
  };

  const onlineBookingsCount = useMemo(
    () => trabajos.filter((t) => t.id.startsWith("online-")).length,
    [trabajos]
  );

  return (
    <div className="admin-scope min-h-screen bg-[#09090b] text-zinc-100 font-sans antialiased selection:bg-white selection:text-zinc-950">
      {/* Toast Minimalista Dark Luxury */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 bg-[#18181b] border border-white/[0.14] text-white px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2.5 text-xs font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Cabecera Obsidiana Minimalista (Estilo Linear / Vercel) */}
      <header className="sticky top-0 z-40 bg-[#09090b]/90 backdrop-blur-md border-b border-white/[0.07]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-3.5 pb-3 space-y-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            {/* Marca + Indicador Live */}
            <div className="flex items-center gap-3.5 min-w-0">
              {customName ? (
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-white/[0.06] border border-white/[0.1] text-white font-semibold text-xs flex items-center justify-center shrink-0 tracking-wider">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <span className="font-semibold text-sm sm:text-base text-white block truncate tracking-tight">
                      {customName}
                    </span>
                    <span className="text-[11px] text-zinc-500 flex items-center gap-1.5">
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          syncStatus === "synced"
                            ? "bg-emerald-400"
                            : syncStatus === "saving"
                            ? "bg-amber-400"
                            : "bg-zinc-500"
                        }`}
                      />
                      <span>
                        {syncStatus === "synced"
                          ? "Autopilot activo"
                          : syncStatus === "saving"
                          ? "Sincronizando..."
                          : "Modo local"}
                      </span>
                    </span>
                  </div>
                </div>
              ) : (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/logo/apex-detail-logo.svg"
                    alt={biz.nombre}
                    className="h-9 w-auto object-contain shrink-0"
                  />
                  <div className="hidden sm:block border-l border-white/[0.08] pl-3.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-white tracking-tight">
                        Autopilot Studio
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-white/[0.05] text-zinc-300 border border-white/[0.08]">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            syncStatus === "synced" ? "bg-emerald-400" : "bg-amber-400"
                          }`}
                        />
                        24/7
                      </span>
                    </div>
                    <span className="text-[11px] text-zinc-500 block">
                      Reservas online, agenda y caja en tiempo real
                    </span>
                  </div>
                </>
              )}
            </div>

            {/* Acciones Derecha: Copiar Link + Abrir Link + País */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(publicUrl).catch(() => {});
                  setCopiedHeaderLink(true);
                  setTimeout(() => setCopiedHeaderLink(false), 2200);
                  showToast("Link público copiado al portapapeles");
                }}
                className="h-8 px-3 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-zinc-300 hover:text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
                title="Copiar link público de reservas"
              >
                {copiedHeaderLink ? (
                  <FiCheck className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <FiCopy className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">
                  {copiedHeaderLink ? "Copiado" : "Link de reservas"}
                </span>
              </button>

              <a
                href={publicUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden md:inline-flex h-8 px-3 rounded-lg bg-white hover:bg-zinc-200 text-zinc-950 text-xs font-semibold items-center gap-1.5 transition-colors"
                title="Abrir portal público en nueva pestaña"
              >
                <span>Abrir portal</span>
                <FiExternalLink className="w-3 h-3" />
              </a>

              {/* Selector de Mercado Minimalista (Sin banderas emoji gritonas, código ISO limpio) */}
              <div className="flex items-center bg-[#111113] p-0.5 rounded-lg border border-white/[0.08]">
                {(["MX", "AR", "CO"] as SuiteCountryCode[]).map((code) => {
                  const active = country === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => handleChangeCountry(code)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-medium transition-colors cursor-pointer ${
                        active
                          ? "bg-white text-zinc-950 font-semibold"
                          : "text-zinc-500 hover:text-zinc-200"
                      }`}
                      title={SUITE_COUNTRIES[code].nombrePais}
                    >
                      {code}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Barra de Navegación Monocromática (Cero arcoíris, Cero emojis) */}
          <nav className="grid grid-cols-3 gap-1 bg-[#111113] p-1 rounded-xl border border-white/[0.07]">
            <button
              type="button"
              onClick={() => setActiveTab("pizarra")}
              className={`py-2 px-3 rounded-lg text-xs sm:text-[13px] font-medium transition-all cursor-pointer flex items-center justify-center gap-2 ${
                activeTab === "pizarra"
                  ? "bg-white text-zinc-950 font-semibold shadow-sm"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <FiCalendar className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Agenda y Caja</span>
              {onlineBookingsCount > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono leading-none ${
                    activeTab === "pizarra"
                      ? "bg-zinc-950/15 text-zinc-950"
                      : "bg-white/[0.08] text-zinc-200"
                  }`}
                >
                  {onlineBookingsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("menu")}
              className={`py-2 px-3 rounded-lg text-xs sm:text-[13px] font-medium transition-all cursor-pointer flex items-center justify-center gap-2 ${
                activeTab === "menu"
                  ? "bg-white text-zinc-950 font-semibold shadow-sm"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <FiSliders className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                Servicios y {SUITE_COUNTRIES[country].terminoSenia}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("cliente")}
              className={`py-2 px-3 rounded-lg text-xs sm:text-[13px] font-medium transition-all cursor-pointer flex items-center justify-center gap-2 ${
                activeTab === "cliente"
                  ? "bg-white text-zinc-950 font-semibold shadow-sm"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <FiSmartphone className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Vista cliente</span>
            </button>
          </nav>
        </div>
      </header>

      {loading ? (
        <div className="py-28 text-center text-zinc-500 text-xs tracking-wide flex flex-col items-center gap-3">
          <span className="w-5 h-5 border border-zinc-300 border-t-transparent rounded-full animate-spin" />
          <span>Cargando estudio...</span>
        </div>
      ) : (
        <main>
          {activeTab === "pizarra" && (
            <AutopilotBoardModule
              biz={biz}
              country={country}
              trabajos={trabajos}
              gastos={gastos}
              onChangeTrabajos={handleTrabajosChange}
              onChangeGastos={handleGastosChange}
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
              <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-5">
                <div className="bg-[#111113] border border-white/[0.08] rounded-xl px-4 py-2.5 flex items-center justify-between gap-3 flex-wrap text-xs">
                  <span className="text-zinc-400">
                    Simulador en vivo: cualquier reserva que confirmes aquí impacta al instante en{" "}
                    <strong className="text-zinc-200">Agenda y Caja</strong>.
                  </span>
                  <a
                    href={publicUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white hover:text-zinc-300 font-medium inline-flex items-center gap-1 shrink-0"
                  >
                    <span>Abrir link limpio</span>
                    <FiExternalLink className="w-3 h-3" />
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
                  showToast("Reserva registrada en Agenda y Caja");
                }}
              />
            </div>
          )}
        </main>
      )}
    </div>
  );
}
