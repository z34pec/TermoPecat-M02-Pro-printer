import React, {useRef, useState} from 'react';
import {
  ArrowDown,
  ArrowUp,
  Barcode,
  Circle,
  Copy,
  Eye,
  EyeOff,
  ImagePlus,
  Layers,
  Lock,
  Minus,
  Plus,
  QrCode,
  Square,
  Trash2,
  Type,
  Unlock,
} from 'lucide-react';
import type {LabelElement, ShapeKind} from '../types/label';
import {VECTOR_STICKERS} from '../data/presets';

interface LeftToolRailProps {
  elements: LabelElement[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onAddText: () => void;
  onAddImageFile: (file: File) => void;
  onAddQr: () => void;
  onAddBarcode: () => void;
  onAddShape: (shape: ShapeKind) => void;
  onAddSticker: (stickerId: string, label: string) => void;
  onMoveLayer: (id: string, dir: 'up' | 'down') => void;
  onToggleLock: (id: string) => void;
  onToggleHidden: (id: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}

export const LeftToolRail: React.FC<LeftToolRailProps> = ({
  elements,
  selectedId,
  onSelect,
  onAddText,
  onAddImageFile,
  onAddQr,
  onAddBarcode,
  onAddShape,
  onAddSticker,
  onMoveLayer,
  onToggleLock,
  onToggleHidden,
  onDuplicate,
  onDelete,
}) => {
  const [tab, setTab] = useState<'add' | 'layers'>('add');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onAddImageFile(file);
      e.target.value = '';
    }
  };

  return (
    <aside className="flex w-[252px] shrink-0 flex-col border-r border-[#dde2e9] bg-white">
      {/* Segmented Switch */}
      <div className="border-b border-[#eef1f5] p-3">
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#f3f5f8] p-1">
          <button
            type="button"
            onClick={() => setTab('add')}
            className={`flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              tab === 'add'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            Елементи
          </button>
          <button
            type="button"
            onClick={() => setTab('layers')}
            className={`flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              tab === 'layers'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Слоеви ({elements.length})
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5">
        {tab === 'add' ? (
          <div className="space-y-5">
            {/* Primary Elements */}
            <div>
              <h3 className="mb-2.5 text-[11px] font-semibold text-slate-500">
                Основна содржина
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onAddText}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-lg border border-[#e3e7ee] bg-white px-2 py-3 text-xs font-medium text-slate-800 transition-colors hover:border-[#0067C0]/50 hover:bg-[#f4f8fd]"
                >
                  <Type className="h-4 w-4 text-[#0067C0]" />
                  Текст
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-lg border border-[#e3e7ee] bg-white px-2 py-3 text-xs font-medium text-slate-800 transition-colors hover:border-[#0067C0]/50 hover:bg-[#f4f8fd]"
                >
                  <ImagePlus className="h-4 w-4 text-[#0067C0]" />
                  Слика
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={onAddQr}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-lg border border-[#e3e7ee] bg-white px-2 py-3 text-xs font-medium text-slate-800 transition-colors hover:border-[#0067C0]/50 hover:bg-[#f4f8fd]"
                >
                  <QrCode className="h-4 w-4 text-[#0067C0]" />
                  QR код
                </button>

                <button
                  type="button"
                  onClick={onAddBarcode}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-lg border border-[#e3e7ee] bg-white px-2 py-3 text-xs font-medium text-slate-800 transition-colors hover:border-[#0067C0]/50 hover:bg-[#f4f8fd]"
                >
                  <Barcode className="h-4 w-4 text-[#0067C0]" />
                  Баркод
                </button>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
                Можете и директно да залепите слика со <span className="font-mono">Ctrl+V</span> или да ја повлечете на хартијата.
              </p>
            </div>

            {/* Shapes */}
            <div className="border-t border-[#eef1f5] pt-4">
              <h3 className="mb-2.5 text-[11px] font-semibold text-slate-500">
                Рамки и линии
              </h3>
              <div className="grid grid-cols-5 gap-1.5">
                <button
                  type="button"
                  onClick={() => onAddShape('rect')}
                  title="Правоаголник"
                  className="flex h-10 items-center justify-center rounded-lg border border-[#e3e7ee] text-slate-700 transition-colors hover:border-[#0067C0]/50 hover:bg-[#f4f8fd]"
                >
                  <Square className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onAddShape('rounded')}
                  title="Заоблена рамка"
                  className="flex h-10 items-center justify-center rounded-lg border border-[#e3e7ee] text-slate-700 transition-colors hover:border-[#0067C0]/50 hover:bg-[#f4f8fd]"
                >
                  <div className="h-4 w-4 rounded-[5px] border-[1.75px] border-current" />
                </button>
                <button
                  type="button"
                  onClick={() => onAddShape('circle')}
                  title="Круг"
                  className="flex h-10 items-center justify-center rounded-lg border border-[#e3e7ee] text-slate-700 transition-colors hover:border-[#0067C0]/50 hover:bg-[#f4f8fd]"
                >
                  <Circle className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onAddShape('line')}
                  title="Линија"
                  className="flex h-10 items-center justify-center rounded-lg border border-[#e3e7ee] text-slate-700 transition-colors hover:border-[#0067C0]/50 hover:bg-[#f4f8fd]"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onAddShape('dashed-line')}
                  title="Испрекината линија"
                  className="flex h-10 items-center justify-center rounded-lg border border-[#e3e7ee] text-slate-700 transition-colors hover:border-[#0067C0]/50 hover:bg-[#f4f8fd]"
                >
                  <div className="w-4 border-t-2 border-dashed border-current" />
                </button>
              </div>
            </div>

            {/* Vector Stickers */}
            <div className="border-t border-[#eef1f5] pt-4">
              <h3 className="mb-2.5 text-[11px] font-semibold text-slate-500">
                Стикери и икони
              </h3>
              <div className="grid grid-cols-4 gap-1.5">
                {VECTOR_STICKERS.map((stk) => (
                  <button
                    key={stk.id}
                    type="button"
                    title={stk.label}
                    onClick={() => onAddSticker(stk.id, stk.label)}
                    className="flex aspect-square items-center justify-center rounded-lg border border-[#e3e7ee] p-2.5 text-slate-800 transition-colors hover:border-[#0067C0]/50 hover:bg-[#f4f8fd]"
                  >
                    <svg viewBox={stk.viewBox} className="h-full w-full" fill="none">
                      {stk.paths.map((d, i) => (
                        <path
                          key={i}
                          d={d}
                          stroke="currentColor"
                          fill={stk.mode === 'fill' ? 'currentColor' : 'none'}
                          strokeWidth={stk.mode === 'fill' ? 0 : 2}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      ))}
                    </svg>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-1.5">
            {elements.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                Нема додадени елементи на оваа етикета.
              </p>
            ) : (
              [...elements].reverse().map((el, revIdx) => {
                const isSelected = el.id === selectedId;
                const realIdx = elements.length - 1 - revIdx;
                return (
                  <div
                    key={el.id}
                    onClick={() => onSelect(el.id)}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs transition-colors ${
                      isSelected
                        ? 'border-[#0067C0] bg-[#f0f6fc] text-slate-900'
                        : 'border-[#eef1f5] bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">
                        {el.type === 'text' ? el.text.slice(0, 22) || 'Текст' : el.name}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {el.type === 'text'
                          ? 'Текст'
                          : el.type === 'image'
                            ? 'Слика'
                            : el.type === 'qr'
                              ? 'QR код'
                              : el.type === 'barcode'
                                ? 'Баркод'
                                : el.type === 'sticker'
                                  ? 'Стикер'
                                  : 'Облик'}
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-0.5 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        title="Нагоре"
                        disabled={realIdx === elements.length - 1}
                        onClick={() => onMoveLayer(el.id, 'up')}
                        className="rounded p-1 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 disabled:opacity-30"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        title="Надолу"
                        disabled={realIdx === 0}
                        onClick={() => onMoveLayer(el.id, 'down')}
                        className="rounded p-1 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 disabled:opacity-30"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        title={el.hidden ? 'Прикажи' : 'Скриј'}
                        onClick={() => onToggleHidden(el.id)}
                        className="rounded p-1 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900"
                      >
                        {el.hidden ? (
                          <EyeOff className="h-3 w-3 text-slate-400" />
                        ) : (
                          <Eye className="h-3 w-3" />
                        )}
                      </button>
                      <button
                        type="button"
                        title={el.locked ? 'Отклучи' : 'Заклучи'}
                        onClick={() => onToggleLock(el.id)}
                        className="rounded p-1 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900"
                      >
                        {el.locked ? (
                          <Lock className="h-3 w-3 text-amber-600" />
                        ) : (
                          <Unlock className="h-3 w-3" />
                        )}
                      </button>
                      <button
                        type="button"
                        title="Дуплирај"
                        onClick={() => onDuplicate(el.id)}
                        className="rounded p-1 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900"
                      >
                        <Copy className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        title="Избриши"
                        onClick={() => onDelete(el.id)}
                        className="rounded p-1 text-slate-500 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
