import React, { useState } from 'react';
import { FlipHorizontal, RotateCcw, X } from 'lucide-react';
import { DEFAULT_TOUCH_LAYOUT, TouchLayoutConfig, TouchMovementType } from '../types/game';
import { audioSynth } from '../systems/audioSynth';

interface TouchLayoutEditorProps {
  layout: TouchLayoutConfig;
  onChange: (next: TouchLayoutConfig) => void;
  onClose: () => void;
}

export const TouchLayoutEditor: React.FC<TouchLayoutEditorProps> = ({
  layout,
  onChange,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<string>('joystick');
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const mirrorX = (xPct: number) => (layout.leftHandedMirror ? 100 - xPct : xPct);

  const handleCanvasMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    let xPct = Math.max(6, Math.min(94, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(18, Math.min(92, ((e.clientY - rect.top) / rect.height) * 100));
    if (layout.leftHandedMirror) xPct = 100 - xPct;

    if (draggingId === 'joystick') {
      onChange({
        ...layout,
        joystickPos: { ...layout.joystickPos, xPct, yPct },
      });
    } else if (layout.buttons[draggingId]) {
      onChange({
        ...layout,
        buttons: {
          ...layout.buttons,
          [draggingId]: { ...layout.buttons[draggingId], xPct, yPct },
        },
      });
    }
  };

  const selectedScale =
    selectedId === 'joystick'
      ? layout.joystickPos.sizeScale
      : layout.buttons[selectedId]?.sizeScale ?? 1.0;

  const updateSelectedScale = (val: number) => {
    if (selectedId === 'joystick') {
      onChange({
        ...layout,
        joystickPos: { ...layout.joystickPos, sizeScale: val },
      });
    } else if (layout.buttons[selectedId]) {
      onChange({
        ...layout,
        buttons: {
          ...layout.buttons,
          [selectedId]: { ...layout.buttons[selectedId], sizeScale: val },
        },
      });
    }
  };

  return (
    <div
      onPointerMove={handleCanvasMove}
      onPointerUp={() => setDraggingId(null)}
      className="fixed inset-0 z-[60] bg-[#060711]/95 safe-area-pad flex flex-col justify-between p-4 touch-none"
    >
      {/* Safe Zone Guide Overlay */}
      <div className="pointer-events-none fixed inset-x-4 top-20 bottom-4 border border-dashed border-[#22d3ee]/25 rounded-xl">
        <span className="text-[10px] text-[#22d3ee]/60 px-2 py-1 block">
          HUD Vitals Safe Zone (Keep buttons outside top bar &amp; vitals band)
        </span>
      </div>

      {/* Top Toolbar */}
      <div className="relative z-10 circuit-panel rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#f5c451]">Touch Layout Editor</span>
          <div className="flex gap-1 bg-black/40 p-1 rounded-lg">
            {(['joystick', 'dpad', 'arrows'] as TouchMovementType[]).map((mt) => (
              <button
                key={mt}
                type="button"
                onClick={() => {
                  audioSynth.playUiClick();
                  onChange({ ...layout, movementType: mt });
                }}
                className={`min-h-[36px] px-2.5 rounded text-xs font-medium capitalize ${
                  layout.movementType === mt
                    ? 'bg-[#22d3ee] text-[#060711]'
                    : 'text-slate-300'
                }`}
              >
                {mt === 'dpad' ? 'D-Pad' : mt}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              audioSynth.playUiClick();
              onChange({ ...layout, leftHandedMirror: !layout.leftHandedMirror });
            }}
            className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-lg border text-xs ${
              layout.leftHandedMirror
                ? 'border-[#22d3ee] bg-[#22d3ee]/15 text-[#f5efe0]'
                : 'circuit-card text-slate-300'
            }`}
          >
            <FlipHorizontal className="w-3.5 h-3.5" />
            <span>Left-Hand Mirror</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-2">
            <span className="text-slate-300">Size ({Math.round(selectedScale * 100)}%)</span>
            <input
              type="range"
              min={0.8}
              max={1.6}
              step={0.05}
              value={selectedScale}
              onChange={(e) => updateSelectedScale(parseFloat(e.target.value))}
            />
          </label>
          <label className="flex items-center gap-2">
            <span className="text-slate-300">Opacity ({Math.round(layout.opacity * 100)}%)</span>
            <input
              type="range"
              min={0.3}
              max={1.0}
              step={0.05}
              value={layout.opacity}
              onChange={(e) => onChange({ ...layout, opacity: parseFloat(e.target.value) })}
            />
          </label>

          <button
            type="button"
            onClick={() => {
              audioSynth.playUiClick();
              onChange(structuredClone(DEFAULT_TOUCH_LAYOUT));
            }}
            className="min-h-[40px] inline-flex items-center gap-1 px-3 rounded-lg circuit-card text-amber-300"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioSynth.playUiClick();
              onClose();
            }}
            className="min-h-[40px] inline-flex items-center gap-1 px-4 rounded-lg bg-[#22d3ee] text-[#060711] font-semibold"
          >
            <X className="w-4 h-4" />
            <span>Done</span>
          </button>
        </div>
      </div>

      {/* Draggable Joystick Preview */}
      <div
        onPointerDown={(e) => {
          e.stopPropagation();
          setSelectedId('joystick');
          setDraggingId('joystick');
        }}
        style={{
          left: `${mirrorX(layout.joystickPos.xPct)}%`,
          top: `${layout.joystickPos.yPct}%`,
          transform: `translate(-50%, -50%) scale(${layout.joystickPos.sizeScale})`,
          opacity: layout.opacity,
        }}
        className={`fixed z-20 w-28 h-28 rounded-full border-2 flex items-center justify-center cursor-move ${
          selectedId === 'joystick' ? 'border-[#f5c451] bg-[#22d3ee]/20' : 'border-[#22d3ee] bg-[#0b0e20]/70'
        }`}
      >
        <span className="text-xs font-bold text-[#f5efe0]">{layout.movementType.toUpperCase()}</span>
      </div>

      {/* Draggable Buttons */}
      {Object.values(layout.buttons).map((btn) => {
        const sizePx = Math.round(50 * btn.sizeScale);
        const sel = selectedId === btn.id;
        return (
          <div
            key={btn.id}
            onPointerDown={(e) => {
              e.stopPropagation();
              setSelectedId(btn.id);
              setDraggingId(btn.id);
            }}
            style={{
              left: `${mirrorX(btn.xPct)}%`,
              top: `${btn.yPct}%`,
              width: `${sizePx}px`,
              height: `${sizePx}px`,
              transform: 'translate(-50%, -50%)',
              opacity: layout.opacity,
            }}
            className={`fixed z-20 rounded-full border-2 flex items-center justify-center text-[10px] font-bold text-[#f5efe0] cursor-move ${
              sel ? 'border-[#f5c451] bg-[#22d3ee]/25' : 'border-[#22d3ee] bg-[#0b0e20]/80'
            }`}
          >
            {btn.label}
          </div>
        );
      })}

      <p className="relative z-10 text-center text-xs text-slate-300 pointer-events-none">
        Drag any control to reposition. Tap a control to resize it with the Size slider.
      </p>
    </div>
  );
};
