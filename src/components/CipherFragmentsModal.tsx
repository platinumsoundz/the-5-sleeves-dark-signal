import React from 'react';
import { Award, Lock, X } from 'lucide-react';
import { ACHIEVEMENTS, CIPHER_FRAGMENTS, SaveProgress } from '../types/game';
import { audioSynth } from '../systems/audioSynth';

interface CipherFragmentsModalProps {
  progress: SaveProgress;
  onClose: () => void;
}

export const CipherFragmentsModal: React.FC<CipherFragmentsModalProps> = ({
  progress,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 safe-area-pad bg-black/80">
      <div className="w-full max-w-4xl max-h-[90vh] circuit-panel rounded-2xl p-5 sm:p-6 flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-700/60 pb-3 mb-4">
          <div>
            <p className="text-xs text-[#a78bfa]">A non-canon multiverse story · Spirit-AI Archive</p>
            <h2 className="font-display text-2xl font-bold text-[#f5efe0]">
              Cipher Fragments &amp; Records
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              audioSynth.playUiClick();
              onClose();
            }}
            aria-label="Close Cipher Fragments"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg circuit-card text-[#f5efe0] hover:border-[#22d3ee]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto custom-scroll space-y-5 pr-1">
          {/* Stats strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="circuit-card rounded-lg p-3">
              <p className="text-slate-400">Nights Completed</p>
              <p className="text-lg font-bold font-mono-tabular text-[#f5efe0]">
                {progress.nightsCompleted}
              </p>
            </div>
            <div className="circuit-card rounded-lg p-3">
              <p className="text-slate-400">Survivors Rescued</p>
              <p className="text-lg font-bold font-mono-tabular text-[#34d399]">
                {progress.survivorsRescuedTotal}
              </p>
            </div>
            <div className="circuit-card rounded-lg p-3">
              <p className="text-slate-400">Fragments Decoded</p>
              <p className="text-lg font-bold font-mono-tabular text-[#a78bfa]">
                {progress.unlockedFragments.length} / 6
              </p>
            </div>
            <div className="circuit-card rounded-lg p-3">
              <p className="text-slate-400">Achievements</p>
              <p className="text-lg font-bold font-mono-tabular text-[#f5c451]">
                {progress.achievements.length} / {ACHIEVEMENTS.length}
              </p>
            </div>
          </div>

          {/* 6 Cipher Fragments */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {CIPHER_FRAGMENTS.map((frag) => {
              const unlocked = progress.unlockedFragments.includes(frag.id);
              return (
                <div
                  key={frag.id}
                  className={`rounded-xl p-4 border ${
                    unlocked
                      ? 'bg-[#120f29]/90 border-[#a78bfa]/50'
                      : 'bg-black/40 border-slate-800 text-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className={unlocked ? 'text-[#a78bfa] font-semibold' : 'text-slate-500'}>
                      {frag.code}
                    </span>
                    {!unlocked && <Lock className="w-3.5 h-3.5" />}
                  </div>
                  {unlocked ? (
                    <>
                      <h4 className="font-display text-base font-semibold text-[#f5efe0] mb-1.5">
                        {frag.title}
                      </h4>
                      <div className="space-y-1 text-xs text-slate-200 leading-relaxed">
                        {frag.lines.map((l, i) => (
                          <p key={i}>{l}</p>
                        ))}
                      </div>
                      <p className="mt-2 font-mono-tabular text-[11px] text-[#34d399]">{frag.glyph}</p>
                    </>
                  ) : (
                    <p className="text-xs italic">Complete a night to recover the next Cipher signal shard.</p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Local Achievements */}
          <div>
            <h3 className="text-sm font-semibold text-[#f5c451] mb-2">Local Operative Honours</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {ACHIEVEMENTS.map((a) => {
                const earned = progress.achievements.includes(a.id);
                return (
                  <div
                    key={a.id}
                    className={`p-3 rounded-lg border text-xs ${
                      earned
                        ? 'circuit-card border-[#f5c451]/60 text-[#f5efe0]'
                        : 'bg-black/30 border-slate-800 text-slate-500'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-semibold mb-1">
                      <Award className={`w-3.5 h-3.5 ${earned ? 'text-[#f5c451]' : 'text-slate-600'}`} />
                      <span>{a.title}</span>
                    </div>
                    <p>{a.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
