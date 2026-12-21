"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import TallerModule from "@/components/sistema/TallerModule";
import {
  SUITE_COUNTRIES,
  SuiteCountryCode,
  getApexDemoBusiness,
  getInitialSuiteTallerData,
} from "@/components/sistema/sistema-config";
import {
  Gasto,
  PresupuestoGuardado,
  Trabajo,
  fetchTallerCloudData,
  saveTallerCloudData,
  subscribeToTallerRealtime,
} from "@/lib/taller-sync";

const DEMO_CLOUD_SLUG = "taller-caja-demo";

export default function TallerCajaDemoPage() {
  const [country, setCountry] = useState<SuiteCountryCode>("AR");
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<"synced" | "saving" | "offline">("synced");
  const [reminderTrigger, setReminderTrigger] = useState(0);

  const [trabajos, setTrabajos] = useState<Trabajo[]>([]);
  const [gastos, setGastos] = useState<Gasto[]>([]);
  const [presupuestos, setPresupuestos] = useState<PresupuestoGuardado[]>([]);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const biz = useMemo(() => getApexDemoBusiness(country), [country]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  // Cargar datos propios desde Supabase al iniciar
  useEffect(() => {
    let mounted = true;
    async function init() {
      setLoading(true);
      try {
        const params = new URLSearchParams(window.location.search);
        const paisParam = (params.get("pais") || "").toUpperCase();
        const initialCountry: SuiteCountryCode =
          paisParam === "MX" || paisParam === "CO" ? (paisParam as SuiteCountryCode) : "AR";
        if (mounted) setCountry(initialCountry);

        if (params.get("recordatorio") === "1" && mounted) {
          setReminderTrigger((n) => n + 1);
        }

        const cloud = await fetchTallerCloudData(DEMO_CLOUD_SLUG);
        if (cloud !== null) {
          if (mounted) {
            setTrabajos(cloud.trabajos || []);
            setGastos(cloud.gastos || []);
            setPresupuestos(cloud.presupuestos || []);
            setSyncStatus("synced");
          }
        } else {
          // Si no existe todavía en Supabase, inicializar con datos de muestra y guardar en la nube
          const fresh = getInitialSuiteTallerData(initialCountry);
          if (mounted) {
            setTrabajos(fresh.trabajos);
            setGastos(fresh.gastos);
            setPresupuestos(fresh.presupuestos || []);
          }
          const res = await saveTallerCloudData(DEMO_CLOUD_SLUG, fresh);
          if (mounted) setSyncStatus(res.success ? "synced" : "offline");
        }
      } catch {
        const fresh = getInitialSuiteTallerData("AR");
        if (mounted) {
          setTrabajos(fresh.trabajos);
          setGastos(fresh.gastos);
          setPresupuestos(fresh.presupuestos || []);
          setSyncStatus("offline");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    init();

    // Escuchar cambios en tiempo real desde otros dispositivos (PC <-> Celular)
    const unsubscribe = subscribeToTallerRealtime(DEMO_CLOUD_SLUG, (data) => {
      if (!mounted) return;
      setTrabajos(data.trabajos || []);
      setGastos(data.gastos || []);
      setPresupuestos(data.presupuestos || []);
      setSyncStatus("synced");
    });

    // Refrescar al volver a abrir la pestaña en el celular
    const handleVisibility = async () => {
      if (document.visibilityState === "visible") {
        const latest = await fetchTallerCloudData(DEMO_CLOUD_SLUG);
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

  // Guardar automáticamente en Supabase ante cualquier cambio
  const persistToCloud = (
    nextTrabajos: Trabajo[],
    nextGastos: Gasto[],
    nextPresupuestos: PresupuestoGuardado[]
  ) => {
    setSyncStatus("saving");
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      const res = await saveTallerCloudData(DEMO_CLOUD_SLUG, {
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

  const handleChangeCountry = (nextCountry: SuiteCountryCode) => {
    setCountry(nextCountry);
    showToast(
      `${SUITE_COUNTRIES[nextCountry].bandera} Moneda y términos adaptados a ${SUITE_COUNTRIES[nextCountry].nombrePais}`
    );
  };

  return (
    <div className="admin-scope min-h-screen bg-[#090d16] text-slate-100 font-sans">
      {toast && (
        <div className="fixed top-4 right-4 z-50 bg-slate-900 border border-sky-400/40 text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2.5 text-xs sm:text-sm font-semibold">
          <span>{toast}</span>
        </div>
      )}

      {/* Cabecera limpia exclusiva de Taller & Caja */}
      <header className="sticky top-0 z-40 bg-[#090d16]/95 backdrop-blur-md border-b border-white/10 shadow-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo/apex-detail-logo.svg"
              alt={biz.nombre}
              className="h-10 w-auto object-contain shrink-0"
            />
            <div className="hidden sm:block">
              <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider block">
                Control de Taller & Caja
              </span>
              <span className="text-xs text-slate-400">
                {syncStatus === "synced"
                  ? "🟢 Sincronizado en la nube"
                  : syncStatus === "saving"
                  ? "🟡 Guardando..."
                  : "🟠 Modo local"}
              </span>
            </div>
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
          <span>Cargando datos del taller...</span>
        </div>
      ) : (
        <main>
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
            pushSlug={DEMO_CLOUD_SLUG}
          />
        </main>
      )}
    </div>
  );
}
