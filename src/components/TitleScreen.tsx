import React from 'react';
import { BookOpen, Cpu, ExternalLink, Play, Settings } from 'lucide-react';
import { audioSynth } from '../systems/audioSynth';

interface TitleScreenProps {
  hasCheckpoint: boolean;
  unlockedFragmentCount: number;
  onPlay: () => void;
  onResumeCheckpoint: () => void;
  onHowToPlay: () => void;
  onCipherFragments: () => void;
  onSettings: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasCheckpoint,
  unlockedFragmentCount,
  onPlay,
  onResumeCheckpoint,
  onHowToPlay,
  onCipherFragments,
  onSettings,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between p-5 sm:p-8 safe-area-pad bg-gradient-to-r from-[#060711]/92 via-[#060711]/65 to-transparent overflow-y-auto custom-scroll">
      {/* Top Bar: Brand + Non-canon label + Guild Link */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.22em] text-[#22d3ee] font-medium">
            A non-canon multiverse story
          </p>
          <p className="text-xs text-slate-400 mt-0.5">
            The 5 Sleeves Universe · Blueprint A
          </p>
        </div>

        <a
          href="https://guild-world.vercel.app"
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => audioSynth.playUiClick()}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg circuit-card text-xs font-medium text-[#f5efe0] hover:border-[#22d3ee] transition-colors whitespace-nowrap"
        >
          <span>Return to Guild</span>
          <ExternalLink className="w-3.5 h-3.5 text-[#22d3ee]" />
        </a>
      </div>

      {/* Main Title & Divergence Intro */}
      <div className="my-auto py-6 max-w-2xl space-y-6">
        <div className="space-y-2">
          <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-wide text-[#f5efe0] [text-wrap:balance]">
            Sleeves: Dark Signal
          </h1>
          <p className="text-sm sm:text-base text-[#f5c451]">
            Stealth Survival Horror · Solo Operative Night
          </p>
        </div>

        <div className="circuit-panel rounded-xl p-4 sm:p-5 space-y-2.5 text-xs sm:text-sm leading-relaxed text-slate-200">
          <p>
            In canon Ajaye stops Kael. In <span className="text-[#f5c451] font-medium">this timeline</span> she failed. At the final tower Cipher&apos;s merge broke halfway: Darkness finished taking Kael, leaving a full demon wearing Kael&apos;s shape and voice. Ajaye&apos;s soul was taken, and Cipher shattered into signal fragments across the tower network.
          </p>
          <p className="text-slate-300">
            Kael harvests settlements into Soul Lanterns to fuel the Descent and unlock the fifth Spirit tower. Nobody left can fight him. Your Sleeve still works — which makes you useful, and loud. Steal back the light in the dark while he hunts by <span className="text-[#22d3ee]">sound, light, and Sleeve signal</span>.
          </p>
        </div>

        {/* Navigation Menu (44px+ targets) */}
        <div className="flex flex-wrap gap-3">
          {hasCheckpoint && (
            <button
              type="button"
              onClick={() => {
                audioSynth.unlock();
                audioSynth.playUiClick(740);
                onResumeCheckpoint();
              }}
              className="min-h-[44px] inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#f5c451] text-[#060711] font-semibold text-sm hover:bg-[#fbd578] transition-colors whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Resume Night</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              audioSynth.unlock();
              audioSynth.playUiClick(680);
              onPlay();
            }}
            className="min-h-[44px] inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#22d3ee] text-[#060711] font-semibold text-sm hover:bg-[#67e8f9] transition-colors whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{hasCheckpoint ? 'New Night Setup' : 'Play'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioSynth.unlock();
              audioSynth.playUiClick();
              onHowToPlay();
            }}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-3 rounded-lg circuit-card text-sm font-medium text-[#f5efe0] hover:border-[#22d3ee] transition-colors whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4 text-[#22d3ee]" />
            <span>How to Play</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioSynth.unlock();
              audioSynth.playUiClick();
              onCipherFragments();
            }}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-3 rounded-lg circuit-card text-sm font-medium text-[#f5efe0] hover:border-[#a78bfa] transition-colors whitespace-nowrap"
          >
            <Cpu className="w-4 h-4 text-[#a78bfa]" />
            <span>Cipher Fragments ({unlockedFragmentCount}/6)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioSynth.unlock();
              audioSynth.playUiClick();
              onSettings();
            }}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-3 rounded-lg circuit-card text-sm font-medium text-[#f5efe0] hover:border-[#22d3ee] transition-colors whitespace-nowrap"
          >
            <Settings className="w-4 h-4 text-[#22d3ee]" />
            <span>Settings</span>
          </button>
        </div>
      </div>

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span>PLATINUM STUDIOZ · Non-canon multiverse spin-off · Local save only</span>
        <span>Wind Spoke · Night 1</span>
      </div>
    </div>
  );
};
