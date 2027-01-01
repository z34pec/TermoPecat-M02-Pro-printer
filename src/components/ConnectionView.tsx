import React from 'react';
import {
  Bluetooth,
  BluetoothConnected,
  Cable,
  Download,
  Printer,
  Unplug,
} from 'lucide-react';
import type {
  DitherMode,
  PrintHistoryEntry,
  PrinterConnectionState,
  PrinterModel,
  PrinterSettings,
} from '../types/label';
import {DITHER_OPTIONS, PRINTER_HERO_URL, PRINTER_PROFILES} from '../data/presets';
import {
  downloadWindowsHelperScript,
  getPrinterModelLabel,
  isWebBluetoothSupported,
  isWebSerialSupported,
} from '../lib/phomemoBluetooth';

interface ConnectionViewProps {
  connection: PrinterConnectionState;
  settings: PrinterSettings;
  history: PrintHistoryEntry[];
  onConnectBle: () => void;
  onConnectSerial: () => void;
  onDisconnect: () => void;
  onTestPrint: () => void;
  onUpdateSettings: (patch: Partial<PrinterSettings>) => void;
}

export const ConnectionView: React.FC<ConnectionViewProps> = ({
  connection,
  settings,
  history,
  onConnectBle,
  onConnectSerial,
  onDisconnect,
  onTestPrint,
  onUpdateSettings,
}) => {
  const bleOk = isWebBluetoothSupported();
  const serialOk = isWebSerialSupported();
  const isConnected = connection.status === 'connected';

  return (
    <div className="flex-1 overflow-y-auto bg-[#f5f7fa]">
      <div className="mx-auto max-w-[1160px] px-8 py-8 space-y-8">
        {/* Top Hero Split */}
        <div className="grid grid-cols-1 gap-6 overflow-hidden rounded-xl border border-[#dde2e9] bg-white lg:grid-cols-12 items-stretch">
          <div className="flex flex-col justify-between p-8 lg:col-span-7">
            <div>
              <p className="text-xs font-semibold text-[#0067C0]">
                Windows 11 · Bluetooth конекција
              </p>
              <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                Поврзување со Phomemo M02 PRO / M02L
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600">
                Поврзете го принтерот директно преку Web Bluetooth (BLE) или преку
                спарената Bluetooth COM порта (Web Serial) во Microsoft Edge или Google Chrome.
                Моделот M02L (203 DPI) и M02 PRO (300 DPI) се препознаваат автоматски.
              </p>

              {/* Live Connection Readout */}
              <div className="mt-6 rounded-lg border border-[#e3e7ee] bg-[#f8fafc] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-500">Статус на принтерот</div>
                    <div className="mt-0.5 text-sm font-bold text-slate-900">
                      {connection.status === 'connecting'
                        ? 'Се воспоставува врска...'
                        : connection.status === 'printing'
                          ? `Се печати... (${connection.progress}%)`
                          : isConnected
                            ? connection.deviceName || getPrinterModelLabel(settings.model)
                            : 'Не е поврзан'}
                    </div>
                    {isConnected && (
                      <div className="mt-0.5 text-xs text-emerald-700 font-medium">
                        Поврзан преку{' '}
                        {connection.mode === 'serial'
                          ? 'Bluetooth COM порта (Serial)'
                          : 'Bluetooth Low Energy (BLE)'}
                      </div>
                    )}
                    {connection.errorMessage && (
                      <div className="mt-1.5 text-xs text-red-600">
                        {connection.errorMessage}
                      </div>
                    )}
                  </div>

                  {isConnected && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={onTestPrint}
                        className="flex items-center gap-1.5 rounded-lg bg-[#0067C0] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0055a0]"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        Тест страница
                      </button>
                      <button
                        type="button"
                        onClick={onDisconnect}
                        className="flex items-center gap-1.5 rounded-lg border border-[#d6dce5] bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Unplug className="h-3.5 w-3.5" />
                        Исклучи
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onConnectBle}
                disabled={connection.status === 'connecting'}
                className="flex items-center gap-2 rounded-lg bg-[#0067C0] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0055a0] disabled:opacity-50"
              >
                {isConnected && connection.mode === 'ble' ? (
                  <BluetoothConnected className="h-4 w-4" />
                ) : (
                  <Bluetooth className="h-4 w-4" />
                )}
                Поврзи преку Bluetooth (BLE)
              </button>

              <button
                type="button"
                onClick={onConnectSerial}
                disabled={connection.status === 'connecting'}
                className="flex items-center gap-2 rounded-lg border border-[#d6dce5] bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50"
              >
                <Cable className="h-4 w-4 text-slate-600" />
                Поврзи преку COM порта
              </button>
            </div>

            {(!bleOk || !serialOk) && (
              <p className="mt-3 text-[11px] text-amber-700">
                Забелешка: Директно Bluetooth/COM печатење бара Microsoft Edge или Google Chrome на Windows 11. Во секој случај можете да извезете PNG или ESC/POS (.bin).
              </p>
            )}
          </div>

          <div className="relative bg-[#e8ecf1] lg:col-span-5 min-h-[240px]">
            <img
              src={PRINTER_HERO_URL}
              alt="Phomemo M02 PRO термички принтер на работна маса"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        {/* Settings + Pairing Guide 2-col */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Calibration & Print Quality */}
          <section className="rounded-xl border border-[#dde2e9] bg-white p-6 lg:col-span-6 space-y-5">
            <h2 className="text-base font-bold text-slate-900">
              Калибрација и квалитет на печат
            </h2>

            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-xs font-medium text-slate-600">
                  Модел на принтер
                </label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {PRINTER_PROFILES.map((profile) => {
                    const active = (settings.model || 'm02-pro') === profile.id;
                    return (
                      <button
                        key={profile.id}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            model: profile.id as PrinterModel,
                            dpi: profile.dpi,
                            printheadWidthMm: profile.printheadWidthMm,
                            chunkSizeBytes: profile.chunkSizeBytes,
                            chunkDelayMs: profile.chunkDelayMs,
                          })
                        }
                        className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${
                          active
                            ? 'border-[#0067C0] bg-[#f0f6fc] text-[#004584]'
                            : 'border-[#e3e7ee] bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className="text-xs font-bold">{profile.shortName}</div>
                        <div className="mt-0.5 font-mono text-[10px] text-slate-500 tabular-nums">
                          {profile.dpi} DPI · {profile.dotsPerLine} точки
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600">
                  Стандардно растерување
                </label>
                <select
                  value={settings.defaultDither}
                  onChange={(e) =>
                    onUpdateSettings({defaultDither: e.target.value as DitherMode})
                  }
                  className="w-full rounded-lg border border-[#d6dce5] bg-white px-3 py-2 text-xs text-slate-900"
                >
                  {DITHER_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-600">Густина на термички печат</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {settings.density} / 5
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                step={1}
                value={settings.density}
                onChange={(e) => onUpdateSettings({density: Number(e.target.value)})}
                className="w-full accent-[#0067C0]"
              />
              <div className="mt-1 flex justify-between text-[11px] text-slate-400">
                <span>Посветло</span>
                <span>Стандардно (3)</span>
                <span>Потемно</span>
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-600">
                  Празен од по печатење (до секач)
                </span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {settings.feedLines} линии
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={10}
                step={1}
                value={settings.feedLines}
                onChange={(e) => onUpdateSettings({feedLines: Number(e.target.value)})}
                className="w-full accent-[#0067C0]"
              />
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-[#eef1f5] pt-4">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-500">
                  Големина на BLE пакет (бајти)
                </label>
                <input
                  type="number"
                  min={20}
                  max={512}
                  value={settings.chunkSizeBytes}
                  onChange={(e) =>
                    onUpdateSettings({
                      chunkSizeBytes: Math.max(20, Math.min(512, Number(e.target.value) || 128)),
                    })
                  }
                  className="w-full rounded-lg border border-[#d6dce5] px-3 py-1.5 font-mono text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-500">
                  Пауза меѓу пакети (ms)
                </label>
                <input
                  type="number"
                  min={5}
                  max={100}
                  value={settings.chunkDelayMs}
                  onChange={(e) =>
                    onUpdateSettings({
                      chunkDelayMs: Math.max(5, Math.min(100, Number(e.target.value) || 18)),
                    })
                  }
                  className="w-full rounded-lg border border-[#d6dce5] px-3 py-1.5 font-mono text-xs tabular-nums"
                />
              </div>
            </div>
          </section>

          {/* Windows 11 Setup Guide */}
          <section className="rounded-xl border border-[#dde2e9] bg-white p-6 lg:col-span-6 flex flex-col justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Водич за Windows 11
              </h2>
              <ol className="mt-4 space-y-3 text-xs leading-relaxed text-slate-600">
                <li>
                  <span className="font-semibold text-slate-900">01. Вклучете го принтерот:</span>{' '}
                  Задржете го копчето на Phomemo M02 PRO или M02L додека свети зелената сијаличка.
                </li>
                <li>
                  <span className="font-semibold text-slate-900">02. Спарете во Windows 11:</span>{' '}
                  Отворете <span className="font-mono text-[11px]">Settings → Bluetooth &amp; devices → Add device</span> и изберете <span className="font-semibold">M02 PRO</span> или <span className="font-semibold">M02L</span>.
                </li>
                <li>
                  <span className="font-semibold text-slate-900">03. Поврзете овде:</span>{' '}
                  Кликнете <span className="font-semibold">Поврзи преку Bluetooth (BLE)</span> или доколку Windows креира виртуелна COM порта, изберете <span className="font-semibold">COM порта</span>.
                </li>
                <li>
                  <span className="font-semibold text-slate-900">04. Инсталирајте како десктоп апликација:</span>{' '}
                  Во Microsoft Edge / Chrome кликнете на иконата за инсталација во адресната лента за да добиете прозорец и икона на Windows 11 Start менито.
                </li>
              </ol>
            </div>

            <div className="mt-6 flex items-center justify-between gap-4 border-t border-[#eef1f5] pt-4">
              <div className="text-[11px] text-slate-500">
                Опционално: Python скрипта за директно печатење на <span className="font-mono">.bin</span> фајлови преку COM порта.
              </div>
              <button
                type="button"
                onClick={downloadWindowsHelperScript}
                className="flex items-center gap-1.5 rounded-lg border border-[#d6dce5] bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                Преземи .py
              </button>
            </div>
          </section>
        </div>

        {/* Print History Table */}
        <section className="rounded-xl border border-[#dde2e9] bg-white p-6">
          <h2 className="text-base font-bold text-slate-900">
            Историја на печатење
          </h2>
          {history.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">
              Овде ќе се прикажуваат вашите неодамна испечатени или извезени етикети.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#e5e9f0] text-[11px] font-semibold text-slate-500">
                    <th className="py-2 pr-4">Етикета</th>
                    <th className="py-2 pr-4">Димензија</th>
                    <th className="py-2 pr-4">Начин</th>
                    <th className="py-2 pr-4 text-right">Копии</th>
                    <th className="py-2 text-right">Време</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f1f4f8]">
                  {history.slice(0, 10).map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-4 font-medium text-slate-900">
                        {entry.labelName}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-slate-600 tabular-nums">
                        {entry.widthMm} × {entry.heightMm} mm
                      </td>
                      <td className="py-2.5 pr-4 text-slate-600">
                        {entry.method === 'ble'
                          ? 'Bluetooth (BLE)'
                          : entry.method === 'serial'
                            ? 'COM порта'
                            : entry.method === 'system'
                              ? 'Windows печат'
                              : entry.method === 'png'
                                ? 'PNG (300 DPI)'
                                : 'ESC/POS .bin'}
                      </td>
                      <td className="py-2.5 pr-4 text-right font-mono text-slate-700 tabular-nums">
                        {entry.copies}
                      </td>
                      <td className="py-2.5 text-right font-mono text-slate-500 tabular-nums">
                        {new Date(entry.timestamp).toLocaleString('mk-MK', {
                          day: '2-digit',
                          month: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
