import type { Business } from "@/data/business-helpers";
import Navbar from "./Navbar";
import Hero from "./Hero";
import QualityGallery from "./QualityGallery";
import BeforeAfter from "./BeforeAfter";
import Inventory from "./Inventory";
import Warranty from "./Warranty";
import Location from "./Location";
import About from "./About";
import Footer from "./Footer";
import WhatsAppFloat from "./WhatsAppFloat";
import LandingSpain from "./spain/LandingSpain";
import LandingMexico from "./mexico/LandingMexico";
import LandingMexicoWrapping from "./mexico/LandingMexicoWrapping";
import LandingPanamaWrapping from "./panama/LandingPanamaWrapping";
import LandingColombia from "./colombia/LandingColombia";
import LandingCaribeGang from "./mexico/LandingCaribeGang";
import LandingArgentina from "./argentina/LandingArgentina";
import LandingArgentinaPro from "./argentina/LandingArgentinaPro";
import LandingArgentinaWrapping from "./argentina/LandingArgentinaWrapping";
import LandingJds from "./argentina/LandingJds";
import LandingDiLorenzo from "./argentina/LandingDiLorenzo";

export default function Landing({ biz }: { biz: Business }) {
  if (biz.slug === "di-lorenzo-detailing" || biz.slug === "di-lorenzo" || biz.slug === "di-lo-center") {
    return <LandingDiLorenzo biz={biz} />;
  }

  if (biz.slug === "jds-detailing" || biz.slug === "jds-detailing-car-estudio") {
    return <LandingJds biz={biz} />;
  }

  if (biz.slug === "polarizados-wrap-caribe-gang") {
    return <LandingCaribeGang biz={biz} />;
  }

  if (biz.pais === "ES" || biz.template === "spain") {
    return <LandingSpain biz={biz} />;
  }

  if (biz.pais === "PA" || biz.template === "panama") {
    return <LandingPanamaWrapping biz={biz} />;
  }

  if (biz.pais === "CO" || biz.template === "colombia") {
    return <LandingColombia biz={biz} />;
  }

  if (biz.pais === "MX" || biz.template === "mexico") {
    if (biz.nicho === "wrapping") {
      return <LandingMexicoWrapping biz={biz} />;
    }
    return <LandingMexico biz={biz} />;
  }

  if (biz.template === "argentina_pro") {
    return <LandingArgentinaPro biz={biz} />;
  }

  if (
    biz.pais === "AR" ||
    biz.template === "argentina" ||
    biz.slug === "gli-stance" ||
    !biz.pais
  ) {
    if (biz.nicho === "wrapping") {
      return <LandingArgentinaWrapping biz={biz} />;
    }
    return <LandingArgentina biz={biz} />;
  }

  const isCustom = Boolean(biz.servicios && biz.servicios.length > 0);

  return (
    <>
      <Navbar biz={biz} />
      <Hero biz={biz} />
      <QualityGallery biz={biz} />
      {!isCustom && <BeforeAfter />}
      <Inventory biz={biz} />
      <Warranty />
      <Location biz={biz} />
      <About biz={biz} />
      <Footer biz={biz} />
      <WhatsAppFloat biz={biz} />
    </>
  );
}
