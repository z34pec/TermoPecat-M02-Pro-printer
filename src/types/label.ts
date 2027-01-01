export type ElementType = 'text' | 'image' | 'qr' | 'barcode' | 'shape' | 'sticker';

export type DitherMode = 'floyd-steinberg' | 'atkinson' | 'bayer' | 'threshold';

export type PrinterDpi = 300 | 203;

export type ConnectionMode = 'ble' | 'serial';

export type ShapeKind = 'rect' | 'rounded' | 'circle' | 'line' | 'dashed-line';

export type BarcodeFormat = 'CODE128' | 'EAN13' | 'EAN8' | 'CODE39' | 'UPC';

export type TemplateCategory =
  | 'Производи'
  | 'Кујна'
  | 'Испорака'
  | 'Планер'
  | 'Канцеларија'
  | 'Подароци'
  | 'Фото'
  | 'Лични';

export interface BaseElement {
  id: string;
  type: ElementType;
  name: string;
  /** Position and size in millimeters relative to label canvas */
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number; // degrees
  locked?: boolean;
  hidden?: boolean;
}

export interface TextElement extends BaseElement {
  type: 'text';
  text: string;
  fontFamily: string;
  fontSizePt: number; // typographic point size on physical label
  fontWeight: 400 | 500 | 600 | 700;
  italic: boolean;
  underline: boolean;
  align: 'left' | 'center' | 'right';
  lineHeight: number;
  letterSpacing: number;
  inverted: boolean; // white text on black box
  paddingMm: number;
}

export interface ImageElement extends BaseElement {
  type: 'image';
  src: string; // data URL or bundled asset URL
  brightness: number; // -100 to 100
  contrast: number; // -100 to 100
  threshold: number; // 0 to 255
  ditherMode: DitherMode;
  invert: boolean;
  fit: 'contain' | 'cover';
}

export interface QrElement extends BaseElement {
  type: 'qr';
  value: string;
  errorCorrection: 'L' | 'M' | 'Q' | 'H';
  invert: boolean;
}

export interface BarcodeElement extends BaseElement {
  type: 'barcode';
  value: string;
  format: BarcodeFormat;
  showValue: boolean;
}

export interface ShapeElement extends BaseElement {
  type: 'shape';
  shape: ShapeKind;
  strokeWidthMm: number;
  filled: boolean;
  dashed: boolean;
}

export interface StickerElement extends BaseElement {
  type: 'sticker';
  stickerId: string;
  strokeWidth: number;
  invert: boolean;
}

export type LabelElement =
  | TextElement
  | ImageElement
  | QrElement
  | BarcodeElement
  | ShapeElement
  | StickerElement;

export interface PaperSizePreset {
  id: string;
  name: string;
  widthMm: number;
  heightMm: number;
  description: string;
}

export interface LabelDocument {
  id: string;
  name: string;
  category: TemplateCategory;
  widthMm: number;
  heightMm: number;
  marginMm: number;
  borderStyle: 'none' | 'solid' | 'dashed' | 'double' | 'rounded';
  elements: LabelElement[];
  updatedAt: string;
}

export interface SavedTemplate extends LabelDocument {
  isBuiltIn?: boolean;
  thumbnail?: string;
}

export type PrinterModel = 'm02-pro' | 'm02l' | 'm02';

export interface PrinterProfile {
  id: PrinterModel;
  name: string;
  shortName: string;
  dpi: PrinterDpi;
  dotsPerLine: number;
  printheadWidthMm: number;
  paperWidthMm: number;
  chunkSizeBytes: number;
  chunkDelayMs: number;
  description: string;
}

export interface PrinterSettings {
  model: PrinterModel;
  dpi: PrinterDpi; // M02 PRO = 300 DPI (576 dots), M02L / M02 = 203 DPI (384 dots)
  printheadWidthMm: number; // 48mm physical printhead for 50/53mm roll
  density: number; // 1 (light) to 5 (dark)
  feedLines: number; // blank lines to feed after print
  defaultDither: DitherMode;
  chunkSizeBytes: number; // BLE safe MTU chunk size
  chunkDelayMs: number; // delay between BLE writes
}

export interface PrinterConnectionState {
  status: 'disconnected' | 'connecting' | 'connected' | 'printing' | 'error';
  mode: ConnectionMode | null;
  deviceName: string | null;
  errorMessage: string | null;
  progress: number; // 0 to 100
}

export interface PrintHistoryEntry {
  id: string;
  labelName: string;
  widthMm: number;
  heightMm: number;
  copies: number;
  method: 'ble' | 'serial' | 'system' | 'png' | 'bin';
  timestamp: string;
}
