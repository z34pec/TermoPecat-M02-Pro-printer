import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import type {
  BarcodeElement,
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
import {
  renderBarcodeCanvas,
  renderDocumentToCanvas,
  renderQrCanvas,
} from '../lib/thermalEngine';
import {Lock, Upload} from 'lucide-react';

interface CanvasEditorProps {
  doc: LabelDocument;
  selectedId: string | null;
  zoom: number;
  thermalPreview: boolean;
  dpi: PrinterDpi;
  onSelect: (id: string | null) => void;
  onUpdateElement: (id: string, patch: Partial<LabelElement>, recordHistory?: boolean) => void;
  onDropImageFile: (file: File) => void;
}

const BASE_PX_PER_MM = 7;

type DragMode = 'move' | 'nw' | 'ne' | 'sw' | 'se' | 'e' | 'w' | 's' | 'n' | 'rotate';

interface ActiveDrag {
  mode: DragMode;
  id: string;
  startX: number;
  startY: number;
  orig: {x: number; y: number; w: number; h: number; rotation: number};
  centerPxX: number;
  centerPxY: number;
}

const QrPreview: React.FC<{el: QrElement}> = ({el}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    let active = true;
    renderQrCanvas(el, 256).then((canvas) => {
      if (!active || !ref.current) return;
      ref.current.width = canvas.width;
      ref.current.height = canvas.height;
      const ctx = ref.current.getContext('2d');
      ctx?.drawImage(canvas, 0, 0);
    });
    return () => {
      active = false;
    };
  }, [el.value, el.errorCorrection, el.invert]);

  return (
    <canvas
      ref={ref}
      className="h-full w-full pointer-events-none select-none"
      style={{imageRendering: 'pixelated'}}
    />
  );
};

const BarcodePreview: React.FC<{el: BarcodeElement}> = ({el}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (!ref.current) return;
    const canvas = renderBarcodeCanvas(el, 480, 180);
    ref.current.width = canvas.width;
    ref.current.height = canvas.height;
    const ctx = ref.current.getContext('2d');
    ctx?.drawImage(canvas, 0, 0);
  }, [el.value, el.format, el.showValue]);

  return <canvas ref={ref} className="h-full w-full pointer-events-none select-none" />;
};

const StickerPreview: React.FC<{el: StickerElement}> = ({el}) => {
  const def = VECTOR_STICKERS.find((s) => s.id === el.stickerId);
  if (!def) return null;
  const ink = el.invert ? '#FFFFFF' : '#000000';
  return (
    <div
      className="flex h-full w-full items-center justify-center pointer-events-none select-none"
      style={{
        backgroundColor: el.invert ? '#000000' : 'transparent',
        borderRadius: el.invert ? '16%' : 0,
        padding: el.invert ? '15%' : 0,
      }}
    >
      <svg viewBox={def.viewBox} className="h-full w-full" fill="none">
        {def.paths.map((d, i) => (
          <path
            key={i}
            d={d}
            stroke={ink}
            fill={def.mode === 'fill' ? ink : 'none'}
            strokeWidth={def.mode === 'fill' ? 0 : el.strokeWidth || 2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </svg>
    </div>
  );
};

const ShapePreview: React.FC<{el: ShapeElement; pxPerMm: number}> = ({el, pxPerMm}) => {
  const sw = Math.max(1, el.strokeWidthMm * pxPerMm);
  const dash = el.dashed || el.shape === 'dashed-line' ? `${sw * 4} ${sw * 3}` : undefined;
  return (
    <svg className="h-full w-full overflow-visible pointer-events-none select-none">
      {(el.shape === 'line' || el.shape === 'dashed-line') && (
        <line
          x1="0%"
          y1="50%"
          x2="100%"
          y2="50%"
          stroke="#000000"
          strokeWidth={sw}
          strokeDasharray={dash}
        />
      )}
      {el.shape === 'rect' && (
        <rect
          x={sw / 2}
          y={sw / 2}
          width={`calc(100% - ${sw}px)`}
          height={`calc(100% - ${sw}px)`}
          fill={el.filled ? '#000000' : 'none'}
          stroke="#000000"
          strokeWidth={sw}
          strokeDasharray={dash}
        />
      )}
      {el.shape === 'rounded' && (
        <rect
          x={sw / 2}
          y={sw / 2}
          width={`calc(100% - ${sw}px)`}
          height={`calc(100% - ${sw}px)`}
          rx={Math.min(el.w, el.h) * pxPerMm * 0.22}
          fill={el.filled ? '#000000' : 'none'}
          stroke="#000000"
          strokeWidth={sw}
          strokeDasharray={dash}
        />
      )}
      {el.shape === 'circle' && (
        <ellipse
          cx="50%"
          cy="50%"
          rx={`calc(50% - ${sw / 2}px)`}
          ry={`calc(50% - ${sw / 2}px)`}
          fill={el.filled ? '#000000' : 'none'}
          stroke="#000000"
          strokeWidth={sw}
          strokeDasharray={dash}
        />
      )}
    </svg>
  );
};

const ImagePreview: React.FC<{el: ImageElement}> = ({el}) => {
  const filterCss = useMemo(() => {
    const b = 1 + el.brightness / 100;
    const c = 1 + el.contrast / 100;
    return `grayscale(100%) brightness(${b}) contrast(${c})${el.invert ? ' invert(1)' : ''}`;
  }, [el.brightness, el.contrast, el.invert]);

  return (
    <img
      src={el.src}
      alt={el.name}
      draggable={false}
      referrerPolicy="no-referrer"
      className="h-full w-full pointer-events-none select-none"
      style={{
        objectFit: el.fit,
        filter: filterCss,
      }}
    />
  );
};

export const CanvasEditor: React.FC<CanvasEditorProps> = ({
  doc,
  selectedId,
  zoom,
  thermalPreview,
  dpi,
  onSelect,
  onUpdateElement,
  onDropImageFile,
}) => {
  const pxPerMm = BASE_PX_PER_MM * zoom;
  const labelW = doc.widthMm * pxPerMm;
  const labelH = doc.heightMm * pxPerMm;

  const paperRef = useRef<HTMLDivElement | null>(null);
  const thermalCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [drag, setDrag] = useState<ActiveDrag | null>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [snapGuide, setSnapGuide] = useState<{x?: boolean; y?: boolean}>({});
  const [isDragOver, setIsDragOver] = useState(false);

  // Render authentic 1-bit monochrome thermal preview whenever toggled on
  useEffect(() => {
    if (!thermalPreview) return;
    let active = true;
    renderDocumentToCanvas(doc, {dpi, thermalBinary: true}).then((rendered) => {
      if (!active || !thermalCanvasRef.current) return;
      const target = thermalCanvasRef.current;
      target.width = rendered.width;
      target.height = rendered.height;
      const ctx = target.getContext('2d');
      ctx?.drawImage(rendered, 0, 0);
    });
    return () => {
      active = false;
    };
  }, [doc, dpi, thermalPreview]);

  const startDrag = useCallback(
    (e: React.PointerEvent, el: LabelElement, mode: DragMode) => {
      if (el.locked) return;
      e.stopPropagation();
      if (editingTextId === el.id && mode === 'move') return;
      onSelect(el.id);

      const paperRect = paperRef.current?.getBoundingClientRect();
      const centerPxX = paperRect ? paperRect.left + (el.x + el.w / 2) * pxPerMm : 0;
      const centerPxY = paperRect ? paperRect.top + (el.y + el.h / 2) * pxPerMm : 0;

      setDrag({
        mode,
        id: el.id,
        startX: e.clientX,
        startY: e.clientY,
        orig: {x: el.x, y: el.y, w: el.w, h: el.h, rotation: el.rotation},
        centerPxX,
        centerPxY,
      });
    },
    [editingTextId, onSelect, pxPerMm]
  );

  useEffect(() => {
    if (!drag) return;

    const handleMove = (e: PointerEvent) => {
      const dxMm = (e.clientX - drag.startX) / pxPerMm;
      const dyMm = (e.clientY - drag.startY) / pxPerMm;
      const o = drag.orig;

      if (drag.mode === 'rotate') {
        const angleRad = Math.atan2(e.clientY - drag.centerPxY, e.clientX - drag.centerPxX);
        let deg = (angleRad * 180) / Math.PI + 90;
        // Snap gently to 45° increments
        const nearest = Math.round(deg / 45) * 45;
        if (Math.abs(deg - nearest) < 5) deg = nearest;
        onUpdateElement(drag.id, {rotation: Math.round(deg)}, false);
        return;
      }

      if (drag.mode === 'move') {
        let nx = o.x + dxMm;
        let ny = o.y + dyMm;
        const centerSnapX = doc.widthMm / 2 - o.w / 2;
        const centerSnapY = doc.heightMm / 2 - o.h / 2;
        const guides: {x?: boolean; y?: boolean} = {};

        if (Math.abs(nx - centerSnapX) < 1.1) {
          nx = centerSnapX;
          guides.x = true;
        }
        if (Math.abs(ny - centerSnapY) < 1.1) {
          ny = centerSnapY;
          guides.y = true;
        }

        setSnapGuide(guides);
        onUpdateElement(
          drag.id,
          {x: Number(nx.toFixed(1)), y: Number(ny.toFixed(1))},
          false
        );
        return;
      }

      let nx = o.x;
      let ny = o.y;
      let nw = o.w;
      let nh = o.h;
      const minSize = 3;

      if (drag.mode.includes('e')) {
        nw = Math.max(minSize, o.w + dxMm);
      }
      if (drag.mode.includes('w')) {
        const delta = Math.min(dxMm, o.w - minSize);
        nx = o.x + delta;
        nw = o.w - delta;
      }
      if (drag.mode.includes('s')) {
        nh = Math.max(minSize, o.h + dyMm);
      }
      if (drag.mode.includes('n')) {
        const delta = Math.min(dyMm, o.h - minSize);
        ny = o.y + delta;
        nh = o.h - delta;
      }

      onUpdateElement(
        drag.id,
        {
          x: Number(nx.toFixed(1)),
          y: Number(ny.toFixed(1)),
          w: Number(nw.toFixed(1)),
          h: Number(nh.toFixed(1)),
        },
        false
      );
    };

    const handleUp = () => {
      setDrag(null);
      setSnapGuide({});
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [drag, doc.widthMm, doc.heightMm, onUpdateElement, pxPerMm]);

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onDropImageFile(file);
    }
  };

  // Ruler ticks every 5mm (major every 10mm)
  const topTicks = useMemo(() => {
    const arr: number[] = [];
    for (let m = 0; m <= Math.ceil(doc.widthMm); m += 5) arr.push(m);
    return arr;
  }, [doc.widthMm]);

  const leftTicks = useMemo(() => {
    const arr: number[] = [];
    for (let m = 0; m <= Math.ceil(doc.heightMm); m += 5) arr.push(m);
    return arr;
  }, [doc.heightMm]);

  const borderCss = useMemo(() => {
    if (doc.borderStyle === 'none') return null;
    const m = doc.marginMm * pxPerMm;
    const lw = Math.max(1.5, 0.45 * pxPerMm);
    return (
      <div
        className="pointer-events-none absolute"
        style={{
          left: m,
          top: m,
          right: m,
          bottom: m,
          borderStyle:
            doc.borderStyle === 'dashed'
              ? 'dashed'
              : doc.borderStyle === 'double'
                ? 'double'
                : 'solid',
          borderColor: '#000000',
          borderWidth: doc.borderStyle === 'double' ? lw * 3 : lw,
          borderRadius:
            doc.borderStyle === 'rounded'
              ? Math.min(labelW - m * 2, labelH - m * 2) * 0.08
              : 0,
        }}
      />
    );
  }, [doc.borderStyle, doc.marginMm, labelH, labelW, pxPerMm]);

  return (
    <div
      className="desk-grid relative flex-1 overflow-auto flex items-center justify-center p-10 min-w-0"
      onPointerDown={() => {
        onSelect(null);
        setEditingTextId(null);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={handleFileDrop}
    >
      {/* Subtle drop zone overlay when dragging a file from Windows Explorer */}
      {isDragOver && (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-[#0067C0]/10 backdrop-blur-[1px]">
          <div className="flex items-center gap-3 rounded-xl border-2 border-dashed border-[#0067C0] bg-white px-6 py-4 shadow-lg">
            <Upload className="h-5 w-5 text-[#0067C0]" />
            <span className="text-sm font-semibold text-slate-900">
              Пуштете ја сликата за да се додаде на етикетата
            </span>
          </div>
        </div>
      )}

      {/* Workspace Stage: Rulers + Physical Thermal Roll Paper */}
      <div className="relative flex flex-col items-start select-none my-auto">
        {/* Top Ruler */}
        <div className="flex items-end pl-6 pb-1.5">
          <div
            className="relative h-4 border-b border-slate-300/90"
            style={{width: labelW}}
          >
            {topTicks.map((mm) => {
              const left = mm * pxPerMm;
              if (left > labelW + 1) return null;
              const isMajor = mm % 10 === 0;
              return (
                <div
                  key={mm}
                  className="absolute bottom-0 flex flex-col items-center"
                  style={{left}}
                >
                  {isMajor && (
                    <span className="mb-0.5 -translate-x-1/2 font-mono text-[9px] leading-none text-slate-500 tabular-nums">
                      {mm}
                    </span>
                  )}
                  <div
                    className={`w-px bg-slate-400/80 ${isMajor ? 'h-2' : 'h-1'}`}
                  />
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex items-start">
          {/* Left Ruler */}
          <div
            className="relative w-6 pr-1.5 border-r border-slate-300/90 shrink-0"
            style={{height: labelH}}
          >
            {leftTicks.map((mm) => {
              const top = mm * pxPerMm;
              if (top > labelH + 1) return null;
              const isMajor = mm % 10 === 0;
              return (
                <div
                  key={mm}
                  className="absolute right-0 flex items-center"
                  style={{top}}
                >
                  {isMajor && (
                    <span className="mr-0.5 -translate-y-1/2 font-mono text-[9px] leading-none text-slate-500 tabular-nums">
                      {mm}
                    </span>
                  )}
                  <div
                    className={`h-px bg-slate-400/80 ${isMajor ? 'w-2' : 'w-1'}`}
                  />
                </div>
              );
            })}
          </div>

          {/* Physical Thermal Label Paper */}
          <div className="relative">
            {/* Subtle roll feed header edge */}
            <div className="h-1.5 w-full rounded-t-[2px] bg-gradient-to-b from-slate-200/80 to-[#fcfcfa]" />

            <div
              ref={paperRef}
              id="thermal-paper-canvas"
              className="paper-surface relative overflow-hidden"
              style={{width: labelW, height: labelH}}
              onPointerDown={(e) => {
                e.stopPropagation();
                onSelect(null);
                setEditingTextId(null);
              }}
            >
              {/* Edit mode DOM layers */}
              {!thermalPreview && (
                <>
                  {borderCss}

                  {/* Snap Center Guides */}
                  {snapGuide.x && (
                    <div className="pointer-events-none absolute top-0 bottom-0 left-1/2 w-px -translate-x-1/2 bg-[#0067C0]" />
                  )}
                  {snapGuide.y && (
                    <div className="pointer-events-none absolute left-0 right-0 top-1/2 h-px -translate-y-1/2 bg-[#0067C0]" />
                  )}

                  {doc.elements.length === 0 && (
                    <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center text-slate-400">
                      <p className="text-xs font-medium">Празна етикета</p>
                      <p className="mt-1 text-[11px]">
                        Додајте текст, слика или QR код од левата лента
                      </p>
                    </div>
                  )}

                  {doc.elements.map((el) => {
                    if (el.hidden) return null;
                    const isSelected = el.id === selectedId;
                    const isEditing = editingTextId === el.id && el.type === 'text';

                    return (
                      <div
                        key={el.id}
                        className={`group absolute ${el.locked ? 'cursor-default' : 'cursor-move'}`}
                        style={{
                          left: el.x * pxPerMm,
                          top: el.y * pxPerMm,
                          width: el.w * pxPerMm,
                          height: el.h * pxPerMm,
                          transform: `rotate(${el.rotation}deg)`,
                          transformOrigin: 'center center',
                        }}
                        onPointerDown={(e) => startDrag(e, el, 'move')}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          if (el.type === 'text' && !el.locked) {
                            setEditingTextId(el.id);
                          }
                        }}
                      >
                        {/* Element Content */}
                        {el.type === 'text' &&
                          (isEditing ? (
                            <textarea
                              autoFocus
                              value={(el as TextElement).text}
                              onChange={(e) =>
                                onUpdateElement(el.id, {text: e.target.value}, false)
                              }
                              onBlur={() => setEditingTextId(null)}
                              onKeyDown={(e) => {
                                if (e.key === 'Escape') setEditingTextId(null);
                              }}
                              onPointerDown={(e) => e.stopPropagation()}
                              className="h-full w-full resize-none border border-[#0067C0] bg-white/95 outline-none"
                              style={{
                                fontFamily: `"${el.fontFamily}", sans-serif`,
                                fontSize: `${(el.fontSizePt / 72) * 25.4 * pxPerMm}px`,
                                fontWeight: el.fontWeight,
                                fontStyle: el.italic ? 'italic' : 'normal',
                                textAlign: el.align,
                                lineHeight: el.lineHeight,
                                letterSpacing: `${el.letterSpacing}px`,
                                color: '#000000',
                                padding: `${el.paddingMm * pxPerMm}px`,
                              }}
                            />
                          ) : (
                            <div
                              className="flex h-full w-full items-center overflow-hidden pointer-events-none select-none"
                              style={{
                                backgroundColor: el.inverted ? '#000000' : 'transparent',
                                color: el.inverted ? '#FFFFFF' : '#000000',
                                borderRadius: el.inverted
                                  ? `${Math.min(el.w, el.h) * pxPerMm * 0.14}px`
                                  : 0,
                                padding: `${el.paddingMm * pxPerMm}px`,
                                justifyContent:
                                  el.align === 'left'
                                    ? 'flex-start'
                                    : el.align === 'right'
                                      ? 'flex-end'
                                      : 'center',
                              }}
                            >
                              <div
                                className="w-full whitespace-pre-wrap break-words"
                                style={{
                                  fontFamily: `"${el.fontFamily}", sans-serif`,
                                  fontSize: `${(el.fontSizePt / 72) * 25.4 * pxPerMm}px`,
                                  fontWeight: el.fontWeight,
                                  fontStyle: el.italic ? 'italic' : 'normal',
                                  textDecoration: el.underline ? 'underline' : 'none',
                                  textAlign: el.align,
                                  lineHeight: el.lineHeight,
                                  letterSpacing: `${el.letterSpacing}px`,
                                }}
                              >
                                {el.text}
                              </div>
                            </div>
                          ))}

                        {el.type === 'image' && <ImagePreview el={el as ImageElement} />}
                        {el.type === 'qr' && <QrPreview el={el as QrElement} />}
                        {el.type === 'barcode' && <BarcodePreview el={el as BarcodeElement} />}
                        {el.type === 'shape' && (
                          <ShapePreview el={el as ShapeElement} pxPerMm={pxPerMm} />
                        )}
                        {el.type === 'sticker' && <StickerPreview el={el as StickerElement} />}

                        {/* Subtle hover outline */}
                        {!isSelected && !el.locked && (
                          <div className="pointer-events-none absolute inset-0 border border-transparent group-hover:border-[#0067C0]/40" />
                        )}

                        {/* Selection Box & Handles */}
                        {isSelected && (
                          <>
                            <div
                              className={`pointer-events-none absolute inset-0 border ${
                                el.locked
                                  ? 'border-dashed border-amber-500'
                                  : 'border-[#0067C0]'
                              }`}
                            />
                            {el.locked ? (
                              <div className="pointer-events-none absolute -right-2 -top-2 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-white">
                                <Lock className="h-2.5 w-2.5" />
                              </div>
                            ) : (
                              <>
                                {/* Corner Resize Handles */}
                                {(['nw', 'ne', 'sw', 'se'] as DragMode[]).map((corner) => (
                                  <div
                                    key={corner}
                                    onPointerDown={(e) => startDrag(e, el, corner)}
                                    className={`absolute h-2.5 w-2.5 rounded-full border border-[#0067C0] bg-white shadow-sm ${
                                      corner === 'nw'
                                        ? '-left-1.5 -top-1.5 cursor-nwse-resize'
                                        : corner === 'ne'
                                          ? '-right-1.5 -top-1.5 cursor-nesw-resize'
                                          : corner === 'sw'
                                            ? '-left-1.5 -bottom-1.5 cursor-nesw-resize'
                                            : '-right-1.5 -bottom-1.5 cursor-nwse-resize'
                                    }`}
                                  />
                                ))}
                                {/* Side Handles */}
                                <div
                                  onPointerDown={(e) => startDrag(e, el, 'w')}
                                  className="absolute -left-1 top-1/2 h-4 w-1.5 -translate-y-1/2 cursor-ew-resize rounded-full border border-[#0067C0] bg-white"
                                />
                                <div
                                  onPointerDown={(e) => startDrag(e, el, 'e')}
                                  className="absolute -right-1 top-1/2 h-4 w-1.5 -translate-y-1/2 cursor-ew-resize rounded-full border border-[#0067C0] bg-white"
                                />
                                <div
                                  onPointerDown={(e) => startDrag(e, el, 's')}
                                  className="absolute -bottom-1 left-1/2 h-1.5 w-4 -translate-x-1/2 cursor-ns-resize rounded-full border border-[#0067C0] bg-white"
                                />
                                {/* Rotation Handle */}
                                <div className="pointer-events-none absolute -top-5 left-1/2 h-5 w-px -translate-x-1/2 bg-[#0067C0]" />
                                <div
                                  onPointerDown={(e) => startDrag(e, el, 'rotate')}
                                  title="Ротирај"
                                  className="absolute -top-6 left-1/2 h-3 w-3 -translate-x-1/2 cursor-grab rounded-full border border-[#0067C0] bg-white shadow-sm hover:bg-[#0067C0]"
                                />
                              </>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })}
                </>
              )}

              {/* 1-Bit Authentic Thermal Printhead Preview */}
              {thermalPreview && (
                <canvas
                  ref={thermalCanvasRef}
                  className="h-full w-full block"
                  style={{imageRendering: 'pixelated'}}
                />
              )}
            </div>

            {/* Subtle serrated bottom tear edge matching physical Phomemo M02 roll */}
            <div
              className="paper-serrated-bottom h-2 w-full opacity-95 drop-shadow-sm"
              aria-hidden="true"
            />

            {/* Quiet dimension caption below paper */}
            <div className="mt-3 flex items-center justify-center gap-2 text-[11px] font-medium text-slate-500 tabular-nums">
              <span className="font-mono">
                {doc.widthMm} × {doc.heightMm} mm
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{dpi} DPI</span>
              {thermalPreview && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#0067C0]">1-битен термички преглед</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
