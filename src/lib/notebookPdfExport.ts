// Notebook + whiteboard → polished PDF export.
// Renders an offscreen styled HTML container to PNG via html-to-image,
// slices it across A4 pages, and stamps each page with the EduPath logo.
//
// Used by BookDrawingPane's "Eksport PDF" action.

import { jsPDF } from "jspdf";
import { toPng } from "html-to-image";
import logoUrl from "@/assets/edupath-logo.png";

/* ─── helpers ─── */

function sanitizeFilename(s: string) {
  return (s || "daftar")
    .replace(/[\\/:*?"<>|]+/g, "_")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
}

async function loadImageDataUrl(url: string): Promise<string> {
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    return await new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onloadend = () => resolve(r.result as string);
      r.onerror = reject;
      r.readAsDataURL(blob);
    });
  } catch {
    return "";
  }
}

function todayUz() {
  try {
    return new Date().toLocaleDateString("uz-UZ", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return new Date().toLocaleDateString();
  }
}

/* Detect whether a notebook has any meaningful content. */
export function notebookHasContent(html: string): boolean {
  if (!html) return false;
  const tmp = document.createElement("div");
  tmp.innerHTML = html;
  const text = (tmp.textContent || "").replace(/\s+/g, "").trim();
  return text.length > 0 || /<img\s/i.test(html);
}

/* ─── header / footer chrome on every page ─── */

function drawChrome(
  pdf: jsPDF,
  opts: {
    pageW: number;
    pageH: number;
    margin: number;
    title: string;
    pageNum: number;
    totalPages: number;
    logoData: string;
  }
) {
  const { pageW, pageH, margin, title, pageNum, totalPages, logoData } = opts;

  // Header — left wordmark, right logo
  pdf.setFontSize(8.5);
  pdf.setTextColor(120);
  pdf.text("EduPath · Daftar", margin, margin - 12);

  if (logoData) {
    const lw = 16;
    const lh = 16;
    try {
      pdf.addImage(logoData, "PNG", pageW - margin - lw, margin - 22, lw, lh, undefined, "FAST");
    } catch {
      /* ignore */
    }
  }

  // Thin divider under header
  pdf.setDrawColor(225);
  pdf.setLineWidth(0.4);
  pdf.line(margin, margin - 6, pageW - margin, margin - 6);

  // Footer — title + page count
  pdf.setFontSize(8);
  pdf.setTextColor(150);
  const safeTitle = title.length > 80 ? title.slice(0, 77) + "…" : title;
  pdf.text(safeTitle, margin, pageH - margin / 2);
  pdf.text(`${pageNum} / ${totalPages}`, pageW - margin, pageH - margin / 2, { align: "right" });
}

/* ─── NOTEBOOK (rich text) ─── */

export async function exportNotebookHtmlToPdf({
  html,
  title,
  subtitle,
}: {
  html: string;
  title: string;
  subtitle?: string;
}) {
  const wrapper = document.createElement("div");
  wrapper.style.position = "fixed";
  wrapper.style.left = "-10000px";
  wrapper.style.top = "0";
  wrapper.style.width = "720px";
  wrapper.style.background = "#ffffff";
  wrapper.style.color = "#0a0a0a";
  wrapper.style.padding = "44px 56px";
  wrapper.style.fontFamily =
    "Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
  wrapper.style.fontSize = "15px";
  wrapper.style.lineHeight = "1.75";
  wrapper.style.letterSpacing = "-0.005em";

  const safeTitle = escapeHtml(title || "Daftar");
  const safeSubtitle = subtitle ? escapeHtml(subtitle) : "";
  const date = todayUz();

  const inner =
    html && html.trim().length > 0
      ? html
      : "<p style='color:#9ca3af;font-style:italic;'>Bo'sh daftar</p>";

  wrapper.innerHTML = `
    <style>
      .ep-doc h1 { font-size:22px; font-weight:700; margin:26px 0 10px; letter-spacing:-0.02em; color:#0a0a0a; }
      .ep-doc h2 { font-size:18px; font-weight:700; margin:22px 0 8px; letter-spacing:-0.015em; color:#0a0a0a; }
      .ep-doc h3 { font-size:16px; font-weight:600; margin:18px 0 6px; color:#0a0a0a; }
      .ep-doc p  { margin:0 0 12px; }
      .ep-doc ul, .ep-doc ol { margin:0 0 14px; padding-left:24px; }
      .ep-doc li { margin:4px 0; }
      .ep-doc blockquote {
        border-left:3px solid #5B8CFF;
        padding:8px 14px;
        color:#1f2937;
        margin:16px 0;
        background:#f3f5f8;
        border-radius:8px;
        font-style:italic;
      }
      .ep-doc code {
        background:#f3f5f8;
        padding:1.5px 6px;
        border-radius:5px;
        font-size:13px;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        color:#0a0a0a;
      }
      .ep-doc pre {
        background:#0b0d0f;
        color:#f3f5f8;
        padding:14px 16px;
        border-radius:10px;
        overflow:hidden;
        font-size:12.5px;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        margin:14px 0;
      }
      .ep-doc a { color:#3267e5; text-decoration:underline; }
      .ep-doc img { max-width:100%; border-radius:8px; margin:8px 0; }
      .ep-doc hr { border:0; border-top:1px solid #e5e7eb; margin:20px 0; }
      .ep-doc strong { color:#0a0a0a; font-weight:700; }
      .ep-doc table { border-collapse:collapse; width:100%; margin:14px 0; font-size:13.5px; }
      .ep-doc th, .ep-doc td { border:1px solid #e5e7eb; padding:7px 10px; text-align:left; }
      .ep-doc th { background:#f3f5f8; font-weight:600; }
    </style>

    <div style="margin-bottom:30px;border-bottom:1px solid #e5e7eb;padding-bottom:18px;">
      <div style="font-size:10.5px;letter-spacing:0.2em;text-transform:uppercase;color:#6b7280;font-weight:700;margin-bottom:10px;">
        EduPath · Daftar
      </div>
      <div style="font-size:26px;font-weight:700;letter-spacing:-0.025em;color:#0a0a0a;line-height:1.2;">
        ${safeTitle}
      </div>
      ${
        safeSubtitle
          ? `<div style="font-size:13.5px;color:#374151;margin-top:6px;">${safeSubtitle}</div>`
          : ""
      }
      <div style="font-size:12px;color:#9ca3af;margin-top:10px;">${date}</div>
    </div>

    <div class="ep-doc">${inner}</div>
  `;

  document.body.appendChild(wrapper);

  try {
    const dataUrl = await toPng(wrapper, {
      pixelRatio: 2,
      backgroundColor: "#ffffff",
      cacheBust: true,
    });

    const img = new Image();
    img.src = dataUrl;
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej(new Error("image load failed"));
    });

    const pdf = new jsPDF({ unit: "pt", format: "a4", orientation: "portrait" });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const margin = 42;
    const headerOffset = 6; // chrome lives ABOVE margin
    const footerH = 22;
    const contentW = pageW - margin * 2;
    const contentH = pageH - margin - footerH - headerOffset;

    const imgWpx = img.width;
    const imgHpx = img.height;
    const ratio = contentW / imgWpx;
    const sliceHpx = Math.floor(contentH / ratio);

    const totalPages = Math.max(1, Math.ceil(imgHpx / sliceHpx));
    const logoData = await loadImageDataUrl(logoUrl);

    let yPx = 0;
    let pageNum = 1;

    while (yPx < imgHpx) {
      if (pageNum > 1) pdf.addPage();

      drawChrome(pdf, {
        pageW,
        pageH,
        margin,
        title: title || "Daftar",
        pageNum,
        totalPages,
        logoData,
      });

      const remaining = Math.min(sliceHpx, imgHpx - yPx);
      const slice = document.createElement("canvas");
      slice.width = imgWpx;
      slice.height = Math.ceil(remaining);
      const sctx = slice.getContext("2d")!;
      sctx.fillStyle = "#ffffff";
      sctx.fillRect(0, 0, slice.width, slice.height);
      sctx.drawImage(img, 0, -yPx);
      const sliceUrl = slice.toDataURL("image/jpeg", 0.92);

      pdf.addImage(sliceUrl, "JPEG", margin, margin, contentW, remaining * ratio, undefined, "FAST");

      yPx += sliceHpx;
      pageNum++;
    }

    pdf.save(`${sanitizeFilename(title)}.pdf`);
  } finally {
    wrapper.remove();
  }
}

/* ─── WHITEBOARD (canvas) ─── */

export async function exportWhiteboardCanvasToPdf({
  canvas,
  title,
  subtitle,
}: {
  canvas: HTMLCanvasElement;
  title: string;
  subtitle?: string;
}) {
  // Composite onto white background to avoid black background in PDF
  const out = document.createElement("canvas");
  out.width = canvas.width;
  out.height = canvas.height;
  const ctx = out.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(canvas, 0, 0);
  const dataUrl = out.toDataURL("image/jpeg", 0.94);

  const orientation = out.width >= out.height ? "landscape" : "portrait";
  const pdf = new jsPDF({ unit: "pt", format: "a4", orientation });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const margin = 42;
  const footerH = 22;
  const titleBlockH = subtitle ? 38 : 24;
  const contentW = pageW - margin * 2;
  const contentH = pageH - margin * 2 - footerH - titleBlockH;

  const ratio = Math.min(contentW / out.width, contentH / out.height);
  const drawW = out.width * ratio;
  const drawH = out.height * ratio;
  const x = (pageW - drawW) / 2;
  const y = margin + titleBlockH + (contentH - drawH) / 2;

  const logoData = await loadImageDataUrl(logoUrl);
  drawChrome(pdf, {
    pageW,
    pageH,
    margin,
    title: title || "Doska",
    pageNum: 1,
    totalPages: 1,
    logoData,
  });

  // Inline title block above the artwork
  pdf.setTextColor(10);
  pdf.setFontSize(16);
  pdf.text(title || "Doska", margin, margin + 12);
  if (subtitle) {
    pdf.setFontSize(10);
    pdf.setTextColor(110);
    pdf.text(subtitle, margin, margin + 28);
  }

  pdf.addImage(dataUrl, "JPEG", x, y, drawW, drawH, undefined, "FAST");
  pdf.save(`${sanitizeFilename(title)}-doska.pdf`);
}
