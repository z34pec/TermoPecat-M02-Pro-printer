import React, {useState} from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  Globe,
  HardDriveDownload,
  MonitorDown,
  Terminal,
} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';

type GuideTab = 'edge' | 'chrome' | 'exe';

function downloadTextFile(content: string, filename: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], {type: mime});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const ELECTRON_MAIN_CODE = `const {app, BrowserWindow, session} = require('electron');
const path = require('path');

let mainWindow = null;

app.commandLine.appendSwitch('enable-experimental-web-platform-features');
app.commandLine.appendSwitch('enable-web-bluetooth');

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1024,
    minHeight: 680,
    title: 'ТермоПечат — Phomemo M02 PRO / M02L',
    backgroundColor: '#eef1f5',
    autoHideMenuBar: true,
    icon: path.join(__dirname, '..', 'public', 'pwa-512x512.png'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  session.defaultSession.setPermissionCheckHandler(() => true);
  session.defaultSession.setDevicePermissionHandler((d) =>
    ['bluetooth', 'serial', 'usb'].includes(d.deviceType)
  );

  mainWindow.webContents.on('select-bluetooth-device', (event, list, cb) => {
    event.preventDefault();
    const match = list.find((d) => /phomemo|m02l|m02|m03|m110|t02|mr\\.?in/i.test(d.deviceName || ''));
    if (match) cb(match.deviceId);
  });

  mainWindow.webContents.session.on('select-serial-port', (event, ports, _wc, cb) => {
    event.preventDefault();
    const preferred =
      ports.find((p) => /bluetooth|phomemo|m02l|m02/i.test(p.displayName || '')) || ports[0];
    cb(preferred ? preferred.portId : '');
  });

  mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
}

app.whenReady().then(createMainWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
`;

const BUILD_BAT_CODE = [
  '@echo off',
  'setlocal',
  'echo TermoPecat - Windows 11 EXE Build Script',
  'echo.',
  'where node >nul 2>nul',
  'if errorlevel 1 (',
  '  echo [ERROR] Node.js is not installed. Download LTS from https://nodejs.org/',
  '  pause',
  '  exit /b 1',
  ')',
  'call npm install --legacy-peer-deps || (pause & exit /b 1)',
  'call npm install --save-dev electron electron-builder --legacy-peer-deps || (pause & exit /b 1)',
  'set "ELECTRON_BUILD=true"',
  'call npm run build || (pause & exit /b 1)',
  'call npx electron-builder --win --config electron-builder.json || (pause & exit /b 1)',
  'echo DONE! Files are in the release folder.',
  'if exist release explorer release',
  'pause',
  '',
].join('\r\n');

const BUILDER_JSON_CODE = `{
  "appId": "mk.termopecat.phomemo",
  "productName": "ТермоПечат",
  "extraMetadata": { "main": "electron/main.cjs" },
  "directories": { "output": "release" },
  "files": ["dist/**/*", "electron/**/*", "public/pwa-512x512.png", "package.json"],
  "win": {
    "target": [
      { "target": "nsis", "arch": ["x64"] },
      { "target": "portable", "arch": ["x64"] }
    ],
    "icon": "public/pwa-512x512.png"
  },
  "nsis": {
    "oneClick": false,
    "allowToChangeInstallationDirectory": true,
    "createDesktopShortcut": true,
    "createStartMenuShortcut": true,
    "shortcutName": "ТермоПечат",
    "artifactName": "TermoPecat-\${version}-Setup-win11.\${ext}"
  },
  "portable": {
    "artifactName": "TermoPecat-\${version}-Portable-win11.\${ext}"
  }
}
`;

const POWERSHELL_COMMANDS = `npm install --legacy-peer-deps
npm install --save-dev electron electron-builder --legacy-peer-deps
$env:ELECTRON_BUILD="true"
npm run build
npx electron-builder --win --config electron-builder.json`;

export const InstallGuideView: React.FC = () => {
  const [tab, setTab] = useState<GuideTab>('edge');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const pwa = usePWAInstall();

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // clipboard blocked in some embedded contexts
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#f5f7fa]">
      <div className="mx-auto max-w-[1100px] px-8 py-8 space-y-6">
        {/* Heading */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#0067C0]">
              Windows 11 · Водич за инсталација
            </p>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
              Инсталирање и конверзија во EXE
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Инсталирајте ја ТермоПечат преку Edge или Chrome за 15 секунди, или изградете самостојна <span className="font-mono text-xs">.exe</span> датотека за Windows 11.
            </p>
          </div>

          {pwa.isInstallable && !pwa.isInstalled && (
            <button
              type="button"
              onClick={() => pwa.install()}
              className="flex items-center gap-2 rounded-lg bg-[#0067C0] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0055a0] whitespace-nowrap shrink-0"
            >
              <MonitorDown className="h-4 w-4" />
              Инсталирај сега на Windows 11
            </button>
          )}
          {pwa.isInstalled && (
            <span className="text-xs font-semibold text-emerald-700">
              Веќе е инсталирана како десктоп апликација
            </span>
          )}
        </div>

        {/* Segmented Guide Switch */}
        <div className="flex items-center gap-1 rounded-lg border border-[#dde2e9] bg-white p-1 w-fit">
          {(
            [
              {id: 'edge', label: 'Microsoft Edge', icon: Globe},
              {id: 'chrome', label: 'Google Chrome', icon: MonitorDown},
              {id: 'exe', label: 'Конверзија во .EXE', icon: HardDriveDownload},
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#0067C0] text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* EDGE GUIDE */}
        {tab === 'edge' && (
          <section className="rounded-xl border border-[#dde2e9] bg-white p-7 space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Инсталирање преку Microsoft Edge (препорачано за Windows 11)
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Microsoft Edge е вграден во Windows 11 и поддржува директно Bluetooth (BLE) и COM (Web Serial) печатење без дополнителни драјвери.
              </p>
            </div>

            <ol className="space-y-4 text-sm text-slate-700">
              <li className="border-b border-[#f0f3f7] pb-4">
                <div className="font-semibold text-slate-900">
                  01. Отворете ја апликацијата во Microsoft Edge
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Копирајте ја адресата на ТермоПечат и отворете ја во нов таб во Microsoft Edge.
                </p>
              </li>
              <li className="border-b border-[#f0f3f7] pb-4">
                <div className="font-semibold text-slate-900">
                  02. Кликнете на иконата за инсталација во адресната лента
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  На десната страна на адресната лента ќе видите мала икона <span className="font-semibold">App available</span> (квадрат со <span className="font-mono">+</span>). Ако не се гледа, отворете го менито <span className="font-mono">...</span> (горе десно) → <span className="font-semibold">Apps</span> → <span className="font-semibold">Install this site as an app</span>.
                </p>
              </li>
              <li className="border-b border-[#f0f3f7] pb-4">
                <div className="font-semibold text-slate-900">
                  03. Потврдете и додадете кратенки
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Кликнете <span className="font-semibold">Install</span>, а потоа изберете <span className="font-semibold">Pin to taskbar</span>, <span className="font-semibold">Pin to Start</span> и <span className="font-semibold">Create Desktop shortcut</span>.
                </p>
              </li>
              <li>
                <div className="font-semibold text-slate-900">
                  04. Поврзете го Phomemo M02 PRO / M02L
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Прво спарете го принтерот во <span className="font-mono">Windows Settings → Bluetooth &amp; devices</span>, потоа во ТермоПечат отворете го табот <span className="font-semibold">Поврзување</span> и кликнете <span className="font-semibold">Поврзи преку Bluetooth (BLE)</span>.
                </p>
              </li>
            </ol>
          </section>
        )}

        {/* CHROME GUIDE */}
        {tab === 'chrome' && (
          <section className="rounded-xl border border-[#dde2e9] bg-white p-7 space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Инсталирање преку Google Chrome
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Google Chrome на Windows 11 создава посебен десктоп прозорец со икона и овозможува директно Bluetooth/COM печатење и офлајн работа.
              </p>
            </div>

            <ol className="space-y-4 text-sm text-slate-700">
              <li className="border-b border-[#f0f3f7] pb-4">
                <div className="font-semibold text-slate-900">
                  01. Отворете ја апликацијата во Google Chrome
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Уверете се дека користите понова верзија на Google Chrome (објавена по 2023 г.) за целосна Web Bluetooth поддршка.
                </p>
              </li>
              <li className="border-b border-[#f0f3f7] pb-4">
                <div className="font-semibold text-slate-900">
                  02. Кликнете „Install ТермоПечат“
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Во десниот дел на адресната лента кликнете на иконата за преземање/инсталација (монитор со стрелка). Алтернативно: мени <span className="font-mono">⋮</span> → <span className="font-semibold">Cast, save, and share</span> → <span className="font-semibold">Install page as app...</span>
                </p>
              </li>
              <li className="border-b border-[#f0f3f7] pb-4">
                <div className="font-semibold text-slate-900">
                  03. Стартувајте ја од Desktop или Start менито
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Chrome автоматски ја додава иконата на <span className="font-semibold">ТермоПечат</span> во Start менито и на работната површина. При следно отворање се стартува како стандардна Windows програма.
                </p>
              </li>
              <li>
                <div className="font-semibold text-slate-900">
                  04. Дозволете Bluetooth пристап
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Кога ќе кликнете <span className="font-semibold">Поврзи преку Bluetooth (BLE)</span>, Chrome ќе отвори мал список со уреди во близина. Изберете <span className="font-semibold">M02 PRO</span> или <span className="font-semibold">M02L</span> и кликнете <span className="font-semibold">Pair</span>.
                </p>
              </li>
            </ol>
          </section>
        )}

        {/* EXE CONVERSION GUIDE */}
        {tab === 'exe' && (
          <div className="space-y-6">
            <section className="rounded-xl border border-[#dde2e9] bg-white p-7 space-y-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Конверзија во самостојна Windows 11 EXE датотека (Electron)
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Во проектот се веќе подготвени сите конфигурациски датотеки за да добиете и класичен инсталатор (<span className="font-mono">TermoPecat-nsis-win11.exe</span>) и пренослива верзија (<span className="font-mono">TermoPecat-portable-win11.exe</span>) со вклучена Web Bluetooth и Web Serial поддршка.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-[#e3e7ee] bg-[#f8fafc] p-4">
                  <div className="text-xs font-bold text-slate-900">
                    Варијанта А: Автоматски со 1 клик
                  </div>
                  <ol className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-600">
                    <li>1. Инсталирајте <span className="font-semibold">Node.js LTS</span> од <span className="font-mono">nodejs.org</span>.</li>
                    <li>2. Преземете ја папката со проектот на Windows 11.</li>
                    <li>3. Кликнете двапати на <span className="font-mono font-semibold text-slate-900">build-windows-exe.bat</span> (или во PowerShell напишете <span className="font-mono font-semibold text-slate-900">.\build-windows-exe.bat</span>).</li>
                    <li>4. По завршувањето, отворете ја папката <span className="font-mono">release\</span>.</li>
                  </ol>
                </div>

                <div className="rounded-lg border border-[#e3e7ee] bg-[#f8fafc] p-4">
                  <div className="text-xs font-bold text-slate-900">
                    Варијанта Б: Преку PowerShell
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Извршете ги командите внатре во папката на проектот:
                  </p>
                  <div className="relative mt-2 rounded-lg bg-slate-900 p-3 font-mono text-[11px] leading-relaxed text-slate-100 overflow-x-auto">
                    <pre className="pr-16">{POWERSHELL_COMMANDS}</pre>
                    <button
                      type="button"
                      onClick={() => copyText('ps', POWERSHELL_COMMANDS)}
                      className="absolute right-2 top-2 flex items-center gap-1 rounded bg-slate-700 px-2 py-1 text-[10px] font-sans font-semibold text-white hover:bg-slate-600"
                    >
                      {copiedKey === 'ps' ? (
                        <>
                          <Check className="h-3 w-3" />
                          Копирано
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Копирај
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Downloadable packaging files */}
              <div className="border-t border-[#eef1f5] pt-5">
                <h3 className="text-xs font-semibold text-slate-500">
                  Подготвени датотеки за пакување (достапни и во коренот на проектот)
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => downloadTextFile(BUILD_BAT_CODE, 'build-windows-exe.bat')}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#d6dce5] bg-white px-3.5 py-2.5 text-left text-xs font-medium text-slate-800 hover:bg-slate-50"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Terminal className="h-4 w-4 shrink-0 text-[#0067C0]" />
                      <span className="truncate font-mono text-[11px]">build-windows-exe.bat</span>
                    </span>
                    <Download className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  </button>

                  <button
                    type="button"
                    onClick={() => downloadTextFile(ELECTRON_MAIN_CODE, 'main.cjs')}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#d6dce5] bg-white px-3.5 py-2.5 text-left text-xs font-medium text-slate-800 hover:bg-slate-50"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <FileCode2 className="h-4 w-4 shrink-0 text-[#0067C0]" />
                      <span className="truncate font-mono text-[11px]">electron/main.cjs</span>
                    </span>
                    <Download className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      downloadTextFile(BUILDER_JSON_CODE, 'electron-builder.json', 'application/json')
                    }
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#d6dce5] bg-white px-3.5 py-2.5 text-left text-xs font-medium text-slate-800 hover:bg-slate-50"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <FileCode2 className="h-4 w-4 shrink-0 text-[#0067C0]" />
                      <span className="truncate font-mono text-[11px]">electron-builder.json</span>
                    </span>
                    <Download className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  </button>
                </div>
              </div>
            </section>

            {/* Troubleshooting */}
            <section className="rounded-xl border border-[#dde2e9] bg-white p-6">
              <h3 className="text-sm font-bold text-slate-900">
                Корисни напомени за Windows 11
              </h3>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600">
                <li>
                  <span className="font-semibold text-slate-900">Windows SmartScreen:</span> Бидејќи <span className="font-mono">.exe</span> датотеката е локално градена без платен сертификат, при првото стартување кликнете <span className="font-semibold">More info → Run anyway</span>.
                </li>
                <li>
                  <span className="font-semibold text-slate-900">Релативни патеки:</span> Поставувањето <span className="font-mono">$env:ELECTRON_BUILD=&quot;true&quot;</span> пред <span className="font-mono">npm run build</span> автоматски ги префрла патеките на релативни (<span className="font-mono">./</span>) за Electron да ги вчита сите стилови и икони офлајн.
                </li>
                <li>
                  <span className="font-semibold text-slate-900">Bluetooth конфликти:</span> Пред поврзување од Windows 11, затворете ја мобилната апликација Phomemo на телефонот за да не ја задржува Bluetooth врската.
                </li>
              </ul>
            </section>
          </div>
        )}
      </div>
    </div>
  );
};
