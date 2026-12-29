"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import TallerModule from "@/components/sistema/TallerModule";
import type { ServiceItem } from "@/data/business-helpers";
import {
  SUITE_COUNTRIES,
  SuiteCountryCode,
  getApexDemoBusiness,
  getInitialSuiteTallerData,
  resolveSuiteCustomAccount,
} from "@/components/sistema/sistema-config";
import {
  Gasto,
  PresupuestoGuardado,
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
    .slice(0, 36);
}

function resolveActiveSession(): {
  cloudSlug: string;
  customName: string | null;
  initialCountry: SuiteCountryCode;
  startEmpty: boolean;
} {
  if (typeof window === "undefined") {
    return {
      cloudSlug: "taller-caja-demo",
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
      localStorage.removeItem("taller_caja_active_cuenta");
      localStorage.removeItem("taller_caja_active_nombre");
    }
    if (paisParam === "AR" || paisParam === "MX" || paisParam === "CO") {
      localStorage.setItem("taller_caja_active_pais", paisParam);
      savedCountry = paisParam;
    } else {
      const prevPais = localStorage.getItem("taller_caja_active_pais");
      if (prevPais === "AR" || prevPais === "MX" || prevPais === "CO") {
        savedCountry = prevPais;
      }
    }

    if (cuentaParam.length >= 2) {
      localStorage.setItem("taller_caja_active_cuenta", cuentaParam);
      if (nombreParam) {
        localStorage.setItem("taller_caja_active_nombre", nombreParam);
      }
      const effectiveName =
        nombreParam || localStorage.getItem("taller_caja_active_nombre") || null;
      return {
        cloudSlug: `cuenta-${cuentaParam}`,
        customName: effectiveName,
        initialCountry: savedCountry as SuiteCountryCode,
        startEmpty,
      };
    }

    const prevCuenta = !forceDemo ? localStorage.getItem("taller_caja_active_cuenta") : null;
    if (prevCuenta && prevCuenta.length >= 2) {
      return {
        cloudSlug: `cuenta-${prevCuenta}`,
        customName: localStorage.getItem("taller_caja_active_nombre") || null,
        initialCountry: savedCountry as SuiteCountryCode,
        startEmpty: false,
      };
    }

    let visitorId = localStorage.getItem("taller_caja_visitor_id");
    if (!visitorId || !/^[a-z0-9]{6,20}$/.test(visitorId)) {
      visitorId =
        Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
      localStorage.setItem("taller_caja_visitor_id", visitorId);
    }
    return {
      cloudSlug: `visitante-${visitorId}`,
      customName: null,
      initialCountry: savedCountry as SuiteCountryCode,
      startEmpty: false,
    };
  } catch {
    return {
      cloudSlug: "taller-caja-demo",
      customName: null,
      initialCountry: "AR",
      startEmpty: false,
    };
  }
}

export default function TallerCajaDemoPage() {
  const [cloudSlug, setCloudSlug] = useState<string>("taller-caja-demo");
  const [customName, setCustomName] = useState<string | null>(null);
  const [country, setCountry] = useState<SuiteCountryCode>("AR");
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<"synced" | "saving" | "offline">("synced");
  const [reminderTrigger, setReminderTrigger] = useState(0);

  const [trabajos, setTrabajos] = useState<Trabajo[]>([]);
  const [gastos, setGastos] = useState<Gasto[]>([]);
  const [presupuestos, setPresupuestos] = useState<PresupuestoGuardado[]>([]);
  const [serviciosCatalogo, setServiciosCatalogo] = useState<ServiceItem[] | undefined>(
    undefined
  );

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const customBrand = useMemo(
    () => resolveSuiteCustomAccount(cloudSlug, customName),
    [cloudSlug, customName]
  );

  const biz = useMemo(() => {
    const base = getApexDemoBusiness(country);
    if (customBrand) {
      return {
        ...base,
        nombre: customBrand.nombre,
        logo_url: customBrand.logo_url,
        logo_pdf_url: customBrand.logo_pdf_url || customBrand.logo_url,
        direccion: customBrand.direccion,
        ciudad: customBrand.ciudad,
        telefono: customBrand.telefono,
        whatsapp: customBrand.whatsapp,
        instagram: customBrand.instagram ?? null,
      };
    }
    if (!customName) return base;
    return {
      ...base,
      nombre: customName,
      logo_url: undefined,
    };
  }, [country, customName, customBrand]);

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
    const session = resolveActiveSession();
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
            setGastos(cloud.gastos || []);
            setPresupuestos(cloud.presupuestos || []);
            if (Array.isArray(cloud.serviciosCatalogo) && cloud.serviciosCatalogo.length > 0) {
              setServiciosCatalogo(cloud.serviciosCatalogo);
            }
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
      setGastos(data.gastos || []);
      setPresupuestos(data.presupuestos || []);
      if (Array.isArray(data.serviciosCatalogo) && data.serviciosCatalogo.length > 0) {
        setServiciosCatalogo(data.serviciosCatalogo);
      }
      setSyncStatus("synced");
    });

    const handleVisibility = async () => {
      if (document.visibilityState === "visible") {
        const latest = await fetchTallerCloudData(session.cloudSlug);
        if (latest && mounted) {
          setTrabajos(latest.trabajos || []);
          setGastos(latest.gastos || []);
          setPresupuestos(latest.presupuestos || []);
          if (Array.isArray(latest.serviciosCatalogo) && latest.serviciosCatalogo.length > 0) {
            setServiciosCatalogo(latest.serviciosCatalogo);
          }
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
    nextPresupuestos: PresupuestoGuardado[],
    nextServicios: ServiceItem[] | undefined = serviciosCatalogo
  ) => {
    setSyncStatus("saving");
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      const res = await saveTallerCloudData(cloudSlug, {
        trabajos: nextTrabajos,
        gastos: nextGastos,
        presupuestos: nextPresupuestos,
        ...(nextServicios && nextServicios.length > 0 ? { serviciosCatalogo: nextServicios } : {}),
        version: 1,
      });
      setSyncStatus(res.success ? "synced" : "offline");
    }, 300);
  };

  const handleTrabajosChange = (next: Trabajo[]) => {
    setTrabajos(next);
    persistToCloud(next, gastos, presupuestos, serviciosCatalogo);
  };

  const handleGastosChange = (next: Gasto[]) => {
    setGastos(next);
    persistToCloud(trabajos, next, presupuestos, serviciosCatalogo);
  };

  const handlePresupuestosChange = (next: PresupuestoGuardado[]) => {
    setPresupuestos(next);
    persistToCloud(trabajos, gastos, next, serviciosCatalogo);
  };

  const handleServiciosCatalogoChange = (next: ServiceItem[]) => {
    setServiciosCatalogo(next);
    persistToCloud(trabajos, gastos, presupuestos, next);
  };

  const handleChangeCountry = (nextCountry: SuiteCountryCode) => {
    setCountry(nextCountry);
    try {
      localStorage.setItem("taller_caja_active_pais", nextCountry);
    } catch {}
    showToast(
      `Moneda y términos adaptados a ${SUITE_COUNTRIES[nextCountry].nombrePais} (${SUITE_COUNTRIES[nextCountry].monedaCodigo})`
    );
  };

  return (
    <div className="admin-scope min-h-screen bg-[#09090b] text-zinc-100 font-sans antialiased selection:bg-white selection:text-zinc-950">
      {toast && (
        <div className="fixed top-4 right-4 z-50 bg-[#18181b] border border-white/[0.14] text-white px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2.5 text-xs font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Cabecera Obsidiana Minimalista */}
      <header className="sticky top-0 z-40 bg-[#09090b]/90 backdrop-blur-md border-b border-white/[0.07]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3.5 min-w-0">
            {customBrand ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={customBrand.logo_url}
                  alt={customBrand.nombre}
                  className="h-9 sm:h-10 w-auto max-w-[205px] object-contain shrink-0"
                />
                <div className="hidden sm:block border-l border-white/[0.08] pl-3.5">
                  <span className="text-xs font-medium text-white tracking-tight block">
                    {customBrand.nombre}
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
                    <span>{customBrand.direccion}</span>
                  </span>
                </div>
              </>
            ) : customName ? (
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
                        ? "Sincronizado en la nube"
                        : syncStatus === "saving"
                        ? "Guardando..."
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
                  <span className="text-xs font-medium text-white tracking-tight block">
                    Agenda y Caja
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
                        ? "Sincronizado en la nube"
                        : syncStatus === "saving"
                        ? "Guardando..."
                        : "Modo local"}
                    </span>
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {loading ? (
        <div className="py-28 text-center text-zinc-500 text-xs tracking-wide flex flex-col items-center gap-3">
          <span className="w-5 h-5 border border-zinc-300 border-t-transparent rounded-full animate-spin" />
          <span>Cargando taller...</span>
        </div>
      ) : (
        <main>
          <TallerModule
            biz={biz}
            country={country}
            trabajos={trabajos}
            gastos={gastos}
            presupuestos={presupuestos}
            serviciosCatalogo={serviciosCatalogo}
            onChangeServiciosCatalogo={handleServiciosCatalogoChange}
            onChangeTrabajos={handleTrabajosChange}
            onChangeGastos={handleGastosChange}
            onChangePresupuestos={handlePresupuestosChange}
            onShowToast={showToast}
            externalOpenReminderTrigger={reminderTrigger}
            pushSlug={cloudSlug}
          />
        </main>
      )}
    </div>
  );
}
