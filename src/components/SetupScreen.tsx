import React, { useState } from 'react';
import { ArrowLeft, Dices, Lock, Play } from 'lucide-react';
import { audioSynth } from '../systems/audioSynth';
import { generateReadableSeed } from '../systems/rng';
import {
  CameraMode,
  DIFFICULTIES,
  DifficultyLevel,
  ELEMENTS,
  ElementType,
  OUTFIT_VARIANTS,
} from '../types/game';
import { RunConfig } from '../game/gameEngine';
import { SKIN_TONES } from '../game/visualOverhaul';

interface SetupScreenProps {
  initialDifficulty: DifficultyLevel;
  initialElement: ElementType;
  initialOutfit: number;
  initialHoodUp: boolean;
  initialSkinTone: number;
  initialCamera: CameraMode;
  onBack: () => void;
  onStartNight: (cfg: RunConfig) => void;
}

export const SetupScreen: React.FC<SetupScreenProps> = ({
  initialDifficulty,
  initialElement,
  initialOutfit,
  initialHoodUp,
  initialSkinTone,
  initialCamera,
  onBack,
  onStartNight,
}) => {
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(initialDifficulty);
  const [element, setElement] = useState<ElementType>(initialElement);
  const [outfit, setOutfit] = useState<number>(initialOutfit);
  const [hoodUp, setHoodUp] = useState<boolean>(initialHoodUp);
  const [skinTone, setSkinTone] = useState<number>(initialSkinTone);
  const [camera, setCamera] = useState<CameraMode>(initialCamera);
  const [seed, setSeed] = useState<string>(() => generateReadableSeed());

  const elemMeta = ELEMENTS[element];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 sm:p-6 safe-area-pad bg-[#060711]/85 overflow-y-auto custom-scroll">
      <div className="w-full max-w-4xl circuit-panel rounded-2xl p-5 sm:p-7 space-y-6 my-auto">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700/50 pb-4">
          <div>
            <p className="text-xs tracking-[0.2em] text-[#22d3ee]">
              A non-canon multiverse story · Operative Briefing
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#f5efe0] mt-1">
              Wind Spoke — Night Setup
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              audioSynth.playUiClick();
              onBack();
            }}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg circuit-card text-sm text-[#f5efe0] hover:border-[#22d3ee]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Column: Element Sleeve + Locked Lore Slots */}
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-[#f5c451] mb-2">
                1. Choose Bonded Sleeve (Left Forearm)
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                {(Object.keys(ELEMENTS) as ElementType[]).map((elKey) => {
                  const meta = ELEMENTS[elKey];
                  const active = element === elKey;
                  return (
                    <button
                      key={elKey}
                      type="button"
                      onClick={() => {
                        audioSynth.playUiClick(680);
                        setElement(elKey);
                      }}
                      className={`min-h-[52px] text-left p-3 rounded-lg border transition-colors ${
                        active
                          ? 'bg-slate-800/90 border-[#22d3ee]'
                          : 'circuit-card hover:border-slate-500'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm text-[#f5efe0]">{meta.name}</span>
                        <span
                          className="w-3 h-3 rounded-sm"
                          style={{ backgroundColor: meta.color }}
                        />
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">Spoke {meta.spokeDeg}°</p>
                    </button>
                  );
                })}
              </div>

              {/* Locked Dark & Cipher slots */}
              <div className="grid grid-cols-2 gap-2.5 mt-2.5">
                <div className="p-2.5 rounded-lg bg-black/50 border border-red-900/50 text-xs text-slate-400 flex items-start gap-2">
                  <Lock className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-red-400">Dark (Locked)</p>
                    <p>Dark belongs to Kael.</p>
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-black/50 border border-purple-900/50 text-xs text-slate-400 flex items-start gap-2">
                  <Lock className="w-3.5 h-3.5 text-purple-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-purple-300">Cipher (Locked)</p>
                    <p>Cipher belongs to Ajaye.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Selected Element Abilities Summary */}
            <div className="circuit-card rounded-xl p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm" style={{ color: elemMeta.color }}>
                  {elemMeta.name} Sleeve Tools
                </span>
                <span className="text-slate-400">Power = Signal Beacon</span>
              </div>
              <p className="text-slate-200">
                <span className="font-semibold text-[#f5efe0]">Primary: {elemMeta.primaryName}</span> — {elemMeta.primaryDesc}
              </p>
              <p className="text-slate-200">
                <span className="font-semibold text-[#f5efe0]">Secondary: {elemMeta.secondaryName}</span> — {elemMeta.secondaryDesc}
              </p>
              <p className="text-slate-400">Passive: {elemMeta.passiveDesc}</p>
            </div>
          </div>

          {/* Right Column: Difficulty, Appearance, Camera, Seed */}
          <div className="space-y-4">
            {/* Difficulty */}
            <div>
              <h3 className="text-sm font-semibold text-[#f5c451] mb-2">2. Difficulty</h3>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(DIFFICULTIES) as DifficultyLevel[]).map((dKey) => {
                  const d = DIFFICULTIES[dKey];
                  const active = difficulty === dKey;
                  return (
                    <button
                      key={dKey}
                      type="button"
                      onClick={() => {
                        audioSynth.playUiClick();
                        setDifficulty(dKey);
                      }}
                      className={`min-h-[44px] px-3 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[#22d3ee]/15 border-[#22d3ee] text-[#f5efe0]'
                          : 'circuit-card text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-slate-300 mt-1.5">{DIFFICULTIES[difficulty].desc}</p>
            </div>

            {/* Outfit & Hood */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <h3 className="text-sm font-semibold text-[#f5c451] mb-2">3. Outfit Variant</h3>
                <div className="flex flex-col gap-1.5">
                  {OUTFIT_VARIANTS.map((ov) => (
                    <button
                      key={ov.id}
                      type="button"
                      onClick={() => {
                        audioSynth.playUiClick();
                        setOutfit(ov.id);
                      }}
                      className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-left text-xs transition-colors ${
                        outfit === ov.id
                          ? 'border-[#22d3ee] bg-slate-800 text-[#f5efe0]'
                          : 'circuit-card text-slate-300'
                      }`}
                    >
                      {ov.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <h3 className="text-sm font-semibold text-[#f5c451] mb-2">Skin Tone &amp; Hood</h3>
                  <div className="grid grid-cols-4 gap-1.5 mb-2">
                    {SKIN_TONES.map((tone) => {
                      const active = skinTone === tone.id;
                      const hexStr = `#${tone.hex.toString(16).padStart(6, '0')}`;
                      return (
                        <button
                          key={tone.id}
                          type="button"
                          title={tone.name}
                          aria-label={`Skin tone ${tone.name}`}
                          onClick={() => {
                            audioSynth.playUiClick();
                            setSkinTone(tone.id);
                          }}
                          className={`min-h-[44px] rounded-lg border flex items-center justify-center transition-colors ${
                            active
                              ? 'border-[#22d3ee] bg-slate-800'
                              : 'circuit-card hover:border-slate-500'
                          }`}
                        >
                          <span
                            className="w-5 h-5 rounded-sm border border-black/40"
                            style={{ backgroundColor: hexStr }}
                          />
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      audioSynth.playUiClick();
                      setHoodUp(!hoodUp);
                    }}
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg circuit-card text-xs font-medium text-[#f5efe0] hover:border-[#22d3ee]"
                  >
                    Hood: {hoodUp ? 'Up' : 'Down'}
                  </button>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-slate-300 mb-1.5">Camera</h3>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        audioSynth.playUiClick();
                        setCamera('third');
                      }}
                      className={`min-h-[44px] px-2 py-2 rounded-lg border text-xs font-medium ${
                        camera === 'third'
                          ? 'border-[#22d3ee] bg-[#22d3ee]/15 text-[#f5efe0]'
                          : 'circuit-card text-slate-300'
                      }`}
                    >
                      3rd Person
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        audioSynth.playUiClick();
                        setCamera('first');
                      }}
                      className={`min-h-[44px] px-2 py-2 rounded-lg border text-xs font-medium ${
                        camera === 'first'
                          ? 'border-[#22d3ee] bg-[#22d3ee]/15 text-[#f5efe0]'
                          : 'circuit-card text-slate-300'
                      }`}
                    >
                      1st Person
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Seed */}
            <div>
              <h3 className="text-sm font-semibold text-[#f5c451] mb-1.5">4. Settlement Seed</h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={seed}
                  onChange={(e) => setSeed(e.target.value.toUpperCase())}
                  maxLength={18}
                  aria-label="Settlement seed"
                  className="flex-1 min-h-[44px] px-3 rounded-lg bg-[#080a16] border border-slate-600 text-sm font-mono-tabular text-[#f5efe0]"
                />
                <button
                  type="button"
                  onClick={() => {
                    audioSynth.playUiClick();
                    setSeed(generateReadableSeed());
                  }}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg circuit-card text-xs font-medium text-[#22d3ee] hover:border-[#22d3ee] whitespace-nowrap"
                >
                  <Dices className="w-4 h-4" />
                  <span>New Seed</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Start Night Action */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-700/50">
          <p className="text-xs text-slate-400">
            Camera can be toggled anytime during the night. Both views are fully playable.
          </p>
          <button
            type="button"
            onClick={() => {
              audioSynth.unlock();
              audioSynth.playUiClick(780);
              onStartNight({
                seed: seed.trim() || 'WIND-104',
                element,
                outfitVariant: outfit,
                hoodUp,
                skinTone,
                difficulty,
                cameraDefault: camera,
              });
            }}
            className="min-h-[48px] inline-flex items-center gap-2 px-7 py-3 rounded-lg bg-[#22d3ee] text-[#060711] font-bold text-sm hover:bg-[#67e8f9] transition-colors whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Start Night</span>
          </button>
        </div>
      </div>
    </div>
  );
};
