"use client";

import { useEffect, useState } from "react";
import PublicBookingPortal from "@/components/sistema/PublicBookingPortal";
import { normalizeAutopilotCloudSlug } from "@/lib/autopilot-booking";
import type { SuiteCountryCode } from "@/components/sistema/sistema-config";

export default function ReservarPublicPage() {
  const [ready, setReady] = useState(false);
  const [cloudSlug, setCloudSlug] = useState("autopilot-demo");
  const [overrideCountry, setOverrideCountry] = useState<SuiteCountryCode | undefined>(
    undefined
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tallerParam =
      params.get("taller") || params.get("cuenta") || params.get("id") || "autopilot-demo";
    const paisParam = (params.get("pais") || "").toUpperCase();

    setCloudSlug(normalizeAutopilotCloudSlug(tallerParam));
    if (paisParam === "AR" || paisParam === "MX" || paisParam === "CO") {
      setOverrideCountry(paisParam as SuiteCountryCode);
    }
    setReady(true);
  }, []);

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 font-sans antialiased selection:bg-white selection:text-zinc-950">
      {ready ? (
        <PublicBookingPortal
          cloudSlug={cloudSlug}
          overrideCountry={overrideCountry}
        />
      ) : null}
    </div>
  );
}
