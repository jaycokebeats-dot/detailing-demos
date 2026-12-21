"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import AgendaModule from "@/components/sistema/AgendaModule";
import {
  SUITE_COUNTRIES,
  SuiteCountryCode,
  getApexDemoBusiness,
  getInitialSuiteTallerData,
} from "@/components/sistema/sistema-config";
import {
  Trabajo,
  fetchTallerCloudData,
  saveTallerCloudData,
  subscribeToTallerRealtime,
} from "@/lib/taller-sync";

function sanitizeCuentaSlug(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32);
}

function resolveAgendaSession(): {
  cloudSlug: string;
  customName: string | null;
  initialCountry: SuiteCountryCode;
  startEmpty: boolean;
} {
  if (typeof window === "undefined") {
    return {
      cloudSlug: "agenda-demo",
      customName: null,
      initialCountry: "AR",
      startEmpty: false,
    };
  }

  const params = new URLSearchParams(window.location.search);
  const forceDemo = params.get("demo") === "1";
  const cuentaParam = sanitizeCuentaSlug(params.get("cuenta") || params.get("cliente") || "");
  const nombreParam = (params.get("nombre") || "").trim();
  const paisParam = (params.get("pais") || "").toUpperCase();
  const startEmpty = params.get("vacia") === "1";

  let savedCountry = "AR";
  try {
    if (forceDemo) {
      localStorage.removeItem("agenda_only_active_cuenta");
      localStorage.removeItem("agenda_only_active_nombre");
    }
    if (paisParam === "AR" || paisParam === "MX" || paisParam === "CO") {
      localStorage.setItem("agenda_only_active_pais", paisParam);
      savedCountry = paisParam;
    } else {
      const prevPais = localStorage.getItem("agenda_only_active_pais");
      if (prevPais === "AR" || prevPais === "MX" || prevPais === "CO") {
        savedCountry = prevPais;
      }
    }

    if (cuentaParam.length >= 2) {
      localStorage.setItem("agenda_only_active_cuenta", cuentaParam);
      if (nombreParam) {
        localStorage.setItem("agenda_only_active_nombre", nombreParam);
      }
      const effectiveName =
        nombreParam || localStorage.getItem("agenda_only_active_nombre") || null;
      return {
        cloudSlug: `agenda-cuenta-${cuentaParam}`,
        customName: effectiveName,
        initialCountry: savedCountry as SuiteCountryCode,
        startEmpty,
      };
    }

    const prevCuenta = !forceDemo ? localStorage.getItem("agenda_only_active_cuenta") : null;
    if (prevCuenta && prevCuenta.length >= 2) {
      return {
        cloudSlug: `agenda-cuenta-${prevCuenta}`,
        customName: localStorage.getItem("agenda_only_active_nombre") || null,
        initialCountry: savedCountry as SuiteCountryCode,
        startEmpty: false,
      };
    }

    let visitorId = localStorage.getItem("agenda_only_visitor_id");
    if (!visitorId || !/^[a-z0-9]{6,20}$/.test(visitorId)) {
      visitorId =
        Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
      localStorage.setItem("agenda_only_visitor_id", visitorId);
    }
    return {
      cloudSlug: `agenda-visitante-${visitorId}`,
      customName: null,
      initialCountry: savedCountry as SuiteCountryCode,
      startEmpty: false,
    };
  } catch {
    return {
      cloudSlug: "agenda-demo",
      customName: null,
      initialCountry: "AR",
      startEmpty: false,
    };
  }
}

export default function AgendaDemoPage() {
  const [cloudSlug, setCloudSlug] = useState<string>("agenda-demo");
  const [customName, setCustomName] = useState<string | null>(null);
  const [country, setCountry] = useState<SuiteCountryCode>("AR");
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<"synced" | "saving" | "offline">("synced");
  const [reminderTrigger, setReminderTrigger] = useState(0);
  const [trabajos, setTrabajos] = useState<Trabajo[]>([]);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    let mounted = true;
    const session = resolveAgendaSession();
    setCloudSlug(session.cloudSlug);
    setCustomName(session.customName);
    setCountry(session.initialCountry);

    const params = new URLSearchParams(window.location.search);
    if (params.get("recordatorio") === "1") {
      setReminderTrigger((n) => n + 1);
    }

    async function init() {
      setLoading(true);
      try {
        const cloud = await fetchTallerCloudData(session.cloudSlug);
        if (cloud !== null) {
          if (mounted) {
            setTrabajos(cloud.trabajos || []);
            setSyncStatus("synced");
          }
        } else {
          const seedTrabajos = session.startEmpty
            ? []
            : getInitialSuiteTallerData(session.initialCountry).trabajos;
          if (mounted) setTrabajos(seedTrabajos);
          const res = await saveTallerCloudData(session.cloudSlug, {
            trabajos: seedTrabajos,
            gastos: [],
            presupuestos: [],
            version: 1,
          });
          if (mounted) setSyncStatus(res.success ? "synced" : "offline");
        }
      } catch {
        const fresh = getInitialSuiteTallerData(session.initialCountry).trabajos;
        if (mounted) {
          setTrabajos(fresh);
          setSyncStatus("offline");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    init();

    const unsubscribe = subscribeToTallerRealtime(session.cloudSlug, (data) => {
      if (!mounted) return;
      setTrabajos(data.trabajos || []);
      setSyncStatus("synced");
    });

    const handleVisibility = async () => {
      if (document.visibilityState === "visible") {
        const latest = await fetchTallerCloudData(session.cloudSlug);
        if (latest && mounted) {
          setTrabajos(latest.trabajos || []);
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

  const handleTrabajosChange = (next: Trabajo[]) => {
    setTrabajos(next);
    setSyncStatus("saving");
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      const res = await saveTallerCloudData(cloudSlug, {
        trabajos: next,
        gastos: [],
        presupuestos: [],
        version: 1,
      });
      setSyncStatus(res.success ? "synced" : "offline");
    }, 300);
  };

  const handleChangeCountry = (nextCountry: SuiteCountryCode) => {
    setCountry(nextCountry);
    try {
      localStorage.setItem("agenda_only_active_pais", nextCountry);
    } catch {}
    showToast(
      `${SUITE_COUNTRIES[nextCountry].bandera} Términos adaptados a ${SUITE_COUNTRIES[nextCountry].nombrePais}`
    );
  };

  return (
    <div className="admin-scope min-h-screen bg-[#090d16] text-slate-100 font-sans">
      {toast && (
        <div className="fixed top-4 right-4 z-50 bg-slate-900 border border-sky-400/40 text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2.5 text-xs sm:text-sm font-semibold">
          <span>{toast}</span>
        </div>
      )}

      <header className="sticky top-0 z-40 bg-[#090d16]/95 backdrop-blur-md border-b border-white/10 shadow-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            {customName ? (
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/40 text-sky-300 font-black text-sm flex items-center justify-center shrink-0">
                  {initials}
                </div>
                <div className="min-w-0">
                  <span className="font-extrabold text-sm sm:text-base text-white block truncate">
                    {customName}
                  </span>
                  <span className="text-[11px] text-slate-400 block">
                    {syncStatus === "synced"
                      ? "🟢 Agenda sincronizada"
                      : syncStatus === "saving"
                      ? "🟡 Guardando..."
                      : "🟠 Modo local"}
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
                  <span className="text-[11px] font-bold text-sky-400 uppercase tracking-wider block">
                    Agenda de {SUITE_COUNTRIES[country].terminoTurno}s
                  </span>
                  <span className="text-xs text-slate-400">
                    {syncStatus === "synced"
                      ? "🟢 Sincronizada en la nube"
                      : syncStatus === "saving"
                      ? "🟡 Guardando..."
                      : "🟠 Modo local"}
                  </span>
                </div>
              </>
            )}
          </div>

          <div className="flex items-center bg-[#111726] p-1 rounded-xl border border-white/10 shrink-0">
            {(["AR", "MX", "CO"] as SuiteCountryCode[]).map((code) => {
              const item = SUITE_COUNTRIES[code];
              const active = country === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleChangeCountry(code)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1.5 ${
                    active
                      ? "bg-sky-500 text-slate-950 shadow-sm"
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
      </header>

      {loading ? (
        <div className="py-24 text-center text-slate-400 text-sm flex flex-col items-center gap-3">
          <span className="w-7 h-7 border-2 border-sky-400 border-t-transparent rounded-full animate-spin" />
          <span>Cargando pizarra de agenda...</span>
        </div>
      ) : (
        <main>
          <AgendaModule
            biz={biz}
            country={country}
            trabajos={trabajos}
            onChangeTrabajos={handleTrabajosChange}
            onShowToast={showToast}
            externalOpenReminderTrigger={reminderTrigger}
            pushSlug={cloudSlug}
          />
        </main>
      )}
    </div>
  );
}
