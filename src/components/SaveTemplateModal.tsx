import React, {useEffect, useState} from 'react';
import {Save, X} from 'lucide-react';
import type {TemplateCategory} from '../types/label';

const CATEGORIES: TemplateCategory[] = [
  'Лични',
  'Производи',
  'Кујна',
  'Испорака',
  'Планер',
  'Канцеларија',
  'Подароци',
  'Фото',
];

interface SaveTemplateModalProps {
  open: boolean;
  initialName: string;
  initialCategory: TemplateCategory;
  onClose: () => void;
  onSave: (name: string, category: TemplateCategory) => void;
}

export const SaveTemplateModal: React.FC<SaveTemplateModalProps> = ({
  open,
  initialName,
  initialCategory,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState(initialName);
  const [category, setCategory] = useState<TemplateCategory>(initialCategory);

  useEffect(() => {
    if (open) {
      setName(initialName);
      setCategory(initialCategory);
    }
  }, [open, initialName, initialCategory]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onSave(trimmed, category);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-xl border border-[#dde2e9] bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Зачувај како шаблон</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Шаблонот ќе биде зачуван локално и секогаш достапен во библиотеката.
        </p>

        <div className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Име на шаблонот
            </label>
            <input
              type="text"
              autoFocus
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="На пр. Етикета за чај"
              className="w-full rounded-lg border border-[#d6dce5] px-3 py-2 text-sm text-slate-900 focus:border-[#0067C0]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Категорија
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                    category === cat
                      ? 'border-[#0067C0] bg-[#f0f6fc] text-[#004584]'
                      : 'border-[#e3e7ee] text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#d6dce5] px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Откажи
          </button>
          <button
            type="submit"
            className="flex items-center gap-1.5 rounded-lg bg-[#0067C0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0055a0]"
          >
            <Save className="h-3.5 w-3.5" />
            Зачувај шаблон
          </button>
        </div>
      </form>
    </div>
  );
};
