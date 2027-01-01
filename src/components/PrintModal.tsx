import React, {useEffect, useRef, useState} from 'react';
import {
  Bluetooth,
  Download,
  FileCode2,
  Printer,
  X,
} from 'lucide-react';
import type {
  DitherMode,
  LabelDocument,
  PrinterConnectionState,
  PrinterSettings,
} from '../types/label';
import {DITHER_OPTIONS} from '../data/presets';
import {renderDocumentToCanvas} from '../lib/thermalEngine';
import {
  downloadBinaryFile,
  downloadDataUrl,
  encodeCanvasToPhomemoEscPos,
  getPrinterModelLabel,
} from '../lib/phomemoBluetooth';

interface PrintModalProps {
  open: boolean;
  doc: LabelDocument;
  settings: PrinterSettings;
  connection: PrinterConnectionState;
  onClose: () => void;
  onOpenConnection: () => void;
  onPrintDirect: (
    canvas: HTMLCanvasElement,
    copies: number,
    effectiveSettings: PrinterSettings
  ) => Promise<void>;
  onRecordExport: (method: 'system' | 'png' | 'bin', copies: number) => void;
}

export const PrintModal: React.FC<PrintModalProps> = ({
  open,
  doc,
  settings,
  connection,
  onClose,
  onOpenConnection,
  onPrintDirect,
  onRecordExport,
}) => {
  const [copies, setCopies] = useState(1);
  const [density, setDensity] = useState(settings.density);
  const [feedLines, setFeedLines] = useState(settings.feedLines);
  const [ditherOverride, setDitherOverride] = useState<'element' | DitherMode>('element');
  const [previewDataUrl, setPreviewDataUrl] = useState<string>('');
  const renderedCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setDensity(settings.density);
    setFeedLines(settings.feedLines);
  }, [open, settings.density, settings.feedLines]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    renderDocumentToCanvas(doc, {
      dpi: settings.dpi,
      thermalBinary: true,
      ditherOverride: ditherOverride === 'element' ? undefined : ditherOverride,
    }).then((canvas) => {
      if (!active) return;
      renderedCanvasRef.current = canvas;
      setPreviewDataUrl(canvas.toDataURL('image/png'));
    });
    return () => {
      active = false;
    };
  }, [open, doc, settings.dpi, ditherOverride]);

  if (!open) return null;

  const isConnected = connection.status === 'connected';
  const isPrinting = connection.status === 'printing';
  const effectiveSettings: PrinterSettings = {
    ...settings,
    density,
    feedLines,
  };

  const handlePrintClick = async () => {
    if (!renderedCanvasRef.current) return;
    await onPrintDirect(renderedCanvasRef.current, copies, effectiveSettings);
  };

  const handleExportPng = () => {
    if (!renderedCanvasRef.current) return;
    const safeName = doc.name.replace(/[^\p{L}\p{N}_-]+/gu, '_') || 'etiketa';
    downloadDataUrl(
      renderedCanvasRef.current.toDataURL('image/png'),
      `${safeName}_${doc.widthMm}x${doc.heightMm}mm_${settings.dpi}dpi.png`
    );
    onRecordExport('png', copies);
  };

  const handleExportBin = () => {
    if (!renderedCanvasRef.current) return;
    const bytes = encodeCanvasToPhomemoEscPos(
      renderedCanvasRef.current,
      effectiveSettings
    );
    const safeName = doc.name.replace(/[^\p{L}\p{N}_-]+/gu, '_') || 'etiketa';
    downloadBinaryFile(bytes, `${safeName}.bin`);
    onRecordExport('bin', copies);
  };

  const handleSystemPrint = () => {
    onRecordExport('system', copies);
    setTimeout(() => window.print(), 120);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl overflow-hidden rounded-xl border border-[#dde2e9] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#eef1f5] px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Печатење на {getPrinterModelLabel(settings.model)}
            </h2>
            <p className="text-xs text-slate-500 font-mono tabular-nums">
              {doc.widthMm} × {doc.heightMm} mm · {settings.dpi} DPI · 1-битен термички излез
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Left: Authentic Thermal Preview */}
          <div className="desk-grid flex flex-col items-center justify-center p-6 md:col-span-6 border-b md:border-b-0 md:border-r border-[#eef1f5]">
            <div className="flex flex-col items-center">
              {previewDataUrl ? (
                <div id="thermal-system-print-target" className="paper-surface">
                  <img
                    src={previewDataUrl}
                    alt="Термички преглед"
                    referrerPolicy="no-referrer"
                    className="max-h-[300px] max-w-[240px] object-contain"
                    style={{imageRendering: 'pixelated'}}
                  />
                </div>
              ) : (
                <div className="h-52 w-40 animate-pulse rounded bg-white border border-slate-200" />
              )}
              <div className="paper-serrated-bottom h-2 w-full" aria-hidden="true" />
              <span className="mt-3 text-[11px] text-slate-500">
                Точен приказ како што ќе излезе на термичка хартија
              </span>
            </div>
          </div>

          {/* Right: Controls */}
          <div className="flex flex-col justify-between p-6 md:col-span-6 space-y-5">
            <div className="space-y-4">
              {/* Printer status */}
              <div className="flex items-center justify-between rounded-lg border border-[#e3e7ee] bg-[#f8fafc] px-3.5 py-2.5 text-xs">
                <div>
                  <div className="font-semibold text-slate-900">
                    {isConnected
                      ? connection.deviceName || getPrinterModelLabel(settings.model)
                      : 'Принтерот не е поврзан'}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {isConnected
                      ? connection.mode === 'serial'
                        ? 'Подготвен (COM порта)'
                        : 'Подготвен (Bluetooth BLE)'
                      : 'Поврзете се или извезете датотека'}
                  </div>
                </div>
                {!isConnected && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenConnection();
                    }}
                    className="flex items-center gap-1 rounded-md bg-white border border-[#d6dce5] px-2.5 py-1.5 text-[11px] font-semibold text-[#0067C0] hover:bg-slate-50"
                  >
                    <Bluetooth className="h-3 w-3" />
                    Поврзи
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Број на копии
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={copies}
                    onChange={(e) =>
                      setCopies(Math.max(1, Math.min(50, Number(e.target.value) || 1)))
                    }
                    className="w-full rounded-lg border border-[#d6dce5] px-3 py-2 font-mono text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Растерување
                  </label>
                  <select
                    value={ditherOverride}
                    onChange={(e) =>
                      setDitherOverride(e.target.value as 'element' | DitherMode)
                    }
                    className="w-full rounded-lg border border-[#d6dce5] bg-white px-2.5 py-2 text-xs"
                  >
                    <option value="element">Според елемент</option>
                    {DITHER_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs text-slate-600">
                  <span>Густина на печат</span>
                  <span className="font-mono font-semibold tabular-nums">{density} / 5</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={density}
                  onChange={(e) => setDensity(Number(e.target.value))}
                  className="w-full accent-[#0067C0]"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs text-slate-600">
                  <span>Празен од на крај</span>
                  <span className="font-mono font-semibold tabular-nums">{feedLines} линии</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  value={feedLines}
                  onChange={(e) => setFeedLines(Number(e.target.value))}
                  className="w-full accent-[#0067C0]"
                />
              </div>

              {/* Transfer Progress Bar */}
              {isPrinting && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] font-medium text-[#0067C0]">
                    <span>Се испраќа кон {getPrinterModelLabel(settings.model)}...</span>
                    <span className="font-mono tabular-nums">{connection.progress}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full bg-[#0067C0] transition-all duration-150"
                      style={{width: `${connection.progress}%`}}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                disabled={!isConnected || isPrinting}
                onClick={handlePrintClick}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0067C0] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0055a0] disabled:bg-slate-300 disabled:text-slate-500"
              >
                <Printer className="h-4 w-4" />
                {isPrinting ? 'Се печати...' : 'Печати преку Bluetooth'}
              </button>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={handleSystemPrint}
                  className="flex items-center justify-center gap-1 rounded-lg border border-[#d6dce5] bg-white px-2 py-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Printer className="h-3 w-3" />
                  Windows
                </button>
                <button
                  type="button"
                  onClick={handleExportPng}
                  className="flex items-center justify-center gap-1 rounded-lg border border-[#d6dce5] bg-white px-2 py-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-3 w-3" />
                  PNG
                </button>
                <button
                  type="button"
                  onClick={handleExportBin}
                  className="flex items-center justify-center gap-1 rounded-lg border border-[#d6dce5] bg-white px-2 py-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                >
                  <FileCode2 className="h-3 w-3" />
                  .bin
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
