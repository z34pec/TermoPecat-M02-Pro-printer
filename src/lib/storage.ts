import type {PrintHistoryEntry, PrinterSettings, SavedTemplate} from '../types/label';
import {BUILT_IN_TEMPLATES, DEFAULT_PRINTER_SETTINGS} from '../data/presets';

const TEMPLATES_KEY = 'termopecat_user_templates_v1';
const SETTINGS_KEY = 'termopecat_printer_settings_v1';
const HISTORY_KEY = 'termopecat_print_history_v1';

export function loadUserTemplates(): SavedTemplate[] {
  try {
    const raw = localStorage.getItem(TEMPLATES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveUserTemplates(templates: SavedTemplate[]): void {
  try {
    localStorage.setItem(TEMPLATES_KEY, JSON.stringify(templates));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function getAllTemplates(): SavedTemplate[] {
  return [...loadUserTemplates(), ...BUILT_IN_TEMPLATES];
}

export function loadPrinterSettings(): PrinterSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_PRINTER_SETTINGS;
    return {...DEFAULT_PRINTER_SETTINGS, ...JSON.parse(raw)};
  } catch {
    return DEFAULT_PRINTER_SETTINGS;
  }
}

export function savePrinterSettings(settings: PrinterSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function loadPrintHistory(): PrintHistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendPrintHistory(entry: PrintHistoryEntry): PrintHistoryEntry[] {
  const next = [entry, ...loadPrintHistory()].slice(0, 30);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function exportTemplatesJson(templates: SavedTemplate[]) {
  const payload = JSON.stringify(
    {
      app: 'ТермоПечат',
      version: 1,
      exportedAt: new Date().toISOString(),
      templates,
    },
    null,
    2
  );
  const blob = new Blob([payload], {type: 'application/json;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `termopecat-sabloni-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function importTemplatesJson(file: File): Promise<SavedTemplate[]> {
  const text = await file.text();
  const parsed = JSON.parse(text);
  const list = Array.isArray(parsed) ? parsed : parsed?.templates;
  if (!Array.isArray(list)) {
    throw new Error('Невалиден формат на датотеката со шаблони.');
  }
  return list
    .filter((t) => t && typeof t.name === 'string' && Array.isArray(t.elements))
    .map((t) => ({
      ...t,
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      isBuiltIn: false,
      updatedAt: new Date().toISOString(),
    }));
}
