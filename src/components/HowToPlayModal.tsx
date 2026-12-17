import React from 'react';
import { X } from 'lucide-react';
import { GamepadBrand, InputDeviceType, KeyBindings } from '../types/game';
import { getActionGlyph } from '../systems/inputManager';
import { audioSynth } from '../systems/audioSynth';

interface HowToPlayModalProps {
  lastInput: InputDeviceType;
  gamepadBrand: GamepadBrand;
  keyBindings: KeyBindings;
  onClose: () => void;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({
  lastInput,
  gamepadBrand,
  keyBindings,
  onClose,
}) => {
  const g = (a: Parameters<typeof getActionGlyph>[0]) =>
    getActionGlyph(a, lastInput, gamepadBrand, keyBindings);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 safe-area-pad bg-black/80">
      <div className="w-full max-w-4xl max-h-[90vh] circuit-panel rounded-2xl p-5 sm:p-6 flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-700/60 pb-3 mb-4">
          <div>
            <p className="text-xs text-[#22d3ee]">A non-canon multiverse story</p>
            <h2 className="font-display text-2xl font-bold text-[#f5efe0]">How to Play</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              audioSynth.playUiClick();
              onClose();
            }}
            aria-label="Close How to Play"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg circuit-card text-[#f5efe0] hover:border-[#22d3ee]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 overflow-y-auto custom-scroll pr-1 text-xs sm:text-sm text-slate-200">
          <div className="circuit-card rounded-xl p-4 space-y-1.5">
            <h3 className="font-semibold text-[#f5c451]">1. Objective (8–12 Min Night)</h3>
            <p>Recover 3 Soul Lanterns from the blacked-out Wind settlement and bank them inside the lit Haven at the gate.</p>
            <p>Carrying lanterns stacks penalties: each lantern reduces speed 12%, increases your glow, and pings your Sleeve signal every 6s. You can drop a lantern anytime ({g('drop')}) to hide or sprint.</p>
            <p>Optional: restore 2 Relays (4s hold) for lantern directions &amp; wider Haven light, rescue 2 Survivors (Scout Mara &amp; trapped Runner Tomas), or pull the Windmill lever once to mask footsteps for 20s.</p>
          </div>

          <div className="circuit-card rounded-xl p-4 space-y-1.5">
            <h3 className="font-semibold text-[#f5c451]">2. Sound, Light &amp; Sleeve Signal</h3>
            <p><span className="text-[#22d3ee] font-semibold">Sound:</span> Crouch is quietest (3m), walk (7m), run (12m), sprint (18m). Walls cut sound 50%, closed doors 70%. Wind gusts mask grass rustle.</p>
            <p><span className="text-[#22d3ee] font-semibold">Light:</span> Your handheld torch reaches 30m in Kael&apos;s line of sight. Soul Lanterns glow 18m each. Mist hollows reduce sight.</p>
            <p><span className="text-[#22d3ee] font-semibold">Signal:</span> Sleeve abilities emit 20–55m signal pings. Kael investigates ping points — spamming abilities reveals your trail.</p>
          </div>

          <div className="circuit-card rounded-xl p-4 space-y-1.5">
            <h3 className="font-semibold text-[#f5c451]">3. Hiding &amp; Kael&apos;s States</h3>
            <p>Hide in Wardrobes, Under Beds/Tables, Cellars, Tall Grass/Reeds, Shadow Alcoves, Market Stalls/Hay Carts, Watch Platform, or Earth Cover.</p>
            <p>If Kael <span className="text-red-400 font-semibold">sees you enter</span> a spot, he will search it after 3–6s. Inside wardrobes, hold breath ({g('holdBreath')}) when he passes within 6m.</p>
            <p>States escalate: Dormant → Searching → Stalking → Hunting. Break line of sight and stay quiet/dark for 8s to drop one state.</p>
          </div>

          <div className="circuit-card rounded-xl p-4 space-y-1.5">
            <h3 className="font-semibold text-[#f5c451]">
              4. Controls ({lastInput === 'gamepad' ? `Gamepad · ${gamepadBrand.toUpperCase()}` : lastInput === 'touch' ? 'Touch' : 'Keyboard & Mouse'})
            </h3>
            <ul className="space-y-1 text-slate-300">
              <li>Interact / Hide / Hold-Actions: <span className="text-[#22d3ee] font-mono-tabular">{g('interact')}</span></li>
              <li>Crouch Toggle: <span className="text-[#22d3ee] font-mono-tabular">{g('crouch')}</span> · Sprint: <span className="text-[#22d3ee] font-mono-tabular">{g('sprint')}</span></li>
              <li>Sleeve Skills: <span className="text-[#22d3ee] font-mono-tabular">{g('ability1')}</span> / <span className="text-[#22d3ee] font-mono-tabular">{g('ability2')}</span></li>
              <li>Torch: <span className="text-[#22d3ee] font-mono-tabular">{g('torch')}</span> · Drop Lantern: <span className="text-[#22d3ee] font-mono-tabular">{g('drop')}</span></li>
              <li>Camera (3rd/1st): <span className="text-[#22d3ee] font-mono-tabular">{g('camera')}</span> · Shoulder Swap: <span className="text-[#22d3ee] font-mono-tabular">{g('swapShoulder')}</span></li>
              <li>Peek Left/Right: <span className="text-[#22d3ee] font-mono-tabular">{g('leanLeft')} / {g('leanRight')}</span> · Quick Settings: <span className="text-[#22d3ee] font-mono-tabular">{g('quickSettings')}</span></li>
            </ul>
            <p className="text-slate-400 pt-1">
              Accessibility: Reduce Motion, Large Text, Jump-Scare intensity (Reduced default), Tap-rhythm Hold Breath, Subtitles &amp; Touch Layout Editor are in Settings.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
