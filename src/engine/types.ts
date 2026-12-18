export const TUBE_CAPACITY = 4;

export interface ColorDef {
  id: number;
  name: string;
  hex: string;
  lightHex: string;
  darkHex: string;
}

export const LIQUID_PALETTE: ColorDef[] = [
  { id: 0, name: 'Coral', hex: '#F43F5E', lightHex: '#FDA4AF', darkHex: '#BE123C' },
  { id: 1, name: 'Cobalt', hex: '#2563EB', lightHex: '#93C5FD', darkHex: '#1D4ED8' },
  { id: 2, name: 'Emerald', hex: '#10B981', lightHex: '#6EE7B7', darkHex: '#047857' },
  { id: 3, name: 'Amber', hex: '#F59E0B', lightHex: '#FCD34D', darkHex: '#B45309' },
  { id: 4, name: 'Violet', hex: '#8B5CF6', lightHex: '#C4B5FD', darkHex: '#6D28D9' },
  { id: 5, name: 'Teal', hex: '#14B8A6', lightHex: '#5EEAD4', darkHex: '#0F766E' },
  { id: 6, name: 'Rose', hex: '#EC4899', lightHex: '#F9A8D4', darkHex: '#BE185D' },
  { id: 7, name: 'Indigo', hex: '#4F46E5', lightHex: '#A5B4FC', darkHex: '#3730A3' },
  { id: 8, name: 'Lime', hex: '#84CC16', lightHex: '#BEF264', darkHex: '#4D7C0F' },
  { id: 9, name: 'Tangerine', hex: '#F97316', lightHex: '#FDBA74', darkHex: '#C2410C' },
  { id: 10, name: 'Sky', hex: '#0EA5E9', lightHex: '#7DD3FC', darkHex: '#0369A1' },
  { id: 11, name: 'Plum', hex: '#9333EA', lightHex: '#D8B4FE', darkHex: '#6B21A8' }
];

export type TubeShape = 'round' | 'flask' | 'hex';

export interface BackgroundTheme {
  id: string;
  name: string;
  bg: string;
  accent: string;
  cost: number;
}

export const BACKGROUND_THEMES: BackgroundTheme[] = [
  { id: 'alabaster', name: 'Warm Alabaster', bg: '#F7F9FC', accent: '#E2E8F0', cost: 0 },
  { id: 'mist', name: 'Morning Mist', bg: '#EEF4FA', accent: '#CBD5E1', cost: 150 },
  { id: 'sage', name: 'Soft Sage', bg: '#F0F7F4', accent: '#CBE4D8', cost: 250 },
  { id: 'sand', name: 'Sandbar', bg: '#FAF6F0', accent: '#E7DEC8', cost: 350 }
];

export interface TubeTheme {
  id: TubeShape;
  name: string;
  cost: number;
}

export const TUBE_THEMES: TubeTheme[] = [
  { id: 'round', name: 'Classic Round', cost: 0 },
  { id: 'flask', name: 'Lab Flask', cost: 200 },
  { id: 'hex', name: 'Crystal Hex', cost: 400 }
];

export interface TubeState {
  /** Bottom-to-top array of color IDs (0..11) */
  layers: number[];
  /** Number of bottom layers hidden as '?' (revealed when exposed as top layer) */
  hiddenCount: number;
}

export interface MoveRecord {
  from: number;
  to: number;
  color: number;
  count: number;
  prevToHidden: number;
  prevFromHidden: number;
}

export type ScreenName = 'home' | 'levels' | 'game';
