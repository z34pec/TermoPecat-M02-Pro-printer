import QRCode from 'qrcode';
import JsBarcode from 'jsbarcode';
import type {
  BarcodeElement,
  DitherMode,
  ImageElement,
  LabelDocument,
  LabelElement,
  PrinterDpi,
  QrElement,
  ShapeElement,
  StickerElement,
  TextElement,
} from '../types/label';
import {VECTOR_STICKERS} from '../data/presets';

const MM_PER_INCH = 25.4;

/** Convert millimeters to exact printer dots at given DPI */
export function mmToDots(mm: number, dpi: PrinterDpi): number {
  return Math.round((mm / MM_PER_INCH) * dpi);
}

/** Convert typographic points (pt) to dots at given DPI */
function ptToDots(pt: number, dpi: PrinterDpi): number {
  return (pt / 72) * dpi;
}

const imageCache = new Map<string, HTMLImageElement>();

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(src);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/**
 * Apply brightness, contrast, invert, and true 1-bit monochrome dithering
 * directly to an ImageData buffer for thermal printhead precision.
 */
export function ditherImageData(
  imageData: ImageData,
  mode: DitherMode,
  threshold = 145,
  brightness = 0,
  contrast = 0,
  invert = false
): ImageData {
  const {width, height, data} = imageData;
  const gray = new Float32Array(width * height);

  const contrastFactor = (259 * (contrast + 255)) / (255 * (259 - contrast));
  const brightShift = brightness * 2.55;

  for (let i = 0; i < width * height; i++) {
    const idx = i * 4;
    const alpha = data[idx + 3] / 255;
    // Composite over white thermal paper
    const r = data[idx] * alpha + 255 * (1 - alpha);
    const g = data[idx + 1] * alpha + 255 * (1 - alpha);
    const b = data[idx + 2] * alpha + 255 * (1 - alpha);

    let luma = 0.299 * r + 0.587 * g + 0.114 * b;
    luma = contrastFactor * (luma - 128) + 128 + brightShift;
    luma = Math.max(0, Math.min(255, luma));
    if (invert) luma = 255 - luma;
    gray[i] = luma;
  }

  const out = new Uint8ClampedArray(width * height * 4);

  if (mode === 'threshold') {
    for (let i = 0; i < width * height; i++) {
      const v = gray[i] < threshold ? 0 : 255;
      const idx = i * 4;
      out[idx] = v;
      out[idx + 1] = v;
      out[idx + 2] = v;
      out[idx + 3] = 255;
    }
  } else if (mode === 'bayer') {
    const bayer4 = [
      [0, 8, 2, 10],
      [12, 4, 14, 6],
      [3, 11, 1, 9],
      [15, 7, 13, 5],
    ];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = y * width + x;
        const mapVal = ((bayer4[y & 3][x & 3] + 0.5) / 16 - 0.5) * 200;
        const v = gray[i] + mapVal < threshold ? 0 : 255;
        const idx = i * 4;
        out[idx] = v;
        out[idx + 1] = v;
        out[idx + 2] = v;
        out[idx + 3] = 255;
      }
    }
  } else if (mode === 'atkinson') {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = y * width + x;
        const oldVal = gray[i];
        const newVal = oldVal < threshold ? 0 : 255;
        const err = (oldVal - newVal) / 8;
        gray[i] = newVal;

        if (x + 1 < width) gray[i + 1] += err;
        if (x + 2 < width) gray[i + 2] += err;
        if (y + 1 < height) {
          if (x - 1 >= 0) gray[i + width - 1] += err;
          gray[i + width] += err;
          if (x + 1 < width) gray[i + width + 1] += err;
        }
        if (y + 2 < height) {
          gray[i + width * 2] += err;
        }

        const idx = i * 4;
        out[idx] = newVal;
        out[idx + 1] = newVal;
        out[idx + 2] = newVal;
        out[idx + 3] = 255;
      }
    }
  } else {
    // Floyd-Steinberg error diffusion
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = y * width + x;
        const oldVal = gray[i];
        const newVal = oldVal < threshold ? 0 : 255;
        const err = oldVal - newVal;
        gray[i] = newVal;

        if (x + 1 < width) gray[i + 1] += err * (7 / 16);
        if (y + 1 < height) {
          if (x - 1 >= 0) gray[i + width - 1] += err * (3 / 16);
          gray[i + width] += err * (5 / 16);
          if (x + 1 < width) gray[i + width + 1] += err * (1 / 16);
        }

        const idx = i * 4;
        out[idx] = newVal;
        out[idx + 1] = newVal;
        out[idx + 2] = newVal;
        out[idx + 3] = 255;
      }
    }
  }

  return new ImageData(out, width, height);
}

/** Generate a QR data canvas */
export async function renderQrCanvas(el: QrElement, sizePx: number): Promise<HTMLCanvasElement> {
  const c = document.createElement('canvas');
  const px = Math.max(64, Math.round(sizePx));
  try {
    await QRCode.toCanvas(c, el.value || ' ', {
      width: px,
      margin: 1,
      errorCorrectionLevel: el.errorCorrection,
      color: {
        dark: el.invert ? '#FFFFFF' : '#000000',
        light: el.invert ? '#000000' : '#FFFFFF',
      },
    });
  } catch {
    c.width = px;
    c.height = px;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, px, px);
      ctx.strokeStyle = '#000000';
      ctx.strokeRect(2, 2, px - 4, px - 4);
    }
  }
  return c;
}

/** Generate a Barcode canvas using JsBarcode */
export function renderBarcodeCanvas(
  el: BarcodeElement,
  widthPx: number,
  heightPx: number
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  const w = Math.max(80, Math.round(widthPx));
  const h = Math.max(40, Math.round(heightPx));
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
  }
  try {
    const raw = (el.value || '1234567890').trim();
    const tmp = document.createElement('canvas');
    JsBarcode(tmp, raw, {
      format: el.format,
      displayValue: el.showValue,
      fontSize: Math.max(12, Math.round(h * 0.2)),
      font: 'IBM Plex Mono',
      margin: 6,
      lineColor: '#000000',
      background: '#FFFFFF',
      height: Math.max(20, Math.round(h * (el.showValue ? 0.65 : 0.85))),
      width: Math.max(1, Math.min(4, Math.round(w / 110))),
    });
    if (ctx) {
      ctx.drawImage(tmp, 0, 0, w, h);
    }
  } catch {
    // Fallback to CODE128 if user types incompatible digits for EAN13
    try {
      const tmp = document.createElement('canvas');
      JsBarcode(tmp, (el.value || '1234567890').trim(), {
        format: 'CODE128',
        displayValue: el.showValue,
        fontSize: Math.max(12, Math.round(h * 0.2)),
        font: 'IBM Plex Mono',
        margin: 6,
        lineColor: '#000000',
        background: '#FFFFFF',
        height: Math.max(20, Math.round(h * (el.showValue ? 0.65 : 0.85))),
        width: 2,
      });
      if (ctx) {
        ctx.drawImage(tmp, 0, 0, w, h);
      }
    } catch {
      if (ctx) {
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Невалиден баркод', w / 2, h / 2);
      }
    }
  }
  return c;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = (text || '').split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para) {
      lines.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth || !current) {
        current = candidate;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function drawTextElement(
  ctx: CanvasRenderingContext2D,
  el: TextElement,
  scale: number,
  dpi: PrinterDpi
) {
  const w = el.w * scale;
  const h = el.h * scale;
  const pad = (el.paddingMm || 0) * scale;

  if (el.inverted) {
    ctx.fillStyle = '#000000';
    roundRectPath(ctx, -w / 2, -h / 2, w, h, Math.min(w, h) * 0.14);
    ctx.fill();
  }

  const fontPx = Math.max(6, (el.fontSizePt / 72) * dpi * (scale / (dpi / MM_PER_INCH)));
  ctx.font = `${el.italic ? 'italic ' : ''}${el.fontWeight} ${fontPx}px "${el.fontFamily}", sans-serif`;
  ctx.fillStyle = el.inverted ? '#FFFFFF' : '#000000';
  ctx.textBaseline = 'top';
  ctx.textAlign = el.align;

  const usableW = Math.max(4, w - pad * 2);
  const lines = wrapTextLines(ctx, el.text, usableW);
  const linePx = fontPx * (el.lineHeight || 1.2);
  const totalTextH = lines.length * linePx;
  const startY = -totalTextH / 2;

  const anchorX =
    el.align === 'left' ? -w / 2 + pad : el.align === 'right' ? w / 2 - pad : 0;

  lines.forEach((line, idx) => {
    const y = startY + idx * linePx;
    ctx.fillText(line, anchorX, y);
    if (el.underline && line.trim()) {
      const m = ctx.measureText(line);
      const uw = m.width;
      let ux = anchorX;
      if (el.align === 'center') ux -= uw / 2;
      if (el.align === 'right') ux -= uw;
      ctx.fillRect(ux, y + fontPx * 1.04, uw, Math.max(1, fontPx * 0.07));
    }
  });
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawShapeElement(ctx: CanvasRenderingContext2D, el: ShapeElement, scale: number) {
  const w = el.w * scale;
  const h = el.h * scale;
  const stroke = Math.max(1, el.strokeWidthMm * scale);
  ctx.strokeStyle = '#000000';
  ctx.fillStyle = '#000000';
  ctx.lineWidth = stroke;

  if (el.dashed || el.shape === 'dashed-line') {
    ctx.setLineDash([stroke * 4, stroke * 3]);
  } else {
    ctx.setLineDash([]);
  }

  if (el.shape === 'line' || el.shape === 'dashed-line') {
    ctx.beginPath();
    ctx.moveTo(-w / 2, 0);
    ctx.lineTo(w / 2, 0);
    ctx.stroke();
  } else if (el.shape === 'circle') {
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.max(1, (w - stroke) / 2), Math.max(1, (h - stroke) / 2), 0, 0, Math.PI * 2);
    if (el.filled) ctx.fill();
    else ctx.stroke();
  } else if (el.shape === 'rounded') {
    roundRectPath(ctx, -w / 2 + stroke / 2, -h / 2 + stroke / 2, w - stroke, h - stroke, Math.min(w, h) * 0.22);
    if (el.filled) ctx.fill();
    else ctx.stroke();
  } else {
    if (el.filled) ctx.fillRect(-w / 2, -h / 2, w, h);
    else ctx.strokeRect(-w / 2 + stroke / 2, -h / 2 + stroke / 2, w - stroke, h - stroke);
  }
  ctx.setLineDash([]);
}

function drawStickerElement(ctx: CanvasRenderingContext2D, el: StickerElement, scale: number) {
  const def = VECTOR_STICKERS.find((s) => s.id === el.stickerId);
  if (!def) return;
  const w = el.w * scale;
  const h = el.h * scale;

  if (el.invert) {
    ctx.fillStyle = '#000000';
    roundRectPath(ctx, -w / 2, -h / 2, w, h, Math.min(w, h) * 0.16);
    ctx.fill();
  }

  const innerPad = el.invert ? Math.min(w, h) * 0.16 : 0;
  const size = Math.min(w - innerPad * 2, h - innerPad * 2);
  const s = size / 24;

  ctx.save();
  ctx.translate(-size / 2, -size / 2);
  ctx.scale(s, s);
  const ink = el.invert ? '#FFFFFF' : '#000000';
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineWidth = el.strokeWidth || 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const d of def.paths) {
    const p = new Path2D(d);
    if (def.mode === 'fill') ctx.fill(p);
    else ctx.stroke(p);
  }
  ctx.restore();
}

async function drawImageElement(
  ctx: CanvasRenderingContext2D,
  el: ImageElement,
  scale: number,
  thermalBinary: boolean
) {
  const w = Math.max(4, Math.round(el.w * scale));
  const h = Math.max(4, Math.round(el.h * scale));

  try {
    const img = await loadImageElement(el.src);
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const octx = off.getContext('2d');
    if (!octx) return;

    octx.fillStyle = '#FFFFFF';
    octx.fillRect(0, 0, w, h);

    const imgRatio = img.naturalWidth / img.naturalHeight;
    const boxRatio = w / h;
    let dw = w;
    let dh = h;
    let dx = 0;
    let dy = 0;

    if (el.fit === 'contain') {
      if (imgRatio > boxRatio) {
        dh = w / imgRatio;
        dy = (h - dh) / 2;
      } else {
        dw = h * imgRatio;
        dx = (w - dw) / 2;
      }
    } else {
      if (imgRatio > boxRatio) {
        dw = h * imgRatio;
        dx = (w - dw) / 2;
      } else {
        dh = w / imgRatio;
        dy = (h - dh) / 2;
      }
    }

    octx.drawImage(img, dx, dy, dw, dh);

    if (thermalBinary) {
      const id = octx.getImageData(0, 0, w, h);
      const dithered = ditherImageData(
        id,
        el.ditherMode,
        el.threshold,
        el.brightness,
        el.contrast,
        el.invert
      );
      octx.putImageData(dithered, 0, 0);
    } else {
      const id = octx.getImageData(0, 0, w, h);
      const {data} = id;
      const contrastFactor = (259 * (el.contrast + 255)) / (255 * (259 - el.contrast));
      const brightShift = el.brightness * 2.55;
      for (let i = 0; i < data.length; i += 4) {
        let luma = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        luma = contrastFactor * (luma - 128) + 128 + brightShift;
        luma = Math.max(0, Math.min(255, luma));
        if (el.invert) luma = 255 - luma;
        data[i] = data[i + 1] = data[i + 2] = luma;
      }
      octx.putImageData(id, 0, 0);
    }

    ctx.drawImage(off, -w / 2, -h / 2, w, h);
  } catch {
    ctx.strokeStyle = '#94a3b8';
    ctx.strokeRect(-w / 2, -h / 2, w, h);
  }
}

function drawDocumentBorder(
  ctx: CanvasRenderingContext2D,
  doc: LabelDocument,
  scale: number
) {
  if (doc.borderStyle === 'none') return;
  const m = doc.marginMm * scale;
  const w = doc.widthMm * scale - m * 2;
  const h = doc.heightMm * scale - m * 2;
  const lw = Math.max(1.5, 0.45 * scale);

  ctx.save();
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = lw;

  if (doc.borderStyle === 'solid') {
    ctx.strokeRect(m, m, w, h);
  } else if (doc.borderStyle === 'dashed') {
    ctx.setLineDash([lw * 4, lw * 2.5]);
    ctx.strokeRect(m, m, w, h);
  } else if (doc.borderStyle === 'rounded') {
    roundRectPath(ctx, m, m, w, h, Math.min(w, h) * 0.08);
    ctx.stroke();
  } else if (doc.borderStyle === 'double') {
    ctx.strokeRect(m, m, w, h);
    const gap = lw * 2.4;
    ctx.lineWidth = lw * 0.65;
    ctx.strokeRect(m + gap, m + gap, w - gap * 2, h - gap * 2);
  }
  ctx.restore();
}

/**
 * Render an entire LabelDocument onto a fresh HTMLCanvasElement.
 * When thermalBinary=true, the full output is quantized into exact 1-bit black/white
 * matching what prints on the Phomemo M02 PRO printhead.
 */
export async function renderDocumentToCanvas(
  doc: LabelDocument,
  options: {
    dpi?: PrinterDpi;
    scaleOverride?: number;
    thermalBinary?: boolean;
    ditherOverride?: DitherMode;
  } = {}
): Promise<HTMLCanvasElement> {
  const dpi = options.dpi ?? 300;
  const scale = options.scaleOverride ?? dpi / MM_PER_INCH; // px per mm
  const thermalBinary = options.thermalBinary ?? true;

  // Ensure fonts are loaded before rasterizing text
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore font loading failures
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(doc.widthMm * scale));
  canvas.height = Math.max(1, Math.round(doc.heightMm * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  drawDocumentBorder(ctx, doc, scale);

  for (const el of doc.elements as LabelElement[]) {
    if (el.hidden) continue;
    ctx.save();
    ctx.translate((el.x + el.w / 2) * scale, (el.y + el.h / 2) * scale);
    ctx.rotate((el.rotation * Math.PI) / 180);

    if (el.type === 'text') {
      drawTextElement(ctx, el, scale, dpi);
    } else if (el.type === 'shape') {
      drawShapeElement(ctx, el, scale);
    } else if (el.type === 'sticker') {
      drawStickerElement(ctx, el, scale);
    } else if (el.type === 'image') {
      const effectiveEl: ImageElement = options.ditherOverride
        ? {...el, ditherMode: options.ditherOverride}
        : el;
      await drawImageElement(ctx, effectiveEl, scale, thermalBinary);
    } else if (el.type === 'qr') {
      const qrc = await renderQrCanvas(el, Math.min(el.w, el.h) * scale);
      ctx.drawImage(qrc, (-el.w * scale) / 2, (-el.h * scale) / 2, el.w * scale, el.h * scale);
    } else if (el.type === 'barcode') {
      const bcc = renderBarcodeCanvas(el, el.w * scale, el.h * scale);
      ctx.drawImage(bcc, (-el.w * scale) / 2, (-el.h * scale) / 2, el.w * scale, el.h * scale);
    }

    ctx.restore();
  }

  if (thermalBinary) {
    // Hard threshold final text/lines cleanly (images are already dithered)
    const id = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      const luma = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const v = luma < 175 ? 0 : 255;
      d[i] = d[i + 1] = d[i + 2] = v;
      d[i + 3] = 255;
    }
    ctx.putImageData(id, 0, 0);
  }

  return canvas;
}

/** Generate a lightweight data-URL thumbnail for the Templates Library */
export async function generateThumbnailDataUrl(doc: LabelDocument): Promise<string> {
  const targetMaxPx = 220;
  const maxDimMm = Math.max(doc.widthMm, doc.heightMm, 20);
  const scale = targetMaxPx / maxDimMm;
  const canvas = await renderDocumentToCanvas(doc, {
    dpi: 203,
    scaleOverride: scale,
    thermalBinary: false,
  });
  return canvas.toDataURL('image/png');
}

export function clampPtSize(value: number): number {
  return Math.max(5, Math.min(48, Number(value.toFixed(1))));
}

export {ptToDots};
