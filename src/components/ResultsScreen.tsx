import React from 'react';
import { Award, Cpu, ExternalLink, Play, RotateCcw } from 'lucide-react';
import { ELEMENTS, RunResults } from '../types/game';
import { audioSynth } from '../systems/audioSynth';

interface ResultsScreenProps {
  results: RunResults;
  onPlayAgainSameSeed: () => void;
  onNewNight: () => void;
  onChangeElement: () => void;
  onRetryFromCheckpoint: () => void;
  onSwitchToStory: () => void;
  onExitToTitle: () => void;
}

export const ResultsScreen: React.FC<ResultsScreenProps> = ({
  results,
  onPlayAgainSameSeed,
  onNewNight,
  onChangeElement,
  onRetryFromCheckpoint,
  onSwitchToStory,
  onExitToTitle,
}) => {
  const mins = Math.floor(results.elapsedTime / 60);
  const secs = Math.floor(results.elapsedTime % 60);
  const timeFormatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const elemMeta = ELEMENTS[results.element];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 safe-area-pad bg-[#05060e]/92 overflow-y-auto custom-scroll">
      <div className="w-full max-w-3xl circuit-panel rounded-2xl p-6 space-y-5 my-auto">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-700/60 pb-4">
          <div>
            <p className="text-xs tracking-[0.2em] text-[#22d3ee]">
              A non-canon multiverse story · Night Report
            </p>
            <h2
              className={`font-display text-3xl font-bold mt-1 ${
                results.won ? 'text-[#f5c451]' : 'text-red-400'
              }`}
            >
              {results.won ? 'Souls Freed — Haven Secured' : 'He let you go. Or something did.'}
            </h2>
          </div>

          <a
            href="https://guild-world.vercel.app"
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg circuit-card text-xs text-[#f5efe0] hover:border-[#22d3ee]"
          >
            <span>Return to Guild</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#22d3ee]" />
          </a>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="circuit-card rounded-xl p-3">
            <p className="text-slate-400">Souls Freed</p>
            <p className="text-lg font-bold font-mono-tabular text-[#ffe4b5]">
              {results.soulsFreed} / {results.requiredLanterns}
            </p>
          </div>
          <div className="circuit-card rounded-xl p-3">
            <p className="text-slate-400">Time</p>
            <p className="text-lg font-bold font-mono-tabular text-[#f5efe0]">{timeFormatted}</p>
          </div>
          <div className="circuit-card rounded-xl p-3">
            <p className="text-slate-400">Relays Restored</p>
            <p className="text-lg font-bold font-mono-tabular text-[#34d399]">
              {results.relaysRestored} / 2
            </p>
          </div>
          <div className="circuit-card rounded-xl p-3">
            <p className="text-slate-400">Survivors</p>
            <p className="text-xs font-semibold text-[#f5efe0] mt-1">
              {results.survivorsRescued} rescued · {results.survivorsLeft} left · {results.survivorsTaken} taken
            </p>
          </div>
          <div className="circuit-card rounded-xl p-3">
            <p className="text-slate-400">Times Spotted</p>
            <p className="text-base font-bold font-mono-tabular text-red-300">{results.timesSpotted}</p>
          </div>
          <div className="circuit-card rounded-xl p-3">
            <p className="text-slate-400">Closest Kael</p>
            <p className="text-base font-bold font-mono-tabular text-slate-200">{results.closestApproach}m</p>
          </div>
          <div className="circuit-card rounded-xl p-3">
            <p className="text-slate-400">Sleeve / Camera</p>
            <p className="text-xs font-semibold mt-1" style={{ color: elemMeta.color }}>
              {elemMeta.name} · {results.cameraUsed.toUpperCase()}
            </p>
          </div>
          <div className="circuit-card rounded-xl p-3">
            <p className="text-slate-400">Settlement Seed</p>
            <p className="text-xs font-mono-tabular text-[#22d3ee] mt-1">{results.seed}</p>
          </div>
        </div>

        {/* Cipher Fragment Reward (Win) */}
        {results.won && results.newlyUnlockedFragment && (
          <div className="rounded-xl p-4 bg-[#120f29] border border-[#a78bfa]/60 space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-[#a78bfa] font-semibold">
              <Cpu className="w-4 h-4" />
              <span>CIPHER FRAGMENT RECOVERED — {results.newlyUnlockedFragment.code}</span>
            </div>
            <h3 className="font-display text-lg font-bold text-[#f5efe0]">
              {results.newlyUnlockedFragment.title}
            </h3>
            {results.newlyUnlockedFragment.lines.map((l, idx) => (
              <p key={idx} className="text-xs sm:text-sm text-slate-200">
                {l}
              </p>
            ))}
            <p className="font-mono-tabular text-xs text-[#34d399] pt-1">
              {results.newlyUnlockedFragment.glyph}
            </p>
          </div>
        )}

        {/* Newly Earned Achievements */}
        {results.newlyEarnedAchievements.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {results.newlyEarnedAchievements.map((a) => (
              <div
                key={a.id}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f5c451]/15 border border-[#f5c451]/50 text-xs text-[#f5c451]"
              >
                <Award className="w-3.5 h-3.5" />
                <span>{a.title}</span>
              </div>
            ))}
          </div>
        )}

        {/* Anti-frustration Story offer after 3 captures */}
        {!results.won && results.capturesThisNight >= 3 && results.difficulty !== 'story' && (
          <div className="circuit-card rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-slate-200">
              Would you like to continue this night on Story difficulty (slower Kael, 120s Hunt, state word on HUD)?
            </span>
            <button
              type="button"
              onClick={() => {
                audioSynth.playUiClick();
                onSwitchToStory();
              }}
              className="min-h-[40px] px-4 py-1.5 rounded-lg bg-[#34d399] text-[#060711] font-semibold whitespace-nowrap"
            >
              Retry on Story Difficulty
            </button>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-wrap gap-2.5 pt-2 border-t border-slate-700/60">
          {!results.won && (
            <button
              type="button"
              onClick={() => {
                audioSynth.playUiClick(740);
                onRetryFromCheckpoint();
              }}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#22d3ee] text-[#060711] font-bold text-sm"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Retry from Last Banked Lantern</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              audioSynth.playUiClick();
              onPlayAgainSameSeed();
            }}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-lg circuit-card text-sm text-[#f5efe0] hover:border-[#22d3ee]"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{results.won ? 'Play Again (Same Seed)' : 'Restart Night Fully'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioSynth.playUiClick();
              onNewNight();
            }}
            className="min-h-[44px] px-4 py-2.5 rounded-lg circuit-card text-sm text-[#f5c451] hover:border-[#f5c451]"
          >
            New Night (New Seed)
          </button>

          <button
            type="button"
            onClick={() => {
              audioSynth.playUiClick();
              onChangeElement();
            }}
            className="min-h-[44px] px-4 py-2.5 rounded-lg circuit-card text-sm text-[#f5efe0] hover:border-[#22d3ee]"
          >
            Change Element
          </button>

          <button
            type="button"
            onClick={() => {
              audioSynth.playUiClick();
              onExitToTitle();
            }}
            className="min-h-[44px] px-4 py-2.5 rounded-lg circuit-card text-sm text-slate-300 hover:border-slate-500"
          >
            Exit to Title
          </button>
        </div>
      </div>
    </div>
  );
};
