import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Copy,
  Download,
  FilePlus2,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import type {SavedTemplate, TemplateCategory} from '../types/label';
import {generateThumbnailDataUrl} from '../lib/thermalEngine';

interface TemplatesViewProps {
  templates: SavedTemplate[];
  onLoadTemplate: (tpl: SavedTemplate) => void;
  onCreateBlank: () => void;
  onDuplicateTemplate: (tpl: SavedTemplate) => void;
  onDeleteTemplate: (id: string) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
}

const CATEGORIES: Array<'Сите' | 'Мои шаблони' | TemplateCategory> = [
  'Сите',
  'Мои шаблони',
  'Производи',
  'Кујна',
  'Испорака',
  'Планер',
  'Канцеларија',
  'Подароци',
  'Фото',
  'Лични',
];

const TemplateThumb: React.FC<{tpl: SavedTemplate}> = ({tpl}) => {
  const [src, setSrc] = useState<string | null>(tpl.thumbnail || null);

  useEffect(() => {
    if (tpl.thumbnail) {
      setSrc(tpl.thumbnail);
      return;
    }
    let active = true;
    generateThumbnailDataUrl(tpl)
      .then((url) => {
        if (active) setSrc(url);
      })
      .catch(() => {
        // leave fallback blank paper preview
      });
    return () => {
      active = false;
    };
  }, [tpl]);

  return (
    <div className="flex h-44 w-full items-center justify-center rounded-lg bg-[#f3f5f8] p-4">
      {src ? (
        <img
          src={src}
          alt={tpl.name}
          referrerPolicy="no-referrer"
          className="max-h-full max-w-full rounded-[2px] border border-slate-200 bg-white shadow-sm object-contain"
        />
      ) : (
        <div className="h-24 w-20 animate-pulse rounded bg-white border border-slate-200" />
      )}
    </div>
  );
};

export const TemplatesView: React.FC<TemplatesViewProps> = ({
  templates,
  onLoadTemplate,
  onCreateBlank,
  onDuplicateTemplate,
  onDeleteTemplate,
  onExportJson,
  onImportJson,
}) => {
  const [query, setQuery] = useState('');
  const [activeCat, setActiveCat] = useState<'Сите' | 'Мои шаблони' | TemplateCategory>('Сите');
  const importRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    return templates.filter((t) => {
      const matchesCat =
        activeCat === 'Сите'
          ? true
          : activeCat === 'Мои шаблони'
            ? !t.isBuiltIn
            : t.category === activeCat;
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [templates, activeCat, query]);

  const userCount = useMemo(() => templates.filter((t) => !t.isBuiltIn).length, [templates]);

  return (
    <div className="flex-1 overflow-y-auto bg-[#f5f7fa]">
      <div className="mx-auto max-w-[1200px] px-8 py-8">
        {/* Heading Row */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Библиотека со шаблони
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              <span className="tabular-nums">{templates.length}</span> вкупно шаблони
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span className="tabular-nums">{userCount}</span> зачувани од вас локално
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="flex items-center gap-1.5 rounded-lg border border-[#d6dce5] bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Upload className="h-3.5 w-3.5" />
              Увези JSON
            </button>
            <input
              ref={importRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onImportJson(file);
                  e.target.value = '';
                }
              }}
            />
            <button
              type="button"
              onClick={onExportJson}
              className="flex items-center gap-1.5 rounded-lg border border-[#d6dce5] bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Извези резерва
            </button>
            <button
              type="button"
              onClick={onCreateBlank}
              className="flex items-center gap-1.5 rounded-lg bg-[#0067C0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0055a0] whitespace-nowrap shrink-0"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              Празна етикета
            </button>
          </div>
        </div>

        {/* Search & Filter Row */}
        <div className="mt-6 flex flex-col gap-3 border-b border-[#dde2e9] pb-5 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCat(cat)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeCat === cat
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64 shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Пребарај шаблони..."
              className="w-full rounded-lg border border-[#d6dce5] bg-white py-1.5 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0067C0]"
            />
          </div>
        </div>

        {/* Templates Grid */}
        {filtered.length === 0 ? (
          <div className="mt-12 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <p className="text-sm font-semibold text-slate-800">
              {activeCat === 'Мои шаблони'
                ? 'Сè уште немате зачувано лични шаблони'
                : 'Нема пронајдени шаблони'}
            </p>
            <p className="mt-1.5 max-w-sm text-xs text-slate-500">
              Отворете етикета во уредувачот и кликнете „Зачувај шаблон“ за да ја имате секогаш при рака.
            </p>
            <button
              type="button"
              onClick={onCreateBlank}
              className="mt-5 rounded-lg bg-[#0067C0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0055a0]"
            >
              Креирај нова етикета
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {filtered.map((tpl) => (
              <div
                key={tpl.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-[#e2e6ed] bg-white transition-shadow hover:shadow-md"
              >
                <button
                  type="button"
                  onClick={() => onLoadTemplate(tpl)}
                  className="block w-full text-left focus:outline-none"
                >
                  <TemplateThumb tpl={tpl} />
                </button>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <h3 className="truncate text-sm font-semibold text-slate-900">
                      {tpl.name}
                    </h3>
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500">
                      <span>{tpl.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {tpl.widthMm} × {tpl.heightMm} mm
                      </span>
                      {!tpl.isBuiltIn && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#0067C0]">Мој</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 pt-3 border-t border-[#f1f4f8]">
                    <button
                      type="button"
                      onClick={() => onLoadTemplate(tpl)}
                      className="text-xs font-semibold text-[#0067C0] hover:underline"
                    >
                      Отвори во уредувач
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        title="Дуплирај како мој шаблон"
                        onClick={() => onDuplicateTemplate(tpl)}
                        className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-800"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      {!tpl.isBuiltIn && (
                        <button
                          type="button"
                          title="Избриши шаблон"
                          onClick={() => onDeleteTemplate(tpl.id)}
                          className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
