import { TubeShape } from '../engine/types';

export interface PlayerProgress {
  currentLevel: number;
  highestUnlockedLevel: number;
  completedLevels: number[];
  coins: number;
  undoCount: number;
  extraTubeCount: number;
  unlockedTubeThemes: TubeShape[];
  selectedTubeTheme: TubeShape;
  unlockedBackgrounds: string[];
  selectedBackground: string;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  adsRemoved: boolean;
}

const STORAGE_KEY = 'pour_craft_save_v1';

const DEFAULT_PROGRESS: PlayerProgress = {
  currentLevel: 1,
  highestUnlockedLevel: 1,
  completedLevels: [],
  coins: 100,
  undoCount: 5,
  extraTubeCount: 2,
  unlockedTubeThemes: ['round'],
  selectedTubeTheme: 'round',
  unlockedBackgrounds: ['alabaster'],
  selectedBackground: 'alabaster',
  soundEnabled: true,
  hapticsEnabled: true,
  adsRemoved: false
};

export function loadProgress(): PlayerProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
      unlockedTubeThemes: Array.isArray(parsed.unlockedTubeThemes)
        ? parsed.unlockedTubeThemes
        : ['round'],
      unlockedBackgrounds: Array.isArray(parsed.unlockedBackgrounds)
        ? parsed.unlockedBackgrounds
        : ['alabaster']
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveProgress(progress: PlayerProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}
