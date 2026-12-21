"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { FaCar, FaFileInvoiceDollar, FaOilCan } from "react-icons/fa";

const EstadoAutoAdminTool = dynamic(
  () => import("@/components/thezone/EstadoAutoAdminTool"),
  { ssr: false }
);
const PresupuestoMecanica = dynamic(
  () => import("@/app/presupuesto-mecanica/page"),
  { ssr: false }
);
const AceiteControlPage = dynamic(
  () => import("@/app/aceite/page"),
  { ssr: false }
);

type ToolTab = "estado" | "presupuesto" | "aceite";

const TABS: {
  id: ToolTab;
  label: string;
  shortLabel: string;
  badge?: string;
  icon: typeof FaCar;
}[] = [
  {
    id: "estado",
    label: "Estado del Auto (Link)",
    shortLabel: "Estado Auto",
    badge: "NUEVO",
    icon: FaCar,
  },
  {
    id: "presupuesto",
    label: "Presupuesto Mecánica",
    shortLabel: "Presupuesto",
    icon: FaFileInvoiceDollar,
  },
  {
    id: "aceite",
    label: "Cambio de Aceite & QR",
    shortLabel: "Aceite QR",
    icon: FaOilCan,
  },
];

const ACTIVE_TAB_KEY = "thezone_suite_active_tab_v1";

export default function TheZoneAllInOneAppPage() {
  const [activeTab, setActiveTab] = useState<ToolTab>("estado");

  useEffect(() => {
    try {
      // Asegurar sesión activa de The Zone para que Cambio de Aceite cargue directo sus datos
      sessionStorage.setItem("black_line_active_slug", "the-zone-car-autospa-detailing");
      const saved = localStorage.getItem(ACTIVE_TAB_KEY) as ToolTab | null;
      if (saved === "estado" || saved === "presupuesto" || saved === "aceite") {
        setActiveTab(saved);
      }
    } catch {}
  }, []);

  const switchTab = (tab: ToolTab) => {
    setActiveTab(tab);
    try {
      localStorage.setItem(ACTIVE_TAB_KEY, tab);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {}
  };

  return (
    <div className="min-h-screen bg-[#05070d] text-white">
      {/* Barra superior All-in-One en Desktop / Tablet (oculta al imprimir PDF o Sticker) */}
      <nav className="screen-only sticky top-0 z-50 bg-[#04070e]/95 backdrop-blur-xl border-b border-sky-500/25">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo/the-zone-logo.png"
              alt="The Zone Car Detailing"
              className="h-8 sm:h-9 w-auto object-contain shrink-0"
            />
            <div className="leading-tight min-w-0">
              <span className="block text-[10px] font-black uppercase tracking-widest text-sky-400">
                ALL-IN-ONE SUITE
              </span>
              <span className="block text-xs font-extrabold text-white truncate">
                The Zone Car Detailing
              </span>
            </div>
          </div>

          {/* Selector de herramientas en Desktop / Tablet */}
          <div className="hidden sm:flex items-center gap-1.5 bg-[#0a1222] p-1 rounded-2xl border border-white/10">
            {TABS.map((t) => {
              const Icon = t.icon;
              const isActive = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => switchTab(t.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition flex items-center gap-2 cursor-pointer ${
                    isActive
                      ? "bg-sky-500 text-slate-950 shadow-lg shadow-sky-500/30"
                      : "text-slate-300 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <Icon className="size-3.5 shrink-0" />
                  <span>{t.label}</span>
                  {t.badge && (
                    <span
                      className={`text-[9px] font-black px-1.5 py-0.5 rounded-full ${
                        isActive
                          ? "bg-slate-950/20 text-slate-950"
                          : "bg-sky-500/20 text-sky-300"
                      }`}
                    >
                      {t.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Herramienta activa (solo se monta la pestaña activa para que @media print de PDF / Sticker nunca colisionen) */}
      <div className="pb-16 sm:pb-4">
        {activeTab === "estado" && <EstadoAutoAdminTool />}
        {activeTab === "presupuesto" && <PresupuestoMecanica />}
        {activeTab === "aceite" && <AceiteControlPage />}
      </div>

      {/* Barra de pestañas inferior estilo App Nativa para el celular de Diego */}
      <nav
        className="screen-only sm:hidden fixed bottom-0 inset-x-0 z-50 bg-[#050811]/95 backdrop-blur-xl border-t border-sky-500/25 px-2 pt-1.5"
        style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
      >
        <div className="grid grid-cols-3 gap-1">
          {TABS.map((t) => {
            const Icon = t.icon;
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => switchTab(t.id)}
                className={`py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                  isActive
                    ? "bg-sky-500/20 text-sky-300 border border-sky-400/40"
                    : "text-slate-400"
                }`}
              >
                <div className="relative">
                  <Icon className={`size-4 ${isActive ? "text-sky-300" : "text-slate-400"}`} />
                  {t.badge && (
                    <span className="absolute -top-1 -right-3 w-2 h-2 rounded-full bg-emerald-400" />
                  )}
                </div>
                <span className="text-[10.5px] font-extrabold tracking-tight">
                  {t.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
