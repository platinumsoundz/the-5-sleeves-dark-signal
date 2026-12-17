import React, { useEffect, useState } from 'react';
import { GamepadBrand, InputDeviceType } from '../types/game';
import { audioSynth } from '../systems/audioSynth';

interface StartupAndPreviewProps {
  mode: 'startup' | 'preview';
  reduceMotion: boolean;
  lastInput: InputDeviceType;
  gamepadBrand: GamepadBrand;
  onStartupDone: () => void;
  onPreviewDone: () => void;
  onSkipAll: () => void;
}

export const StartupAndPreview: React.FC<StartupAndPreviewProps> = ({
  mode,
  reduceMotion,
  lastInput,
  onStartupDone,
  onPreviewDone,
  onSkipAll,
}) => {
  const [phase, setPhase] = useState<'center' | 'corner' | 'pop'>('center');

  useEffect(() => {
    if (mode !== 'startup') return;
    if (reduceMotion) return; // Static card with Continue button
    const t = window.setTimeout(() => {
      onStartupDone();
    }, 1600);
    return () => window.clearTimeout(t);
  }, [mode, reduceMotion, onStartupDone]);

  useEffect(() => {
    if (mode !== 'preview') return;
    setPhase('center');
    const t1 = window.setTimeout(() => setPhase('corner'), 2800);
    const t2 = window.setTimeout(() => setPhase('pop'), 6500);
    const tEnd = window.setTimeout(() => onPreviewDone(), 29000);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(tEnd);
    };
  }, [mode, onPreviewDone]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      audioSynth.unlock();
      if (mode === 'startup' && !reduceMotion) {
        onStartupDone();
      } else if (mode === 'preview' && (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape')) {
        onPreviewDone();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, reduceMotion, onStartupDone, onPreviewDone]);

  const skipGlyph =
    lastInput === 'gamepad' ? 'A / Start' : lastInput === 'touch' ? 'Tap' : 'Space / Click';

  if (mode === 'startup') {
    return (
      <div
        onClick={() => {
          audioSynth.unlock();
          if (!reduceMotion) onStartupDone();
        }}
        className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#04050c] text-[#f5efe0] px-6 safe-area-pad cursor-pointer"
      >
        <div className="text-center max-w-md space-y-4">
          <p className="text-xs tracking-[0.28em] text-[#22d3ee]">A NON-CANON MULTIVERSE STORY</p>
          <h1 className="font-display text-3xl sm:text-4xl tracking-[0.18em] font-semibold text-[#f5efe0]">
            PLATINUM STUDIOZ
          </h1>
          <p className="text-xs text-slate-400">Tap or press any key to enable audio</p>
          {reduceMotion && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                audioSynth.unlock();
                onStartupDone();
              }}
              className="mt-4 min-h-[44px] px-6 py-2.5 rounded-lg bg-[#22d3ee] text-[#050711] font-semibold text-sm hover:bg-[#67e8f9] transition-colors"
            >
              Continue
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-40 flex flex-col justify-between pointer-events-auto p-6 safe-area-pad">
      {/* Subtle dark vignette overlay over live 3D vista */}
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-t from-[#060711]/85 via-transparent to-[#060711]/55" />

      <div className="relative z-10 flex items-start justify-between">
        <p className="text-xs tracking-widest text-slate-300/80">
          The 5 Sleeves · Non-Canon Multiverse Spin-Off
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              audioSynth.unlock();
              audioSynth.playUiClick();
              onPreviewDone();
            }}
            className="min-h-[44px] px-4 py-2 rounded-lg circuit-card text-xs font-medium text-[#f5efe0] hover:border-[#22d3ee] transition-colors whitespace-nowrap"
          >
            Skip ({skipGlyph})
          </button>
          <button
            type="button"
            onClick={() => {
              audioSynth.unlock();
              audioSynth.playUiClick();
              onSkipAll();
            }}
            className="min-h-[44px] px-4 py-2 rounded-lg circuit-card text-xs font-medium text-[#f5c451] hover:border-[#f5c451] transition-colors whitespace-nowrap"
          >
            Skip All
          </button>
        </div>
      </div>

      {/* Logo 1 text placeholder pattern: centre -> corner -> centre pop */}
      <div
        className={`relative z-10 transition-all duration-700 ${
          phase === 'corner'
            ? 'self-start text-left scale-75 origin-bottom-left'
            : 'self-center text-center scale-100'
        }`}
      >
        <p className="text-xs uppercase tracking-[0.22em] text-[#34d399] mb-2">
          Wind Spoke · Night One
        </p>
        <h2
          className={`font-display font-bold text-[#f5efe0] tracking-wider transition-transform duration-500 ${
            phase === 'pop' ? 'text-4xl sm:text-6xl' : 'text-3xl sm:text-5xl'
          }`}
        >
          Sleeves: Dark Signal
        </h2>
        <p className="mt-2 text-sm text-slate-300 max-w-lg mx-auto">
          Ajaye fell at the fifth tower. Darkness finished taking Kael. You cannot fight him — steal back the light in the dark.
        </p>
      </div>

      <div className="relative z-10 text-center text-xs text-slate-400">
        Loading Wind Settlement &amp; Procedural Synth…
      </div>
    </div>
  );
};
