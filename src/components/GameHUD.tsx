import React, { useEffect, useState } from 'react';
import {
  Camera,
  Ear,
  Eye,
  EyeOff,
  Flashlight,
  Pause,
  Radio,
  Wind,
} from 'lucide-react';
import { DIFFICULTIES, ELEMENTS, ElementType, GameSettings, HudSnapshot } from '../types/game';
import { getActionGlyph, InputManager } from '../systems/inputManager';
import { audioSynth } from '../systems/audioSynth';

interface GameHUDProps {
  hud: HudSnapshot;
  settings: GameSettings;
  element: ElementType;
  difficulty: GameSettings['difficulty'];
  inputManager: InputManager;
  onPause: () => void;
  onToggleCamera: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  settings,
  element,
  difficulty,
  inputManager,
  onPause,
  onToggleCamera,
}) => {
  const [objectiveOverlay, setObjectiveOverlay] = useState(false);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);

  useEffect(() => {
    const check = () => {
      setIsPortraitMobile(window.innerWidth < 768 && window.innerHeight > window.innerWidth);
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    const kd = (e: KeyboardEvent) => {
      if (e.code === settings.keyBindings.objectiveOverlay) {
        e.preventDefault();
        setObjectiveOverlay(true);
      }
    };
    const ku = (e: KeyboardEvent) => {
      if (e.code === settings.keyBindings.objectiveOverlay) {
        setObjectiveOverlay(false);
      }
    };
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    return () => {
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
    };
  }, [settings.keyBindings.objectiveOverlay]);

  const g = (a: Parameters<typeof getActionGlyph>[0]) =>
    getActionGlyph(a, hud.lastInput, hud.gamepadBrand, settings.keyBindings);

  const elemMeta = ELEMENTS[element];
  const diffCfg = DIFFICULTIES[difficulty];
  const showStateWord =
    settings.stateWordOverride === 'on' ||
    (settings.stateWordOverride === 'auto' && diffCfg.showStateWord);

  const touchActive = hud.lastInput === 'touch';
  const signalColor =
    hud.signalLevel >= 70 ? '#ef4444' : hud.signalLevel >= 35 ? '#f59e0b' : '#34d399';
  const signalWord =
    hud.signalLevel >= 70 ? 'HIGH' : hud.signalLevel >= 35 ? 'MED' : 'LOW';

  const padClass = settings.highContrastHud
    ? 'bg-black/95 border border-white/50'
    : 'bg-[#080b18]/80 border border-slate-700/60';

  return (
    <div
      style={{
        opacity: settings.hudOpacity,
        fontSize: `${settings.hudScale * 100}%`,
      }}
      className="pointer-events-none fixed inset-0 z-20 safe-area-pad flex flex-col justify-between p-3 sm:p-4"
    >
      {/* Heartbeat Edge Pulse (toggleable) */}
      {settings.edgePulse && hud.heartbeatIntensity > 0.05 && (
        <div
          style={{
            boxShadow: `inset 0 0 ${Math.round(45 + hud.heartbeatIntensity * 90)}px rgba(220, 38, 38, ${
              hud.heartbeatIntensity * 0.45
            })`,
          }}
          className="pointer-events-none fixed inset-0 z-10 transition-shadow duration-150"
        />
      )}

      {/* Capture Static Corruption */}
      {hud.captureCorruption > 0 && (
        <div
          style={{ opacity: hud.captureCorruption }}
          className="pointer-events-none fixed inset-0 z-40 bg-gradient-to-b from-red-950/90 via-black/95 to-red-900/90 flex items-center justify-center"
        >
          <p className="font-display text-2xl sm:text-3xl tracking-widest text-red-400">
            SIGNAL LOST
          </p>
        </div>
      )}

      {/* Non-blocking portrait rotation hint on phones */}
      {isPortraitMobile && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-30 px-3 py-1 rounded bg-black/75 border border-amber-400/40 text-[10px] text-amber-200 whitespace-nowrap">
          Rotate device to landscape for best play
        </div>
      )}

      {/* TOP ROW: Top-Left Objective/Lanterns · Top-Center Kael Eye/Sense · Top-Right Pause/Camera/Perf */}
      <div className="relative z-20 flex items-start justify-between gap-2">
        {/* TOP-LEFT */}
        <div className={`rounded-lg px-3 py-2 max-w-[40vw] sm:max-w-xs ${padClass}`}>
          <p className="text-[11px] sm:text-xs font-medium text-[#f5efe0] leading-snug">
            {hud.objectiveText}
          </p>
          <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px]">
            {/* Soul Lantern icons */}
            <div className="flex items-center gap-1" title="Soul Lanterns">
              {Array.from({ length: hud.lanternsTotal }).map((_, i) => {
                const banked = i < hud.lanternsBanked;
                const carried = !banked && i < hud.lanternsBanked + hud.lanternsCarried;
                return (
                  <span
                    key={i}
                    className={`w-3 h-3 rounded-sm border ${
                      banked
                        ? 'bg-[#ffe4b5] border-[#f5c451]'
                        : carried
                        ? 'bg-[#f5c451]/70 border-[#ffe4b5] animate-signal'
                        : 'bg-transparent border-slate-500'
                    }`}
                  />
                );
              })}
              <span className="font-mono-tabular text-slate-300 ml-0.5">
                {hud.lanternsBanked}/{hud.lanternsTotal}
              </span>
            </div>
            <span className="text-slate-500">·</span>
            <span className="text-[#34d399] font-mono-tabular">
              Relays {hud.relaysRestored}/{hud.relaysTotal}
            </span>
            <span className="text-slate-500">·</span>
            <span className={`${hud.survivorPanic ? 'text-red-400' : 'text-slate-300'} font-mono-tabular`}>
              Surv {hud.survivorsRescued}/2
            </span>
          </div>
        </div>

        {/* TOP-CENTRE: Kael Eye-fill + Sense Indicator + Directional Compass Ticks */}
        <div className="flex flex-col items-center gap-1">
          <div className={`rounded-lg px-3 py-1.5 flex items-center gap-2.5 ${padClass}`}>
            {/* Eye Fill */}
            <div className="relative flex items-center gap-1.5">
              <Eye className={`w-4 h-4 ${hud.kaelEyeFill > 0.5 ? 'text-red-400' : 'text-slate-400'}`} />
              <div className="w-14 h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  style={{ width: `${Math.round(hud.kaelEyeFill * 100)}%` }}
                  className="h-full bg-red-500 transition-all duration-75"
                />
              </div>
            </div>

            {/* Active Alerting Sense Icon */}
            {settings.senseIndicator && hud.kaelAlertSense !== 'none' && (
              <div className="flex items-center gap-1 text-[11px] text-amber-300">
                {hud.kaelAlertSense === 'sound' && <Ear className="w-3.5 h-3.5" />}
                {hud.kaelAlertSense === 'light' && <Eye className="w-3.5 h-3.5 text-red-400" />}
                {hud.kaelAlertSense === 'signal' && <Radio className="w-3.5 h-3.5 text-[#22d3ee]" />}
                <span>{hud.kaelAlertSense.toUpperCase()}</span>
              </div>
            )}

            {showStateWord && (
              <span className="text-[11px] font-semibold tracking-wider text-red-300">
                {hud.kaelState}
              </span>
            )}
          </div>

          {/* Signal Compass Strip for revealed lantern / haven / vibration ticks */}
          {hud.revealedTicks.length > 0 && (
            <div className="relative w-44 sm:w-56 h-4 rounded bg-[#080b18]/75 border border-slate-700/50 overflow-hidden">
              <div className="absolute left-1/2 top-0 bottom-0 w-px bg-slate-500/50" />
              {hud.revealedTicks.map((tick) => {
                const clampedPct = 50 + (Math.max(-90, Math.min(90, tick.relDeg)) / 90) * 45;
                const color =
                  tick.kind === 'haven'
                    ? '#f5c451'
                    : tick.kind === 'kael_ripple'
                    ? '#ef4444'
                    : '#ffe4b5';
                return (
                  <div
                    key={tick.id}
                    style={{ left: `${clampedPct}%`, backgroundColor: color }}
                    className="absolute top-0.5 w-2 h-3 -translate-x-1/2 rounded-xs"
                    title={`${tick.kind} (${tick.dist}m)`}
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* TOP-RIGHT: Pause, Camera Toggle, Optional Perf HUD (only when enabled) */}
        <div className="flex flex-col items-end gap-1.5 pointer-events-auto">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                audioSynth.playUiClick();
                onToggleCamera();
              }}
              aria-label="Toggle Camera Perspective"
              className={`min-h-[44px] min-w-[44px] px-2.5 rounded-lg flex items-center gap-1.5 text-xs text-[#f5efe0] hover:border-[#22d3ee] ${padClass}`}
            >
              <Camera className="w-4 h-4 text-[#22d3ee]" />
              <span className="hidden sm:inline">{hud.cameraMode === 'third' ? '3rd' : '1st'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                audioSynth.playUiClick();
                onPause();
              }}
              aria-label="Pause Game"
              className={`min-h-[44px] min-w-[44px] px-2.5 rounded-lg flex items-center justify-center text-[#f5efe0] hover:border-[#22d3ee] ${padClass}`}
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          {settings.showPerfHud && (
            <div className="px-2.5 py-1 rounded bg-black/80 border border-slate-700 text-[10px] font-mono-tabular text-[#22d3ee] pointer-events-none">
              {hud.perfStats.fps} FPS · {hud.perfStats.frameMs}ms · {hud.perfStats.tier.toUpperCase()}
            </div>
          )}
        </div>
      </div>

      {/* CENTER NOTIFICATIONS: Tutorial Hint / Status Banner / Tab Objective Overlay */}
      <div className="relative z-20 flex flex-col items-center gap-2 my-auto pointer-events-none">
        {hud.statusBanner && (
          <div className="px-4 py-1.5 rounded-lg bg-[#0b0e20]/90 border border-[#f5c451]/60 text-xs sm:text-sm font-medium text-[#f5efe0] text-center max-w-md">
            {hud.statusBanner}
          </div>
        )}
        {hud.tutorialHint && (
          <div className="px-3.5 py-1.5 rounded-lg bg-black/80 border border-[#22d3ee]/40 text-xs text-[#22d3ee] text-center max-w-md">
            {hud.tutorialHint}
          </div>
        )}
        {objectiveOverlay && (
          <div className="circuit-panel rounded-xl p-4 w-full max-w-md text-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-700/60 pb-2">
              <p className="font-semibold text-[#f5c451]">Night Telemetry &amp; Blueprint A Bearing</p>
              <span className="font-mono-tabular text-slate-300">
                {String(hud.elapsedMinutes).padStart(2, '0')}:{String(hud.elapsedSeconds).padStart(2, '0')}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
              <div className="space-y-1.5 text-[11px] text-slate-200">
                <p>Haven Safe Zone: <span className="text-[#f5c451]">{hud.inHaven ? 'Inside' : 'Outside'}</span></p>
                <p>Relays Restored: <span className="text-[#34d399] font-mono-tabular">{hud.relaysRestored}/{hud.relaysTotal}</span></p>
                <p>Survivors: {hud.survivorsRescued} rescued · {hud.survivorsFollowing} following · {hud.survivorsTaken} taken</p>
                <p>Wind Drift: {hud.windAngleDeg}° ({Math.round(hud.windStrength * 100)}%)</p>
                <p className="text-[10px] text-slate-400 pt-1">
                  Landmarks: Wind Tower stands North (0°) beyond the mill; Spirit Tower glows WNW.
                </p>
              </div>

              {/* Blueprint A 5-Spoke Atlas Orientation Schematic */}
              <div className="flex flex-col items-center bg-[#060914]/90 border border-slate-700/60 rounded-lg p-2">
                <svg viewBox="0 0 140 140" className="w-32 h-32" aria-label="Blueprint A Five Spokes Atlas">
                  {/* Outer disc & tower ring & settlement ring */}
                  <circle cx="70" cy="70" r="62" fill="none" stroke="#334155" strokeWidth="1" strokeDasharray="3 3" />
                  <circle cx="70" cy="70" r="42" fill="none" stroke="#475569" strokeWidth="0.9" />
                  <circle cx="70" cy="70" r="10" fill="#0f172a" stroke="#94a3b8" strokeWidth="1" />
                  <text x="70" y="72.5" textAnchor="middle" fill="#cbd5e1" fontSize="6" fontWeight="bold">YARD</text>

                  {/* 5 Spokes: Wind 0 (top), Water 72, Earth 144, Fire 216, Dark 288 */}
                  {[
                    { deg: 0, label: 'WIND 0°', color: '#34d399', active: true },
                    { deg: 72, label: 'WATER', color: '#38bdf8', active: false },
                    { deg: 144, label: 'EARTH', color: '#d97706', active: false },
                    { deg: 216, label: 'FIRE', color: '#ef4444', active: false },
                    { deg: 288, label: 'DARK', color: '#991b1b', active: false },
                  ].map((sp) => {
                    const rad = ((sp.deg - 90) * Math.PI) / 180;
                    const x2 = 70 + Math.cos(rad) * 58;
                    const y2 = 70 + Math.sin(rad) * 58;
                    const sx = 70 + Math.cos(rad) * 42;
                    const sy = 70 + Math.sin(rad) * 42;
                    const lx = 70 + Math.cos(rad) * 51;
                    const ly = 70 + Math.sin(rad) * 51;
                    return (
                      <g key={sp.label}>
                        <line x1="70" y1="70" x2={x2} y2={y2} stroke={sp.color} strokeOpacity={sp.active ? 0.95 : 0.4} strokeWidth={sp.active ? 1.8 : 1} />
                        <circle cx={sx} cy={sy} r={sp.active ? 4.2 : 2.5} fill={sp.color} fillOpacity={sp.active ? 1 : 0.65} />
                        <text x={lx} y={ly - 4} textAnchor="middle" fill={sp.color} fontSize="5.5" fontWeight={sp.active ? 'bold' : 'normal'}>
                          {sp.label}
                        </text>
                      </g>
                    );
                  })}

                  {/* Spirit Tower marker (WNW bearing) */}
                  <circle cx="28" cy="36" r="3" fill="#c4b5fd" />
                  <text x="24" y="29" textAnchor="middle" fill="#c4b5fd" fontSize="5.2">SPIRIT</text>
                </svg>
                <span className="text-[9px] text-slate-400">Blueprint A Disc · You are at Wind Spoke</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM ROW: Positioned ABOVE touch joystick/buttons when touch is active */}
      <div
        className={`relative z-20 flex items-end justify-between gap-3 ${
          touchActive ? 'mb-36 sm:mb-32' : 'mb-1'
        }`}
      >
        {/* BOTTOM-LEFT: Vitals Cluster (Stamina, Energy, Fatigue, Signal, Possession in Hunt) */}
        <div className={`rounded-xl p-2.5 w-44 sm:w-52 space-y-1.5 ${padClass}`}>
          {hud.huntActive && (
            <div>
              <div className="flex justify-between text-[10px] font-semibold text-red-400">
                <span>POSSESSION</span>
                <span className="font-mono-tabular">{hud.possession}%</span>
              </div>
              <div className="h-2 rounded bg-black/80 overflow-hidden border border-red-800/70">
                <div
                  style={{ width: `${hud.possession}%` }}
                  className="h-full bg-red-600 transition-all duration-100"
                />
              </div>
            </div>
          )}

          {/* Signal Meter (color + text label, never color alone) */}
          <div>
            <div className="flex justify-between text-[10px] font-semibold">
              <span className="text-slate-300">SIGNAL</span>
              <span style={{ color: signalColor }} className="font-mono-tabular">
                {hud.signalTrailMasked ? 'MASKED' : `${signalWord} ${hud.signalLevel}%`}
              </span>
            </div>
            <div className="h-1.5 rounded bg-slate-800 overflow-hidden">
              <div
                style={{ width: `${hud.signalLevel}%`, backgroundColor: signalColor }}
                className="h-full transition-all duration-100"
              />
            </div>
          </div>

          {/* Stamina */}
          <div>
            <div className="flex justify-between text-[10px] text-slate-300">
              <span>STAMINA {hud.staminaLocked ? '(WINDED)' : ''}</span>
              <span className="font-mono-tabular">{hud.stamina}%</span>
            </div>
            <div className="h-1.5 rounded bg-slate-800 overflow-hidden">
              <div
                style={{ width: `${hud.stamina}%` }}
                className={`h-full ${hud.staminaLocked ? 'bg-amber-600' : 'bg-[#f5efe0]'}`}
              />
            </div>
          </div>

          {/* Energy & Fatigue */}
          <div>
            <div className="flex justify-between text-[10px]">
              <span style={{ color: elemMeta.color }}>
                {elemMeta.name.toUpperCase()} ENERGY
              </span>
              <span className="font-mono-tabular text-slate-300">
                {hud.energy}% {hud.fatigue > 60 ? `· FATIGUE ${hud.fatigue}%` : ''}
              </span>
            </div>
            <div className="h-1.5 rounded bg-slate-800 overflow-hidden">
              <div
                style={{ width: `${hud.energy}%`, backgroundColor: elemMeta.color }}
                className="h-full"
              />
            </div>
            {hud.spiritRestLock && (
              <p className="text-[10px] text-amber-300 mt-0.5">Your spirit needs rest</p>
            )}
          </div>
        </div>

        {/* BOTTOM-CENTRE: Subtitles, Interact Prompt + Hold Ring, Hold-Breath, Consumables */}
        <div className="flex flex-col items-center gap-2 max-w-xs sm:max-w-md text-center">
          {/* Subtitles for Kael Voice */}
          {settings.subtitles && hud.subtitle && (
            <div
              className={`px-3 py-1.5 rounded-lg bg-black/85 border border-red-900/50 ${
                settings.subtitleSize === 'large' ? 'text-sm' : 'text-xs'
              }`}
            >
              <p className="text-red-200 font-medium">
                {settings.subtitleDirection && (
                  <span className="text-red-400 mr-1.5 font-mono-tabular">
                    [{hud.subtitle.dirArrow} {hud.subtitle.distLabel}]
                  </span>
                )}
                &ldquo;{hud.subtitle.text}&rdquo;
              </p>
              {hud.subtitle.whisper && (
                <p className="text-[11px] text-slate-400 italic mt-0.5">
                  ({hud.subtitle.whisper})
                </p>
              )}
            </div>
          )}

          {/* Hold-breath wardrobe meter */}
          {hud.holdBreathNeeded && (
            <div className="px-3 py-1.5 rounded-lg bg-black/90 border border-amber-400/60 w-52">
              <p className="text-[11px] font-semibold text-amber-200 mb-1">
                {settings.holdBreathTapMode ? `Tap ${g('holdBreath')}` : `Hold ${g('holdBreath')}`} — Hold Breath
              </p>
              <div className="h-2 rounded bg-slate-800 overflow-hidden">
                <div
                  style={{ width: `${Math.round(hud.holdBreathProgress * 100)}%` }}
                  className={`h-full ${hud.holdBreathWarning ? 'bg-red-500' : 'bg-[#22d3ee]'}`}
                />
              </div>
            </div>
          )}

          {/* Interact prompt + hold ring */}
          {hud.interactPrompt && (
            <div className={`rounded-lg px-3.5 py-2 ${padClass}`}>
              <div className="flex items-center justify-center gap-2 text-xs font-semibold text-[#f5efe0]">
                <span className="px-1.5 py-0.5 rounded bg-[#22d3ee]/20 border border-[#22d3ee] text-[#22d3ee] font-mono-tabular">
                  {g('interact')}
                </span>
                <span>{hud.interactPrompt}</span>
              </div>
              {hud.interactRisk && (
                <p className="text-[10px] text-slate-300 mt-0.5">{hud.interactRisk}</p>
              )}
              {hud.interactHoldProgress > 0 && (
                <div className="mt-1.5 h-1.5 rounded bg-slate-800 overflow-hidden">
                  <div
                    style={{ width: `${Math.round(hud.interactHoldProgress * 100)}%` }}
                    className="h-full bg-[#34d399]"
                  />
                </div>
              )}
            </div>
          )}

          {/* Consumables strip */}
          {(hud.consumables.signalTonic > 0 || hud.consumables.quietCloth > 0 || hud.consumables.quietClothArmed) && (
            <div className="flex items-center gap-2 text-[11px] bg-black/75 border border-slate-700/60 px-3 py-1 rounded-lg">
              {hud.consumables.signalTonic > 0 && (
                <span className="text-[#22d3ee]">
                  [{g('consumable1')}] Tonic x{hud.consumables.signalTonic}
                </span>
              )}
              {(hud.consumables.quietCloth > 0 || hud.consumables.quietClothArmed) && (
                <span className="text-[#f5c451]">
                  [{g('consumable2')}] {hud.consumables.quietClothArmed ? 'Cloth ARMED' : `Cloth x${hud.consumables.quietCloth}`}
                </span>
              )}
            </div>
          )}

          {/* Pointer lock reminder for desktop mouse */}
          {!touchActive && !inputManager.isPointerLocked() && hud.lastInput === 'keyboard' && (
            <p className="text-[10px] text-slate-400">Click scene to lock mouse look · Esc pauses</p>
          )}
        </div>

        {/* BOTTOM-RIGHT: Element Abilities, Torch, Concealment Eye, Wind Arrow */}
        <div className={`rounded-xl p-2.5 w-44 sm:w-52 space-y-1.5 text-[11px] ${padClass}`}>
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 font-semibold">
              {hud.concealment === 'hidden' ? (
                <EyeOff className="w-3.5 h-3.5 text-[#34d399]" />
              ) : (
                <Eye
                  className={`w-3.5 h-3.5 ${
                    hud.concealment === 'partial' ? 'text-amber-300' : 'text-red-400'
                  }`}
                />
              )}
              <span className="capitalize">{hud.inHaven ? 'Haven Safe' : hud.concealment}</span>
            </span>

            <span className="inline-flex items-center gap-1 text-slate-300" title="Wind direction">
              <Wind className="w-3.5 h-3.5 text-[#34d399]" />
              <span
                style={{ transform: `rotate(${hud.windAngleDeg}deg)` }}
                className="inline-block text-xs"
              >
                ↑
              </span>
            </span>
          </div>

          <div className="flex items-center justify-between text-slate-300">
            <span className="inline-flex items-center gap-1">
              <Flashlight className={`w-3.5 h-3.5 ${hud.torchOn ? 'text-[#ffe4b5]' : 'text-slate-500'}`} />
              <span>Torch ({g('torch')})</span>
            </span>
            <span className={hud.torchOn ? 'text-[#ffe4b5] font-semibold' : 'text-slate-500'}>
              {hud.torchOn ? 'ON' : 'OFF'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 pt-0.5 text-[10px]">
            <div className="px-2 py-1 rounded bg-black/50 border border-slate-700/60">
              <div className="flex justify-between">
                <span style={{ color: elemMeta.color }}>{g('ability1')}</span>
                <span className="font-mono-tabular text-slate-300">
                  {hud.ability1Active > 0
                    ? `${hud.ability1Active}s`
                    : hud.ability1Cooldown > 0
                    ? `${hud.ability1Cooldown}s`
                    : 'RDY'}
                </span>
              </div>
              <p className="truncate text-slate-300">{elemMeta.primaryName}</p>
            </div>
            <div className="px-2 py-1 rounded bg-black/50 border border-slate-700/60">
              <div className="flex justify-between">
                <span style={{ color: elemMeta.color }}>{g('ability2')}</span>
                <span className="font-mono-tabular text-slate-300">
                  {hud.ability2Cooldown > 0 ? `${hud.ability2Cooldown}s` : 'RDY'}
                </span>
              </div>
              <p className="truncate text-slate-300">{elemMeta.secondaryName}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
