export type ElementType = 'wind' | 'water' | 'earth' | 'fire';
export type DifficultyLevel = 'story' | 'standard' | 'descent';
export type CameraMode = 'third' | 'first';
export type QualityTier = 'auto' | 'high' | 'balanced' | 'low';
export type FpsTarget = 30 | 60 | 90 | 120 | 0; // 0 = Unlimited
export type InputDeviceType = 'keyboard' | 'gamepad' | 'touch';
export type GamepadBrand = 'xbox' | 'playstation' | 'nintendo' | 'generic';
export type JumpScareLevel = 'full' | 'reduced' | 'off';
export type TouchMovementType = 'joystick' | 'dpad' | 'arrows';

export type ScreenState =
  | 'startup'
  | 'preview'
  | 'title'
  | 'setup'
  | 'playing'
  | 'paused'
  | 'results_win'
  | 'results_lose';

export type KaelState = 'DORMANT' | 'SEARCHING' | 'STALKING' | 'HUNTING';
export type KaelSense = 'none' | 'sound' | 'light' | 'signal';
export type ConcealmentState = 'hidden' | 'partial' | 'exposed';

export type HidingType =
  | 'wardrobe'
  | 'under_bed'
  | 'cellar'
  | 'tall_grass'
  | 'shadow_alcove'
  | 'cover_stall'
  | 'earth_cover'
  | 'watch_roof';

export interface ElementMeta {
  id: ElementType;
  name: string;
  color: string;
  hex: number;
  spokeDeg: number;
  primaryName: string;
  primaryDesc: string;
  secondaryName: string;
  secondaryDesc: string;
  passiveDesc: string;
}

export const ELEMENTS: Record<ElementType, ElementMeta> = {
  wind: {
    id: 'wind',
    name: 'Wind',
    color: '#34d399',
    hex: 0x34d399,
    spokeDeg: 0,
    primaryName: 'Silent Steps',
    primaryDesc: '8s movement sound -80%. 20 energy · small ping.',
    secondaryName: 'Gale Dash',
    secondaryDesc: '6m dash between cover. Silent landing on grass, loud on stone/wood. 25 energy · medium ping.',
    passiveDesc: 'Sound and scent drift downwind (check wind arrow). Soft crate landings.',
  },
  water: {
    id: 'water',
    name: 'Water',
    color: '#38bdf8',
    hex: 0x38bdf8,
    spokeDeg: 72,
    primaryName: 'Muffle Zone',
    primaryDesc: '10s radius 6m sound halved & calms panicking survivors. 25 energy · small ping.',
    secondaryName: 'Douse + Wash',
    secondaryDesc: 'Extinguish nearby lamps/flames (8m) and erase your signal trail for 15s. 30 energy · medium ping.',
    passiveDesc: 'Quieter movement in pond/reeds; extra concealment in mist hollows.',
  },
  earth: {
    id: 'earth',
    name: 'Earth',
    color: '#d97706',
    hex: 0xd97706,
    spokeDeg: 144,
    primaryName: 'Raise Cover',
    primaryDesc: 'Raise a 1.6m stone/earth barrier for 20s. 30 energy · medium ping.',
    secondaryName: 'Vibration Sense',
    secondaryDesc: '6s ripples showing Kael footsteps through walls + direction. 20 energy · small ping.',
    passiveDesc: 'Extra concealment when crouched still; resists stumbles.',
  },
  fire: {
    id: 'fire',
    name: 'Fire',
    color: '#ef4444',
    hex: 0xef4444,
    spokeDeg: 216,
    primaryName: 'Sleeve Light',
    primaryDesc: '12s warm 12m light revealing loot & hiding spots farther. 20 energy · LARGE ping.',
    secondaryName: 'Decoy Flare',
    secondaryDesc: 'Throw flare 15m; burns 8s and lures Kael to landing point. 30 energy · large ping at flare.',
    passiveDesc: 'Mist sight penalty reduced; can burn wooden barrier shortcuts (2 in settlement, loud).',
  },
};

export const OUTFIT_VARIANTS = [
  { id: 0, name: 'Nightweave Slate', baseHex: 0x1a1e2e, trimScale: 1.0 },
  { id: 1, name: 'Ashen Courier', baseHex: 0x262834, trimScale: 0.85 },
  { id: 2, name: 'Spoke Runner', baseHex: 0x141b24, trimScale: 1.15 },
];

export interface DifficultyConfig {
  id: DifficultyLevel;
  label: string;
  desc: string;
  kaelSpeedMult: number;
  senseMult: number;
  possessionSeconds: number;
  survivorPanicRange: number;
  showStateWord: boolean;
}

export const DIFFICULTIES: Record<DifficultyLevel, DifficultyConfig> = {
  story: {
    id: 'story',
    label: 'Story',
    desc: 'Kael slower, senses -25%, 120s Hunt possession, state word shown on HUD.',
    kaelSpeedMult: 0.84,
    senseMult: 0.75,
    possessionSeconds: 120,
    survivorPanicRange: 15,
    showStateWord: true,
  },
  standard: {
    id: 'standard',
    label: 'Standard',
    desc: 'Balanced stealth-horror rules: 90s Hunt possession, sense icons only.',
    kaelSpeedMult: 1.0,
    senseMult: 1.0,
    possessionSeconds: 90,
    survivorPanicRange: 18,
    showStateWord: false,
  },
  descent: {
    id: 'descent',
    label: 'Descent',
    desc: 'Kael faster, senses +25%, 70s Hunt possession, survivors panic sooner.',
    kaelSpeedMult: 1.14,
    senseMult: 1.25,
    possessionSeconds: 70,
    survivorPanicRange: 23,
    showStateWord: false,
  },
};

export interface KeyBindings {
  forward: string;
  backward: string;
  left: string;
  right: string;
  sprint: string;
  sprintToggle: string;
  crouch: string;
  interact: string;
  abilityPrimary: string;
  abilitySecondary: string;
  torch: string;
  cameraToggle: string;
  swapShoulder: string;
  leanLeft: string;
  leanRight: string;
  dropLantern: string;
  holdBreath: string;
  consumable1: string;
  consumable2: string;
  objectiveOverlay: string;
  perfHud: string;
}

export const DEFAULT_KEY_BINDINGS: KeyBindings = {
  forward: 'KeyW',
  backward: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  sprint: 'ShiftLeft',
  sprintToggle: 'CapsLock',
  crouch: 'KeyC',
  interact: 'KeyE',
  abilityPrimary: 'KeyQ',
  abilitySecondary: 'KeyR',
  torch: 'KeyF',
  cameraToggle: 'KeyV',
  swapShoulder: 'KeyX',
  leanLeft: 'KeyZ',
  leanRight: 'KeyX',
  dropLantern: 'KeyG',
  holdBreath: 'KeyH',
  consumable1: 'Digit1',
  consumable2: 'Digit2',
  objectiveOverlay: 'Tab',
  perfHud: 'F3',
};

export interface TouchButtonPos {
  id: string;
  label: string;
  xPct: number; // 0..100 from left (or right when anchored)
  yPct: number; // 0..100 from top
  sizeScale: number; // 0.8 .. 1.6
}

export interface TouchLayoutConfig {
  movementType: TouchMovementType;
  leftHandedMirror: boolean;
  opacity: number; // 0.3 .. 1.0
  joystickPos: { xPct: number; yPct: number; sizeScale: number };
  buttons: Record<string, TouchButtonPos>;
}

export const DEFAULT_TOUCH_LAYOUT: TouchLayoutConfig = {
  movementType: 'joystick',
  leftHandedMirror: false,
  opacity: 0.78,
  joystickPos: { xPct: 12, yPct: 76, sizeScale: 1.0 },
  buttons: {
    interact: { id: 'interact', label: 'Use', xPct: 86, yPct: 68, sizeScale: 1.15 },
    ability1: { id: 'ability1', label: 'Skill 1', xPct: 74, yPct: 74, sizeScale: 1.0 },
    ability2: { id: 'ability2', label: 'Skill 2', xPct: 76, yPct: 58, sizeScale: 0.95 },
    crouch: { id: 'crouch', label: 'Crouch', xPct: 88, yPct: 85, sizeScale: 1.0 },
    sprint: { id: 'sprint', label: 'Sprint', xPct: 74, yPct: 88, sizeScale: 0.95 },
    torch: { id: 'torch', label: 'Torch', xPct: 90, yPct: 52, sizeScale: 0.9 },
    drop: { id: 'drop', label: 'Drop / Hold', xPct: 63, yPct: 86, sizeScale: 0.9 },
  },
};

export interface GameSettings {
  // Gameplay
  difficulty: DifficultyLevel;
  cameraDefault: CameraMode;
  sprintMode: 'both' | 'toggle' | 'hold';
  crouchMode: 'toggle' | 'hold';
  objectiveMarkers: boolean;
  senseIndicator: boolean;
  stateWordOverride: 'auto' | 'on' | 'off';

  // Display
  quality: QualityTier;
  fpsTarget: FpsTarget;
  resolutionScale: number; // 0.5 .. 1.0
  fov: number; // 60 .. 90
  thirdPersonDist: number; // 2.5 .. 6.0
  reduceMotion: boolean;
  largeText: boolean;
  flashingReduction: boolean;
  vignettePulse: boolean;
  screenShake: number; // 0 .. 1 (default 0.3)
  headBob: boolean;
  brightness: number; // 0.7 .. 1.5
  highContrastHud: boolean;
  hudScale: number; // 0.8 .. 1.3
  hudOpacity: number; // 0.5 .. 1.0

  // Audio
  masterVolume: number;
  musicVolume: number;
  heartbeatVolume: number;
  voiceVolume: number;
  sfxVolume: number;
  muted: boolean;
  subtitles: boolean;
  subtitleSize: 'normal' | 'large';
  subtitleDirection: boolean;
  monoAudio: boolean;

  // Controls
  mouseSensitivity: number;
  gamepadSensitivity: number;
  touchSensitivity: number;
  invertY: boolean;
  gamepadDeadzone: number;
  gamepadCurve: number; // 1.0 linear .. 2.2 expo
  rumbleIntensity: number; // 0 .. 1
  keyBindings: KeyBindings;
  touchLayout: TouchLayoutConfig;

  // Horror / Accessibility
  jumpScareIntensity: JumpScareLevel;
  edgePulse: boolean;
  holdBreathTapMode: boolean;

  // System
  showIntroCards: boolean;
  showPerfHud: boolean;
}

export const DEFAULT_SETTINGS: GameSettings = {
  difficulty: 'standard',
  cameraDefault: 'third',
  sprintMode: 'both',
  crouchMode: 'toggle',
  objectiveMarkers: true,
  senseIndicator: true,
  stateWordOverride: 'auto',

  quality: 'auto',
  fpsTarget: 60,
  resolutionScale: 1.0,
  fov: 74,
  thirdPersonDist: 4.2,
  reduceMotion: false,
  largeText: false,
  flashingReduction: false,
  vignettePulse: true,
  screenShake: 0.3,
  headBob: true,
  brightness: 1.05,
  highContrastHud: false,
  hudScale: 1.0,
  hudOpacity: 0.92,

  masterVolume: 0.8,
  musicVolume: 0.65,
  heartbeatVolume: 0.8,
  voiceVolume: 0.85,
  sfxVolume: 0.8,
  muted: false,
  subtitles: true,
  subtitleSize: 'normal',
  subtitleDirection: true,
  monoAudio: false,

  mouseSensitivity: 1.0,
  gamepadSensitivity: 1.0,
  touchSensitivity: 1.0,
  invertY: false,
  gamepadDeadzone: 0.14,
  gamepadCurve: 1.5,
  rumbleIntensity: 0.75,
  keyBindings: { ...DEFAULT_KEY_BINDINGS },
  touchLayout: structuredClone(DEFAULT_TOUCH_LAYOUT),

  jumpScareIntensity: 'reduced',
  edgePulse: true,
  holdBreathTapMode: false,

  showIntroCards: true,
  showPerfHud: false,
};

export interface CipherFragment {
  id: number;
  code: string;
  title: string;
  lines: string[];
  glyph: string;
}

export const CIPHER_FRAGMENTS: CipherFragment[] = [
  {
    id: 1,
    code: 'CF-01 // WIND SPOKE',
    title: 'Broken Handshake',
    lines: [
      'Signal anchor detected. Merge aborted at 49.2% — consent lock held.',
      'Her soul did not scatter. He keeps it in the dark behind the fifth bearing.',
    ],
    glyph: '>:: SYNC_ERR [AJAYE_ID: ACTIVE] ::<',
  },
  {
    id: 2,
    code: 'CF-02 // OUTER RING',
    title: 'The Harvest Count',
    lines: [
      'Each settlement lantern feeds the threshold lock on the Spirit tower.',
      'Every soul you return delays the Descent. Do not let him reach the fifth key.',
    ],
    glyph: '>:: THRESHOLD_LOCK: DELAYED ::<',
  },
  {
    id: 3,
    code: 'CF-03 // TRAINING YARD',
    title: 'Left Forearm',
    lines: [
      'Sensei taught us the Sleeve is a pact, never a weapon.',
      'Even now, Kael wears his on the left — the last human habit Darkness kept.',
    ],
    glyph: '>:: PACT_VERIFY: LEFT_SLEEVE ::<',
  },
  {
    id: 4,
    code: 'CF-04 // DARK REGION 288°',
    title: 'The Unfinished Merge',
    lines: [
      'Darkness was never built to stand alone without a willing tether.',
      'That is why he hunts the lanterns. That is why Ajaye is still breathing.',
    ],
    glyph: '>:: CARRIER_WAVE: FAINT_PULSE ::<',
  },
  {
    id: 5,
    code: 'CF-05 // TOWER NETWORK',
    title: 'Buried Frequency',
    lines: [
      'Between the static of his voice, a second waveform flickers — 16 years old, stubborn, unbroken.',
      'Follow the relays inward. She hears the chimes when you bank a lantern.',
    ],
    glyph: '>:: DECODE_OK: VOICE_PRINT_ALIVE ::<',
  },
  {
    id: 6,
    code: 'CF-06 // SPIRIT TOWER',
    title: 'Final Bearing',
    lines: [
      'All six signal shards aligned. Coordinates locked to the Spirit tower vault.',
      'Hold your light until the gate opens, operative. We are coming for her.',
    ],
    glyph: '>:: ROUTE_LOCK: SPIRIT_TOWER_KEY ::<',
  },
];

export interface KaelVoiceLine {
  id: number;
  demonText: string;
  humanWhisper?: string;
  minState: KaelState;
  pitchBase: number;
}

export const KAEL_VOICE_LINES: KaelVoiceLine[] = [
  { id: 0, demonText: 'The settlement is mine. Step out of the circle.', minState: 'DORMANT', pitchBase: 92 },
  { id: 1, demonText: 'I can hear your Sleeve humming through the fog.', humanWhisper: '…run…', minState: 'DORMANT', pitchBase: 98 },
  { id: 2, demonText: 'Bring me the light you took.', minState: 'SEARCHING', pitchBase: 88 },
  { id: 3, demonText: 'Something moved by the timber.', humanWhisper: '…hide…', minState: 'SEARCHING', pitchBase: 94 },
  { id: 4, demonText: 'Do not breathe so loud inside the dark.', minState: 'SEARCHING', pitchBase: 85 },
  { id: 5, demonText: 'Five spokes. Nowhere left to run.', minState: 'STALKING', pitchBase: 82 },
  { id: 6, demonText: 'I remember how operatives think.', humanWhisper: '…please…', minState: 'STALKING', pitchBase: 90 },
  { id: 7, demonText: 'The lantern gives you away. Drop it.', minState: 'STALKING', pitchBase: 80 },
  { id: 8, demonText: 'There you are.', minState: 'HUNTING', pitchBase: 76 },
  { id: 9, demonText: 'You cannot outrun the night forever.', minState: 'HUNTING', pitchBase: 74 },
  { id: 10, demonText: 'Give back what belongs to the Descent.', humanWhisper: '…Ajaye…', minState: 'HUNTING', pitchBase: 78 },
  { id: 11, demonText: 'No tower will answer your call.', minState: 'HUNTING', pitchBase: 72 },
];

export interface AchievementDef {
  id: string;
  title: string;
  desc: string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_soul', title: 'First Soul', desc: 'Bank your first Soul Lantern and survive the night.' },
  { id: 'ghost_night', title: 'Ghost Night', desc: 'Complete a night without Kael ever spotting you.' },
  { id: 'greed', title: 'Greed', desc: 'Carry 3 Soul Lanterns at once and bank them safely.' },
  { id: 'shepherd', title: 'Shepherd', desc: 'Rescue both survivors into the haven in a single night.' },
  { id: 'relay_runner', title: 'Relay Runner', desc: 'Restore both relays and complete the night.' },
  { id: 'descent_clear', title: 'Descent Clear', desc: 'Complete a night on Descent difficulty.' },
];

export interface MidRunCheckpoint {
  seed: string;
  element: ElementType;
  outfitVariant: number;
  hoodUp: boolean;
  skinTone?: number;
  difficulty: DifficultyLevel;
  bankedCount: number;
  requiredLanterns: number;
  bankedLanternIds: string[];
  takenLanternIds: string[];
  restoredRelayIds: string[];
  survivorStatuses: Record<string, 'waiting' | 'following' | 'rescued' | 'taken'>;
  windmillUsed: boolean;
  elapsedTime: number;
  timesSpotted: number;
  closestApproach: number;
  capturesThisNight: number;
  carriedPeak: number;
}

export interface SaveProgress {
  unlockedFragments: number[];
  nightsCompleted: number;
  survivorsRescuedTotal: number;
  achievements: string[];
  bestByDifficulty: Partial<Record<DifficultyLevel, { bestTime: number; mostSouls: number }>>;
  seedHistory: string[];
  lastElement: ElementType;
  lastOutfit: number;
  lastHoodUp: boolean;
  lastSkinTone: number;
  lastCamera: CameraMode;
  checkpoint: MidRunCheckpoint | null;
}

export interface RunResults {
  won: boolean;
  seed: string;
  element: ElementType;
  difficulty: DifficultyLevel;
  cameraUsed: CameraMode | 'both';
  soulsFreed: number;
  requiredLanterns: number;
  survivorsRescued: number;
  survivorsLeft: number;
  survivorsTaken: number;
  relaysRestored: number;
  elapsedTime: number;
  timesSpotted: number;
  closestApproach: number;
  capturesThisNight: number;
  newlyUnlockedFragment: CipherFragment | null;
  newlyEarnedAchievements: AchievementDef[];
}

export interface HudSnapshot {
  objectiveText: string;
  lanternsBanked: number;
  lanternsCarried: number;
  lanternsTotal: number;
  relaysRestored: number;
  relaysTotal: number;
  survivorsRescued: number;
  survivorsFollowing: number;
  survivorsTaken: number;
  survivorPanic: boolean;
  stamina: number;
  staminaLocked: boolean;
  energy: number;
  fatigue: number;
  spiritRestLock: boolean;
  signalLevel: number; // 0 .. 100
  signalTrailMasked: boolean;
  possession: number; // 0 .. 100
  huntActive: boolean;
  kaelState: KaelState;
  kaelEyeFill: number; // 0 .. 1
  kaelAlertSense: KaelSense;
  kaelDistance: number;
  kaelBearingDeg: number; // relative to camera forward (-180..180)
  concealment: ConcealmentState;
  inHaven: boolean;
  torchOn: boolean;
  torchAimed: boolean;
  cameraMode: CameraMode;
  shoulderSide: 'right' | 'left';
  hidingType: HidingType | null;
  holdBreathNeeded: boolean;
  holdBreathProgress: number; // 0 .. 1
  holdBreathWarning: boolean;
  hidingQuietSeconds: number;
  interactPrompt: string | null;
  interactRisk: string | null;
  interactHoldProgress: number; // 0 .. 1
  ability1Cooldown: number;
  ability1MaxCooldown: number;
  ability1Active: number;
  ability2Cooldown: number;
  ability2MaxCooldown: number;
  ability2Active: number;
  consumables: { signalTonic: number; quietCloth: number; quietClothArmed: boolean };
  windAngleDeg: number;
  windStrength: number;
  subtitle: { text: string; whisper?: string; dirArrow: string; distLabel: string } | null;
  tutorialHint: string | null;
  statusBanner: string | null;
  heartbeatRateBpm: number;
  heartbeatIntensity: number; // 0 .. 1
  captureCorruption: number; // 0 .. 1
  revealedTicks: Array<{ id: string; kind: 'lantern' | 'dropped' | 'relay' | 'haven' | 'kael_ripple'; relDeg: number; dist: number }>;
  elapsedMinutes: number;
  elapsedSeconds: number;
  gamepadConnected: boolean;
  gamepadBrand: GamepadBrand;
  lastInput: InputDeviceType;
  perfStats: { fps: number; frameMs: number; tier: QualityTier };
}
