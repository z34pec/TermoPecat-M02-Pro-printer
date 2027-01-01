import {useCallback, useEffect, useRef, useState} from 'react';
import {
  BookmarkPlus,
  Download,
  Eye,
  FilePlus2,
  Printer,
  Redo2,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  LabelDocument,
  LabelElement,
  PrintHistoryEntry,
  PrinterConnectionState,
  PrinterSettings,
  SavedTemplate,
  ShapeKind,
  TemplateCategory,
} from './types/label';
import {
  BUILT_IN_TEMPLATES,
  PRINTER_PROFILES,
  createBlankDocument,
  createDefaultBarcode,
  createDefaultImage,
  createDefaultQr,
  createDefaultShape,
  createDefaultSticker,
  createDefaultText,
} from './data/presets';
import {
  appendPrintHistory,
  exportTemplatesJson,
  importTemplatesJson,
  loadPrintHistory,
  loadPrinterSettings,
  loadUserTemplates,
  savePrinterSettings,
  saveUserTemplates,
} from './lib/storage';
import {
  generateThumbnailDataUrl,
  renderDocumentToCanvas,
} from './lib/thermalEngine';
import {
  connectPhomemoBle,
  connectPhomemoSerial,
  disconnectPrinter,
  downloadDataUrl,
  encodeCanvasToPhomemoEscPos,
  getPrinterModelLabel,
  sendBytesToPrinter,
} from './lib/phomemoBluetooth';
import {usePWAInstall} from './hooks/usePWAInstall';
import {LeftToolRail} from './components/LeftToolRail';
import {CanvasEditor} from './components/CanvasEditor';
import {RightInspector} from './components/RightInspector';
import {TemplatesView} from './components/TemplatesView';
import {ConnectionView} from './components/ConnectionView';
import {InstallGuideView} from './components/InstallGuideView';
import {PrintModal} from './components/PrintModal';
import {SaveTemplateModal} from './components/SaveTemplateModal';

type AppView = 'editor' | 'templates' | 'connection' | 'install';

interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'error';
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function cloneDoc(doc: LabelDocument): LabelDocument {
  return JSON.parse(JSON.stringify(doc));
}

export default function App() {
  const [view, setView] = useState<AppView>('editor');

  // Start with the gorgeous coffee botanical note template so the canvas immediately shines
  const [doc, setDoc] = useState<LabelDocument>(() => cloneDoc(BUILT_IN_TEMPLATES[0]));
  const [past, setPast] = useState<LabelDocument[]>([]);
  const [future, setFuture] = useState<LabelDocument[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1.0);
  const [thermalPreview, setThermalPreview] = useState(false);

  const [userTemplates, setUserTemplates] = useState<SavedTemplate[]>(() =>
    loadUserTemplates()
  );
  const [printerSettings, setPrinterSettings] = useState<PrinterSettings>(() =>
    loadPrinterSettings()
  );
  const [history, setHistory] = useState<PrintHistoryEntry[]>(() =>
    loadPrintHistory()
  );

  const [connection, setConnection] = useState<PrinterConnectionState>({
    status: 'disconnected',
    mode: null,
    deviceName: null,
    errorMessage: null,
    progress: 0,
  });

  const [printOpen, setPrintOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const pwa = usePWAInstall();

  const notify = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'info') => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      setToast({id: Date.now(), text, tone});
      toastTimerRef.current = window.setTimeout(() => setToast(null), 3400);
    },
    []
  );

  const commitDoc = useCallback((next: LabelDocument, recordHistory = true) => {
    setDoc((prev) => {
      if (recordHistory) {
        setPast((p) => [...p.slice(-29), prev]);
        setFuture([]);
      }
      return {...next, updatedAt: new Date().toISOString()};
    });
  }, []);

  const handleUpdateDoc = useCallback(
    (patch: Partial<LabelDocument>) => {
      commitDoc({...doc, ...patch}, true);
    },
    [commitDoc, doc]
  );

  const handleUpdateElement = useCallback(
    (id: string, patch: Partial<LabelElement>, recordHistory = false) => {
      setDoc((prev) => {
        if (recordHistory) {
          setPast((p) => [...p.slice(-29), prev]);
          setFuture([]);
        }
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          elements: prev.elements.map((el) =>
            el.id === id ? ({...el, ...patch} as LabelElement) : el
          ),
        };
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [doc, ...f.slice(0, 29)]);
    setDoc(previous);
  }, [past, doc]);

  const handleRedo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setPast((p) => [...p.slice(-29), doc]);
    setDoc(next);
  }, [future, doc]);

  // Add element helpers
  const addElement = useCallback(
    (el: LabelElement) => {
      commitDoc({...doc, elements: [...doc.elements, el]}, true);
      setSelectedId(el.id);
    },
    [commitDoc, doc]
  );

  const handleAddImageFile = useCallback(
    async (file: File) => {
      try {
        const dataUrl = await readFileAsDataUrl(file);
        const w = Math.min(36, doc.widthMm - 8);
        const el = createDefaultImage(
          dataUrl,
          file.name.replace(/\.[^.]+$/, '') || 'Слика',
          (doc.widthMm - w) / 2,
          Math.max(4, (doc.heightMm - w) / 2),
          w,
          w,
          printerSettings.defaultDither
        );
        addElement(el);
        notify('Сликата е додадена на етикетата.', 'success');
      } catch {
        notify('Не може да се вчита сликата.', 'error');
      }
    },
    [addElement, doc.widthMm, doc.heightMm, printerSettings.defaultDither, notify]
  );

  const handleReplaceImage = useCallback(
    async (id: string, file: File) => {
      try {
        const dataUrl = await readFileAsDataUrl(file);
        handleUpdateElement(id, {src: dataUrl}, true);
        notify('Сликата е заменета.', 'success');
      } catch {
        notify('Не може да се замени сликата.', 'error');
      }
    },
    [handleUpdateElement, notify]
  );

  const handleDelete = useCallback(
    (id: string) => {
      commitDoc(
        {...doc, elements: doc.elements.filter((e) => e.id !== id)},
        true
      );
      if (selectedId === id) setSelectedId(null);
    },
    [commitDoc, doc, selectedId]
  );

  const handleDuplicate = useCallback(
    (id: string) => {
      const target = doc.elements.find((e) => e.id === id);
      if (!target) return;
      const copy: LabelElement = {
        ...JSON.parse(JSON.stringify(target)),
        id: `${target.type}-${Date.now()}`,
        x: Math.min(doc.widthMm - target.w, Number((target.x + 2.5).toFixed(1))),
        y: Math.min(doc.heightMm - target.h, Number((target.y + 2.5).toFixed(1))),
      };
      addElement(copy);
    },
    [addElement, doc]
  );

  const handleMoveLayer = useCallback(
    (id: string, dir: 'up' | 'down') => {
      const idx = doc.elements.findIndex((e) => e.id === id);
      if (idx === -1) return;
      const next = [...doc.elements];
      const targetIdx = dir === 'up' ? idx + 1 : idx - 1;
      if (targetIdx < 0 || targetIdx >= next.length) return;
      [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
      commitDoc({...doc, elements: next}, true);
    },
    [commitDoc, doc]
  );

  // Global keyboard shortcuts & Ctrl+V image paste on Windows 11
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const isInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setPrintOpen(true);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        setSaveOpen(true);
        return;
      }
      if (isInput || view !== 'editor') return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && selectedId) {
        e.preventDefault();
        handleDuplicate(selectedId);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault();
        handleDelete(selectedId);
      } else if (
        selectedId &&
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)
      ) {
        const el = doc.elements.find((x) => x.id === selectedId);
        if (!el || el.locked) return;
        e.preventDefault();
        const step = e.shiftKey ? 2 : 0.5;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        handleUpdateElement(
          selectedId,
          {
            x: Number((el.x + dx).toFixed(1)),
            y: Number((el.y + dy).toFixed(1)),
          },
          false
        );
      }
    };

    const onPaste = (e: ClipboardEvent) => {
      if (view !== 'editor') return;
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            handleAddImageFile(file);
            break;
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('paste', onPaste);
    };
  }, [
    view,
    selectedId,
    doc.elements,
    handleUndo,
    handleRedo,
    handleDuplicate,
    handleDelete,
    handleUpdateElement,
    handleAddImageFile,
  ]);

  // Templates actions
  const handleSaveTemplate = async (name: string, category: TemplateCategory) => {
    const thumb = await generateThumbnailDataUrl({...doc, name, category}).catch(
      () => undefined
    );
    const tpl: SavedTemplate = {
      ...cloneDoc(doc),
      id: `user-${Date.now()}`,
      name,
      category,
      isBuiltIn: false,
      thumbnail: thumb,
      updatedAt: new Date().toISOString(),
    };
    const next = [tpl, ...userTemplates];
    setUserTemplates(next);
    saveUserTemplates(next);
    setDoc((d) => ({...d, name, category}));
    notify(`Шаблонот „${name}“ е зачуван.`, 'success');
  };

  const handleDeleteTemplate = (id: string) => {
    const next = userTemplates.filter((t) => t.id !== id);
    setUserTemplates(next);
    saveUserTemplates(next);
    notify('Шаблонот е избришан.', 'info');
  };

  const handleDuplicateTemplate = async (tpl: SavedTemplate) => {
    const copy: SavedTemplate = {
      ...cloneDoc(tpl),
      id: `user-${Date.now()}`,
      name: `${tpl.name} (копија)`,
      isBuiltIn: false,
      thumbnail: tpl.thumbnail,
      updatedAt: new Date().toISOString(),
    };
    const next = [copy, ...userTemplates];
    setUserTemplates(next);
    saveUserTemplates(next);
    notify('Креирана е копија во „Мои шаблони“.', 'success');
  };

  const handleImportJson = async (file: File) => {
    try {
      const imported = await importTemplatesJson(file);
      const next = [...imported, ...userTemplates];
      setUserTemplates(next);
      saveUserTemplates(next);
      notify(`Увезени се ${imported.length} шаблони.`, 'success');
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'Грешка при увоз на шаблони.',
        'error'
      );
    }
  };

  // Bluetooth / Serial printer actions
  const handleConnectBle = async () => {
    setConnection((c) => ({...c, status: 'connecting', errorMessage: null}));
    try {
      const {deviceName, detectedModel} = await connectPhomemoBle(() => {
        setConnection({
          status: 'disconnected',
          mode: null,
          deviceName: null,
          errorMessage: 'Врската со принтерот е прекината.',
          progress: 0,
        });
      });
      if (detectedModel) {
        const profile = PRINTER_PROFILES.find((p) => p.id === detectedModel);
        if (profile) {
          const updated: PrinterSettings = {
            ...printerSettings,
            model: profile.id,
            dpi: profile.dpi,
            printheadWidthMm: profile.printheadWidthMm,
            chunkSizeBytes: profile.chunkSizeBytes,
            chunkDelayMs: profile.chunkDelayMs,
          };
          setPrinterSettings(updated);
          savePrinterSettings(updated);
        }
      }
      setConnection({
        status: 'connected',
        mode: 'ble',
        deviceName,
        errorMessage: null,
        progress: 0,
      });
      notify(
        detectedModel
          ? `Поврзано со ${deviceName} (автоматски поставен профил: ${getPrinterModelLabel(detectedModel)}).`
          : `Поврзано со ${deviceName}.`,
        'success'
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Неуспешно Bluetooth поврзување.';
      setConnection({
        status: 'error',
        mode: null,
        deviceName: null,
        errorMessage: msg.includes('cancelled') ? 'Поврзувањето е откажано.' : msg,
        progress: 0,
      });
    }
  };

  const handleConnectSerial = async () => {
    setConnection((c) => ({...c, status: 'connecting', errorMessage: null}));
    try {
      const {deviceName} = await connectPhomemoSerial();
      setConnection({
        status: 'connected',
        mode: 'serial',
        deviceName,
        errorMessage: null,
        progress: 0,
      });
      notify(`Поврзано со ${deviceName}.`, 'success');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Неуспешно поврзување со COM порта.';
      setConnection({
        status: 'error',
        mode: null,
        deviceName: null,
        errorMessage: msg.includes('No port selected')
          ? 'Не е избрана COM порта.'
          : msg,
        progress: 0,
      });
    }
  };

  const handleDisconnect = async () => {
    await disconnectPrinter();
    setConnection({
      status: 'disconnected',
      mode: null,
      deviceName: null,
      errorMessage: null,
      progress: 0,
    });
    notify('Принтерот е исклучен.', 'info');
  };

  const handleUpdateSettings = (patch: Partial<PrinterSettings>) => {
    const next = {...printerSettings, ...patch};
    setPrinterSettings(next);
    savePrinterSettings(next);
  };

  const handlePrintDirect = async (
    canvas: HTMLCanvasElement,
    copies: number,
    effectiveSettings: PrinterSettings
  ) => {
    if (connection.status !== 'connected' || !connection.mode) {
      notify(`Прво поврзете го принтерот ${getPrinterModelLabel(effectiveSettings.model)}.`, 'error');
      return;
    }
    const mode = connection.mode;
    setConnection((c) => ({...c, status: 'printing', progress: 0}));
    try {
      const bytes = encodeCanvasToPhomemoEscPos(canvas, effectiveSettings);
      await sendBytesToPrinter(bytes, effectiveSettings, mode, copies, (p) => {
        setConnection((c) => ({...c, progress: p}));
      });
      setConnection((c) => ({...c, status: 'connected', progress: 100}));
      setHistory(
        appendPrintHistory({
          id: `h-${Date.now()}`,
          labelName: doc.name,
          widthMm: doc.widthMm,
          heightMm: doc.heightMm,
          copies,
          method: mode,
          timestamp: new Date().toISOString(),
        })
      );
      notify(`Успешно испратено за печатење (${copies} копии).`, 'success');
      setPrintOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Грешка при печатење.';
      setConnection((c) => ({
        ...c,
        status: 'connected',
        errorMessage: msg,
        progress: 0,
      }));
      notify(msg, 'error');
    }
  };

  const handleTestPrint = async () => {
    const testDoc: LabelDocument = {
      id: 'test',
      name: 'Тест страница',
      category: 'Лични',
      widthMm: 53,
      heightMm: 28,
      marginMm: 2,
      borderStyle: 'solid',
      updatedAt: new Date().toISOString(),
      elements: [
        {
          id: 't-head',
          type: 'text',
          name: 'Наслов',
          x: 4,
          y: 5,
          w: 45,
          h: 9,
          rotation: 0,
          text: 'ТермоПечат · OK',
          fontFamily: 'Manrope',
          fontSizePt: 11,
          fontWeight: 700,
          italic: false,
          underline: false,
          align: 'center',
          lineHeight: 1.2,
          letterSpacing: 0,
          inverted: false,
          paddingMm: 0,
        },
        {
          id: 't-sub',
          type: 'text',
          name: 'Податоци',
          x: 4,
          y: 15,
          w: 45,
          h: 8,
          rotation: 0,
          text: `${getPrinterModelLabel(printerSettings.model)} · ${printerSettings.dpi} DPI`,
          fontFamily: 'IBM Plex Mono',
          fontSizePt: 7.5,
          fontWeight: 500,
          italic: false,
          underline: false,
          align: 'center',
          lineHeight: 1.2,
          letterSpacing: 0,
          inverted: false,
          paddingMm: 0,
        },
      ],
    };
    const canvas = await renderDocumentToCanvas(testDoc, {
      dpi: printerSettings.dpi,
      thermalBinary: true,
    });
    await handlePrintDirect(canvas, 1, printerSettings);
  };

  const handleQuickExportPng = async () => {
    const canvas = await renderDocumentToCanvas(doc, {
      dpi: printerSettings.dpi,
      thermalBinary: true,
    });
    const safeName = doc.name.replace(/[^\p{L}\p{N}_-]+/gu, '_') || 'etiketa';
    downloadDataUrl(
      canvas.toDataURL('image/png'),
      `${safeName}_${doc.widthMm}x${doc.heightMm}mm.png`
    );
    setHistory(
      appendPrintHistory({
        id: `h-${Date.now()}`,
        labelName: doc.name,
        widthMm: doc.widthMm,
        heightMm: doc.heightMm,
        copies: 1,
        method: 'png',
        timestamp: new Date().toISOString(),
      })
    );
    notify(`Сликата (${printerSettings.dpi} DPI PNG) е преземена.`, 'success');
  };

  const selectedElement = doc.elements.find((e) => e.id === selectedId) || null;
  const allTemplates = [...userTemplates, ...BUILT_IN_TEMPLATES];

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#eef1f5]">
      {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-8 border-b border-[#dde2e9] bg-white px-6">
        {/* Zone 1: Single wordmark */}
        <button
          type="button"
          onClick={() => setView('editor')}
          className="text-base font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          ТермоПечат
        </button>

        {/* Zone 2: Clean single-line text navigation */}
        <nav className="flex items-center gap-6 text-sm font-medium text-slate-600">
          {(
            [
              {id: 'editor', label: 'Уредувач'},
              {id: 'templates', label: 'Шаблони'},
              {id: 'connection', label: 'Поврзување'},
              {id: 'install', label: 'Инсталација'},
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`relative py-4 text-sm transition-colors whitespace-nowrap shrink-0 ${
                view === item.id
                  ? 'font-semibold text-slate-900'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {item.label}
              {view === item.id && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#0067C0]" />
              )}
            </button>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <button
          type="button"
          onClick={() => setPrintOpen(true)}
          className="flex items-center gap-2 rounded-lg bg-[#0067C0] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0055a0] whitespace-nowrap shrink-0"
        >
          <Printer className="h-3.5 w-3.5" />
          Печати
        </button>
      </header>

      {/* Main View Content */}
      {view === 'editor' && (
        <>
          {/* Contextual Editor Toolbar */}
          <div className="flex h-11 shrink-0 items-center justify-between gap-4 border-b border-[#dde2e9] bg-[#f8fafc] px-4 overflow-x-auto">
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  commitDoc(createBlankDocument(53, 53, 'Нова етикета'), true);
                  setSelectedId(null);
                }}
                title="Нова празна етикета"
                className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200/70 whitespace-nowrap shrink-0"
              >
                <FilePlus2 className="h-3.5 w-3.5" />
                Нова
              </button>

              <button
                type="button"
                onClick={() => setSaveOpen(true)}
                className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200/70 whitespace-nowrap shrink-0"
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
                Зачувај шаблон
              </button>

              <div className="mx-1 h-4 w-px bg-[#d6dce5]" />

              <button
                type="button"
                onClick={handleUndo}
                disabled={past.length === 0}
                title="Назад (Ctrl+Z)"
                className="rounded-md p-1.5 text-slate-600 hover:bg-slate-200/70 disabled:opacity-30"
              >
                <Undo2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={future.length === 0}
                title="Напред (Ctrl+Y)"
                className="rounded-md p-1.5 text-slate-600 hover:bg-slate-200/70 disabled:opacity-30"
              >
                <Redo2 className="h-3.5 w-3.5" />
              </button>

              <div className="mx-1 h-4 w-px bg-[#d6dce5]" />

              <span className="max-w-[200px] truncate px-1 text-xs font-semibold text-slate-700">
                {doc.name}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setThermalPreview((v) => !v)}
                className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  thermalPreview
                    ? 'border-[#0067C0] bg-[#e9f2fc] text-[#004584]'
                    : 'border-[#d6dce5] bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                Термички преглед
              </button>

              <div className="flex items-center gap-0.5 rounded-md border border-[#d6dce5] bg-white px-1 py-0.5">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
                  className="rounded p-1 text-slate-600 hover:bg-slate-100"
                  title="Оддалечи"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom(1.0)}
                  className="px-1.5 font-mono text-[11px] font-medium text-slate-700 tabular-nums"
                  title="100%"
                >
                  {Math.round(zoom * 100)}%
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
                  className="rounded p-1 text-slate-600 hover:bg-slate-100"
                  title="Приближи"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleQuickExportPng}
                title="Преземи PNG (300 DPI)"
                className="flex items-center gap-1 rounded-md border border-[#d6dce5] bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                PNG
              </button>

              {pwa.isInstallable && !pwa.isInstalled && (
                <button
                  type="button"
                  onClick={() => pwa.install()}
                  className="rounded-md border border-[#0067C0] bg-white px-2.5 py-1 text-xs font-semibold text-[#0067C0] hover:bg-[#f0f6fc] whitespace-nowrap shrink-0"
                >
                  Инсталирај на Windows
                </button>
              )}
            </div>
          </div>

          {/* 3-Pane Desktop Studio */}
          <div className="flex flex-1 min-h-0 overflow-hidden">
            <LeftToolRail
              elements={doc.elements}
              selectedId={selectedId}
              onSelect={setSelectedId}
              onAddText={() =>
                addElement(createDefaultText(5, 6, Math.max(12, doc.widthMm - 10)))
              }
              onAddImageFile={handleAddImageFile}
              onAddQr={() =>
                addElement(
                  createDefaultQr(
                    'https://phomemo.com',
                    Math.max(2, (doc.widthMm - 24) / 2),
                    Math.max(2, (doc.heightMm - 24) / 2)
                  )
                )
              }
              onAddBarcode={() =>
                addElement(
                  createDefaultBarcode(
                    '531000123456',
                    5,
                    Math.max(2, (doc.heightMm - 16) / 2),
                    Math.max(15, doc.widthMm - 10)
                  )
                )
              }
              onAddShape={(shape: ShapeKind) =>
                addElement(
                  createDefaultShape(
                    shape,
                    5,
                    Math.max(4, doc.heightMm / 2 - 6),
                    Math.max(12, doc.widthMm - 10)
                  )
                )
              }
              onAddSticker={(stickerId, label) =>
                addElement(
                  createDefaultSticker(
                    stickerId,
                    label,
                    Math.max(2, (doc.widthMm - 16) / 2),
                    Math.max(2, (doc.heightMm - 16) / 2)
                  )
                )
              }
              onMoveLayer={handleMoveLayer}
              onToggleLock={(id) => {
                const el = doc.elements.find((e) => e.id === id);
                if (el) handleUpdateElement(id, {locked: !el.locked}, false);
              }}
              onToggleHidden={(id) => {
                const el = doc.elements.find((e) => e.id === id);
                if (el) handleUpdateElement(id, {hidden: !el.hidden}, false);
              }}
              onDuplicate={handleDuplicate}
              onDelete={handleDelete}
            />

            <CanvasEditor
              doc={doc}
              selectedId={selectedId}
              zoom={zoom}
              thermalPreview={thermalPreview}
              dpi={printerSettings.dpi}
              onSelect={setSelectedId}
              onUpdateElement={handleUpdateElement}
              onDropImageFile={handleAddImageFile}
            />

            <RightInspector
              doc={doc}
              selected={selectedElement}
              printerSettings={printerSettings}
              connection={connection}
              onUpdateDoc={handleUpdateDoc}
              onUpdateElement={(id, patch) => handleUpdateElement(id, patch, true)}
              onReplaceImage={handleReplaceImage}
              onDuplicate={handleDuplicate}
              onDelete={handleDelete}
              onOpenConnection={() => setView('connection')}
            />
          </div>
        </>
      )}

      {view === 'templates' && (
        <TemplatesView
          templates={allTemplates}
          onLoadTemplate={(tpl) => {
            commitDoc(cloneDoc(tpl), true);
            setSelectedId(null);
            setView('editor');
            notify(`Вчитан е шаблонот „${tpl.name}“.`, 'info');
          }}
          onCreateBlank={() => {
            commitDoc(createBlankDocument(53, 53, 'Нова етикета'), true);
            setSelectedId(null);
            setView('editor');
          }}
          onDuplicateTemplate={handleDuplicateTemplate}
          onDeleteTemplate={handleDeleteTemplate}
          onExportJson={() => {
            exportTemplatesJson(userTemplates);
            notify('Резервната копија е преземена.', 'success');
          }}
          onImportJson={handleImportJson}
        />
      )}

      {view === 'connection' && (
        <ConnectionView
          connection={connection}
          settings={printerSettings}
          history={history}
          onConnectBle={handleConnectBle}
          onConnectSerial={handleConnectSerial}
          onDisconnect={handleDisconnect}
          onTestPrint={handleTestPrint}
          onUpdateSettings={handleUpdateSettings}
        />
      )}

      {view === 'install' && <InstallGuideView />}

      {/* Modals */}
      <PrintModal
        open={printOpen}
        doc={doc}
        settings={printerSettings}
        connection={connection}
        onClose={() => setPrintOpen(false)}
        onOpenConnection={() => setView('connection')}
        onPrintDirect={handlePrintDirect}
        onRecordExport={(method, copies) => {
          setHistory(
            appendPrintHistory({
              id: `h-${Date.now()}`,
              labelName: doc.name,
              widthMm: doc.widthMm,
              heightMm: doc.heightMm,
              copies,
              method,
              timestamp: new Date().toISOString(),
            })
          );
          if (method === 'png') notify('PNG сликата е преземена.', 'success');
          if (method === 'bin') notify('ESC/POS (.bin) датотеката е преземена.', 'success');
        }}
      />

      <SaveTemplateModal
        open={saveOpen}
        initialName={doc.name}
        initialCategory={doc.category}
        onClose={() => setSaveOpen(false)}
        onSave={handleSaveTemplate}
      />

      {/* Non-intrusive Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 rounded-lg border px-4 py-2.5 text-xs font-medium shadow-lg ${
            toast.tone === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : toast.tone === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-[#d6dce5] bg-white text-slate-900'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
