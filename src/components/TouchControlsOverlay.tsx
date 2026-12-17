import React, { useRef, useState } from 'react';
import { ELEMENTS, ElementType, HudSnapshot, TouchLayoutConfig } from '../types/game';
import { InputManager } from '../systems/inputManager';

interface TouchControlsOverlayProps {
  layout: TouchLayoutConfig;
  element: ElementType;
  hud: HudSnapshot;
  inputManager: InputManager;
}

export const TouchControlsOverlay: React.FC<TouchControlsOverlayProps> = ({
  layout,
  element,
  hud,
  inputManager,
}) => {
  const elemMeta = ELEMENTS[element];
  const [joyKnob, setJoyKnob] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const joyOriginRef = useRef<{ id: number; cx: number; cy: number } | null>(null);
  const lookTouchesRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const prevPinchDistRef = useRef<number | null>(null);
  const lastRightTapRef = useRef<number>(0);

  const mirrorX = (xPct: number) => (layout.leftHandedMirror ? 100 - xPct : xPct);

  const handleZonePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    inputManager.markTouchActivity();
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const isLeftHalf = layout.leftHandedMirror ? relX > 0.5 : relX < 0.5;

    if (isLeftHalf && layout.movementType === 'joystick' && !joyOriginRef.current) {
      joyOriginRef.current = { id: e.pointerId, cx: e.clientX, cy: e.clientY };
      setJoyKnob({ x: 0, y: 0, active: true });
      e.currentTarget.setPointerCapture(e.pointerId);
    } else {
      // Right-half camera drag / pinch / double-tap shoulder swap
      const now = performance.now();
      if (lookTouchesRef.current.size === 0 && now - lastRightTapRef.current < 280) {
        inputManager.touchSwapShoulder = true;
      }
      lastRightTapRef.current = now;
      lookTouchesRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const handleZonePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyOriginRef.current && joyOriginRef.current.id === e.pointerId) {
      const maxR = 46 * layout.joystickPos.sizeScale;
      const dx = e.clientX - joyOriginRef.current.cx;
      const dy = e.clientY - joyOriginRef.current.cy;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(maxR, dist);
      const nx = dist > 0.1 ? (dx / dist) * (clamped / maxR) : 0;
      const ny = dist > 0.1 ? -(dy / dist) * (clamped / maxR) : 0;
      inputManager.touchMoveX = nx;
      inputManager.touchMoveY = ny;
      setJoyKnob({
        x: dist > 0.1 ? (dx / dist) * clamped : 0,
        y: dist > 0.1 ? (dy / dist) * clamped : 0,
        active: true,
      });
      return;
    }

    const prev = lookTouchesRef.current.get(e.pointerId);
    if (prev) {
      if (lookTouchesRef.current.size === 1) {
        inputManager.touchLookDeltaX += e.clientX - prev.x;
        inputManager.touchLookDeltaY += e.clientY - prev.y;
      } else if (lookTouchesRef.current.size === 2) {
        lookTouchesRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const pts = Array.from(lookTouchesRef.current.values());
        const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (prevPinchDistRef.current !== null) {
          inputManager.touchPinchDelta += (prevPinchDistRef.current - d) * 0.025;
        }
        prevPinchDistRef.current = d;
      }
      lookTouchesRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
  };

  const handleZonePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyOriginRef.current && joyOriginRef.current.id === e.pointerId) {
      joyOriginRef.current = null;
      inputManager.touchMoveX = 0;
      inputManager.touchMoveY = 0;
      setJoyKnob({ x: 0, y: 0, active: false });
    }
    if (lookTouchesRef.current.has(e.pointerId)) {
      lookTouchesRef.current.delete(e.pointerId);
      if (lookTouchesRef.current.size < 2) prevPinchDistRef.current = null;
    }
  };

  const bindTouchBtn = (id: string) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.stopPropagation();
      inputManager.triggerTouchButtonDown(id);
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.stopPropagation();
      inputManager.triggerTouchButtonUp(id);
    },
    onPointerCancel: (e: React.PointerEvent) => {
      e.stopPropagation();
      inputManager.triggerTouchButtonUp(id);
    },
  });

  const renderMovementPad = () => {
    const jx = mirrorX(layout.joystickPos.xPct);
    const jy = layout.joystickPos.yPct;
    const scale = layout.joystickPos.sizeScale;

    if (layout.movementType === 'joystick') {
      return (
        <div
          style={{
            left: `${jx}%`,
            top: `${jy}%`,
            transform: `translate(-50%, -50%) scale(${scale})`,
            opacity: layout.opacity,
          }}
          className="pointer-events-none fixed z-20 w-28 h-28 rounded-full border-2 border-[#22d3ee]/45 bg-[#0b0e20]/45 flex items-center justify-center"
        >
          <div
            style={{
              transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
            }}
            className="w-12 h-12 rounded-full bg-[#22d3ee]/45 border border-[#22d3ee]"
          />
        </div>
      );
    }

    // D-pad or Arrow-keys cluster
    const setDir = (mx: number, my: number) => {
      inputManager.markTouchActivity();
      inputManager.touchMoveX = mx;
      inputManager.touchMoveY = my;
    };
    const clearDir = () => {
      inputManager.touchMoveX = 0;
      inputManager.touchMoveY = 0;
    };

    const btnCls =
      'w-11 h-11 rounded-lg bg-[#0b0e20]/80 border border-[#22d3ee]/50 text-xs font-bold text-[#f5efe0] flex items-center justify-center active:bg-[#22d3ee]/30';
    return (
      <div
        style={{
          left: `${jx}%`,
          top: `${jy}%`,
          transform: `translate(-50%, -50%) scale(${scale})`,
          opacity: layout.opacity,
        }}
        className="fixed z-20 grid grid-cols-3 gap-1 pointer-events-auto"
      >
        <div />
        <button type="button" onPointerDown={() => setDir(0, 1)} onPointerUp={clearDir} onPointerCancel={clearDir} className={btnCls}>
          ▲
        </button>
        <div />
        <button type="button" onPointerDown={() => setDir(-1, 0)} onPointerUp={clearDir} onPointerCancel={clearDir} className={btnCls}>
          ◀
        </button>
        <div className="w-11 h-11 rounded-lg bg-[#0b0e20]/40 border border-slate-700/40" />
        <button type="button" onPointerDown={() => setDir(1, 0)} onPointerUp={clearDir} onPointerCancel={clearDir} className={btnCls}>
          ▶
        </button>
        <div />
        <button type="button" onPointerDown={() => setDir(0, -1)} onPointerUp={clearDir} onPointerCancel={clearDir} className={btnCls}>
          ▼
        </button>
        <div />
      </div>
    );
  };

  const buttonConfigs = [
    {
      id: 'interact',
      label: hud.hidingType ? 'Exit' : 'Use',
      accent: '#22d3ee',
      sub: undefined,
    },
    {
      id: 'ability1',
      label: elemMeta.primaryName.split(' ')[0],
      accent: elemMeta.color,
      sub: hud.ability1Cooldown > 0 ? `${hud.ability1Cooldown}s` : undefined,
    },
    {
      id: 'ability2',
      label: elemMeta.secondaryName.split(' ')[0],
      accent: elemMeta.color,
      sub: hud.ability2Cooldown > 0 ? `${hud.ability2Cooldown}s` : undefined,
    },
    {
      id: 'crouch',
      label: 'Crouch',
      accent: '#f5c451',
      sub: undefined,
    },
    {
      id: 'sprint',
      label: 'Sprint',
      accent: '#f5c451',
      sub: undefined,
    },
    {
      id: 'torch',
      label: hud.torchOn ? 'Torch On' : 'Torch',
      accent: hud.torchOn ? '#ffe4b5' : '#94a3b8',
      sub: undefined,
    },
    {
      id: 'drop',
      label: hud.hidingType === 'wardrobe' ? 'Breath' : 'Drop',
      accent: hud.holdBreathWarning ? '#ef4444' : '#94a3b8',
      sub: undefined,
    },
  ];

  return (
    <>
      {/* Fullscreen touch drag surface underneath buttons & HUD */}
      <div
        onPointerDown={handleZonePointerDown}
        onPointerMove={handleZonePointerMove}
        onPointerUp={handleZonePointerUp}
        onPointerCancel={handleZonePointerUp}
        className="fixed inset-0 z-10 touch-none"
      />

      {renderMovementPad()}

      {/* Action Buttons (>= 44px, labelled, positioned by TouchLayoutConfig) */}
      {buttonConfigs.map((bc) => {
        const pos = layout.buttons[bc.id];
        if (!pos) return null;
        const sizePx = Math.round(50 * pos.sizeScale);
        return (
          <button
            key={bc.id}
            type="button"
            {...bindTouchBtn(bc.id)}
            style={{
              left: `${mirrorX(pos.xPct)}%`,
              top: `${pos.yPct}%`,
              width: `${sizePx}px`,
              height: `${sizePx}px`,
              minWidth: '44px',
              minHeight: '44px',
              transform: 'translate(-50%, -50%)',
              opacity: layout.opacity,
              borderColor: bc.accent,
            }}
            className="fixed z-20 rounded-full bg-[#0b0e20]/85 border-2 text-[10px] font-bold text-[#f5efe0] flex flex-col items-center justify-center leading-tight active:scale-95 shadow-lg pointer-events-auto"
          >
            <span>{bc.label}</span>
            {bc.sub && <span className="text-[9px] text-amber-300 font-mono-tabular">{bc.sub}</span>}
          </button>
        );
      })}
    </>
  );
};
