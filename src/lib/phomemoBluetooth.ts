import type {PrinterModel, PrinterSettings} from '../types/label';

/**
 * Known BLE Service & Characteristic UUIDs used by Phomemo M02 / M02L / M02 PRO / M02S / T02
 * and compatible ESC/POS thermal pocket printers on Windows 11.
 */
const PHOMEMO_SERVICE_UUIDS = [
  '0000ff00-0000-1000-8000-00805f9b34fb',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
  '000018f0-0000-1000-8000-00805f9b34fb',
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
  '0000ffe0-0000-1000-8000-00805f9b34fb',
  '0000ae30-0000-1000-8000-00805f9b34fb',
];

const PHOMEMO_WRITE_CHAR_UUIDS = [
  '0000ff02-0000-1000-8000-00805f9b34fb',
  '49535343-8841-43f4-a8d4-ecbe34729bb3',
  '00002af1-0000-1000-8000-00805f9b34fb',
  'bef8d6c9-9c21-4c9e-b632-bd58c1009f9f',
  '0000ffe1-0000-1000-8000-00805f9b34fb',
  '0000ae01-0000-1000-8000-00805f9b34fb',
];

const PHOMEMO_NOTIFY_CHAR_UUIDS = [
  '0000ff03-0000-1000-8000-00805f9b34fb',
];

/**
 * Detect Phomemo model from advertised Bluetooth device name so M02L (203 DPI / 384 dots)
 * and M02 PRO (300 DPI / 576 dots) auto-configure immediately after pairing.
 */
export function detectPrinterModel(deviceName?: string | null): PrinterModel | null {
  if (!deviceName) return null;
  if (/m02l/i.test(deviceName)) return 'm02l';
  if (/m02\s*pro|m02s/i.test(deviceName)) return 'm02-pro';
  if (/\bm02\b|m02x|m02d|t02/i.test(deviceName)) return 'm02';
  return null;
}

export function getPrinterModelLabel(model?: PrinterModel): string {
  if (model === 'm02l') return 'Phomemo M02L';
  if (model === 'm02') return 'Phomemo M02 / T02';
  return 'Phomemo M02 PRO';
}

type BleCharacteristicLike = {
  uuid: string;
  properties: {write: boolean; writeWithoutResponse: boolean; notify: boolean};
  writeValueWithoutResponse?: (data: BufferSource) => Promise<void>;
  writeValue?: (data: BufferSource) => Promise<void>;
};

type BleDeviceLike = {
  name?: string;
  gatt?: {
    connected: boolean;
    connect: () => Promise<{
      getPrimaryServices: () => Promise<
        {uuid: string; getCharacteristics: () => Promise<BleCharacteristicLike[]>}[]
      >;
    }>;
    disconnect: () => void;
  };
  addEventListener: (event: string, cb: () => void) => void;
};

type SerialPortLike = {
  open: (options: {baudRate: number}) => Promise<void>;
  close: () => Promise<void>;
  writable: WritableStream<Uint8Array> | null;
};

let activeBleDevice: BleDeviceLike | null = null;
let activeBleChar: BleCharacteristicLike | null = null;
let activeSerialPort: SerialPortLike | null = null;

export function isWebBluetoothSupported(): boolean {
  return typeof navigator !== 'undefined' && 'bluetooth' in navigator;
}

export function isWebSerialSupported(): boolean {
  return typeof navigator !== 'undefined' && 'serial' in navigator;
}

/**
 * Connect to a Phomemo M02 PRO / M02L / M02 printer via Web Bluetooth (BLE) in Edge/Chrome on Windows 11.
 */
export async function connectPhomemoBle(
  onDisconnect: () => void
): Promise<{deviceName: string; detectedModel: PrinterModel | null}> {
  if (!isWebBluetoothSupported()) {
    throw new Error(
      'Овој прелистувач не поддржува Web Bluetooth. Користете Microsoft Edge или Google Chrome на Windows 11.'
    );
  }

  const bt = (
    navigator as unknown as {
      bluetooth: {
        requestDevice: (opts: {
          acceptAllDevices?: boolean;
          filters?: Array<{namePrefix?: string}>;
          optionalServices: string[];
        }) => Promise<BleDeviceLike>;
      };
    }
  ).bluetooth;

  const device = await bt.requestDevice({
    acceptAllDevices: true,
    optionalServices: PHOMEMO_SERVICE_UUIDS,
  });

  if (!device.gatt) {
    throw new Error('Избраниот Bluetooth уред не поддржува GATT комуникација.');
  }

  const server = await device.gatt.connect();
  const services = await server.getPrimaryServices();

  let chosenChar: BleCharacteristicLike | null = null;

  for (const service of services) {
    const chars = await service.getCharacteristics();
    for (const ch of chars) {
      const uuid = ch.uuid.toLowerCase();
      if (PHOMEMO_WRITE_CHAR_UUIDS.includes(uuid)) {
        chosenChar = ch;
        break;
      }
      if (!chosenChar && (ch.properties.writeWithoutResponse || ch.properties.write)) {
        chosenChar = ch;
      }
    }
    if (chosenChar && PHOMEMO_WRITE_CHAR_UUIDS.includes(chosenChar.uuid.toLowerCase())) {
      break;
    }
  }

  if (!chosenChar) {
    device.gatt.disconnect();
    throw new Error(
      'Не е пронајден канал за печатење (Write Characteristic). Проверете дали е избран Phomemo M02 PRO / M02L.'
    );
  }

  // Subscribe to status notifications (FF03) if available (used by M02L for paper/temperature feedback)
  for (const service of services) {
    const chars = await service.getCharacteristics();
    for (const ch of chars) {
      if (PHOMEMO_NOTIFY_CHAR_UUIDS.includes(ch.uuid.toLowerCase()) && ch.properties.notify) {
        const notifyCh = ch as BleCharacteristicLike & {startNotifications?: () => Promise<void>};
        if (typeof notifyCh.startNotifications === 'function') {
          notifyCh.startNotifications().catch(() => {
            // Optional notification channel — ignore if OS refuses subscription
          });
        }
      }
    }
  }

  device.addEventListener('gattserverdisconnected', () => {
    activeBleDevice = null;
    activeBleChar = null;
    onDisconnect();
  });

  activeBleDevice = device;
  activeBleChar = chosenChar;
  const deviceName = device.name || 'Phomemo M02 PRO / M02L';
  return {deviceName, detectedModel: detectPrinterModel(device.name)};
}

/**
 * Connect via Web Serial API for Windows 11 Classic Bluetooth SPP (COM port).
 */
export async function connectPhomemoSerial(): Promise<{deviceName: string}> {
  if (!isWebSerialSupported()) {
    throw new Error(
      'Овој прелистувач не поддржува Web Serial (COM порта). Отворете ја апликацијата во Edge или Chrome.'
    );
  }

  const serial = (
    navigator as unknown as {
      serial: {
        requestPort: () => Promise<SerialPortLike>;
      };
    }
  ).serial;

  const port = await serial.requestPort();
  await port.open({baudRate: 115200});
  activeSerialPort = port;
  return {deviceName: 'Phomemo M02 PRO / M02L (COM порта)'};
}

export async function disconnectPrinter(): Promise<void> {
  try {
    if (activeBleDevice?.gatt?.connected) {
      activeBleDevice.gatt.disconnect();
    }
  } catch {
    // ignore disconnect errors
  }
  activeBleDevice = null;
  activeBleChar = null;

  try {
    if (activeSerialPort) {
      await activeSerialPort.close();
    }
  } catch {
    // ignore serial close errors
  }
  activeSerialPort = null;
}

/**
 * Convert a rendered 1-bit monochrome canvas into the exact Phomemo M02 PRO / M02L
 * ESC/POS raster byte stream (`1B 40`, density command, `1D 76 30 00 ...`, feed).
 */
export function encodeCanvasToPhomemoEscPos(
  sourceCanvas: HTMLCanvasElement,
  settings: PrinterSettings
): Uint8Array {
  // Phomemo M02 PRO native printhead width: 576 dots at 300 DPI (72 bytes/line)
  // Phomemo M02L / M02 / T02 width: 384 dots at 203 DPI (48 bytes/line)
  const targetWidthDots = settings.model === 'm02-pro' && settings.dpi === 300 ? 576 : 384;
  const bytesPerRow = targetWidthDots / 8;

  const ratio = sourceCanvas.height / sourceCanvas.width;
  const printCanvas = document.createElement('canvas');
  printCanvas.width = targetWidthDots;
  printCanvas.height = Math.max(1, Math.round(targetWidthDots * ratio));

  const ctx = printCanvas.getContext('2d');
  if (!ctx) return new Uint8Array();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, printCanvas.width, printCanvas.height);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sourceCanvas, 0, 0, printCanvas.width, printCanvas.height);

  const imgData = ctx.getImageData(0, 0, printCanvas.width, printCanvas.height);
  const pixels = imgData.data;

  const packets: number[] = [];

  // 1) Initialize printer: ESC @
  packets.push(0x1b, 0x40);

  // 2) Set Phomemo thermal print density (concentration: 1..5 -> 0x01..0x05)
  const clampedDensity = Math.max(1, Math.min(5, Math.round(settings.density)));
  packets.push(0x1f, 0x11, 0x02, clampedDensity);

  // 3) Center alignment & print speed optimization
  packets.push(0x1b, 0x61, 0x01);

  // 4) Emit raster bands in safe 255-line blocks using GS v 0
  const maxBandRows = 240;
  let rowOffset = 0;

  while (rowOffset < printCanvas.height) {
    const bandHeight = Math.min(maxBandRows, printCanvas.height - rowOffset);
    const xL = bytesPerRow & 0xff;
    const xH = (bytesPerRow >> 8) & 0xff;
    const yL = bandHeight & 0xff;
    const yH = (bandHeight >> 8) & 0xff;

    // GS v 0 m xL xH yL yH
    packets.push(0x1d, 0x76, 0x30, 0x00, xL, xH, yL, yH);

    for (let y = 0; y < bandHeight; y++) {
      const actualY = rowOffset + y;
      for (let bx = 0; bx < bytesPerRow; bx++) {
        let byteVal = 0;
        for (let bit = 0; bit < 8; bit++) {
          const x = bx * 8 + bit;
          const idx = (actualY * printCanvas.width + x) * 4;
          const luma =
            0.299 * pixels[idx] + 0.587 * pixels[idx + 1] + 0.114 * pixels[idx + 2];
          if (luma < 128) {
            byteVal |= 1 << (7 - bit);
          }
        }
        packets.push(byteVal);
      }
    }

    rowOffset += bandHeight;
  }

  // 5) Feed blank lines so sticker clears the cutter blade
  const feed = Math.max(0, Math.min(12, Math.round(settings.feedLines)));
  if (feed > 0) {
    packets.push(0x1b, 0x64, feed);
  }

  // 6) Phomemo end-of-job marker
  packets.push(0x1f, 0x11, 0x08);

  return new Uint8Array(packets);
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Send encoded ESC/POS bytes to the connected Phomemo M02 PRO printer with progress reporting.
 */
export async function sendBytesToPrinter(
  payload: Uint8Array,
  settings: PrinterSettings,
  mode: 'ble' | 'serial',
  copies: number,
  onProgress: (percent: number) => void
): Promise<void> {
  const chunkSize = Math.max(20, Math.min(512, settings.chunkSizeBytes || 128));
  const chunkDelay = Math.max(5, Math.min(120, settings.chunkDelayMs || 18));
  const totalBytes = payload.length * copies;
  let sentTotal = 0;

  if (mode === 'ble') {
    if (!activeBleChar) {
      throw new Error('Принтерот не е поврзан преку Bluetooth.');
    }
    for (let copy = 0; copy < copies; copy++) {
      for (let offset = 0; offset < payload.length; offset += chunkSize) {
        const slice = payload.slice(offset, offset + chunkSize);
        if (activeBleChar.properties.writeWithoutResponse && activeBleChar.writeValueWithoutResponse) {
          await activeBleChar.writeValueWithoutResponse(slice);
        } else if (activeBleChar.writeValue) {
          await activeBleChar.writeValue(slice);
        } else {
          throw new Error('Bluetooth карактеристиката не поддржува запишување.');
        }
        sentTotal += slice.length;
        onProgress(Math.min(100, Math.round((sentTotal / totalBytes) * 100)));
        await delay(chunkDelay);
      }
      if (copy + 1 < copies) {
        await delay(350);
      }
    }
  } else {
    if (!activeSerialPort?.writable) {
      throw new Error('COM портата не е отворена.');
    }
    const writer = activeSerialPort.writable.getWriter();
    try {
      for (let copy = 0; copy < copies; copy++) {
        for (let offset = 0; offset < payload.length; offset += 512) {
          const slice = payload.slice(offset, offset + 512);
          await writer.write(slice);
          sentTotal += slice.length;
          onProgress(Math.min(100, Math.round((sentTotal / totalBytes) * 100)));
          await delay(10);
        }
        if (copy + 1 < copies) {
          await delay(350);
        }
      }
    } finally {
      writer.releaseLock();
    }
  }
}

export function downloadBinaryFile(data: Uint8Array, filename: string) {
  const copy = new Uint8Array(data.byteLength);
  copy.set(data);
  const blob = new Blob([copy.buffer], {type: 'application/octet-stream'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  a.click();
}

/**
 * Generates a ready-to-run Windows 11 Python helper script for sending
 * exported .bin files directly over Classic Bluetooth COM port.
 */
export function downloadWindowsHelperScript() {
  const script = `# -*- coding: utf-8 -*-
"""
ТермоПечат — Помошна скрипта за Windows 11 (Phomemo M02 PRO преку COM порта)
Инсталација: pip install pyserial
Употреба:    python print_phomemo.py COM5 etiketa.bin
"""
import sys
import time
import serial

def main():
    if len(sys.argv) < 3:
        print("Употреба: python print_phomemo.py <COM_PORT> <FAJL.bin>")
        print("Пример:   python print_phomemo.py COM5 etiketa.bin")
        sys.exit(1)

    port = sys.argv[1]
    filepath = sys.argv[2]

    with open(filepath, "rb") as f:
        data = f.read()

    print(f"Поврзување со Phomemo M02 PRO на {port}...")
    with serial.Serial(port, baudrate=115200, timeout=5) as ser:
        chunk_size = 512
        for i in range(0, len(data), chunk_size):
            ser.write(data[i:i + chunk_size])
            ser.flush()
            time.sleep(0.015)
        print(f"Успешно испратени {len(data)} бајти за печатење!")

if __name__ == "__main__":
    main()
`;
  const blob = new Blob([script], {type: 'text/x-python;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'print_phomemo_win11.py';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
