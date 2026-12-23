"use client";

import { useEffect, useMemo, useState } from "react";
import { FiCalendar, FiDownload, FiFileText } from "react-icons/fi";
import PresupuestoModule from "@/components/sistema/PresupuestoModule";
import TallerModule from "@/components/sistema/TallerModule";
import RecepcionModule from "@/components/sistema/RecepcionModule";
import {
  SUITE_COUNTRIES,
  SuiteCountryCode,
  getApexDemoBusiness,
  getInitialSuiteTallerData,
} from "@/components/sistema/sistema-config";
import type { Gasto, PresupuestoGuardado, Trabajo } from "@/lib/taller-sync";

type SuiteTabId = "presupuesto" | "taller" | "recepcion";

export default function SistemaDemoPage() {
  const [activeSuiteTab, setActiveSuiteTab] = useState<SuiteTabId>("presupuesto");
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

  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [isStandalone, setIsStandalone] = useState(false);

  const biz = useMemo(() => getApexDemoBusiness(country), [country]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    if (typeof window === "undefined") return;

    setIsStandalone(
      window.matchMedia("(display-mode: standalone)").matches ||
        (window.navigator as any).standalone === true
    );
    const handler = (e: any) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handler);

    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get("tab");
    const paisParam = (params.get("pais") || "").toUpperCase();
    if (paisParam === "AR" || paisParam === "MX" || paisParam === "CO") {
      handleChangeCountry(paisParam as SuiteCountryCode, true);
    }
    if (tabParam === "taller" || tabParam === "presupuesto" || tabParam === "recepcion") {
      setActiveSuiteTab(tabParam);
    }
    if (params.get("recordatorio") === "1") {
      setActiveSuiteTab("taller");
      setReminderTrigger((n) => n + 1);
    }

    return () => window.removeEventListener("beforeinstallprompt", handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChangeCountry = (nextCountry: SuiteCountryCode, silent: boolean = false) => {
    setCountry(nextCountry);
    const fresh = getInitialSuiteTallerData(nextCountry);
    setTrabajos(fresh.trabajos);
    setGastos(fresh.gastos);
    setPresupuestos(fresh.presupuestos || []);
    if (!silent) {
      showToast(
        `Moneda y términos adaptados a ${SUITE_COUNTRIES[nextCountry].nombrePais} (${SUITE_COUNTRIES[nextCountry].monedaCodigo})`
      );
    }
  };

  const handleSavePresupuesto = (nuevo: PresupuestoGuardado, goToTaller?: boolean) => {
    setPresupuestos((prev) => {
      const idx = prev.findIndex(
        (p) =>
          p.estado === "pendiente" &&
          p.cliente.toLowerCase() === nuevo.cliente.toLowerCase() &&
          p.vehiculo.toLowerCase() === nuevo.vehiculo.toLowerCase()
      );
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...nuevo, id: prev[idx].id };
        return copy;
      }
      return [nuevo, ...prev];
    });
    if (goToTaller) {
      setActiveSuiteTab("taller");
      showToast("Presupuesto enviado a Taller & Caja listo para agendar");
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
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center bg-[#111113] p-0.5 rounded-lg border border-white/[0.08]">
                {(["AR", "MX", "CO"] as SuiteCountryCode[]).map((code) => {
                  const item = SUITE_COUNTRIES[code];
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
                      title={`Ver demo adaptada a ${item.nombrePais}`}
                    >
                      {code}
                    </button>
                  );
                })}
              </div>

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

          {/* BARRA DE 2 MÓDULOS DARK LUXURY */}
          <nav className="grid grid-cols-2 gap-1 bg-[#111113] p-1 rounded-xl border border-white/[0.07]">
            <button
              type="button"
              onClick={() => setActiveSuiteTab("presupuesto")}
              className={`py-2 px-3 sm:px-4 rounded-lg text-xs sm:text-[13px] font-medium transition-all cursor-pointer flex items-center justify-center gap-2 ${
                activeSuiteTab === "presupuesto"
                  ? "bg-white text-zinc-950 font-semibold shadow-sm"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <FiFileText className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                1. {SUITE_COUNTRIES[country].terminoCotizacion} PDF
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSuiteTab("taller")}
              className={`py-2 px-3 sm:px-4 rounded-lg text-xs sm:text-[13px] font-medium transition-all cursor-pointer flex items-center justify-center gap-2 relative ${
                activeSuiteTab === "taller"
                  ? "bg-white text-zinc-950 font-semibold shadow-sm"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <FiCalendar className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">2. Taller & Caja</span>
              {pendingQuotesCount > 0 && activeSuiteTab !== "taller" && (
                <span className="hidden sm:inline-flex px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-white/[0.12] text-zinc-200">
                  {pendingQuotesCount}
                </span>
              )}
            </button>
          </nav>
        </div>
      </header>

      <main>
        {activeSuiteTab === "presupuesto" && (
          <PresupuestoModule
            biz={biz}
            country={country}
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
            onChangeTrabajos={setTrabajos}
            onChangeGastos={setGastos}
            onChangePresupuestos={setPresupuestos}
            onShowToast={showToast}
            externalOpenReminderTrigger={reminderTrigger}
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
