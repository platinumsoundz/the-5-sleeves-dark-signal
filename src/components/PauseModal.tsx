import React, { useState } from 'react';
import { BookOpen, Play, RotateCcw, Settings } from 'lucide-react';
import { audioSynth } from '../systems/audioSynth';

interface PauseModalProps {
  onResume: () => void;
  onQuickSettings: () => void;
  onHowToPlay: () => void;
  onRestartNight: () => void;
  onExitToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onQuickSettings,
  onHowToPlay,
  onRestartNight,
  onExitToTitle,
}) => {
  const [confirmExit, setConfirmExit] = useState(false);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 safe-area-pad bg-black/75">
      <div className="w-full max-w-sm circuit-panel rounded-2xl p-6 space-y-4 text-center">
        <div>
          <p className="text-xs text-[#22d3ee]">A non-canon multiverse story</p>
          <h2 className="font-display text-2xl font-bold text-[#f5efe0] mt-1">Paused</h2>
          <p className="text-xs text-slate-400 mt-0.5">Kael, timers, and world audio frozen</p>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => {
              audioSynth.playUiClick(740);
              onResume();
            }}
            className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#22d3ee] text-[#060711] font-semibold text-sm hover:bg-[#67e8f9]"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Resume</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioSynth.playUiClick();
              onQuickSettings();
            }}
            className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-lg circuit-card text-sm text-[#f5efe0] hover:border-[#22d3ee]"
          >
            <Settings className="w-4 h-4 text-[#22d3ee]" />
            <span>Quick Settings</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioSynth.playUiClick();
              onHowToPlay();
            }}
            className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-lg circuit-card text-sm text-[#f5efe0] hover:border-[#22d3ee]"
          >
            <BookOpen className="w-4 h-4 text-[#22d3ee]" />
            <span>How to Play</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioSynth.playUiClick();
              onRestartNight();
            }}
            className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-lg circuit-card text-sm text-amber-300 hover:border-amber-400"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Restart Night</span>
          </button>

          {!confirmExit ? (
            <button
              type="button"
              onClick={() => setConfirmExit(true)}
              className="min-h-[44px] w-full rounded-lg circuit-card text-sm text-slate-300 hover:border-red-500"
            >
              Exit to Title
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  audioSynth.playUiClick();
                  onExitToTitle();
                }}
                className="min-h-[44px] flex-1 rounded-lg bg-red-600 text-white text-sm font-semibold"
              >
                Confirm Exit
              </button>
              <button
                type="button"
                onClick={() => setConfirmExit(false)}
                className="min-h-[44px] flex-1 rounded-lg circuit-card text-sm text-slate-300"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
