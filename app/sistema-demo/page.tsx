"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FiCalendar, FiDownload, FiFileText } from "react-icons/fi";
import PresupuestoModule from "@/components/sistema/PresupuestoModule";
import TallerModule from "@/components/sistema/TallerModule";
import RecepcionModule from "@/components/sistema/RecepcionModule";
import type { Business, ServiceItem } from "@/data/business-helpers";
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
  derivarClientesSugeridos,
  fetchTallerCloudData,
  saveTallerCloudData,
  subscribeToTallerRealtime,
} from "@/lib/taller-sync";

type SuiteTabId = "presupuesto" | "taller" | "recepcion";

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

function resolveSistemaSession(): {
  cloudSlug: string;
  customName: string | null;
  initialCountry: SuiteCountryCode;
  startEmpty: boolean;
  resetSeed: boolean;
} {
  if (typeof window === "undefined") {
    return {
      cloudSlug: "sistema-demo",
      customName: null,
      initialCountry: "AR",
      startEmpty: false,
      resetSeed: false,
    };
  }

  const params = new URLSearchParams(window.location.search);
  const forceDemo = params.get("demo") === "1";
  const resetSeed = params.get("reset") === "1";
  const cuentaParam = sanitizeCuentaSlug(params.get("cuenta") || params.get("cliente") || "");
  const nombreParam = (params.get("nombre") || "").trim();
  const paisParam = (params.get("pais") || "").toUpperCase();
  const startEmpty = params.get("vacia") === "1";

  let savedCountry: SuiteCountryCode = "AR";
  try {
    if (forceDemo) {
      localStorage.removeItem("sistema_suite_active_cuenta");
      localStorage.removeItem("sistema_suite_active_nombre");
    }
    if (paisParam === "AR" || paisParam === "MX" || paisParam === "CO") {
      localStorage.setItem("sistema_suite_active_pais", paisParam);
      savedCountry = paisParam as SuiteCountryCode;
    } else {
      const prevPais = localStorage.getItem("sistema_suite_active_pais");
      if (prevPais === "AR" || prevPais === "MX" || prevPais === "CO") {
        savedCountry = prevPais as SuiteCountryCode;
      }
    }

    if (cuentaParam.length >= 2) {
      localStorage.setItem("sistema_suite_active_cuenta", cuentaParam);
      if (nombreParam) {
        localStorage.setItem("sistema_suite_active_nombre", nombreParam);
      }
      const effectiveName =
        nombreParam ||
        localStorage.getItem("sistema_suite_active_nombre") ||
        resolveSuiteCustomAccount(cuentaParam, null)?.nombre ||
        null;
      return {
        cloudSlug: `sistema-cuenta-${cuentaParam}`,
        customName: effectiveName,
        initialCountry: savedCountry,
        startEmpty,
        resetSeed,
      };
    }

    const prevCuenta = !forceDemo ? localStorage.getItem("sistema_suite_active_cuenta") : null;
    if (prevCuenta && prevCuenta.length >= 2) {
      return {
        cloudSlug: `sistema-cuenta-${prevCuenta}`,
        customName: localStorage.getItem("sistema_suite_active_nombre") || null,
        initialCountry: savedCountry,
        startEmpty: false,
        resetSeed,
      };
    }

    let visitorId = localStorage.getItem("sistema_suite_visitor_id");
    if (!visitorId || !/^[a-z0-9]{6,20}$/.test(visitorId)) {
      visitorId =
        Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
      localStorage.setItem("sistema_suite_visitor_id", visitorId);
    }
    return {
      cloudSlug: `sistema-visitante-${visitorId}`,
      customName: null,
      initialCountry: savedCountry,
      startEmpty,
      resetSeed,
    };
  } catch {
    return {
      cloudSlug: "sistema-demo",
      customName: null,
      initialCountry: "AR",
      startEmpty: false,
      resetSeed: false,
    };
  }
}

export default function SistemaDemoPage() {
  const [activeSuiteTab, setActiveSuiteTab] = useState<SuiteTabId>("taller");
  const [cloudSlug, setCloudSlug] = useState<string>("sistema-demo");
  const [customName, setCustomName] = useState<string | null>(null);
  const [country, setCountry] = useState<SuiteCountryCode>("AR");
  const [toast, setToast] = useState<string | null>(null);
  const [reminderTrigger, setReminderTrigger] = useState(0);

  const [trabajos, setTrabajos] = useState<Trabajo[]>(() =>
    getInitialSuiteTallerData("AR").trabajos
  );
  const [gastos, setGastos] = useState<Gasto[]>(() =>
    getInitialSuiteTallerData("AR").gastos
  );
  const [presupuestos, setPresupuestos] = useState<PresupuestoGuardado[]>(
    () => getInitialSuiteTallerData("AR").presupuestos || []
  );
  const [serviciosCatalogo, setServiciosCatalogo] = useState<ServiceItem[] | undefined>(
    undefined
  );

  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const customBrand = useMemo(
    () => resolveSuiteCustomAccount(cloudSlug, customName),
    [cloudSlug, customName]
  );

  const biz = useMemo((): Business => {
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
      direccion: "",
      telefono: "",
      whatsapp: "",
      instagram: null,
      ciudad: SUITE_COUNTRIES[country].nombrePais,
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

  useEffect(() => {
    if (typeof document === "undefined" || !customBrand) return;
    document.title = `${customBrand.nombre} — Sistema Integral`;
    if (customBrand.manifest) {
      const mLink = document.querySelector('link[rel="manifest"]') as HTMLLinkElement | null;
      if (mLink) mLink.href = customBrand.manifest;
    }
    if (customBrand.favicon) {
      document.querySelectorAll('link[rel="icon"]').forEach((el) => {
        (el as HTMLLinkElement).href = customBrand.favicon!;
      });
    }
    if (customBrand.appleTouchIcon) {
      const aLink = document.querySelector('link[rel="apple-touch-icon"]') as HTMLLinkElement | null;
      if (aLink) aLink.href = customBrand.appleTouchIcon;
    }
  }, [customBrand]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    let mounted = true;

    setIsStandalone(
      window.matchMedia("(display-mode: standalone)").matches ||
        (window.navigator as any).standalone === true
    );
    const handler = (e: any) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handler);

    const session = resolveSistemaSession();
    setCloudSlug(session.cloudSlug);
    setCustomName(session.customName);
    setCountry(session.initialCountry);

    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get("tab");
    if (tabParam === "taller" || tabParam === "presupuesto" || tabParam === "recepcion") {
      setActiveSuiteTab(tabParam);
    }
    if (params.get("recordatorio") === "1") {
      setActiveSuiteTab("taller");
      setReminderTrigger((n) => n + 1);
    }

    async function initCloud() {
      try {
        const cloud = !session.resetSeed ? await fetchTallerCloudData(session.cloudSlug) : null;
        if (cloud !== null) {
          if (mounted) {
            setTrabajos(cloud.trabajos || []);
            setGastos(cloud.gastos || []);
            setPresupuestos(cloud.presupuestos || []);
            if (Array.isArray(cloud.serviciosCatalogo) && cloud.serviciosCatalogo.length > 0) {
              setServiciosCatalogo(cloud.serviciosCatalogo);
            }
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
          await saveTallerCloudData(session.cloudSlug, seed);
        }
      } catch {
        const fresh = getInitialSuiteTallerData(session.initialCountry);
        if (mounted) {
          setTrabajos(fresh.trabajos);
          setGastos(fresh.gastos);
          setPresupuestos(fresh.presupuestos || []);
        }
      }
    }

    initCloud();

    const unsub = subscribeToTallerRealtime(session.cloudSlug, (data) => {
      if (!mounted) return;
      setTrabajos(data.trabajos || []);
      setGastos(data.gastos || []);
      setPresupuestos(data.presupuestos || []);
      if (Array.isArray(data.serviciosCatalogo) && data.serviciosCatalogo.length > 0) {
        setServiciosCatalogo(data.serviciosCatalogo);
      }
    });

    return () => {
      mounted = false;
      if (unsub) unsub();
      window.removeEventListener("beforeinstallprompt", handler);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const persistToCloud = (
    nextTrabajos: Trabajo[],
    nextGastos: Gasto[],
    nextPresupuestos: PresupuestoGuardado[],
    nextServicios: ServiceItem[] | undefined = serviciosCatalogo,
    targetSlug: string = cloudSlug
  ) => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      saveTallerCloudData(targetSlug, {
        trabajos: nextTrabajos,
        gastos: nextGastos,
        presupuestos: nextPresupuestos,
        ...(nextServicios && nextServicios.length > 0 ? { serviciosCatalogo: nextServicios } : {}),
        version: 1,
      }).catch(() => {});
    }, 250);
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

  const handleChangeCountry = (nextCountry: SuiteCountryCode, silent: boolean = false) => {
    setCountry(nextCountry);
    try {
      localStorage.setItem("sistema_suite_active_pais", nextCountry);
    } catch {}
    const fresh = getInitialSuiteTallerData(nextCountry);
    setTrabajos(fresh.trabajos);
    setGastos(fresh.gastos);
    setPresupuestos(fresh.presupuestos || []);
    persistToCloud(fresh.trabajos, fresh.gastos, fresh.presupuestos || []);
    if (!silent) {
      showToast(
        `Moneda y términos adaptados a ${SUITE_COUNTRIES[nextCountry].nombrePais} (${SUITE_COUNTRIES[nextCountry].monedaCodigo})`
      );
    }
  };

  const handleSavePresupuesto = (nuevo: PresupuestoGuardado, goToTaller?: boolean) => {
    setPresupuestos((prev) => {
      const idx = prev.findIndex((p) => p.id === nuevo.id);
      let nextList: PresupuestoGuardado[];
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...nuevo, id: prev[idx].id };
        nextList = copy;
      } else {
        nextList = [nuevo, ...prev];
      }
      persistToCloud(trabajos, gastos, nextList);
      return nextList;
    });
    if (goToTaller) {
      setActiveSuiteTab("taller");
      showToast("Presupuesto enviado a Agenda y Caja listo para agendar");
    }
  };

  const handleInstallApp = async () => {
    if (installPrompt) {
      installPrompt.prompt();
      const { outcome } = await installPrompt.userChoice;
      if (outcome === "accepted") {
        setInstallPrompt(null);
        setIsStandalone(true);
      }
    } else {
      alert(
        "Para instalar la App en tu celular:\n\n1. Abrí este link en Chrome o Safari.\n2. Tocá el menú del navegador y elegí 'Agregar a pantalla de inicio'."
      );
    }
  };

  const pendingQuotesCount = useMemo(
    () => presupuestos.filter((p) => p.estado === "pendiente").length,
    [presupuestos]
  );

  const clientesSugeridos = useMemo(
    () => derivarClientesSugeridos(trabajos, presupuestos),
    [trabajos, presupuestos]
  );

  return (
    <div className="admin-scope min-h-screen bg-[#09090b] text-zinc-100 font-sans antialiased selection:bg-white selection:text-zinc-950 print:min-h-0 print:bg-white print:text-slate-900">
      <style
        dangerouslySetInnerHTML={{
          __html: `
          @media print {
            @page {
              size: A4 portrait;
              margin: 12mm 14mm;
            }
            html, body {
              background: #ffffff !important;
              color: #0f172a !important;
              margin: 0 !important;
              padding: 0 !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            .screen-only, .no-print {
              display: none !important;
            }
            .print-document {
              display: block !important;
              visibility: visible !important;
              background: #ffffff !important;
              color: #0f172a !important;
              width: 100% !important;
            }
            .print-page-break-avoid {
              break-inside: avoid !important;
              page-break-inside: avoid !important;
            }
          }
        `,
        }}
      />

      {toast && (
        <div className="fixed top-4 right-4 z-50 bg-[#18181b] border border-white/[0.14] text-white px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2.5 text-xs font-medium no-print">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* CABECERA OBSIDIANA MINIMALISTA */}
      <header className="screen-only print:hidden sticky top-0 z-40 bg-[#09090b]/90 backdrop-blur-md border-b border-white/[0.07]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-3.5 pb-3 space-y-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3.5 min-w-0">
              {customBrand ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={customBrand.logo_url}
                    alt={customBrand.nombre}
                    className="h-9 sm:h-10 w-auto max-w-[205px] object-contain shrink-0"
                  />
                  <div className="hidden md:block border-l border-white/[0.08] pl-3.5">
                    <span className="text-xs font-medium text-white tracking-tight block">
                      {customBrand.nombre}
                    </span>
                    <span className="text-[11px] text-zinc-500">
                      {customBrand.direccion}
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
                    <span className="text-[11px] text-zinc-500 block">
                      Sistema Integral · Prueba sincronizada
                    </span>
                  </div>
                </div>
              ) : (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/logo/apex-detail-logo.svg"
                    alt={biz.nombre}
                    className="h-9 sm:h-10 w-auto object-contain shrink-0"
                  />
                  <div className="hidden md:block border-l border-white/[0.08] pl-3.5">
                    <span className="text-xs font-medium text-white tracking-tight block">
                      Sistema Integral de Estudio
                    </span>
                    <span className="text-[11px] text-zinc-500">
                      {biz.ciudad} · Personalizado con tu marca
                    </span>
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {!isStandalone && (
                <button
                  type="button"
                  onClick={handleInstallApp}
                  className="h-8 px-3 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-zinc-200 border border-white/[0.08] text-xs font-medium cursor-pointer hidden sm:flex items-center gap-1.5 transition-colors"
                >
                  <FiDownload className="w-3.5 h-3.5" />
                  <span>Instalar App</span>
                </button>
              )}
            </div>
          </div>

          {/* BARRA DE 2 MÓDULOS DARK LUXURY (1. Agenda y Caja / 2. Presupuestador) */}
          <nav className="grid grid-cols-2 gap-1 bg-[#111113] p-1 rounded-xl border border-white/[0.07]">
            <button
              type="button"
              onClick={() => setActiveSuiteTab("taller")}
              className={`py-2.5 px-3 sm:px-4 rounded-lg text-xs sm:text-[13px] font-medium transition-all cursor-pointer flex items-center justify-center gap-2 relative ${
                activeSuiteTab === "taller"
                  ? "bg-white text-zinc-950 font-semibold shadow-sm"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <FiCalendar className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Agenda y Caja</span>
              {pendingQuotesCount > 0 && activeSuiteTab !== "taller" && (
                <span className="inline-flex px-1.5 py-0.5 rounded-full text-[10px] font-mono leading-none bg-white/[0.14] text-zinc-100">
                  {pendingQuotesCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveSuiteTab("presupuesto")}
              className={`py-2.5 px-3 sm:px-4 rounded-lg text-xs sm:text-[13px] font-medium transition-all cursor-pointer flex items-center justify-center gap-2 ${
                activeSuiteTab === "presupuesto"
                  ? "bg-white text-zinc-950 font-semibold shadow-sm"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <FiFileText className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Presupuestador</span>
            </button>
          </nav>
        </div>
      </header>

      <main>
        {activeSuiteTab === "presupuesto" && (
          <PresupuestoModule
            biz={biz}
            country={country}
            serviciosCatalogo={serviciosCatalogo}
            clientesSugeridos={clientesSugeridos}
            onChangeServiciosCatalogo={handleServiciosCatalogoChange}
            onSavePresupuesto={handleSavePresupuesto}
            onShowToast={showToast}
          />
        )}

        {activeSuiteTab === "taller" && (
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
        )}

        {activeSuiteTab === "recepcion" && (
          <RecepcionModule
            biz={biz}
            country={country}
            onShowToast={showToast}
          />
        )}
      </main>
    </div>
  );
}
