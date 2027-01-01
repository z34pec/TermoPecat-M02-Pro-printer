import React, {useRef} from 'react';
import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignLeft,
  AlignRight,
  Bold,
  Copy,
  ImagePlus,
  Italic,
  RotateCw,
  Trash2,
  Underline,
} from 'lucide-react';
import type {
  BarcodeElement,
  BarcodeFormat,
  DitherMode,
  ImageElement,
  LabelDocument,
  LabelElement,
  PrinterConnectionState,
  PrinterSettings,
  QrElement,
  ShapeElement,
  StickerElement,
  TextElement,
} from '../types/label';
import {CYRILLIC_FONTS, DITHER_OPTIONS, PAPER_PRESETS} from '../data/presets';

interface RightInspectorProps {
  doc: LabelDocument;
  selected: LabelElement | null;
  printerSettings: PrinterSettings;
  connection: PrinterConnectionState;
  onUpdateDoc: (patch: Partial<LabelDocument>) => void;
  onUpdateElement: (id: string, patch: Partial<LabelElement>) => void;
  onReplaceImage: (id: string, file: File) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onOpenConnection: () => void;
}

export const RightInspector: React.FC<RightInspectorProps> = ({
  doc,
  selected,
  printerSettings,
  connection,
  onUpdateDoc,
  onUpdateElement,
  onReplaceImage,
  onDuplicate,
  onDelete,
  onOpenConnection,
}) => {
  const replaceImgRef = useRef<HTMLInputElement | null>(null);

  const centerHorizontal = () => {
    if (!selected) return;
    onUpdateElement(selected.id, {
      x: Number(((doc.widthMm - selected.w) / 2).toFixed(1)),
    });
  };

  const centerVertical = () => {
    if (!selected) return;
    onUpdateElement(selected.id, {
      y: Number(((doc.heightMm - selected.h) / 2).toFixed(1)),
    });
  };

  return (
    <aside className="flex w-[292px] shrink-0 flex-col border-l border-[#dde2e9] bg-white">
      <div className="flex items-center justify-between border-b border-[#eef1f5] px-4 py-3">
        <h2 className="text-xs font-semibold text-slate-800">
          {selected ? selected.name : 'Својства на етикета'}
        </h2>
        {selected && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onDuplicate(selected.id)}
              title="Дуплирај (Ctrl+D)"
              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(selected.id)}
              title="Избриши (Delete)"
              className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {!selected ? (
          <>
            {/* Label Name */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-slate-500">
                Име на етикета
              </label>
              <input
                type="text"
                value={doc.name}
                onChange={(e) => onUpdateDoc({name: e.target.value})}
                className="w-full rounded-lg border border-[#d6dce5] bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#0067C0]"
              />
            </div>

            {/* Paper Size Presets */}
            <div className="border-t border-[#eef1f5] pt-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-semibold text-slate-500">
                  Големина на ролна / етикета
                </label>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {PAPER_PRESETS.slice(0, 6).map((preset) => {
                  const active =
                    doc.widthMm === preset.widthMm && doc.heightMm === preset.heightMm;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        onUpdateDoc({widthMm: preset.widthMm, heightMm: preset.heightMm})
                      }
                      className={`rounded-lg border px-2.5 py-2 text-left transition-colors ${
                        active
                          ? 'border-[#0067C0] bg-[#f0f6fc] text-[#004584]'
                          : 'border-[#e3e7ee] text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="font-mono text-[11px] font-semibold tabular-nums">
                        {preset.name}
                      </div>
                      <div className="truncate text-[10px] text-slate-500">
                        {preset.description}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Custom Dimensions */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <label className="mb-1 block text-[10px] font-medium text-slate-500">
                    Ширина (mm)
                  </label>
                  <input
                    type="number"
                    min={12}
                    max={53}
                    value={doc.widthMm}
                    onChange={(e) =>
                      onUpdateDoc({
                        widthMm: Math.max(12, Math.min(53, Number(e.target.value) || 53)),
                      })
                    }
                    className="w-full rounded-lg border border-[#d6dce5] px-2.5 py-1.5 font-mono text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-medium text-slate-500">
                    Висина (mm)
                  </label>
                  <input
                    type="number"
                    min={15}
                    max={300}
                    value={doc.heightMm}
                    onChange={(e) =>
                      onUpdateDoc({
                        heightMm: Math.max(15, Math.min(300, Number(e.target.value) || 50)),
                      })
                    }
                    className="w-full rounded-lg border border-[#d6dce5] px-2.5 py-1.5 font-mono text-xs tabular-nums"
                  />
                </div>
              </div>
            </div>

            {/* Label Border */}
            <div className="border-t border-[#eef1f5] pt-4 space-y-2.5">
              <label className="block text-[11px] font-semibold text-slate-500">
                Надворешна рамка
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    {id: 'none', label: 'Без'},
                    {id: 'solid', label: 'Полна'},
                    {id: 'rounded', label: 'Заоблена'},
                    {id: 'dashed', label: 'Испрекин.'},
                    {id: 'double', label: 'Двојна'},
                  ] as const
                ).map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onUpdateDoc({borderStyle: b.id})}
                    className={`rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                      doc.borderStyle === b.id
                        ? 'border-[#0067C0] bg-[#f0f6fc] text-[#004584]'
                        : 'border-[#e3e7ee] text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
              <div className="pt-1">
                <div className="mb-1 flex items-center justify-between text-[11px] text-slate-500">
                  <span>Маргина</span>
                  <span className="font-mono tabular-nums">{doc.marginMm} mm</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={6}
                  step={0.5}
                  value={doc.marginMm}
                  onChange={(e) => onUpdateDoc({marginMm: Number(e.target.value)})}
                  className="w-full accent-[#0067C0]"
                />
              </div>
            </div>

            {/* Printer Quick Summary */}
            <div className="border-t border-[#eef1f5] pt-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-500">
                  Принтер
                </span>
                <button
                  type="button"
                  onClick={onOpenConnection}
                  className="text-[11px] font-semibold text-[#0067C0] hover:underline"
                >
                  Управувај
                </button>
              </div>
              <div className="rounded-lg border border-[#e3e7ee] bg-[#f8fafc] p-3 text-xs">
                <div className="font-semibold text-slate-900">
                  {connection.status === 'connected'
                    ? connection.deviceName ||
                      (printerSettings.model === 'm02l'
                        ? 'Phomemo M02L'
                        : printerSettings.model === 'm02'
                          ? 'Phomemo M02 / T02'
                          : 'Phomemo M02 PRO')
                    : printerSettings.model === 'm02l'
                      ? 'M02L · Не е поврзан'
                      : printerSettings.model === 'm02'
                        ? 'M02 · Не е поврзан'
                        : 'M02 PRO · Не е поврзан'}
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500 font-mono tabular-nums">
                  <span>{printerSettings.dpi} DPI</span>
                  <span aria-hidden="true">·</span>
                  <span>Густина {printerSettings.density}/5</span>
                </div>
                <div className="mt-1.5 text-[11px] text-slate-600">
                  {connection.status === 'connected'
                    ? `Подготвен за печатење (${connection.mode === 'serial' ? 'COM порта' : 'Bluetooth BLE'})`
                    : 'Поврзете преку Bluetooth или COM порта во Windows 11'}
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Position & Size Controls */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-semibold text-slate-500">
                  Позиција и големина (mm)
                </label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={centerHorizontal}
                    title="Центрирај хоризонтално"
                    className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                  >
                    <AlignCenterHorizontal className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={centerVertical}
                    title="Центрирај вертикално"
                    className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                  >
                    <AlignCenterVertical className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    {key: 'x', label: 'X'},
                    {key: 'y', label: 'Y'},
                    {key: 'w', label: 'Ш'},
                    {key: 'h', label: 'В'},
                  ] as const
                ).map((field) => (
                  <label key={field.key} className="flex items-center gap-2 rounded-lg border border-[#d6dce5] px-2.5 py-1.5">
                    <span className="text-[10px] font-semibold text-slate-400">
                      {field.label}
                    </span>
                    <input
                      type="number"
                      step={0.5}
                      value={selected[field.key]}
                      onChange={(e) =>
                        onUpdateElement(selected.id, {
                          [field.key]: Number(e.target.value),
                        })
                      }
                      className="w-full bg-transparent font-mono text-xs text-slate-900 tabular-nums focus:outline-none"
                    />
                  </label>
                ))}
              </div>

              <div className="flex items-center gap-2 pt-0.5">
                <RotateCw className="h-3.5 w-3.5 text-slate-400" />
                <input
                  type="range"
                  min={-180}
                  max={180}
                  value={selected.rotation}
                  onChange={(e) =>
                    onUpdateElement(selected.id, {rotation: Number(e.target.value)})
                  }
                  className="flex-1 accent-[#0067C0]"
                />
                <span className="w-10 text-right font-mono text-[11px] text-slate-600 tabular-nums">
                  {selected.rotation}°
                </span>
              </div>
            </div>

            {/* TEXT INSPECTOR */}
            {selected.type === 'text' && (
              <TextInspector
                el={selected}
                onChange={(patch) => onUpdateElement(selected.id, patch)}
              />
            )}

            {/* IMAGE INSPECTOR */}
            {selected.type === 'image' && (
              <ImageInspector
                el={selected}
                onChange={(patch) => onUpdateElement(selected.id, patch)}
                onReplace={() => replaceImgRef.current?.click()}
              />
            )}
            <input
              ref={replaceImgRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file && selected.type === 'image') {
                  onReplaceImage(selected.id, file);
                  e.target.value = '';
                }
              }}
            />

            {/* QR INSPECTOR */}
            {selected.type === 'qr' && (
              <QrInspector
                el={selected}
                onChange={(patch) => onUpdateElement(selected.id, patch)}
              />
            )}

            {/* BARCODE INSPECTOR */}
            {selected.type === 'barcode' && (
              <BarcodeInspector
                el={selected}
                onChange={(patch) => onUpdateElement(selected.id, patch)}
              />
            )}

            {/* SHAPE INSPECTOR */}
            {selected.type === 'shape' && (
              <ShapeInspector
                el={selected}
                onChange={(patch) => onUpdateElement(selected.id, patch)}
              />
            )}

            {/* STICKER INSPECTOR */}
            {selected.type === 'sticker' && (
              <StickerInspector
                el={selected}
                onChange={(patch) => onUpdateElement(selected.id, patch)}
              />
            )}
          </>
        )}
      </div>
    </aside>
  );
};

const TextInspector: React.FC<{
  el: TextElement;
  onChange: (p: Partial<TextElement>) => void;
}> = ({el, onChange}) => (
  <div className="border-t border-[#eef1f5] pt-4 space-y-3">
    <div>
      <label className="mb-1.5 block text-[11px] font-semibold text-slate-500">
        Содржина на текст
      </label>
      <textarea
        rows={3}
        value={el.text}
        onChange={(e) => onChange({text: e.target.value})}
        className="w-full rounded-lg border border-[#d6dce5] p-2.5 text-xs text-slate-900 focus:border-[#0067C0]"
      />
    </div>

    <div>
      <label className="mb-1.5 block text-[11px] font-semibold text-slate-500">
        Фонт (поддршка за кирилица)
      </label>
      <select
        value={el.fontFamily}
        onChange={(e) => onChange({fontFamily: e.target.value})}
        className="w-full rounded-lg border border-[#d6dce5] bg-white px-2.5 py-2 text-xs text-slate-900"
      >
        {CYRILLIC_FONTS.map((f) => (
          <option key={f.value} value={f.value}>
            {f.label}
          </option>
        ))}
      </select>
    </div>

    <div className="grid grid-cols-2 gap-2">
      <div>
        <label className="mb-1 block text-[10px] font-medium text-slate-500">
          Големина (pt)
        </label>
        <input
          type="number"
          min={5}
          max={48}
          step={0.5}
          value={el.fontSizePt}
          onChange={(e) => onChange({fontSizePt: Math.max(5, Number(e.target.value) || 8)})}
          className="w-full rounded-lg border border-[#d6dce5] px-2.5 py-1.5 font-mono text-xs tabular-nums"
        />
      </div>
      <div>
        <label className="mb-1 block text-[10px] font-medium text-slate-500">
          Проред
        </label>
        <input
          type="number"
          min={0.9}
          max={2.2}
          step={0.05}
          value={el.lineHeight}
          onChange={(e) => onChange({lineHeight: Math.max(0.9, Number(e.target.value) || 1.2)})}
          className="w-full rounded-lg border border-[#d6dce5] px-2.5 py-1.5 font-mono text-xs tabular-nums"
        />
      </div>
    </div>

    {/* Style toggles */}
    <div className="flex items-center gap-1">
      <button
        type="button"
        title="Болд"
        onClick={() => onChange({fontWeight: el.fontWeight >= 700 ? 400 : 700})}
        className={`flex h-8 w-8 items-center justify-center rounded-md border ${
          el.fontWeight >= 700
            ? 'border-[#0067C0] bg-[#f0f6fc] text-[#004584]'
            : 'border-[#e3e7ee] text-slate-600 hover:bg-slate-50'
        }`}
      >
        <Bold className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        title="Курзив"
        onClick={() => onChange({italic: !el.italic})}
        className={`flex h-8 w-8 items-center justify-center rounded-md border ${
          el.italic
            ? 'border-[#0067C0] bg-[#f0f6fc] text-[#004584]'
            : 'border-[#e3e7ee] text-slate-600 hover:bg-slate-50'
        }`}
      >
        <Italic className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        title="Подвлечено"
        onClick={() => onChange({underline: !el.underline})}
        className={`flex h-8 w-8 items-center justify-center rounded-md border ${
          el.underline
            ? 'border-[#0067C0] bg-[#f0f6fc] text-[#004584]'
            : 'border-[#e3e7ee] text-slate-600 hover:bg-slate-50'
        }`}
      >
        <Underline className="h-3.5 w-3.5" />
      </button>

      <div className="mx-1 h-5 w-px bg-[#e3e7ee]" />

      {(['left', 'center', 'right'] as const).map((a) => (
        <button
          key={a}
          type="button"
          title={a === 'left' ? 'Лево' : a === 'center' ? 'Центар' : 'Десно'}
          onClick={() => onChange({align: a})}
          className={`flex h-8 w-8 items-center justify-center rounded-md border ${
            el.align === a
              ? 'border-[#0067C0] bg-[#f0f6fc] text-[#004584]'
              : 'border-[#e3e7ee] text-slate-600 hover:bg-slate-50'
          }`}
        >
          {a === 'left' ? (
            <AlignLeft className="h-3.5 w-3.5" />
          ) : a === 'center' ? (
            <AlignCenter className="h-3.5 w-3.5" />
          ) : (
            <AlignRight className="h-3.5 w-3.5" />
          )}
        </button>
      ))}
    </div>

    <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#e3e7ee] px-3 py-2 text-xs text-slate-700 hover:bg-slate-50">
      <span>Инвертиран текст (бел на црна лента)</span>
      <input
        type="checkbox"
        checked={el.inverted}
        onChange={(e) => onChange({inverted: e.target.checked})}
        className="h-4 w-4 accent-[#0067C0]"
      />
    </label>
  </div>
);

const ImageInspector: React.FC<{
  el: ImageElement;
  onChange: (p: Partial<ImageElement>) => void;
  onReplace: () => void;
}> = ({el, onChange, onReplace}) => (
  <div className="border-t border-[#eef1f5] pt-4 space-y-3">
    <button
      type="button"
      onClick={onReplace}
      className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#d6dce5] bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
    >
      <ImagePlus className="h-3.5 w-3.5" />
      Замени слика
    </button>

    <div>
      <label className="mb-1.5 block text-[11px] font-semibold text-slate-500">
        Термичко растерување (Dithering)
      </label>
      <select
        value={el.ditherMode}
        onChange={(e) => onChange({ditherMode: e.target.value as DitherMode})}
        className="w-full rounded-lg border border-[#d6dce5] bg-white px-2.5 py-2 text-xs text-slate-900"
      >
        {DITHER_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label} — {opt.hint}
          </option>
        ))}
      </select>
    </div>

    <div className="space-y-2.5">
      <div>
        <div className="mb-1 flex justify-between text-[11px] text-slate-600">
          <span>Светлина</span>
          <span className="font-mono tabular-nums">{el.brightness}</span>
        </div>
        <input
          type="range"
          min={-80}
          max={80}
          value={el.brightness}
          onChange={(e) => onChange({brightness: Number(e.target.value)})}
          className="w-full accent-[#0067C0]"
        />
      </div>

      <div>
        <div className="mb-1 flex justify-between text-[11px] text-slate-600">
          <span>Контраст</span>
          <span className="font-mono tabular-nums">{el.contrast}</span>
        </div>
        <input
          type="range"
          min={-60}
          max={100}
          value={el.contrast}
          onChange={(e) => onChange({contrast: Number(e.target.value)})}
          className="w-full accent-[#0067C0]"
        />
      </div>

      <div>
        <div className="mb-1 flex justify-between text-[11px] text-slate-600">
          <span>Праг на црно-бело</span>
          <span className="font-mono tabular-nums">{el.threshold}</span>
        </div>
        <input
          type="range"
          min={40}
          max={230}
          value={el.threshold}
          onChange={(e) => onChange({threshold: Number(e.target.value)})}
          className="w-full accent-[#0067C0]"
        />
      </div>
    </div>

    <div className="grid grid-cols-2 gap-1.5">
      <button
        type="button"
        onClick={() => onChange({fit: 'contain'})}
        className={`rounded-md border px-2 py-1.5 text-[11px] font-medium ${
          el.fit === 'contain'
            ? 'border-[#0067C0] bg-[#f0f6fc] text-[#004584]'
            : 'border-[#e3e7ee] text-slate-600'
        }`}
      >
        Вклопи цела
      </button>
      <button
        type="button"
        onClick={() => onChange({fit: 'cover'})}
        className={`rounded-md border px-2 py-1.5 text-[11px] font-medium ${
          el.fit === 'cover'
            ? 'border-[#0067C0] bg-[#f0f6fc] text-[#004584]'
            : 'border-[#e3e7ee] text-slate-600'
        }`}
      >
        Исполни рамка
      </button>
    </div>

    <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#e3e7ee] px-3 py-2 text-xs text-slate-700 hover:bg-slate-50">
      <span>Инвертирај бои</span>
      <input
        type="checkbox"
        checked={el.invert}
        onChange={(e) => onChange({invert: e.target.checked})}
        className="h-4 w-4 accent-[#0067C0]"
      />
    </label>
  </div>
);

const QrInspector: React.FC<{
  el: QrElement;
  onChange: (p: Partial<QrElement>) => void;
}> = ({el, onChange}) => (
  <div className="border-t border-[#eef1f5] pt-4 space-y-3">
    <div>
      <label className="mb-1.5 block text-[11px] font-semibold text-slate-500">
        Линк, текст или Wi-Fi податоци
      </label>
      <textarea
        rows={3}
        value={el.value}
        onChange={(e) => onChange({value: e.target.value})}
        placeholder="https://... или WIFI:T:WPA;S:Ime;P:Lozinka;;"
        className="w-full rounded-lg border border-[#d6dce5] p-2.5 font-mono text-xs text-slate-900"
      />
    </div>
    <div>
      <label className="mb-1.5 block text-[11px] font-semibold text-slate-500">
        Корекција на грешки
      </label>
      <div className="grid grid-cols-4 gap-1">
        {(['L', 'M', 'Q', 'H'] as const).map((lvl) => (
          <button
            key={lvl}
            type="button"
            onClick={() => onChange({errorCorrection: lvl})}
            className={`rounded-md border py-1.5 font-mono text-xs font-semibold ${
              el.errorCorrection === lvl
                ? 'border-[#0067C0] bg-[#f0f6fc] text-[#004584]'
                : 'border-[#e3e7ee] text-slate-600'
            }`}
          >
            {lvl}
          </button>
        ))}
      </div>
    </div>
    <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#e3e7ee] px-3 py-2 text-xs text-slate-700">
      <span>Инвертирај QR код</span>
      <input
        type="checkbox"
        checked={el.invert}
        onChange={(e) => onChange({invert: e.target.checked})}
        className="h-4 w-4 accent-[#0067C0]"
      />
    </label>
  </div>
);

const BarcodeInspector: React.FC<{
  el: BarcodeElement;
  onChange: (p: Partial<BarcodeElement>) => void;
}> = ({el, onChange}) => (
  <div className="border-t border-[#eef1f5] pt-4 space-y-3">
    <div>
      <label className="mb-1.5 block text-[11px] font-semibold text-slate-500">
        Вредност на баркод
      </label>
      <input
        type="text"
        value={el.value}
        onChange={(e) => onChange({value: e.target.value})}
        className="w-full rounded-lg border border-[#d6dce5] px-3 py-2 font-mono text-xs text-slate-900"
      />
    </div>
    <div>
      <label className="mb-1.5 block text-[11px] font-semibold text-slate-500">
        Формат
      </label>
      <select
        value={el.format}
        onChange={(e) => onChange({format: e.target.value as BarcodeFormat})}
        className="w-full rounded-lg border border-[#d6dce5] bg-white px-2.5 py-2 text-xs text-slate-900"
      >
        <option value="CODE128">CODE128 (текст и броеви)</option>
        <option value="EAN13">EAN-13 (12–13 цифри)</option>
        <option value="EAN8">EAN-8 (7–8 цифри)</option>
        <option value="CODE39">CODE39</option>
        <option value="UPC">UPC</option>
      </select>
    </div>
    <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#e3e7ee] px-3 py-2 text-xs text-slate-700">
      <span>Прикажи бројки под баркод</span>
      <input
        type="checkbox"
        checked={el.showValue}
        onChange={(e) => onChange({showValue: e.target.checked})}
        className="h-4 w-4 accent-[#0067C0]"
      />
    </label>
  </div>
);

const ShapeInspector: React.FC<{
  el: ShapeElement;
  onChange: (p: Partial<ShapeElement>) => void;
}> = ({el, onChange}) => (
  <div className="border-t border-[#eef1f5] pt-4 space-y-3">
    <div>
      <div className="mb-1 flex justify-between text-[11px] text-slate-600">
        <span>Дебелина на линија</span>
        <span className="font-mono tabular-nums">{el.strokeWidthMm} mm</span>
      </div>
      <input
        type="range"
        min={0.2}
        max={2}
        step={0.05}
        value={el.strokeWidthMm}
        onChange={(e) => onChange({strokeWidthMm: Number(e.target.value)})}
        className="w-full accent-[#0067C0]"
      />
    </div>
    {el.shape !== 'line' && el.shape !== 'dashed-line' && (
      <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#e3e7ee] px-3 py-2 text-xs text-slate-700">
        <span>Исполни со црна боја</span>
        <input
          type="checkbox"
          checked={el.filled}
          onChange={(e) => onChange({filled: e.target.checked})}
          className="h-4 w-4 accent-[#0067C0]"
        />
      </label>
    )}
    <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#e3e7ee] px-3 py-2 text-xs text-slate-700">
      <span>Испрекината линија</span>
      <input
        type="checkbox"
        checked={el.dashed}
        onChange={(e) => onChange({dashed: e.target.checked})}
        className="h-4 w-4 accent-[#0067C0]"
      />
    </label>
  </div>
);

const StickerInspector: React.FC<{
  el: StickerElement;
  onChange: (p: Partial<StickerElement>) => void;
}> = ({el, onChange}) => (
  <div className="border-t border-[#eef1f5] pt-4 space-y-3">
    <div>
      <div className="mb-1 flex justify-between text-[11px] text-slate-600">
        <span>Дебелина на контура</span>
        <span className="font-mono tabular-nums">{el.strokeWidth}</span>
      </div>
      <input
        type="range"
        min={1}
        max={3.5}
        step={0.25}
        value={el.strokeWidth}
        onChange={(e) => onChange({strokeWidth: Number(e.target.value)})}
        className="w-full accent-[#0067C0]"
      />
    </div>
    <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#e3e7ee] px-3 py-2 text-xs text-slate-700">
      <span>Црна позадина (бела икона)</span>
      <input
        type="checkbox"
        checked={el.invert}
        onChange={(e) => onChange({invert: e.target.checked})}
        className="h-4 w-4 accent-[#0067C0]"
      />
    </label>
  </div>
);
