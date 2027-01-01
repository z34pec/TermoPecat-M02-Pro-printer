# ТермоПечат — TermoPecat

> Десктоп и веб апликација за **Windows 11** за дизајнирање и печатење етикети и стикери на **Phomemo M02 PRO / M02L** термички принтер преку Bluetooth.
>
> A **Windows 11** desktop & web application for designing and printing labels and stickers on **Phomemo M02 PRO / M02L** Bluetooth thermal printers.

**[Македонски](#македонски) · [English](#english)**

[Latest release](https://github.com/z34pec/TermoPecat-M02-Pro-printer/releases/tag/v1.0.0)
---

## Македонски

**ТермоПечат** е лесна, локално-ориентирана апликација со интуитивен графички интерфејс за креирање, зачувување и печатење термички етикети, белешки и стикери на **Phomemo M02 PRO (300 DPI / 576 точки)**, **Phomemo M02L (203 DPI / 384 точки)** и компатибилни **M02 / T02 (203 DPI)** принтери (со автоматско препознавање на моделот преку Bluetooth).

### Главни можности

- **Визуелен уредувач (Drag & Drop):** поместување, промена на големина, ротирање, магнетно порамнување во центар, линијари во милиметри, Undo/Redo (`Ctrl+Z` / `Ctrl+Y`) и управување со слоеви.
- **Уредување текст со кирилица:** 8 фонтови со целосна поддршка за македонска кирилица, директно двојно-клик уредување на самата етикета, порамнување, болд/курзив/подвлечено и инвертиран текст (бел текст на црна лента).
- **Слики и реално термичко растерување (Dithering):** вчитување слики, повлекување од File Explorer или залепување од clipboard (`Ctrl+V`), прилагодување светлина/контраст/праг и 4 алгоритми: *Floyd-Steinberg*, *Atkinson*, *Bayer* и *чисто црно-бело*.
- **QR кодови, баркодови, рамки и стикери:** генерирање QR кодови (URL, текст, Wi-Fi), баркодови (`CODE128`, `EAN13`, `EAN8`, `CODE39`, `UPC`), геометриски рамки и вградени векторски икони.
- **1-битен термички преглед:** точна симулација на излезот од печатачката глава (300 DPI / 203 DPI) пред самото печатење.
- **Библиотека со шаблони:** 8 готови почетни шаблони, зачувување сопствени шаблони локално (`localStorage`) со минијатурни прегледи, пребарување, категории, дуплирање и **извоз/увоз на резервна копија (JSON)**.
- **Поврзување и извоз:**
  - Директно печатење преку **Web Bluetooth (BLE)**
  - Директно печатење преку **Web Serial (Bluetooth COM порта)**
  - Системско печатење преку Windows
  - Извоз во **PNG (300 DPI)** и **ESC/POS (`.bin`)** + опционална Python скрипта (`print_phomemo_win11.py`)

### Поддржани димензии на хартија

`53 × 30 mm`, `53 × 53 mm`, `53 × 75 mm`, `53 × 100 mm`, `53 × 140 mm`, `25 × 50 mm`, `15 × 40 mm` и произволни димензии (`12–53 mm` ширина, `15–300 mm` висина).

### Инсталација на Windows 11 (Microsoft Edge / Google Chrome)

1. Прво спарете го принтерот во **Windows 11 → Settings → Bluetooth & devices → Add device → Bluetooth** (`M02 PRO` или `M02L`).
2. Отворете ја апликацијата во **Microsoft Edge** или **Google Chrome**.
3. Кликнете на иконата за инсталација во десниот дел од адресната лента (или менито → **Apps → Install this site as an app** во Edge / **Cast, save, and share → Install page as app** во Chrome).
4. Стартувајте ја **ТермоПечат** како самостоен Windows 11 прозорец (работи и офлајн).

### Конверзија во EXE датотека (Windows 11)

Потребен е инсталиран **Node.js (LTS)** од [nodejs.org](https://nodejs.org/).

**Автоматски начин:**
Кликнете двапати на `build-windows-exe.bat` во File Explorer, или во PowerShell стартувајте:

```powershell
.\build-windows-exe.bat
```

**Рачен начин (PowerShell):**

```powershell
npm install --legacy-peer-deps
npm install --save-dev electron electron-builder --legacy-peer-deps
$env:ELECTRON_BUILD="true"
npm run build
npx electron-builder --win --config electron-builder.json
```

По завршувањето, во папката `release\` ќе бидат креирани:
- `TermoPecat-0.0.0-Setup-win11.exe` — инсталатор со кратенки на Desktop и Start менито
- `TermoPecat-0.0.0-Portable-win11.exe` — пренослива верзија без инсталација

### Локален развој

```bash
npm install --legacy-peer-deps
npm run dev
```

### Кратенки на тастатура

| Кратенка | Акција |
| :--- | :--- |
| `Ctrl + Z` / `Ctrl + Y` | Назад / Напред (Undo / Redo) |
| `Ctrl + S` | Зачувај шаблон |
| `Ctrl + P` | Отвори дијалог за печатење |
| `Ctrl + D` | Дуплирај избран елемент |
| `Ctrl + V` | Залепи слика од clipboard |
| `Delete` | Избриши избран елемент |
| Стрелки (`Shift` + стрелка) | Прецизно поместување |

### Технологии

React 19 · TypeScript · Vite 8 · Tailwind CSS v4 · Web Bluetooth API · Web Serial API · Electron · electron-builder · vite-plugin-pwa · qrcode · JsBarcode

---

## English

**TermoPecat** is a lightweight, local-first thermal label and sticker designer built for **Windows 11** and **Phomemo M02 PRO (300 DPI / 576 dots)**, **Phomemo M02L (203 DPI / 384 dots)**, and compatible **M02 / T02 (203 DPI)** Bluetooth thermal printers (with automatic model detection on BLE pairing).

### Key Features

- **Visual Drag-and-Drop Editor:** move, resize, rotate, snap to center guides, millimeter rulers, Undo/Redo (`Ctrl+Z` / `Ctrl+Y`), and full layer management (reorder, hide, lock, duplicate, delete).
- **Rich Text Editing (Cyrillic & Latin):** 8 fonts with full Macedonian Cyrillic support, inline double-click editing directly on the label, bold/italic/underline, alignment, line spacing, and inverted black-on-white ribbon mode.
- **Image Processing & True 1-Bit Dithering:** upload images, drag from File Explorer, or paste directly from the clipboard (`Ctrl+V`). Includes brightness, contrast, threshold, invert, fit mode, and 4 dithering algorithms: *Floyd-Steinberg*, *Atkinson*, *Bayer*, and *Threshold*.
- **QR Codes, Barcodes, Shapes & Stickers:** built-in QR generator (URL, text, Wi-Fi), barcodes (`CODE128`, `EAN13`, `EAN8`, `CODE39`, `UPC`), frames/dividers, and monochrome vector stickers.
- **1-Bit Thermal Print Preview:** inspect exact printhead output before sending inkless thermal data to the printer.
- **Template Library:** 8 ready-made starter templates, save custom templates locally (`localStorage`) with live thumbnails, search, category filters, duplicate, and **JSON backup export/import**.
- **Printing & Export Options:**
  - Direct **Web Bluetooth (BLE)** printing (ESC/POS raster protocol)
  - Direct **Web Serial (Bluetooth COM port)** printing for Classic BT pairings on Windows 11
  - Windows system printing
  - **PNG (300 DPI)** and **ESC/POS (`.bin`)** export, plus a downloadable Python COM helper script (`print_phomemo_win11.py`)

### Supported Paper Roll Sizes

`53 × 30 mm`, `53 × 53 mm`, `53 × 75 mm`, `53 × 100 mm`, `53 × 140 mm`, `25 × 50 mm`, `15 × 40 mm`, and custom sizes (`12–53 mm` wide, `15–300 mm` tall).

### Installing on Windows 11 (Microsoft Edge / Google Chrome)

1. Pair your printer in **Windows 11 → Settings → Bluetooth & devices → Add device → Bluetooth** (`M02 PRO` or `M02L`).
2. Open the app in **Microsoft Edge** or **Google Chrome**.
3. Click the install icon on the right side of the address bar (or menu → **Apps → Install this site as an app** in Edge / **Cast, save, and share → Install page as app** in Chrome).
4. Launch **TermoPecat** as a standalone offline-capable desktop window.

### Building a Standalone Windows 11 `.EXE`

Requires **Node.js (LTS)** from [nodejs.org](https://nodejs.org/).

**Automatic (one-click):**
Double-click `build-windows-exe.bat` in File Explorer, or run from PowerShell:

```powershell
.\build-windows-exe.bat
```

**Manual (PowerShell):**

```powershell
npm install --legacy-peer-deps
npm install --save-dev electron electron-builder --legacy-peer-deps
$env:ELECTRON_BUILD="true"
npm run build
npx electron-builder --win --config electron-builder.json
```

Outputs in `release\`:
- `TermoPecat-0.0.0-Setup-win11.exe` — NSIS installer with Desktop & Start Menu shortcuts
- `TermoPecat-0.0.0-Portable-win11.exe` — portable executable (no installation required)

> **Note:** Since locally built executables are unsigned, Windows SmartScreen may show a warning on first launch — click **More info → Run anyway**.

### Local Development

```bash
npm install --legacy-peer-deps
npm run dev
```

### Project Structure

```text
├── electron/
│   └── main.cjs              # Electron main process (Web Bluetooth & Web Serial enabled)
├── electron-builder.json     # NSIS installer & Portable EXE config
├── build-windows-exe.bat     # Pure-ASCII CRLF Windows 11 build script
├── UPATSTVO_WINDOWS_11.md    # Detailed Macedonian setup guide
├── public/                   # SVG & PNG PWA icons
└── src/
    ├── components/           # Canvas editor, tool rail, inspector, templates, connection, guide, modals
    ├── data/presets.ts       # Paper sizes, Cyrillic fonts, vector stickers, starter templates
    ├── hooks/usePWAInstall.ts
    ├── lib/
    │   ├── phomemoBluetooth.ts # Web Bluetooth (BLE), Web Serial (COM), and ESC/POS raster encoder
    │   ├── thermalEngine.ts    # 300/203 DPI canvas renderer, dithering, QR & barcode rendering
    │   └── storage.ts          # localStorage templates, settings, history & JSON backup
    └── types/label.ts
```

### Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl + Z` / `Ctrl + Y` | Undo / Redo |
| `Ctrl + S` | Save template |
| `Ctrl + P` | Open print dialog |
| `Ctrl + D` | Duplicate selected element |
| `Ctrl + V` | Paste image from clipboard |
| `Delete` | Delete selected element |
| Arrow keys (`Shift` + Arrow) | Nudge element position |

### Tech Stack

React 19 · TypeScript · Vite 8 · Tailwind CSS v4 · Web Bluetooth API · Web Serial API · Electron · electron-builder · vite-plugin-pwa · qrcode · JsBarcode
