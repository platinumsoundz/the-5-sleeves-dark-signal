import {
  DEFAULT_KEY_BINDINGS,
  DEFAULT_SETTINGS,
  DEFAULT_TOUCH_LAYOUT,
  GameSettings,
  MidRunCheckpoint,
  SaveProgress,
} from '../types/game';

const SETTINGS_KEY = 'sleeves_dark_signal_settings_v1';
const PROGRESS_KEY = 'sleeves_dark_signal_progress_v1';

const DEFAULT_PROGRESS: SaveProgress = {
  unlockedFragments: [],
  nightsCompleted: 0,
  survivorsRescuedTotal: 0,
  achievements: [],
  bestByDifficulty: {},
  seedHistory: [],
  lastElement: 'wind',
  lastOutfit: 0,
  lastHoodUp: true,
  lastSkinTone: 0,
  lastCamera: 'third',
  checkpoint: null,
};

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return structuredClone(DEFAULT_SETTINGS);
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      ...structuredClone(DEFAULT_SETTINGS),
      ...parsed,
      keyBindings: {
        ...DEFAULT_KEY_BINDINGS,
        ...(parsed.keyBindings || {}),
      },
      touchLayout: {
        ...structuredClone(DEFAULT_TOUCH_LAYOUT),
        ...(parsed.touchLayout || {}),
        joystickPos: {
          ...DEFAULT_TOUCH_LAYOUT.joystickPos,
          ...(parsed.touchLayout?.joystickPos || {}),
        },
        buttons: {
          ...structuredClone(DEFAULT_TOUCH_LAYOUT.buttons),
          ...(parsed.touchLayout?.buttons || {}),
        },
      },
    };
  } catch {
    return structuredClone(DEFAULT_SETTINGS);
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetAllSettings(): GameSettings {
  const fresh = structuredClone(DEFAULT_SETTINGS);
  saveSettings(fresh);
  return fresh;
}

export function loadProgress(): SaveProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return structuredClone(DEFAULT_PROGRESS);
    const parsed = JSON.parse(raw) as Partial<SaveProgress>;
    return {
      ...structuredClone(DEFAULT_PROGRESS),
      ...parsed,
    };
  } catch {
    return structuredClone(DEFAULT_PROGRESS);
  }
}

export function saveProgress(progress: SaveProgress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function saveCheckpoint(checkpoint: MidRunCheckpoint | null): void {
  const p = loadProgress();
  p.checkpoint = checkpoint;
  saveProgress(p);
}

export function resetAllProgress(): SaveProgress {
  const fresh = structuredClone(DEFAULT_PROGRESS);
  saveProgress(fresh);
  return fresh;
}
