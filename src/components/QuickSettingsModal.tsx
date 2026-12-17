import React, { useState } from 'react';
import { ExternalLink, Maximize, Sliders, X } from 'lucide-react';
import { FpsTarget, GameSettings, QualityTier } from '../types/game';
import { audioSynth } from '../systems/audioSynth';

interface QuickSettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onOpenTouchEditor: () => void;
  onExitToTitle: () => void;
  onClose: () => void;
}

/**
 * Exact Quick Settings order:
 * 1. Return to Guild
 * 2. Exit to Title (confirm)
 * 3. Performance (quality, FPS target, Perf HUD)
 * 4. Audio (master, music, heartbeat, voice, SFX, mute)
 * 5. Display & Controls (camera, sensitivity, invert Y, reduce motion, large text, fullscreen, touch editor, rumble)
 */
export const QuickSettingsModal: React.FC<QuickSettingsModalProps> = ({
  settings,
  onChange,
  onOpenTouchEditor,
  onExitToTitle,
  onClose,
}) => {
  const [confirmExit, setConfirmExit] = useState(false);

  const setField = <K extends keyof GameSettings>(key: K, val: GameSettings[K]) => {
    onChange({ ...settings, [key]: val });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 safe-area-pad bg-black/80">
      <div className="w-full max-w-2xl max-h-[90vh] circuit-panel rounded-2xl p-5 flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-700/60 pb-3 mb-4">
          <div>
            <p className="text-xs text-[#22d3ee]">A non-canon multiverse story</p>
            <h2 className="font-display text-xl font-bold text-[#f5efe0]">Quick Settings</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              audioSynth.playUiClick();
              onClose();
            }}
            aria-label="Close Quick Settings"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg circuit-card text-[#f5efe0]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto custom-scroll space-y-4 pr-1 text-xs sm:text-sm">
          {/* 1. Return to Guild & 2. Exit to Title */}
          <div className="flex flex-wrap gap-2.5">
            <a
              href="https://guild-world.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg circuit-card text-[#f5efe0] hover:border-[#22d3ee]"
            >
              <span>Return to Guild</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#22d3ee]" />
            </a>

            {!confirmExit ? (
              <button
                type="button"
                onClick={() => setConfirmExit(true)}
                className="min-h-[44px] px-4 py-2 rounded-lg circuit-card text-amber-300 hover:border-amber-400"
              >
                Exit to Title
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    audioSynth.playUiClick();
                    onExitToTitle();
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-red-600 text-white font-semibold"
                >
                  Confirm Exit
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmExit(false)}
                  className="min-h-[44px] px-3 py-2 rounded-lg circuit-card text-slate-300"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          {/* 3. Performance */}
          <div className="circuit-card rounded-xl p-3.5 space-y-3">
            <h3 className="font-semibold text-[#f5c451]">Performance</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs text-slate-300">Quality</span>
                <select
                  value={settings.quality}
                  onChange={(e) => setField('quality', e.target.value as QualityTier)}
                  className="min-h-[40px] px-2 rounded bg-[#080a16] border border-slate-600 text-[#f5efe0]"
                >
                  <option value="auto">Auto</option>
                  <option value="high">High</option>
                  <option value="balanced">Balanced</option>
                  <option value="low">Low</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs text-slate-300">FPS Target</span>
                <select
                  value={settings.fpsTarget}
                  onChange={(e) => setField('fpsTarget', Number(e.target.value) as FpsTarget)}
                  className="min-h-[40px] px-2 rounded bg-[#080a16] border border-slate-600 text-[#f5efe0]"
                >
                  <option value={30}>30</option>
                  <option value={60}>60</option>
                  <option value="90">90</option>
                  <option value={120}>120</option>
                  <option value={0}>Unlimited</option>
                </select>
              </label>
            </div>
            <label className="flex items-center justify-between">
              <span>Show FPS / Performance HUD</span>
              <input type="checkbox" checked={settings.showPerfHud} onChange={(e) => setField('showPerfHud', e.target.checked)} className="w-5 h-5" />
            </label>
          </div>

          {/* 4. Audio */}
          <div className="circuit-card rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-[#f5c451]">Audio</h3>
              <label className="flex items-center gap-2 text-xs">
                <span>Mute</span>
                <input type="checkbox" checked={settings.muted} onChange={(e) => setField('muted', e.target.checked)} className="w-4 h-4" />
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              {(
                [
                  ['masterVolume', 'Master'],
                  ['musicVolume', 'Music'],
                  ['heartbeatVolume', 'Heartbeat'],
                  ['voiceVolume', 'Voice'],
                  ['sfxVolume', 'SFX'],
                ] as [keyof GameSettings, string][]
              ).map(([k, lbl]) => (
                <label key={k} className="flex flex-col gap-1">
                  <div className="flex justify-between">
                    <span>{lbl}</span>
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
            </div>
          </div>

          {/* 5. Display & Controls */}
          <div className="circuit-card rounded-xl p-3.5 space-y-3">
            <h3 className="font-semibold text-[#f5c451]">Display &amp; Controls</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="flex flex-col gap-1">
                <span>Camera Default</span>
                <select
                  value={settings.cameraDefault}
                  onChange={(e) => setField('cameraDefault', e.target.value as 'third' | 'first')}
                  className="min-h-[40px] px-2 rounded bg-[#080a16] border border-slate-600 text-[#f5efe0]"
                >
                  <option value="third">Third Person</option>
                  <option value="first">First Person</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <div className="flex justify-between">
                  <span>Mouse Sensitivity</span>
                  <span className="font-mono-tabular">{settings.mouseSensitivity.toFixed(2)}</span>
                </div>
                <input type="range" min={0.3} max={2.5} step={0.05} value={settings.mouseSensitivity} onChange={(e) => setField('mouseSensitivity', parseFloat(e.target.value))} />
              </label>

              <label className="flex flex-col gap-1">
                <div className="flex justify-between">
                  <span>Controller Rumble</span>
                  <span className="font-mono-tabular">{Math.round(settings.rumbleIntensity * 100)}%</span>
                </div>
                <input type="range" min={0} max={1} step={0.05} value={settings.rumbleIntensity} onChange={(e) => setField('rumbleIntensity', parseFloat(e.target.value))} />
              </label>

              <label className="flex items-center justify-between">
                <span>Invert Y</span>
                <input type="checkbox" checked={settings.invertY} onChange={(e) => setField('invertY', e.target.checked)} className="w-5 h-5" />
              </label>

              <label className="flex items-center justify-between">
                <span>Reduce Motion</span>
                <input type="checkbox" checked={settings.reduceMotion} onChange={(e) => setField('reduceMotion', e.target.checked)} className="w-5 h-5" />
              </label>

              <label className="flex items-center justify-between">
                <span>Large Text</span>
                <input type="checkbox" checked={settings.largeText} onChange={(e) => setField('largeText', e.target.checked)} className="w-5 h-5" />
              </label>

              <button
                type="button"
                onClick={() => {
                  if (!document.fullscreenElement) void document.documentElement.requestFullscreen?.().catch(() => {});
                  else void document.exitFullscreen?.().catch(() => {});
                }}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-black/40 border border-slate-600 text-[#f5efe0]"
              >
                <Maximize className="w-3.5 h-3.5 text-[#22d3ee]" />
                <span>Fullscreen</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  audioSynth.playUiClick();
                  onOpenTouchEditor();
                }}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-black/40 border border-slate-600 text-[#22d3ee]"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Touch Layout Editor</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
