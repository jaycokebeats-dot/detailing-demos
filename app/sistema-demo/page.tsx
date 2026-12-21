"use client";

import { useEffect, useMemo, useState } from "react";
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
  // Orden exacto pedido: 1. Presupuesto PDF -> 2. Taller & Caja -> 3. Ficha de Recepción
  const [activeSuiteTab, setActiveSuiteTab] = useState<SuiteTabId>("presupuesto");
  const [country, setCountry] = useState<SuiteCountryCode>("AR");
  const [toast, setToast] = useState<string | null>(null);
  const [reminderTrigger, setReminderTrigger] = useState(0);

  // Estado compartido en vivo entre Presupuesto y Taller & Caja
  const [trabajos, setTrabajos] = useState<Trabajo[]>(() =>
    getInitialSuiteTallerData("AR").trabajos
  );
  const [gastos, setGastos] = useState<Gasto[]>(() =>
    getInitialSuiteTallerData("AR").gastos
  );
  const [presupuestos, setPresupuestos] = useState<PresupuestoGuardado[]>(
    () => getInitialSuiteTallerData("AR").presupuestos || []
  );

  // PWA Install Prompt
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [isStandalone, setIsStandalone] = useState(false);

  const biz = useMemo(() => getApexDemoBusiness(country), [country]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  // Leer parámetros iniciales (?tab=taller&recordatorio=1 o ?pais=MX/CO)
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
        `${SUITE_COUNTRIES[nextCountry].bandera} Moneda y términos adaptados a ${SUITE_COUNTRIES[nextCountry].nombrePais}`
      );
    }
  };

  const handleSavePresupuesto = (nuevo: PresupuestoGuardado, goToTaller?: boolean) => {
    setPresupuestos((prev) => [nuevo, ...prev]);
    if (goToTaller) {
      setActiveSuiteTab("taller");
      showToast("📅 Presupuesto enviado a Taller & Caja listo para agendar turno");
    }
  };

  const handleResetDemoData = () => {
    const fresh = getInitialSuiteTallerData(country);
    setTrabajos(fresh.trabajos);
    setGastos(fresh.gastos);
    setPresupuestos(fresh.presupuestos || []);
    showToast("✨ Datos de muestra restaurados");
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
    <div className="admin-scope min-h-screen bg-[#090d16] text-slate-100 font-sans print:min-h-0 print:bg-white print:text-slate-900">
      {/* Estilos limpios garantizados para los PDFs A4 */}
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

      {/* Notificación Toast flotante */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 bg-slate-900 border border-sky-400/40 text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2.5 text-xs sm:text-sm font-semibold no-print">
          <span>{toast}</span>
        </div>
      )}

      {/* =========================================================================
          CABECERA MAESTRA UNIFICADA (OCULTA AL IMPRIMIR PDF)
         ========================================================================= */}
      <header className="screen-only print:hidden sticky top-0 z-40 bg-[#090d16]/95 backdrop-blur-md border-b border-white/10 shadow-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-3 pb-2.5 space-y-3">
          {/* Fila 1: Logo del Taller Ficticio + Selector de País AR/MX/CO + Instalar */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3 min-w-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo/apex-detail-logo.svg"
                alt={biz.nombre}
                className="h-10 sm:h-11 w-auto object-contain shrink-0"
              />
              <div className="hidden md:block">
                <span className="text-[11px] font-bold text-sky-400 uppercase tracking-wider block">
                  Sistema Integral de Gestión
                </span>
                <span className="text-xs text-slate-400">
                  {biz.ciudad} · Personalizado con tu marca
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Selector limpio únicamente con AR, MX y CO */}
              <div className="flex items-center bg-[#111726] p-1 rounded-xl border border-white/10">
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
                      title={`Ver demo adaptada a ${item.nombrePais}`}
                    >
                      <span>{item.bandera}</span>
                      <span>{code}</span>
                    </button>
                  );
                })}
              </div>

              {!isStandalone && (
                <button
                  type="button"
                  onClick={handleInstallApp}
                  className="bg-slate-800 hover:bg-slate-700 text-white border border-white/10 text-xs font-bold px-3 py-2 rounded-xl cursor-pointer hidden sm:flex items-center gap-1.5"
                >
                  <span>📲</span>
                  <span>Instalar App</span>
                </button>
              )}
            </div>
          </div>

          {/* Fila 2: BARRA DE NAVEGACIÓN TODO-EN-UNO EN EL ORDEN EXACTO PEDIDO */}
          <nav className="grid grid-cols-3 gap-1.5 sm:gap-2.5 bg-[#111726] p-1.5 rounded-2xl border border-white/10">
            <button
              type="button"
              onClick={() => setActiveSuiteTab("presupuesto")}
              className={`py-2.5 px-2 sm:px-4 rounded-xl font-extrabold text-xs sm:text-sm transition-all cursor-pointer flex items-center justify-center gap-1.5 sm:gap-2 ${
                activeSuiteTab === "presupuesto"
                  ? "bg-sky-500 text-slate-950 shadow-lg shadow-sky-500/25"
                  : "text-slate-300 hover:text-white hover:bg-white/5"
              }`}
            >
              <span>🧾</span>
              <span className="truncate">
                1. {SUITE_COUNTRIES[country].terminoCotizacion} PDF
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSuiteTab("taller")}
              className={`py-2.5 px-2 sm:px-4 rounded-xl font-extrabold text-xs sm:text-sm transition-all cursor-pointer flex items-center justify-center gap-1.5 sm:gap-2 relative ${
                activeSuiteTab === "taller"
                  ? "bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-400/25"
                  : "text-slate-300 hover:text-white hover:bg-white/5"
              }`}
            >
              <span>💰</span>
              <span className="truncate">2. Taller & Caja</span>
              {pendingQuotesCount > 0 && activeSuiteTab !== "taller" && (
                <span className="hidden sm:inline-flex px-1.5 py-0.2 rounded-full text-[10px] font-black bg-emerald-400 text-slate-950">
                  {pendingQuotesCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveSuiteTab("recepcion")}
              className={`py-2.5 px-2 sm:px-4 rounded-xl font-extrabold text-xs sm:text-sm transition-all cursor-pointer flex items-center justify-center gap-1.5 sm:gap-2 ${
                activeSuiteTab === "recepcion"
                  ? "bg-amber-400 text-slate-950 shadow-lg shadow-amber-400/25"
                  : "text-slate-300 hover:text-white hover:bg-white/5"
              }`}
            >
              <span>📋</span>
              <span className="truncate">3. Ficha Recepción</span>
            </button>
          </nav>
        </div>
      </header>

      {/* MÓDULO ACTIVO */}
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
            onResetDemo={handleResetDemoData}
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
