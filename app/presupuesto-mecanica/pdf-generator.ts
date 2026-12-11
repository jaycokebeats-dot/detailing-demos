import type { jsPDF } from "jspdf";

export interface PdfMecanicaItem {
  id: number;
  nombre: string;
  cant: number;
  precio: number;
  desc: number;
}

export interface PdfMecanicaPayload {
  numero: number;
  fecha: string;
  taller: string;
  cliente: string;
  telefono: string;
  tipo: string;
  falla: string;
  autoTxt: string;
  patente: string;
  color: string;
  km: string;
  combustible: number | null;
  estado: string;
  items: PdfMecanicaItem[];
  subtotal: number;
  ahorro: number;
  conIva: boolean;
  ivaPct: number;
  iva: number;
  descGlobal: number;
  total: number;
  fotos: string[];
  inv: string[];
  notas: string;
  logoDataUrl?: string | null;
}

const fmtMoney = (n: number) =>
  "$" +
  (isFinite(n) ? n : 0).toLocaleString("es-MX", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const lineTotal = (i: PdfMecanicaItem) => i.cant * i.precio * (1 - i.desc / 100);

// Strip emojis or characters outside Latin-1 so built-in Helvetica never renders garbled symbols
const cleanPdfText = (str: string) =>
  (str || "")
    .replace(/[\u{1F000}-\u{1FFFF}]/gu, "")
    .replace(/[\u2600-\u27BF]/g, "")
    .replace(/[\uFE00-\uFE0F]/g, "")
    .replace(/—/g, "-")
    .replace(/–/g, "-")
    .replace(/•/g, "-")
    .replace(/✓/g, "+")
    .replace(/[^\x09\x0A\x0D\x20-\xFF]/g, "")
    .trim();

export async function loadLogoAsPngDataUrl(src: string, maxW = 440): Promise<string | null> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/png"));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function getImageDimensions(dataUrl: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.width || 4, h: img.height || 3 });
    img.onerror = () => resolve({ w: 4, h: 3 });
    img.src = dataUrl;
  });
}

export async function buildPresupuestoMecanicaPdf(
  p: PdfMecanicaPayload
): Promise<{ blob: Blob; file: File; filename: string }> {
  const { jsPDF: JsPDF } = await import("jspdf");
  // Formato Carta (Letter: 215.9 x 279.4 mm) para que en México / iOS AirPrint jamás reescale ni genere 2da hoja en blanco
  const doc: jsPDF = new JsPDF({ orientation: "portrait", unit: "mm", format: "letter", compress: true });

  const pageW = 215.9;
  const pageH = 279.4;
  const margin = 11;
  const contentW = pageW - margin * 2;
  let y = margin;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageH - margin) {
      doc.addPage();
      y = margin;
    }
  };

  // ============ 1. ENCABEZADO ============
  const headerH = 28;
  doc.setFillColor(11, 21, 48); // #0b1530
  doc.roundedRect(margin, y, contentW, headerH, 4, 4, "F");
  // Franja inferior celeste (#38bdf8)
  doc.setFillColor(56, 189, 248);
  doc.rect(margin + 2, y + headerH - 1.3, contentW - 4, 1.3, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(125, 211, 252); // #7dd3fc
  doc.text("PRESUPUESTO / ORDEN DE SERVICIO", margin + 6, y + 7.5);

  const firstName = cleanPdfText(p.cliente).split(/\s+/)[0];
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16.5);
  doc.setTextColor(255, 255, 255);
  doc.text(firstName ? `Hola, ${firstName}` : "Presupuesto de Servicio", margin + 6, y + 15.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225); // #cbd5e1
  doc.text(cleanPdfText(`Orden #${p.numero}  |  ${p.taller}  |  ${p.fecha}`), margin + 6, y + 22);

  if (p.logoDataUrl) {
    try {
      const dims = await getImageDimensions(p.logoDataUrl);
      const maxLogoH = 21;
      const maxLogoW = 36;
      const ratio = Math.min(maxLogoW / dims.w, maxLogoH / dims.h);
      const lw = dims.w * ratio;
      const lh = dims.h * ratio;
      doc.addImage(
        p.logoDataUrl,
        "PNG",
        margin + contentW - lw - 6,
        y + (headerH - lh) / 2 - 0.5,
        lw,
        lh,
        undefined,
        "FAST"
      );
    } catch {
      // ignore logo error
    }
  }

  y += headerH + 5;

  // ============ 2. CLIENTE Y VEHÍCULO ============
  const gap = 4;
  const col1W = (contentW - gap) * 0.44;
  const col2W = contentW - gap - col1W;

  const clienteVal = cleanPdfText(p.cliente) || "-";
  const telVal = cleanPdfText(p.telefono);
  const autoVal = cleanPdfText(p.autoTxt) || "-";
  const autoSub = [
    cleanPdfText(p.patente) ? `Placas ${cleanPdfText(p.patente)}` : "",
    cleanPdfText(p.color),
  ]
    .filter(Boolean)
    .join("  |  ");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  const clienteLines = doc.splitTextToSize(clienteVal, col1W - 8);
  const autoLines = doc.splitTextToSize(autoVal, col2W - 8);

  const box1H = 12 + clienteLines.length * 4.5 + (telVal ? 4.5 : 0);
  const box2H = 12 + autoLines.length * 4.5 + (autoSub ? 4.5 : 0);
  const topBoxesH = Math.max(20, box1H, box2H);

  // Box Cliente
  doc.setFillColor(240, 249, 255); // #f0f9ff
  doc.setDrawColor(219, 234, 254); // #dbeafe
  doc.setLineWidth(0.35);
  doc.roundedRect(margin, y, col1W, topBoxesH, 3, 3, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(3, 105, 161); // #0369a1
  doc.text("CLIENTE", margin + 4, y + 5.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(clienteLines, margin + 4, y + 11);

  if (telVal) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(telVal, margin + 4, y + 11 + clienteLines.length * 4.5);
  }

  // Box Vehículo
  const col2X = margin + col1W + gap;
  doc.setFillColor(240, 249, 255);
  doc.setDrawColor(219, 234, 254);
  doc.roundedRect(col2X, y, col2W, topBoxesH, 3, 3, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(3, 105, 161);
  doc.text("VEHICULO", col2X + 4, y + 5.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(autoLines, col2X + 4, y + 11);

  if (autoSub) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(autoSub, col2X + 4, y + 11 + autoLines.length * 4.5);
  }

  y += topBoxesH + 4;

  // ============ 3. KILOMETRAJE Y COMBUSTIBLE ============
  const kmClean = cleanPdfText(p.km);
  const hasKm = kmClean.length > 0;
  const hasComb = p.combustible !== null && p.combustible !== undefined;

  if (hasKm || hasComb) {
    const rowH = 16;
    ensureSpace(rowH + 4);
    const halfW = hasKm && hasComb ? (contentW - gap) / 2 : contentW;

    if (hasKm) {
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(margin, y, halfW, rowH, 3, 3, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text("KILOMETRAJE", margin + 4, y + 5.5);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10.5);
      doc.setTextColor(15, 23, 42);
      const kmTxt = /km/i.test(kmClean) ? kmClean : `${kmClean} km`;
      doc.text(kmTxt, margin + 4, y + 12);
    }

    if (hasComb && p.combustible !== null) {
      const combX = hasKm ? margin + halfW + gap : margin;
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(combX, y, halfW, rowH, 3, 3, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(`COMBUSTIBLE  |  ${p.combustible}%`, combX + 4, y + 5.5);

      const barGap = 2;
      const totalBarW = halfW - 8;
      const segW = (totalBarW - barGap * 3) / 4;
      for (let n = 0; n < 4; n++) {
        if (p.combustible > n * 25) {
          doc.setFillColor(34, 197, 94); // #22c55e
        } else {
          doc.setFillColor(226, 232, 240); // #e2e8f0
        }
        doc.roundedRect(combX + 4 + n * (segW + barGap), y + 9, segW, 3.2, 1, 1, "F");
      }
    }

    y += rowH + 4;
  }

  // ============ 4. FALLA / REQUERIMIENTO ============
  const fallaClean = cleanPdfText(p.falla);
  if (fallaClean) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const fallaLines = doc.splitTextToSize(fallaClean, contentW - 8);
    const boxH = 10 + fallaLines.length * 4.4;
    ensureSpace(boxH + 4);

    doc.setFillColor(254, 252, 232); // #fefce8
    doc.setDrawColor(253, 230, 138); // #fde68a
    doc.roundedRect(margin, y, contentW, boxH, 3, 3, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(161, 98, 7); // #a16207
    doc.text(cleanPdfText(p.tipo).toUpperCase(), margin + 4, y + 5.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(fallaLines, margin + 4, y + 10.5);

    y += boxH + 4;
  }

  // ============ 5. ESTADO GENERAL DEL VEHÍCULO ============
  const estadoClean = cleanPdfText(p.estado);
  if (estadoClean) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const estLines = doc.splitTextToSize(estadoClean, contentW - 8);
    const boxH = 10 + estLines.length * 4.4;
    ensureSpace(boxH + 4);

    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(margin, y, contentW, boxH, 3, 3, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text("ESTADO GENERAL DEL VEHICULO", margin + 4, y + 5.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(estLines, margin + 4, y + 10.5);

    y += boxH + 4;
  }

  // ============ 6. SERVICIOS ============
  ensureSpace(16);
  y += 2;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(3, 105, 161);
  doc.text("SERVICIOS Y CONCEPTOS", margin, y + 3);
  y += 6;

  const validItems = p.items.filter((i) => cleanPdfText(i.nombre).length > 0);
  const rowsToRender =
    validItems.length > 0
      ? validItems
      : [{ id: 0, nombre: "Servicio general", cant: 1, precio: 0, desc: 0 }];

  for (const item of rowsToRender) {
    const nombreStr = cleanPdfText(item.nombre);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    const nameLines = doc.splitTextToSize(nombreStr, contentW - 42);
    const rowH = Math.max(12, 6.5 + nameLines.length * 4.4);
    ensureSpace(rowH + 2);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(nameLines, margin + 1, y + 4.5);

    const subY = y + 4.5 + (nameLines.length - 1) * 4.4 + 4.2;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    const baseDetail = `${item.cant} x ${fmtMoney(item.precio)}`;
    doc.text(baseDetail, margin + 1, subY);

    if (item.desc > 0) {
      const baseW = doc.getTextWidth(baseDetail);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(21, 128, 61); // #15803d
      doc.text(`  (${item.desc}% desc.)`, margin + 1 + baseW, subY);
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(fmtMoney(lineTotal(item)), margin + contentW - 1, y + 6, { align: "right" });

    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.25);
    doc.line(margin, y + rowH, margin + contentW, y + rowH);
    y += rowH + 1.5;
  }

  // ============ 7. TOTALES ============
  const showSub = p.conIva || p.descGlobal > 0;
  const showIva = p.conIva;
  const showAhorro = p.ahorro > 0.5;
  let totH = 15;
  if (showSub) totH += 5;
  if (showIva) totH += 5;
  if (showAhorro) totH += 5;

  ensureSpace(totH + 6);
  y += 3;
  const totW = contentW * 0.58;
  const totX = margin + contentW - totW;

  doc.setFillColor(240, 249, 255); // #f0f9ff
  doc.setDrawColor(191, 219, 254); // #bfdbfe
  doc.setLineWidth(0.35);
  doc.roundedRect(totX, y, totW, totH, 3.5, 3.5, "FD");

  let ty = y + 5.5;
  if (showSub) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`Subtotal${p.descGlobal > 0 ? ` (-${p.descGlobal}%)` : ""}`, totX + 5, ty);
    doc.text(fmtMoney(p.subtotal), totX + totW - 5, ty, { align: "right" });
    ty += 5;
  }

  if (showIva) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`IVA ${p.ivaPct}%`, totX + 5, ty);
    doc.text(fmtMoney(p.iva), totX + totW - 5, ty, { align: "right" });
    ty += 5;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text("Total", totX + 5, ty + 3);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16.5);
  doc.setTextColor(29, 78, 216); // #1d4ed8
  doc.text(fmtMoney(p.total), totX + totW - 5, ty + 3.5, { align: "right" });
  ty += 7;

  if (showAhorro) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(21, 128, 61);
    doc.text(`Ahorras ${fmtMoney(p.ahorro)}`, totX + 5, ty + 1.5);
  }

  y += totH + 5;

  // ============ 8. FOTOS DEL VEHÍCULO ============
  if (p.fotos.length > 0) {
    const cols = 3;
    const cellGap = 3;
    const cellW = (contentW - cellGap * (cols - 1)) / cols;
    const cellH = 38;
    const numRows = Math.ceil(p.fotos.length / cols);

    ensureSpace(8 + cellH);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text("FOTOS DEL VEHICULO", margin, y + 3);
    y += 5.5;

    for (let r = 0; r < numRows; r++) {
      ensureSpace(cellH + 3);
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        if (idx >= p.fotos.length) break;
        const src = p.fotos[idx];
        const cx = margin + c * (cellW + cellGap);
        doc.setFillColor(248, 250, 252);
        doc.setDrawColor(203, 213, 225);
        doc.roundedRect(cx, y, cellW, cellH, 2.5, 2.5, "FD");
        try {
          const fmt = src.startsWith("data:image/png") ? "PNG" : "JPEG";
          doc.addImage(src, fmt, cx + 0.6, y + 0.6, cellW - 1.2, cellH - 1.2, undefined, "FAST");
        } catch {
          // skip unreadable photo
        }
      }
      y += cellH + 3;
    }
    y += 2;
  }

  // ============ 9. INVENTARIO RECIBIDO ============
  if (p.inv.length > 0) {
    const itemsClean = p.inv.map((n) => `+ ${cleanPdfText(n)}`).filter(Boolean);
    const invText = itemsClean.join("    ");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    const invLines = doc.splitTextToSize(invText, contentW - 8);
    const boxH = 10 + invLines.length * 4.5;
    ensureSpace(boxH + 4);

    doc.setFillColor(240, 253, 244); // #f0fdf4
    doc.setDrawColor(187, 247, 208); // #bbf7d0
    doc.roundedRect(margin, y, contentW, boxH, 3, 3, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(22, 101, 52); // #166534
    doc.text("INVENTARIO RECIBIDO", margin + 4, y + 5.5);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(22, 101, 52);
    doc.text(invLines, margin + 4, y + 10.5);

    y += boxH + 4;
  }

  // ============ 10. NOTAS ============
  const notasClean = cleanPdfText(p.notas);
  if (notasClean) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    const notasLines = doc.splitTextToSize(notasClean, contentW - 9);
    const boxH = 10 + notasLines.length * 4.3;
    ensureSpace(boxH + 4);

    doc.setFillColor(248, 250, 252); // #f8fafc
    doc.roundedRect(margin, y, contentW, boxH, 2.5, 2.5, "F");
    doc.setFillColor(56, 189, 248); // #38bdf8 left accent
    doc.rect(margin, y, 1.3, boxH, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(3, 105, 161);
    doc.text("NOTAS", margin + 4.5, y + 5.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(notasLines, margin + 4.5, y + 10.5);

    y += boxH + 4;
  }

  // ============ 11. PIE ============
  const footerH = 18;
  ensureSpace(footerH + 4);
  y += 2;
  doc.setFillColor(11, 21, 48); // #0b1530
  doc.roundedRect(margin, y, contentW, footerH, 3.5, 3.5, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(255, 255, 255);
  doc.text(`Gracias por confiar en ${cleanPdfText(p.taller)}`, margin + 5, y + 7.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(186, 230, 253); // #bae6fd
  doc.text("Cualquier duda, escribenos por WhatsApp.", margin + 5, y + 13);

  if (p.logoDataUrl) {
    try {
      const dims = await getImageDimensions(p.logoDataUrl);
      const maxH = 12;
      const maxW = 24;
      const ratio = Math.min(maxW / dims.w, maxH / dims.h);
      const lw = dims.w * ratio;
      const lh = dims.h * ratio;
      doc.addImage(
        p.logoDataUrl,
        "PNG",
        margin + contentW - lw - 5,
        y + (footerH - lh) / 2,
        lw,
        lh,
        undefined,
        "FAST"
      );
    } catch {
      // ignore
    }
  }

  const safeClient = cleanPdfText(p.cliente)
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const filename = `Orden-${p.numero}${safeClient ? `-${safeClient}` : ""}-TheZone.pdf`;
  const blob = doc.output("blob");
  const file = new File([blob], filename, { type: "application/pdf" });

  return { blob, file, filename };
}
