import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const hostname = request.headers.get("host") || "";
  const cleanHost = hostname.split(":")[0].toLowerCase();
  const { pathname } = request.nextUrl;

  // 1) Redirección canónica 308 de www -> apex para todos los dominios exclusivos
  //    Evita que https://www.<dominio>/ sirva HTTP 200 duplicado en Google Search Console
  const CUSTOM_APEX_DOMAINS: Record<string, string> = {
    "www.thezonecardetailing.com": "thezonecardetailing.com",
    "www.shalomdetailing.com": "shalomdetailing.com",
    "www.platinumdetallado.com": "platinumdetallado.com",
    "www.amesteticavehicular.com.ar": "amesteticavehicular.com.ar",
    "www.mcdetail.com.ar": "mcdetail.com.ar",
    "www.jdsdetailing.com.ar": "jdsdetailing.com.ar",
  };
  if (CUSTOM_APEX_DOMAINS[cleanHost]) {
    const targetUrl = new URL(request.url);
    targetUrl.protocol = "https:";
    targetUrl.hostname = CUSTOM_APEX_DOMAINS[cleanHost];
    targetUrl.port = "";
    return NextResponse.redirect(targetUrl, 308);
  }

  // Helper para marcar rutas internas del taller como noindex a nivel cabecera HTTP
  const withNoIndex = (res: NextResponse) => {
    res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    return res;
  };

  // Servir favicon.ico específico según el dominio (para Google Search Console y navegadores)
  if (pathname === "/favicon.ico") {
    const referer = (request.headers.get("referer") || "").toLowerCase();
    const activeSlug = (request.cookies.get("black_line_active_slug")?.value || "").toLowerCase();

    if (referer.includes("fechi") || activeSlug.includes("fechi")) {
      return NextResponse.rewrite(new URL("/favicon-fechi-32.png", request.url));
    }
    if (cleanHost === "mcdetail.com.ar" || cleanHost === "www.mcdetail.com.ar" || referer.includes("mc-detail") || activeSlug.includes("mc-detail")) {
      return NextResponse.rewrite(new URL("/favicon-mcdetail.ico", request.url));
    }
    if (cleanHost === "amesteticavehicular.com.ar" || cleanHost === "www.amesteticavehicular.com.ar" || referer.includes("am-centro") || activeSlug.includes("am-centro")) {
      return NextResponse.rewrite(new URL("/favicon-am.ico", request.url));
    }
    if (cleanHost === "jdsdetailing.com.ar" || cleanHost === "www.jdsdetailing.com.ar" || cleanHost.includes("jds") || cleanHost.includes("jdscardetail") || referer.includes("jds") || activeSlug.includes("jds")) {
      return NextResponse.rewrite(new URL("/favicon-jds.ico", request.url));
    }
    if (cleanHost === "platinumdetallado.com" || cleanHost === "www.platinumdetallado.com") {
      return NextResponse.rewrite(new URL("/favicon-platinum.ico", request.url));
    }
    if (cleanHost === "shalomdetailing.com" || cleanHost === "www.shalomdetailing.com" || referer.includes("shalom") || activeSlug.includes("shalom")) {
      return NextResponse.rewrite(new URL("/favicon-shalom.ico", request.url));
    }
    if (cleanHost === "thezonecardetailing.com" || cleanHost === "www.thezonecardetailing.com" || referer.includes("thezone") || referer.includes("the-zone") || activeSlug.includes("thezone") || activeSlug.includes("the-zone")) {
      return NextResponse.rewrite(new URL("/favicon-thezone.ico", request.url));
    }
    return NextResponse.rewrite(new URL("/favicon-platinum.ico", request.url));
  }

  // Marcar cookie de taller activo para jds-detailing en el dominio demo
  if (
    (pathname === "/d/jds-detailing" || pathname === "/jds-detailing") &&
    (cleanHost.includes("vercel.app") || cleanHost.includes("localhost"))
  ) {
    const res = NextResponse.next();
    res.cookies.set("black_line_active_slug", "jds-detailing", { path: "/" });
    return cleanHost.endsWith(".vercel.app") ? withNoIndex(res) : res;
  }

  // Ficha de recepción / Check-in directa para JDS Detailing
  if (pathname === "/jds-checkin" || pathname === "/checkin-jds" || pathname === "/ficha-jds") {
    const url = new URL("/checkin", request.url);
    url.searchParams.set("slug", "jds-detailing");
    url.searchParams.set("taller", "jds-detailing");
    const res = NextResponse.rewrite(url);
    res.cookies.set("black_line_active_slug", "jds-detailing", { path: "/" });
    return res;
  }

  // Panel de Taller Demo independiente para mostrar a potenciales clientes
  if (pathname === "/panel-demo" || pathname === "/taller-demo") {
    const demoSlug = "demo-taller";
    const url = new URL("/taller", request.url);
    url.searchParams.set("slug", demoSlug);
    url.searchParams.set("taller", demoSlug);
    const res = NextResponse.rewrite(url);
    res.cookies.set("black_line_active_slug", demoSlug, { path: "/" });
    return res;
  }

  // Ruta directa de Panel de Caja para Platinum (funciona también en links de preview o Vercel)
  if (pathname === "/caja-platinum" || pathname === "/taller-platinum" || pathname === "/platinum-caja") {
    const platinumSlug = "platinum-detallado-automotriz-a-domicilio";
    const url = new URL("/taller", request.url);
    url.searchParams.set("slug", platinumSlug);
    url.searchParams.set("taller", platinumSlug);
    const res = NextResponse.rewrite(url);
    res.cookies.set("black_line_active_slug", platinumSlug, { path: "/" });
    return res;
  }

  // Si acceden desde el dominio exclusivo de Platinum
  if (cleanHost === "platinumdetallado.com" || cleanHost === "www.platinumdetallado.com") {
    const platinumSlug = "platinum-detallado-automotriz-a-domicilio";

    // Si acceden a la raíz '/', servir la landing de Platinum directamente en la raíz
    if (pathname === "/") {
      const res = NextResponse.rewrite(
        new URL(`/d/${platinumSlug}`, request.url)
      );
      res.cookies.set("black_line_active_slug", platinumSlug, { path: "/" });
      return res;
    }

    // Si acceden al admin '/admin', preseleccionar el taller de Platinum
    if (pathname === "/admin") {
      const url = new URL("/admin", request.url);
      url.searchParams.set("taller", platinumSlug);
      const res = NextResponse.rewrite(url);
      res.cookies.set("black_line_active_slug", platinumSlug, { path: "/" });
      return res;
    }

    // Panel de Caja & Control de Servicios exclusivo de Platinum (datos 100% independientes en Supabase)
    if (
      pathname === "/caja" ||
      pathname === "/taller" ||
      pathname === "/panel-caja" ||
      pathname === "/gestion" ||
      pathname === "/caja-0311" ||
      pathname === "/taller-0311"
    ) {
      const url = new URL("/taller", request.url);
      url.searchParams.set("slug", platinumSlug);
      url.searchParams.set("taller", platinumSlug);
      const res = NextResponse.rewrite(url);
      res.cookies.set("black_line_active_slug", platinumSlug, { path: "/" });
      return res;
    }
  }

  // Si acceden desde el dominio exclusivo de Shalom Detailing Toluca
  if (cleanHost === "shalomdetailing.com" || cleanHost === "www.shalomdetailing.com") {
    const shalomSlug = "shalom-estetica-automotriz";
    if (pathname === "/") {
      const res = NextResponse.rewrite(
        new URL(`/d/${shalomSlug}`, request.url)
      );
      res.cookies.set("black_line_active_slug", shalomSlug, { path: "/" });
      return res;
    }

    if (pathname === "/admin") {
      const url = new URL("/admin", request.url);
      url.searchParams.set("taller", shalomSlug);
      const res = NextResponse.rewrite(url);
      res.cookies.set("black_line_active_slug", shalomSlug, { path: "/" });
      return res;
    }

    if (pathname === "/presupuesto") {
      const url = new URL("/presupuesto", request.url);
      url.searchParams.set("taller", shalomSlug);
      const res = NextResponse.rewrite(url);
      res.cookies.set("black_line_active_slug", shalomSlug, { path: "/" });
      return res;
    }

    if (pathname === "/checkin") {
      const url = new URL("/checkin", request.url);
      url.searchParams.set("taller", shalomSlug);
      const res = NextResponse.rewrite(url);
      res.cookies.set("black_line_active_slug", shalomSlug, { path: "/" });
      return res;
    }

    if (pathname === "/gestion" || pathname === "/taller") {
      const url = new URL(pathname, request.url);
      url.searchParams.set("taller", shalomSlug);
      const res = NextResponse.rewrite(url);
      res.cookies.set("black_line_active_slug", shalomSlug, { path: "/" });
      return res;
    }
  }

  // Si acceden desde el dominio exclusivo de AM Centro de Estética Vehicular
  if (cleanHost === "amesteticavehicular.com.ar" || cleanHost === "www.amesteticavehicular.com.ar") {
    const amSlug = "am-centro-de-estetica-vehicular";

    // Si acceden a la raíz '/', servir la landing de AM directamente en la raíz
    if (pathname === "/") {
      const res = NextResponse.rewrite(
        new URL(`/d/${amSlug}`, request.url)
      );
      res.cookies.set("black_line_active_slug", amSlug, { path: "/" });
      return res;
    }

    // Si acceden al admin '/admin'
    if (pathname === "/admin") {
      const url = new URL("/admin", request.url);
      url.searchParams.set("taller", amSlug);
      const res = NextResponse.rewrite(url);
      res.cookies.set("black_line_active_slug", amSlug, { path: "/" });
      return res;
    }

    // Rutas protegidas / discretas para las herramientas del taller (no expuestas en URLs genéricas)
    // 1. Presupuestador: '/presupuestador-1611' (y '/cotizador-1611')
    if (pathname === "/presupuestador-1611" || pathname === "/cotizador-1611") {
      const url = new URL("/presupuesto", request.url);
      url.searchParams.set("slug", amSlug);
      url.searchParams.set("taller", amSlug);
      const res = NextResponse.rewrite(url);
      res.cookies.set("black_line_active_slug", amSlug, { path: "/" });
      return res;
    }

    // 2. Panel de Taller y Caja: '/panel-caja-1611' (y '/taller-1611')
    if (pathname === "/panel-caja-1611" || pathname === "/taller-1611") {
      const url = new URL("/taller", request.url);
      url.searchParams.set("slug", amSlug);
      url.searchParams.set("taller", amSlug);
      const res = NextResponse.rewrite(url);
      res.cookies.set("black_line_active_slug", amSlug, { path: "/" });
      return res;
    }

    // 3. Ficha de recepción / Check-in: '/ficha-recepcion-1611' (y '/checkin-1611')
    if (pathname === "/ficha-recepcion-1611" || pathname === "/checkin-1611") {
      const url = new URL("/checkin", request.url);
      url.searchParams.set("slug", amSlug);
      url.searchParams.set("taller", amSlug);
      const res = NextResponse.rewrite(url);
      res.cookies.set("black_line_active_slug", amSlug, { path: "/" });
      return res;
    }

    // Si alguien intenta adivinar las URLs obvias genéricas (/panel, /cotizador, /taller, /presupuesto, /gestion, /checkin, /recepcion)
    // redirigir silenciosamente al inicio público '/' para proteger la privacidad del taller
    if (
      pathname === "/panel" ||
      pathname === "/taller" ||
      pathname === "/cotizador" ||
      pathname === "/presupuesto" ||
      pathname === "/gestion" ||
      pathname === "/checkin" ||
      pathname === "/recepcion"
    ) {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  // Si acceden desde el dominio exclusivo de Mc Detail
  if (cleanHost === "mcdetail.com.ar" || cleanHost === "www.mcdetail.com.ar") {
    // Si acceden a la raíz '/', servir la landing de Mc Detail directamente en la raíz
    if (pathname === "/") {
      const res = NextResponse.rewrite(
        new URL("/d/mc-detail-detailing", request.url)
      );
      res.cookies.set("black_line_active_slug", "mc-detail-detailing", { path: "/" });
      return res;
    }

    // Si acceden al admin '/admin', preseleccionar el taller de Mc Detail
    if (pathname === "/admin") {
      const url = new URL("/admin", request.url);
      url.searchParams.set("taller", "mc-detail-detailing");
      const res = NextResponse.rewrite(url);
      res.cookies.set("black_line_active_slug", "mc-detail-detailing", { path: "/" });
      return res;
    }

    // Si acceden al presupuestador '/presupuesto'
    if (pathname === "/presupuesto") {
      const url = new URL("/presupuesto", request.url);
      url.searchParams.set("taller", "mc-detail-detailing");
      const res = NextResponse.rewrite(url);
      res.cookies.set("black_line_active_slug", "mc-detail-detailing", { path: "/" });
      return res;
    }

    // Si acceden a la ficha de recepción '/checkin'
    if (pathname === "/checkin") {
      const url = new URL("/checkin", request.url);
      url.searchParams.set("taller", "mc-detail-detailing");
      const res = NextResponse.rewrite(url);
      res.cookies.set("black_line_active_slug", "mc-detail-detailing", { path: "/" });
      return res;
    }

    // Si acceden al panel de gestión '/gestion' o '/taller'
    if (pathname === "/gestion" || pathname === "/taller") {
      const url = new URL(pathname, request.url);
      url.searchParams.set("taller", "mc-detail-detailing");
      const res = NextResponse.rewrite(url);
      res.cookies.set("black_line_active_slug", "mc-detail-detailing", { path: "/" });
      return res;
    }
  }

  // Si acceden desde el dominio exclusivo de The Zone Car Detailing (San Luis Potosí)
  if (cleanHost === "thezonecardetailing.com" || cleanHost === "www.thezonecardetailing.com") {
    const theZoneSlug = "the-zone-car-autospa-detailing";
    if (pathname === "/") {
      const res = NextResponse.rewrite(
        new URL(`/d/${theZoneSlug}`, request.url)
      );
      res.cookies.set("black_line_active_slug", theZoneSlug, { path: "/" });
      return res;
    }

    // Evitar URL duplicada /d/the-zone-car-autospa-detailing y bloquear catálogo de otros talleres dentro del dominio exclusivo
    if (pathname.startsWith("/d/") || pathname === "/jds-detailing" || pathname === "/antes-despues") {
      return NextResponse.redirect(new URL("https://thezonecardetailing.com/", request.url), 308);
    }

    if (pathname === "/admin") {
      const url = new URL("/admin", request.url);
      url.searchParams.set("taller", theZoneSlug);
      const res = NextResponse.rewrite(url);
      res.cookies.set("black_line_active_slug", theZoneSlug, { path: "/" });
      return withNoIndex(res);
    }

    if (pathname === "/presupuesto") {
      const url = new URL("/presupuesto", request.url);
      url.searchParams.set("slug", theZoneSlug);
      url.searchParams.set("taller", theZoneSlug);
      const res = NextResponse.rewrite(url);
      res.cookies.set("black_line_active_slug", theZoneSlug, { path: "/" });
      return withNoIndex(res);
    }

    if (pathname === "/presupuesto-mecanica") {
      const res = NextResponse.next();
      res.cookies.set("black_line_active_slug", theZoneSlug, { path: "/" });
      return withNoIndex(res);
    }

    // Suite privada All-in-One de Diego (ruta discreta /app-2112)
    if (pathname === "/app-2112" || pathname.startsWith("/app-2112/")) {
      const res = NextResponse.next();
      res.cookies.set("black_line_active_slug", theZoneSlug, { path: "/" });
      return withNoIndex(res);
    }

    // Si alguien intenta adivinar URLs obvias (/app, /suite, /panel), redirigir silenciosamente a la web pública
    if (pathname === "/app" || pathname === "/suite" || pathname === "/panel") {
      return NextResponse.redirect(new URL("https://thezonecardetailing.com/", request.url), 308);
    }

    // Portal público del cliente para ver el estado, fotos y videos de su auto (/estado/[id])
    if (pathname.startsWith("/estado/")) {
      const res = NextResponse.next();
      res.cookies.set("black_line_active_slug", theZoneSlug, { path: "/" });
      return withNoIndex(res);
    }

    if (pathname === "/checkin") {
      const url = new URL("/checkin", request.url);
      url.searchParams.set("slug", theZoneSlug);
      url.searchParams.set("taller", theZoneSlug);
      const res = NextResponse.rewrite(url);
      res.cookies.set("black_line_active_slug", theZoneSlug, { path: "/" });
      return withNoIndex(res);
    }

    if (
      pathname === "/aceite" ||
      pathname === "/cambio-aceite" ||
      pathname === "/sticker-aceite" ||
      pathname === "/control-aceite"
    ) {
      const url = new URL("/aceite", request.url);
      url.searchParams.set("slug", theZoneSlug);
      url.searchParams.set("taller", theZoneSlug);
      const res = NextResponse.rewrite(url);
      res.cookies.set("black_line_active_slug", theZoneSlug, { path: "/" });
      return withNoIndex(res);
    }

    if (pathname.startsWith("/carnet/")) {
      const res = NextResponse.next();
      res.cookies.set("black_line_active_slug", theZoneSlug, { path: "/" });
      return withNoIndex(res);
    }

    if (
      pathname === "/caja" ||
      pathname === "/taller" ||
      pathname === "/panel-caja" ||
      pathname === "/gestion"
    ) {
      const url = new URL(pathname === "/gestion" ? "/gestion" : "/taller", request.url);
      url.searchParams.set("slug", theZoneSlug);
      url.searchParams.set("taller", theZoneSlug);
      const res = NextResponse.rewrite(url);
      res.cookies.set("black_line_active_slug", theZoneSlug, { path: "/" });
      return withNoIndex(res);
    }
  }

  // Si acceden desde el dominio exclusivo de JDS Detailing Car Studio (jdsdetailing.com.ar)
  if (cleanHost === "jdsdetailing.com.ar" || cleanHost === "www.jdsdetailing.com.ar" || cleanHost.includes("jdsdetailing") || cleanHost.includes("jdscardetail")) {
    const jdsSlug = "jds-detailing";
    if (pathname === "/") {
      const res = NextResponse.rewrite(new URL(`/d/${jdsSlug}`, request.url));
      res.cookies.set("black_line_active_slug", jdsSlug, { path: "/" });
      return res;
    }
    if (pathname === "/d/jds-detailing" || pathname === "/jds-detailing" || pathname === "/d/jds-detailing-car-estudio") {
      return NextResponse.redirect(new URL("https://jdsdetailing.com.ar/", request.url), 308);
    }
    if (pathname === "/admin") {
      const url = new URL("/admin", request.url);
      url.searchParams.set("taller", jdsSlug);
      const res = NextResponse.rewrite(url);
      res.cookies.set("black_line_active_slug", jdsSlug, { path: "/" });
      return withNoIndex(res);
    }
    if (pathname === "/presupuesto") {
      const url = new URL("/presupuesto", request.url);
      url.searchParams.set("slug", jdsSlug);
      url.searchParams.set("taller", jdsSlug);
      const res = NextResponse.rewrite(url);
      res.cookies.set("black_line_active_slug", jdsSlug, { path: "/" });
      return withNoIndex(res);
    }
    if (pathname === "/checkin") {
      const url = new URL("/checkin", request.url);
      url.searchParams.set("slug", jdsSlug);
      url.searchParams.set("taller", jdsSlug);
      const res = NextResponse.rewrite(url);
      res.cookies.set("black_line_active_slug", jdsSlug, { path: "/" });
      return withNoIndex(res);
    }
    if (
      pathname === "/caja" ||
      pathname === "/taller" ||
      pathname === "/panel-caja" ||
      pathname === "/gestion"
    ) {
      const url = new URL(pathname === "/gestion" ? "/gestion" : "/taller", request.url);
      url.searchParams.set("slug", jdsSlug);
      url.searchParams.set("taller", jdsSlug);
      const res = NextResponse.rewrite(url);
      res.cookies.set("black_line_active_slug", jdsSlug, { path: "/" });
      return withNoIndex(res);
    }
  }

  // Herramientas exclusivas únicamente para The Zone Car Detailing (Aceite QR, Carnet, Suite /app-2112 y Estado del Auto)
  if (
    pathname === "/aceite" ||
    pathname === "/cambio-aceite" ||
    pathname === "/sticker-aceite" ||
    pathname === "/control-aceite" ||
    pathname === "/app-2112" ||
    pathname.startsWith("/app-2112/") ||
    pathname.startsWith("/carnet/") ||
    pathname.startsWith("/estado/")
  ) {
    const isPreviewOrLocal = cleanHost.includes("vercel.app") || cleanHost.includes("localhost");
    if (!isPreviewOrLocal) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    const res = NextResponse.next();
    res.cookies.set("black_line_active_slug", "the-zone-car-autospa-detailing", { path: "/" });
    return withNoIndex(res);
  }

  // Persistir cuenta personalizada en cookie para que generateMetadata sirva manifest e ícono PWA real desde SSR
  if (
    pathname === "/sistema-demo" ||
    pathname === "/taller-caja-demo" ||
    pathname === "/agenda-demo"
  ) {
    const cuentaQuery = (
      request.nextUrl.searchParams.get("cuenta") ||
      request.nextUrl.searchParams.get("cliente") ||
      ""
    ).toLowerCase();
    const forceDemo = request.nextUrl.searchParams.get("demo") === "1";
    if (forceDemo) {
      const res = NextResponse.next();
      res.cookies.delete("sistema_suite_cuenta");
      return cleanHost.endsWith(".vercel.app") ? withNoIndex(res) : res;
    }
    if (cuentaQuery) {
      const res = NextResponse.next();
      res.cookies.set("sistema_suite_cuenta", cuentaQuery, { path: "/" });
      return cleanHost.endsWith(".vercel.app") ? withNoIndex(res) : res;
    }
  }

  // Bloquear indexación en Google únicamente cuando se accede por el dominio demo (*.vercel.app).
  // Los dominios propios (.com / .com.ar) retornan antes y mantienen indexación normal al 100%.
  if (cleanHost.endsWith(".vercel.app")) {
    return withNoIndex(NextResponse.next());
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/favicon.ico",
    "/((?!api|_next/static|_next/image|.*\\..*).*)",
  ],
};
