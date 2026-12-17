import React, { useEffect, useState } from 'react';
import { Maximize, RotateCcw, Sliders, X } from 'lucide-react';
import {
  DifficultyLevel,
  FpsTarget,
  GameSettings,
  JumpScareLevel,
  KeyBindings,
  QualityTier,
} from '../types/game';
import { formatKeyCode } from '../systems/inputManager';
import { audioSynth } from '../systems/audioSynth';

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onOpenTouchEditor: () => void;
  onResetSettings: () => void;
  onResetSave: () => void;
  onReplayIntro: () => void;
  onClose: () => void;
}

type SettingsTab = 'gameplay' | 'display' | 'audio' | 'controls' | 'horror' | 'system';

const KEY_LABELS: Record<keyof KeyBindings, string> = {
  forward: 'Move Forward',
  backward: 'Move Backward',
  left: 'Move Left',
  right: 'Move Right',
  sprint: 'Sprint (Hold)',
  sprintToggle: 'Sprint (Toggle)',
  crouch: 'Crouch',
  interact: 'Interact / Hide',
  abilityPrimary: 'Sleeve Skill 1',
  abilitySecondary: 'Sleeve Skill 2',
  torch: 'Toggle Torch',
  cameraToggle: 'Camera (3rd / 1st)',
  swapShoulder: 'Swap Shoulder',
  leanLeft: 'Lean / Peek Left',
  leanRight: 'Lean / Peek Right',
  dropLantern: 'Drop Lantern',
  holdBreath: 'Hold Breath',
  consumable1: 'Use Tonic',
  consumable2: 'Use Quiet Cloth',
  objectiveOverlay: 'Objective Overlay',
  perfHud: 'Toggle Perf HUD',
};

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onChange,
  onOpenTouchEditor,
  onResetSettings,
  onResetSave,
  onReplayIntro,
  onClose,
}) => {
  const [tab, setTab] = useState<SettingsTab>('gameplay');
  const [listeningKey, setListeningKey] = useState<keyof KeyBindings | null>(null);
  const [confirmResetSave, setConfirmResetSave] = useState(false);

  useEffect(() => {
    if (!listeningKey) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setListeningKey(null);
        return;
      }
      onChange({
        ...settings,
        keyBindings: {
          ...settings.keyBindings,
          [listeningKey]: e.code,
        },
      });
      setListeningKey(null);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [listeningKey, settings, onChange]);

  const setField = <K extends keyof GameSettings>(key: K, val: GameSettings[K]) => {
    onChange({ ...settings, [key]: val });
  };

  // Find keybinding conflicts (ignoring intentional leanRight/swapShoulder X overlap)
  const keyCounts = new Map<string, string[]>();
  (Object.keys(settings.keyBindings) as Array<keyof KeyBindings>).forEach((k) => {
    const code = settings.keyBindings[k];
    const list = keyCounts.get(code) || [];
    list.push(k);
    keyCounts.set(code, list);
  });

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      void document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 safe-area-pad bg-black/80">
      <div className="w-full max-w-4xl max-h-[90vh] circuit-panel rounded-2xl p-4 sm:p-6 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-700/60 pb-3 mb-3">
          <div>
            <p className="text-xs text-[#22d3ee]">A non-canon multiverse story · Preferences</p>
            <h2 className="font-display text-2xl font-bold text-[#f5efe0]">Settings</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              audioSynth.playUiClick();
              onClose();
            }}
            aria-label="Close Settings"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg circuit-card text-[#f5efe0] hover:border-[#22d3ee]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-1.5 mb-4">
          {(
            [
              ['gameplay', 'Gameplay'],
              ['display', 'Display & HUD'],
              ['audio', 'Audio'],
              ['controls', 'Controls & Touch'],
              ['horror', 'Horror & Access'],
              ['system', 'System & Privacy'],
            ] as [SettingsTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                audioSynth.playUiClick();
                setTab(id);
              }}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === id
                  ? 'bg-[#22d3ee] text-[#060711]'
                  : 'circuit-card text-slate-300 hover:border-[#22d3ee]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto custom-scroll pr-1 space-y-4 text-xs sm:text-sm">
          {tab === 'gameplay' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="circuit-card rounded-xl p-3.5 flex flex-col gap-2">
                <span className="font-semibold text-[#f5c451]">Default Difficulty</span>
                <select
                  value={settings.difficulty}
                  onChange={(e) => setField('difficulty', e.target.value as DifficultyLevel)}
                  className="min-h-[40px] px-2.5 rounded bg-[#080a16] border border-slate-600 text-[#f5efe0]"
                >
                  <option value="story">Story (Forgiving)</option>
                  <option value="standard">Standard (Intended)</option>
                  <option value="descent">Descent (Relentless)</option>
                </select>
              </label>

              <label className="circuit-card rounded-xl p-3.5 flex flex-col gap-2">
                <span className="font-semibold text-[#f5c451]">Default Camera</span>
                <select
                  value={settings.cameraDefault}
                  onChange={(e) => setField('cameraDefault', e.target.value as 'third' | 'first')}
                  className="min-h-[40px] px-2.5 rounded bg-[#080a16] border border-slate-600 text-[#f5efe0]"
                >
                  <option value="third">Third-Person (Over-Shoulder)</option>
                  <option value="first">First-Person</option>
                </select>
              </label>

              <label className="circuit-card rounded-xl p-3.5 flex flex-col gap-2">
                <span className="font-semibold text-[#f5c451]">Sprint Mode</span>
                <select
                  value={settings.sprintMode}
                  onChange={(e) => setField('sprintMode', e.target.value as GameSettings['sprintMode'])}
                  className="min-h-[40px] px-2.5 rounded bg-[#080a16] border border-slate-600 text-[#f5efe0]"
                >
                  <option value="both">Hold &amp; L3/Caps Toggle</option>
                  <option value="toggle">Toggle Only</option>
                  <option value="hold">Hold Only</option>
                </select>
              </label>

              <label className="circuit-card rounded-xl p-3.5 flex flex-col gap-2">
                <span className="font-semibold text-[#f5c451]">Crouch Mode</span>
                <select
                  value={settings.crouchMode}
                  onChange={(e) => setField('crouchMode', e.target.value as 'toggle' | 'hold')}
                  className="min-h-[40px] px-2.5 rounded bg-[#080a16] border border-slate-600 text-[#f5efe0]"
                >
                  <option value="toggle">Toggle</option>
                  <option value="hold">Hold</option>
                </select>
              </label>

              <label className="circuit-card rounded-xl p-3.5 flex items-center justify-between">
                <span>Signal Compass Ticks (Relays/Haven)</span>
                <input
                  type="checkbox"
                  checked={settings.objectiveMarkers}
                  onChange={(e) => setField('objectiveMarkers', e.target.checked)}
                  className="w-5 h-5"
                />
              </label>

              <label className="circuit-card rounded-xl p-3.5 flex items-center justify-between">
                <span>Kael Sense Alert Icon (Ear/Eye/Signal)</span>
                <input
                  type="checkbox"
                  checked={settings.senseIndicator}
                  onChange={(e) => setField('senseIndicator', e.target.checked)}
                  className="w-5 h-5"
                />
              </label>

              <label className="circuit-card rounded-xl p-3.5 flex flex-col gap-2">
                <span className="font-semibold text-[#f5c451]">Kael State Word on HUD</span>
                <select
                  value={settings.stateWordOverride}
                  onChange={(e) => setField('stateWordOverride', e.target.value as GameSettings['stateWordOverride'])}
                  className="min-h-[40px] px-2.5 rounded bg-[#080a16] border border-slate-600 text-[#f5efe0]"
                >
                  <option value="auto">Auto (Story only)</option>
                  <option value="on">Always Show</option>
                  <option value="off">Icons Only</option>
                </select>
              </label>
            </div>
          )}

          {tab === 'display' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="circuit-card rounded-xl p-3.5 flex flex-col gap-2">
                <span className="font-semibold text-[#f5c451]">Quality Tier</span>
                <select
                  value={settings.quality}
                  onChange={(e) => setField('quality', e.target.value as QualityTier)}
                  className="min-h-[40px] px-2.5 rounded bg-[#080a16] border border-slate-600 text-[#f5efe0]"
                >
                  <option value="auto">Auto (Dynamic Governor)</option>
                  <option value="high">High</option>
                  <option value="balanced">Balanced (60fps target)</option>
                  <option value="low">Low (Battery / Phone Safe)</option>
                </select>
              </label>

              <label className="circuit-card rounded-xl p-3.5 flex flex-col gap-2">
                <span className="font-semibold text-[#f5c451]">FPS Target</span>
                <select
                  value={settings.fpsTarget}
                  onChange={(e) => setField('fpsTarget', Number(e.target.value) as FpsTarget)}
                  className="min-h-[40px] px-2.5 rounded bg-[#080a16] border border-slate-600 text-[#f5efe0]"
                >
                  <option value={30}>30 FPS</option>
                  <option value={60}>60 FPS</option>
                  <option value={90}>90 FPS</option>
                  <option value={120}>120 FPS</option>
                  <option value={0}>Unlimited</option>
                </select>
              </label>

              <label className="circuit-card rounded-xl p-3.5 flex flex-col gap-1.5">
                <div className="flex justify-between">
                  <span>Resolution Scale</span>
                  <span className="font-mono-tabular">{Math.round(settings.resolutionScale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={1.0}
                  step={0.05}
                  value={settings.resolutionScale}
                  onChange={(e) => setField('resolutionScale', parseFloat(e.target.value))}
                />
              </label>

              <label className="circuit-card rounded-xl p-3.5 flex flex-col gap-1.5">
                <div className="flex justify-between">
                  <span>Brightness / Gamma</span>
                  <span className="font-mono-tabular">{settings.brightness.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.75}
                  max={1.5}
                  step={0.05}
                  value={settings.brightness}
                  onChange={(e) => setField('brightness', parseFloat(e.target.value))}
                />
              </label>

              <label className="circuit-card rounded-xl p-3.5 flex flex-col gap-1.5">
                <div className="flex justify-between">
                  <span>1st-Person FOV</span>
                  <span className="font-mono-tabular">{settings.fov}°</span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={90}
                  step={1}
                  value={settings.fov}
                  onChange={(e) => setField('fov', parseInt(e.target.value, 10))}
                />
              </label>

              <label className="circuit-card rounded-xl p-3.5 flex flex-col gap-1.5">
                <div className="flex justify-between">
                  <span>3rd-Person Distance</span>
                  <span className="font-mono-tabular">{settings.thirdPersonDist.toFixed(1)}m</span>
                </div>
                <input
                  type="range"
                  min={2.5}
                  max={6.0}
                  step={0.1}
                  value={settings.thirdPersonDist}
                  onChange={(e) => setField('thirdPersonDist', parseFloat(e.target.value))}
                />
              </label>

              <label className="circuit-card rounded-xl p-3.5 flex flex-col gap-1.5">
                <div className="flex justify-between">
                  <span>HUD Scale</span>
                  <span className="font-mono-tabular">{Math.round(settings.hudScale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.8}
                  max={1.3}
                  step={0.05}
                  value={settings.hudScale}
                  onChange={(e) => setField('hudScale', parseFloat(e.target.value))}
                />
              </label>

              <label className="circuit-card rounded-xl p-3.5 flex flex-col gap-1.5">
                <div className="flex justify-between">
                  <span>HUD Opacity</span>
                  <span className="font-mono-tabular">{Math.round(settings.hudOpacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={1.0}
                  step={0.05}
                  value={settings.hudOpacity}
                  onChange={(e) => setField('hudOpacity', parseFloat(e.target.value))}
                />
              </label>

              <label className="circuit-card rounded-xl p-3.5 flex items-center justify-between">
                <span>Head-Bob (1st Person)</span>
                <input type="checkbox" checked={settings.headBob} onChange={(e) => setField('headBob', e.target.checked)} className="w-5 h-5" />
              </label>

              <label className="circuit-card rounded-xl p-3.5 flex items-center justify-between">
                <span>High-Contrast HUD</span>
                <input type="checkbox" checked={settings.highContrastHud} onChange={(e) => setField('highContrastHud', e.target.checked)} className="w-5 h-5" />
              </label>

              <label className="circuit-card rounded-xl p-3.5 flex items-center justify-between">
                <span>Large Text (125%)</span>
                <input type="checkbox" checked={settings.largeText} onChange={(e) => setField('largeText', e.target.checked)} className="w-5 h-5" />
              </label>

              <label className="circuit-card rounded-xl p-3.5 flex items-center justify-between">
                <span>Reduce Motion</span>
                <input type="checkbox" checked={settings.reduceMotion} onChange={(e) => setField('reduceMotion', e.target.checked)} className="w-5 h-5" />
              </label>
            </div>
          )}

          {tab === 'audio' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(
                [
                  ['masterVolume', 'Master Volume'],
                  ['musicVolume', 'Music & Ambience'],
                  ['heartbeatVolume', 'Heartbeat Volume'],
                  ['voiceVolume', 'Kael Voice Volume'],
                  ['sfxVolume', 'SFX Volume'],
                ] as [keyof GameSettings, string][]
              ).map(([k, label]) => (
                <label key={k} className="circuit-card rounded-xl p-3.5 flex flex-col gap-1.5">
                  <div className="flex justify-between">
                    <span>{label}</span>
                    <span className="font-mono-tabular">{Math.round((settings[k] as number) * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={settings[k] as number}
                    onChange={(e) => setField(k, parseFloat(e.target.value) as GameSettings[typeof k])}
                  />
                </label>
              ))}

              <label className="circuit-card rounded-xl p-3.5 flex items-center justify-between">
                <span>Mute All Audio</span>
                <input type="checkbox" checked={settings.muted} onChange={(e) => setField('muted', e.target.checked)} className="w-5 h-5" />
              </label>

              <label className="circuit-card rounded-xl p-3.5 flex items-center justify-between">
                <span>Mono Audio</span>
                <input type="checkbox" checked={settings.monoAudio} onChange={(e) => setField('monoAudio', e.target.checked)} className="w-5 h-5" />
              </label>

              <label className="circuit-card rounded-xl p-3.5 flex items-center justify-between">
                <span>Voice Subtitles</span>
                <input type="checkbox" checked={settings.subtitles} onChange={(e) => setField('subtitles', e.target.checked)} className="w-5 h-5" />
              </label>

              <label className="circuit-card rounded-xl p-3.5 flex items-center justify-between">
                <span>Subtitle Direction Arrows (◀ ▶ ▲ ▼)</span>
                <input type="checkbox" checked={settings.subtitleDirection} onChange={(e) => setField('subtitleDirection', e.target.checked)} className="w-5 h-5" />
              </label>

              <label className="circuit-card rounded-xl p-3.5 flex flex-col gap-2">
                <span className="font-semibold text-[#f5c451]">Subtitle Size</span>
                <select
                  value={settings.subtitleSize}
                  onChange={(e) => setField('subtitleSize', e.target.value as 'normal' | 'large')}
                  className="min-h-[40px] px-2.5 rounded bg-[#080a16] border border-slate-600 text-[#f5efe0]"
                >
                  <option value="normal">Normal</option>
                  <option value="large">Large</option>
                </select>
              </label>
            </div>
          )}

          {tab === 'controls' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="circuit-card rounded-xl p-3.5 flex flex-col gap-1.5">
                  <div className="flex justify-between">
                    <span>Mouse Sensitivity</span>
                    <span className="font-mono-tabular">{settings.mouseSensitivity.toFixed(2)}</span>
                  </div>
                  <input type="range" min={0.3} max={2.5} step={0.05} value={settings.mouseSensitivity} onChange={(e) => setField('mouseSensitivity', parseFloat(e.target.value))} />
                </label>

                <label className="circuit-card rounded-xl p-3.5 flex flex-col gap-1.5">
                  <div className="flex justify-between">
                    <span>Gamepad Sensitivity</span>
                    <span className="font-mono-tabular">{settings.gamepadSensitivity.toFixed(2)}</span>
                  </div>
                  <input type="range" min={0.3} max={2.5} step={0.05} value={settings.gamepadSensitivity} onChange={(e) => setField('gamepadSensitivity', parseFloat(e.target.value))} />
                </label>

                <label className="circuit-card rounded-xl p-3.5 flex flex-col gap-1.5">
                  <div className="flex justify-between">
                    <span>Touch Look Sensitivity</span>
                    <span className="font-mono-tabular">{settings.touchSensitivity.toFixed(2)}</span>
                  </div>
                  <input type="range" min={0.3} max={2.5} step={0.05} value={settings.touchSensitivity} onChange={(e) => setField('touchSensitivity', parseFloat(e.target.value))} />
                </label>

                <label className="circuit-card rounded-xl p-3.5 flex flex-col gap-1.5">
                  <div className="flex justify-between">
                    <span>Gamepad Deadzone</span>
                    <span className="font-mono-tabular">{settings.gamepadDeadzone.toFixed(2)}</span>
                  </div>
                  <input type="range" min={0.05} max={0.35} step={0.01} value={settings.gamepadDeadzone} onChange={(e) => setField('gamepadDeadzone', parseFloat(e.target.value))} />
                </label>

                <label className="circuit-card rounded-xl p-3.5 flex items-center justify-between">
                  <span>Invert Look Y-Axis</span>
                  <input type="checkbox" checked={settings.invertY} onChange={(e) => setField('invertY', e.target.checked)} className="w-5 h-5" />
                </label>

                <button
                  type="button"
                  onClick={() => {
                    audioSynth.playUiClick();
                    onOpenTouchEditor();
                  }}
                  className="min-h-[44px] circuit-card rounded-xl p-3.5 flex items-center justify-center gap-2 text-[#22d3ee] font-semibold hover:border-[#22d3ee]"
                >
                  <Sliders className="w-4 h-4" />
                  <span>Open Touch Layout Editor</span>
                </button>
              </div>

              {/* Keyboard Remapping */}
              <div className="circuit-card rounded-xl p-4 space-y-2">
                <p className="font-semibold text-[#f5c451]">Keyboard Bindings (Click to Rebind)</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(Object.keys(KEY_LABELS) as Array<keyof KeyBindings>).map((action) => {
                    const code = settings.keyBindings[action];
                    const conflicts = (keyCounts.get(code)?.length || 0) > 1 && !(code === 'KeyX' && (action === 'swapShoulder' || action === 'leanRight'));
                    return (
                      <div key={action} className="flex items-center justify-between px-2.5 py-1.5 rounded bg-black/40 border border-slate-800">
                        <span className="text-xs text-slate-200">
                          {KEY_LABELS[action]}
                          {conflicts && <span className="text-amber-400 ml-1">(Conflict)</span>}
                        </span>
                        <button
                          type="button"
                          onClick={() => setListeningKey(action)}
                          className={`min-h-[34px] min-w-[72px] px-2 rounded text-xs font-mono-tabular border ${
                            listeningKey === action
                              ? 'border-[#f5c451] bg-[#f5c451]/20 text-[#f5c451]'
                              : 'border-slate-600 bg-slate-900 text-[#22d3ee]'
                          }`}
                        >
                          {listeningKey === action ? 'Press Key…' : formatKeyCode(code)}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'horror' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="circuit-card rounded-xl p-3.5 flex flex-col gap-2">
                <span className="font-semibold text-[#f5c451]">Jump-Scare Intensity</span>
                <select
                  value={settings.jumpScareIntensity}
                  onChange={(e) => setField('jumpScareIntensity', e.target.value as JumpScareLevel)}
                  className="min-h-[40px] px-2.5 rounded bg-[#080a16] border border-slate-600 text-[#f5efe0]"
                >
                  <option value="reduced">Reduced (Default — fair horror)</option>
                  <option value="full">Full (Intense audio/shake)</option>
                  <option value="off">Off (No sudden spikes)</option>
                </select>
              </label>

              <label className="circuit-card rounded-xl p-3.5 flex flex-col gap-1.5">
                <div className="flex justify-between">
                  <span>Screen Shake Intensity</span>
                  <span className="font-mono-tabular">{Math.round(settings.screenShake * 100)}%</span>
                </div>
                <input type="range" min={0} max={1} step={0.05} value={settings.screenShake} onChange={(e) => setField('screenShake', parseFloat(e.target.value))} />
              </label>

              <label className="circuit-card rounded-xl p-3.5 flex flex-col gap-1.5">
                <div className="flex justify-between">
                  <span>Rumble / Haptics Intensity</span>
                  <span className="font-mono-tabular">{Math.round(settings.rumbleIntensity * 100)}%</span>
                </div>
                <input type="range" min={0} max={1} step={0.05} value={settings.rumbleIntensity} onChange={(e) => setField('rumbleIntensity', parseFloat(e.target.value))} />
              </label>

              <label className="circuit-card rounded-xl p-3.5 flex items-center justify-between">
                <span>Heartbeat Screen-Edge Pulse</span>
                <input type="checkbox" checked={settings.edgePulse} onChange={(e) => setField('edgePulse', e.target.checked)} className="w-5 h-5" />
              </label>

              <label className="circuit-card rounded-xl p-3.5 flex items-center justify-between">
                <span>Hold-Breath Tap Rhythm Alternative</span>
                <input type="checkbox" checked={settings.holdBreathTapMode} onChange={(e) => setField('holdBreathTapMode', e.target.checked)} className="w-5 h-5" />
              </label>

              <label className="circuit-card rounded-xl p-3.5 flex items-center justify-between">
                <span>Photosensitivity Flashing Reduction</span>
                <input type="checkbox" checked={settings.flashingReduction} onChange={(e) => setField('flashingReduction', e.target.checked)} className="w-5 h-5" />
              </label>
            </div>
          )}

          {tab === 'system' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="min-h-[44px] circuit-card rounded-xl p-3 flex items-center justify-center gap-2 text-[#f5efe0] hover:border-[#22d3ee]"
                >
                  <Maximize className="w-4 h-4 text-[#22d3ee]" />
                  <span>Toggle Fullscreen</span>
                </button>

                <label className="circuit-card rounded-xl p-3 flex items-center justify-between">
                  <span>Show Performance HUD (F3)</span>
                  <input type="checkbox" checked={settings.showPerfHud} onChange={(e) => setField('showPerfHud', e.target.checked)} className="w-5 h-5" />
                </label>

                <label className="circuit-card rounded-xl p-3 flex items-center justify-between">
                  <span>Play Intro &amp; Preview on Boot</span>
                  <input type="checkbox" checked={settings.showIntroCards} onChange={(e) => setField('showIntroCards', e.target.checked)} className="w-5 h-5" />
                </label>

                <button
                  type="button"
                  onClick={() => {
                    audioSynth.playUiClick();
                    onReplayIntro();
                  }}
                  className="min-h-[44px] circuit-card rounded-xl p-3 text-[#22d3ee] font-medium hover:border-[#22d3ee]"
                >
                  Replay Intro &amp; Preview Card
                </button>
              </div>

              {/* Privacy Choices (lives cleanly inside Settings, never a corner button) */}
              <div className="circuit-card rounded-xl p-4 space-y-1.5 text-xs">
                <p className="font-semibold text-[#f5c451]">Privacy &amp; Data Storage</p>
                <p className="text-slate-300">
                  Sleeves: Dark Signal stores all settings, Cipher fragments, touch layouts, and mid-run checkpoints strictly in your browser&apos;s localStorage. Zero accounts, zero telemetry, zero ads, and zero cloud uploads.
                </p>
              </div>

              {/* Credits & Licence Note */}
              <div className="circuit-card rounded-xl p-4 space-y-1.5 text-xs">
                <p className="font-semibold text-[#f5c451]">Credits &amp; Non-Canon Notice</p>
                <p className="text-slate-300">
                  PLATINUM STUDIOZ · Original procedural Three.js geometry and WebAudio synthesis. Non-canon multiverse spin-off of The 5 Sleeves — canon, anime, and comic remain untouched.
                </p>
              </div>

              {/* Reset Controls */}
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    audioSynth.playUiClick();
                    onResetSettings();
                  }}
                  className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg circuit-card text-amber-300 hover:border-amber-400"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset Settings to Default</span>
                </button>

                {!confirmResetSave ? (
                  <button
                    type="button"
                    onClick={() => setConfirmResetSave(true)}
                    className="min-h-[44px] px-4 py-2 rounded-lg circuit-card text-red-400 hover:border-red-500"
                  >
                    Reset Save Progress
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        audioSynth.playUiClick();
                        onResetSave();
                        setConfirmResetSave(false);
                      }}
                      className="min-h-[44px] px-4 py-2 rounded-lg bg-red-600 text-white font-semibold"
                    >
                      Confirm Erase Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetSave(false)}
                      className="min-h-[44px] px-3 py-2 rounded-lg circuit-card text-slate-300"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
