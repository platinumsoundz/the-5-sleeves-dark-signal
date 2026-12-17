import { GamepadBrand, GameSettings, InputDeviceType, KeyBindings } from '../types/game';

export interface UnifiedInputFrame {
  moveX: number;
  moveY: number; // +1 forward, -1 backward
  lookDeltaX: number;
  lookDeltaY: number;
  pinchZoomDelta: number;
  sprintHeld: boolean;
  sprintTogglePressed: boolean;
  crouchHeld: boolean;
  crouchTogglePressed: boolean;
  interactHeld: boolean;
  interactPressed: boolean;
  ability1Pressed: boolean;
  ability2Pressed: boolean;
  torchPressed: boolean;
  torchAimHeld: boolean;
  cameraTogglePressed: boolean;
  swapShoulderPressed: boolean;
  leanInput: number; // -1 left, 0 none, +1 right
  dropLanternPressed: boolean;
  holdBreathHeld: boolean;
  holdBreathPressed: boolean;
  consumable1Pressed: boolean;
  consumable2Pressed: boolean;
  objectiveHeld: boolean;
  pausePressed: boolean;
  quickSettingsPressed: boolean;
  perfHudPressed: boolean;
  hopPressed: boolean;
  lastInput: InputDeviceType;
  gamepadConnected: boolean;
  gamepadBrand: GamepadBrand;
}

export function detectGamepadBrand(id: string): GamepadBrand {
  const lower = id.toLowerCase();
  if (/dualsense|dualshock|playstation|sony|054c/.test(lower)) return 'playstation';
  if (/nintendo|switch|pro controller|joy-con|057e/.test(lower)) return 'nintendo';
  if (/xbox|xinput|microsoft|045e/.test(lower)) return 'xbox';
  return 'generic';
}

export function formatKeyCode(code: string): string {
  if (!code) return '?';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code === 'ShiftLeft' || code === 'ShiftRight') return 'Shift';
  if (code === 'ControlLeft' || code === 'ControlRight') return 'Ctrl';
  if (code === 'CapsLock') return 'Caps';
  if (code === 'Space') return 'Space';
  if (code === 'Escape') return 'Esc';
  return code;
}

export function getActionGlyph(
  action:
    | 'interact'
    | 'crouch'
    | 'sprint'
    | 'ability1'
    | 'ability2'
    | 'torch'
    | 'camera'
    | 'drop'
    | 'holdBreath'
    | 'pause'
    | 'quickSettings'
    | 'consumable1'
    | 'consumable2'
    | 'objective'
    | 'leanLeft'
    | 'leanRight'
    | 'swapShoulder',
  lastInput: InputDeviceType,
  brand: GamepadBrand,
  keys: KeyBindings
): string {
  if (lastInput === 'touch') {
    const touchLabels: Record<typeof action, string> = {
      interact: 'USE',
      crouch: 'CROUCH',
      sprint: 'SPRINT',
      ability1: 'SKILL 1',
      ability2: 'SKILL 2',
      torch: 'TORCH',
      camera: 'CAM',
      drop: 'DROP',
      holdBreath: 'BREATH',
      pause: 'PAUSE',
      quickSettings: 'MENU',
      consumable1: 'TONIC',
      consumable2: 'CLOTH',
      objective: 'INFO',
      leanLeft: 'PEEK L',
      leanRight: 'PEEK R',
      swapShoulder: '2x TAP',
    };
    return touchLabels[action];
  }

  if (lastInput === 'gamepad') {
    const padGlyphs: Record<GamepadBrand, Record<typeof action, string>> = {
      xbox: {
        interact: 'A',
        crouch: 'B',
        sprint: 'L3 / LT',
        ability1: 'X',
        ability2: 'RB',
        torch: 'Y',
        camera: 'R3',
        drop: 'D-Down',
        holdBreath: 'A / X',
        pause: 'Start',
        quickSettings: 'Menu',
        consumable1: 'D-Left',
        consumable2: 'D-Right',
        objective: 'D-Up',
        leanLeft: 'LB',
        leanRight: 'RB',
        swapShoulder: 'D-Up',
      },
      playstation: {
        interact: 'Cross',
        crouch: 'Circle',
        sprint: 'L3 / L2',
        ability1: 'Square',
        ability2: 'R1',
        torch: 'Triangle',
        camera: 'R3',
        drop: 'D-Down',
        holdBreath: 'Cross',
        pause: 'Options',
        quickSettings: 'PS/Touch',
        consumable1: 'D-Left',
        consumable2: 'D-Right',
        objective: 'D-Up',
        leanLeft: 'L1',
        leanRight: 'R1',
        swapShoulder: 'D-Up',
      },
      nintendo: {
        interact: 'B',
        crouch: 'A',
        sprint: 'L3 / ZL',
        ability1: 'Y',
        ability2: 'R',
        torch: 'X',
        camera: 'R3',
        drop: 'D-Down',
        holdBreath: 'B',
        pause: '+',
        quickSettings: '-',
        consumable1: 'D-Left',
        consumable2: 'D-Right',
        objective: 'D-Up',
        leanLeft: 'L',
        leanRight: 'R',
        swapShoulder: 'D-Up',
      },
      generic: {
        interact: 'Btn 1',
        crouch: 'Btn 2',
        sprint: 'L3',
        ability1: 'Btn 3',
        ability2: 'RB',
        torch: 'Btn 4',
        camera: 'R3',
        drop: 'D-Down',
        holdBreath: 'Btn 1',
        pause: 'Start',
        quickSettings: 'Select',
        consumable1: 'D-Left',
        consumable2: 'D-Right',
        objective: 'D-Up',
        leanLeft: 'LB',
        leanRight: 'RB',
        swapShoulder: 'D-Up',
      },
    };
    return padGlyphs[brand][action];
  }

  // Keyboard
  const kbMap: Record<typeof action, string> = {
    interact: formatKeyCode(keys.interact),
    crouch: formatKeyCode(keys.crouch),
    sprint: formatKeyCode(keys.sprint),
    ability1: formatKeyCode(keys.abilityPrimary),
    ability2: formatKeyCode(keys.abilitySecondary),
    torch: formatKeyCode(keys.torch),
    camera: formatKeyCode(keys.cameraToggle),
    drop: formatKeyCode(keys.dropLantern),
    holdBreath: formatKeyCode(keys.holdBreath),
    pause: 'Esc',
    quickSettings: 'Home',
    consumable1: formatKeyCode(keys.consumable1),
    consumable2: formatKeyCode(keys.consumable2),
    objective: formatKeyCode(keys.objectiveOverlay),
    leanLeft: formatKeyCode(keys.leanLeft),
    leanRight: formatKeyCode(keys.leanRight),
    swapShoulder: formatKeyCode(keys.swapShoulder),
  };
  return kbMap[action];
}

export class InputManager {
  private keysDown = new Set<string>();
  private keysJustPressed = new Set<string>();
  private mouseDeltaX = 0;
  private mouseDeltaY = 0;
  private wheelDelta = 0;
  private rightMouseDown = false;
  private pointerLocked = false;

  // Touch bridge state
  public touchMoveX = 0;
  public touchMoveY = 0;
  public touchLookDeltaX = 0;
  public touchLookDeltaY = 0;
  public touchPinchDelta = 0;
  public touchButtonsHeld = new Set<string>();
  public touchButtonsPressed = new Set<string>();
  public touchSwapShoulder = false;

  // Gamepad tracking
  private prevPadButtons: boolean[] = [];
  private gamepadConnected = false;
  private gamepadBrand: GamepadBrand = 'xbox';
  private activePadIndex: number | null = null;
  private rumbleTimer = 0;

  public lastInput: InputDeviceType = 'keyboard';
  private onDisconnectPauseCb: (() => void) | null = null;
  private onInputChangeCb: ((device: InputDeviceType, brand: GamepadBrand) => void) | null = null;
  private onPointerUnlockPauseCb: (() => void) | null = null;

  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundMouseMove: (e: MouseEvent) => void;
  private boundMouseDown: (e: MouseEvent) => void;
  private boundMouseUp: (e: MouseEvent) => void;
  private boundWheel: (e: WheelEvent) => void;
  private boundPointerLockChange: () => void;
  private boundGamepadConnected: (e: GamepadEvent) => void;
  private boundGamepadDisconnected: (e: GamepadEvent) => void;
  private boundBlur: () => void;

  constructor() {
    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundMouseMove = this.handleMouseMove.bind(this);
    this.boundMouseDown = this.handleMouseDown.bind(this);
    this.boundMouseUp = this.handleMouseUp.bind(this);
    this.boundWheel = this.handleWheel.bind(this);
    this.boundPointerLockChange = this.handlePointerLockChange.bind(this);
    this.boundGamepadConnected = this.handleGamepadConnected.bind(this);
    this.boundGamepadDisconnected = this.handleGamepadDisconnected.bind(this);
    this.boundBlur = this.clearAllInputs.bind(this);

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('mousemove', this.boundMouseMove);
    window.addEventListener('mousedown', this.boundMouseDown);
    window.addEventListener('mouseup', this.boundMouseUp);
    window.addEventListener('wheel', this.boundWheel, { passive: true });
    document.addEventListener('pointerlockchange', this.boundPointerLockChange);
    window.addEventListener('gamepadconnected', this.boundGamepadConnected);
    window.addEventListener('gamepaddisconnected', this.boundGamepadDisconnected);
    window.addEventListener('blur', this.boundBlur);

    // Detect if touch device initially
    if ('ontouchstart' in window && window.innerWidth < 1024) {
      this.lastInput = 'touch';
    }
  }

  public setCallbacks(opts: {
    onDisconnectPause?: () => void;
    onInputChange?: (device: InputDeviceType, brand: GamepadBrand) => void;
    onPointerUnlockPause?: () => void;
  }): void {
    this.onDisconnectPauseCb = opts.onDisconnectPause || null;
    this.onInputChangeCb = opts.onInputChange || null;
    this.onPointerUnlockPauseCb = opts.onPointerUnlockPause || null;
  }

  public requestPointerLock(el: HTMLElement | null): void {
    if (!el || this.lastInput === 'touch') return;
    try {
      if (document.pointerLockElement !== el && el.requestPointerLock) {
        void el.requestPointerLock();
      }
    } catch {
      // Ignore pointer lock rejection on mobile/iframe
    }
  }

  public exitPointerLock(): void {
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock();
      }
    } catch {
      // Ignore
    }
  }

  public isPointerLocked(): boolean {
    return this.pointerLocked;
  }

  public markTouchActivity(): void {
    if (this.lastInput !== 'touch') {
      this.lastInput = 'touch';
      this.onInputChangeCb?.('touch', this.gamepadBrand);
    }
  }

  public triggerTouchButtonDown(id: string): void {
    this.markTouchActivity();
    if (!this.touchButtonsHeld.has(id)) {
      this.touchButtonsPressed.add(id);
    }
    this.touchButtonsHeld.add(id);
  }

  public triggerTouchButtonUp(id: string): void {
    this.touchButtonsHeld.delete(id);
  }

  private setInputDevice(dev: InputDeviceType): void {
    if (this.lastInput !== dev) {
      this.lastInput = dev;
      this.onInputChangeCb?.(dev, this.gamepadBrand);
    }
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (e.code === 'Tab' || e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'ArrowDown') {
      // Prevent browser focus jumping during active play if canvas/game focused
      if (this.pointerLocked) e.preventDefault();
    }
    if (!this.keysDown.has(e.code)) {
      this.keysJustPressed.add(e.code);
    }
    this.keysDown.add(e.code);
    this.setInputDevice('keyboard');
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keysDown.delete(e.code);
  }

  private handleMouseMove(e: MouseEvent): void {
    if (this.pointerLocked) {
      this.mouseDeltaX += e.movementX;
      this.mouseDeltaY += e.movementY;
      this.setInputDevice('keyboard');
    }
  }

  private handleMouseDown(e: MouseEvent): void {
    if (e.button === 2) {
      this.rightMouseDown = true;
    }
    if (this.pointerLocked) {
      this.setInputDevice('keyboard');
    }
  }

  private handleMouseUp(e: MouseEvent): void {
    if (e.button === 2) {
      this.rightMouseDown = false;
    }
  }

  private handleWheel(e: WheelEvent): void {
    if (this.pointerLocked) {
      this.wheelDelta += Math.sign(e.deltaY) * 0.35;
    }
  }

  private handlePointerLockChange(): void {
    const wasLocked = this.pointerLocked;
    this.pointerLocked = Boolean(document.pointerLockElement);
    if (wasLocked && !this.pointerLocked) {
      this.clearAllInputs();
      this.onPointerUnlockPauseCb?.();
    }
  }

  private handleGamepadConnected(e: GamepadEvent): void {
    this.gamepadConnected = true;
    this.activePadIndex = e.gamepad.index;
    this.gamepadBrand = detectGamepadBrand(e.gamepad.id);
    this.setInputDevice('gamepad');
  }

  private handleGamepadDisconnected(e: GamepadEvent): void {
    if (this.activePadIndex === e.gamepad.index) {
      this.gamepadConnected = false;
      this.activePadIndex = null;
      this.prevPadButtons = [];
      this.clearAllInputs();
      this.onDisconnectPauseCb?.();
    }
  }

  public clearAllInputs(): void {
    this.keysDown.clear();
    this.keysJustPressed.clear();
    this.rightMouseDown = false;
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchLookDeltaX = 0;
    this.touchLookDeltaY = 0;
    this.touchButtonsHeld.clear();
    this.touchButtonsPressed.clear();
  }

  private applyDeadzoneAndCurve(raw: number, deadzone: number, curve: number): number {
    const abs = Math.abs(raw);
    if (abs < deadzone) return 0;
    const norm = (abs - deadzone) / Math.max(0.001, 1 - deadzone);
    return Math.sign(raw) * Math.pow(Math.min(1, norm), curve);
  }

  public pollFrame(dt: number, settings: GameSettings): UnifiedInputFrame {
    const kb = settings.keyBindings;
    const ySign = settings.invertY ? -1 : 1;

    // Keyboard movement
    let moveX = 0;
    let moveY = 0;
    if (this.keysDown.has(kb.right) || this.keysDown.has('ArrowRight')) moveX += 1;
    if (this.keysDown.has(kb.left) || this.keysDown.has('ArrowLeft')) moveX -= 1;
    if (this.keysDown.has(kb.forward) || this.keysDown.has('ArrowUp')) moveY += 1;
    if (this.keysDown.has(kb.backward) || this.keysDown.has('ArrowDown')) moveY -= 1;

    // Touch movement
    if (Math.abs(this.touchMoveX) > 0.05 || Math.abs(this.touchMoveY) > 0.05) {
      moveX += this.touchMoveX;
      moveY += this.touchMoveY;
    }

    let lookDeltaX =
      this.mouseDeltaX * 0.0022 * settings.mouseSensitivity +
      this.touchLookDeltaX * 0.0045 * settings.touchSensitivity;
    let lookDeltaY =
      (this.mouseDeltaY * 0.0022 * settings.mouseSensitivity +
        this.touchLookDeltaY * 0.0045 * settings.touchSensitivity) *
      ySign;

    const pinchZoomDelta = this.wheelDelta + this.touchPinchDelta;

    let sprintHeld = this.keysDown.has(kb.sprint) || this.touchButtonsHeld.has('sprint');
    let sprintTogglePressed =
      this.keysJustPressed.has(kb.sprintToggle) || this.touchButtonsPressed.has('sprint');
    let crouchHeld =
      this.keysDown.has(kb.crouch) || this.keysDown.has('ControlLeft');
    let crouchTogglePressed =
      this.keysJustPressed.has(kb.crouch) ||
      this.keysJustPressed.has('ControlLeft') ||
      this.touchButtonsPressed.has('crouch');
    let interactHeld = this.keysDown.has(kb.interact) || this.touchButtonsHeld.has('interact');
    let interactPressed =
      this.keysJustPressed.has(kb.interact) || this.touchButtonsPressed.has('interact');
    let ability1Pressed =
      this.keysJustPressed.has(kb.abilityPrimary) || this.touchButtonsPressed.has('ability1');
    let ability2Pressed =
      this.keysJustPressed.has(kb.abilitySecondary) || this.touchButtonsPressed.has('ability2');
    let torchPressed =
      this.keysJustPressed.has(kb.torch) || this.touchButtonsPressed.has('torch');
    let torchAimHeld = this.rightMouseDown;
    let cameraTogglePressed = this.keysJustPressed.has(kb.cameraToggle);
    let swapShoulderPressed =
      this.keysJustPressed.has(kb.swapShoulder) || this.touchSwapShoulder;
    let leanInput = 0;
    if (this.keysDown.has(kb.leanLeft)) leanInput -= 1;
    if (this.keysDown.has(kb.leanRight) && kb.leanRight !== kb.swapShoulder) leanInput += 1;
    if (this.keysDown.has(kb.leanRight) && crouchHeld) leanInput += 1;

    let dropLanternPressed =
      this.keysJustPressed.has(kb.dropLantern) || this.touchButtonsPressed.has('drop');
    let holdBreathHeld =
      this.keysDown.has(kb.holdBreath) || this.touchButtonsHeld.has('drop');
    let holdBreathPressed =
      this.keysJustPressed.has(kb.holdBreath) || this.touchButtonsPressed.has('drop');
    let consumable1Pressed = this.keysJustPressed.has(kb.consumable1);
    let consumable2Pressed = this.keysJustPressed.has(kb.consumable2);
    let objectiveHeld = this.keysDown.has(kb.objectiveOverlay);
    let pausePressed = this.keysJustPressed.has('Escape');
    let quickSettingsPressed = this.keysJustPressed.has('Home');
    const perfHudPressed = this.keysJustPressed.has(kb.perfHud);
    const hopPressed = this.keysJustPressed.has('Space');

    // Poll Gamepad
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad =
      this.activePadIndex !== null
        ? pads[this.activePadIndex]
        : pads.find((p) => p && p.connected) || null;

    if (pad && pad.connected) {
      this.gamepadConnected = true;
      this.activePadIndex = pad.index;
      this.gamepadBrand = detectGamepadBrand(pad.id);

      const lx = this.applyDeadzoneAndCurve(pad.axes[0] || 0, settings.gamepadDeadzone, settings.gamepadCurve);
      const ly = this.applyDeadzoneAndCurve(-(pad.axes[1] || 0), settings.gamepadDeadzone, settings.gamepadCurve);
      const rx = this.applyDeadzoneAndCurve(pad.axes[2] || 0, settings.gamepadDeadzone, settings.gamepadCurve);
      const ry = this.applyDeadzoneAndCurve(pad.axes[3] || 0, settings.gamepadDeadzone, settings.gamepadCurve);

      if (Math.abs(lx) > 0 || Math.abs(ly) > 0) {
        moveX += lx;
        moveY += ly;
        this.setInputDevice('gamepad');
      }
      if (Math.abs(rx) > 0 || Math.abs(ry) > 0) {
        lookDeltaX += rx * 2.4 * dt * settings.gamepadSensitivity;
        lookDeltaY += ry * 2.1 * dt * settings.gamepadSensitivity * ySign;
        this.setInputDevice('gamepad');
      }

      const btnDown = (idx: number) => Boolean(pad.buttons[idx]?.pressed);
      const btnJust = (idx: number) => Boolean(pad.buttons[idx]?.pressed) && !this.prevPadButtons[idx];

      let anyPadBtn = false;
      for (let i = 0; i < pad.buttons.length; i++) {
        if (pad.buttons[i]?.pressed) anyPadBtn = true;
      }
      if (anyPadBtn) this.setInputDevice('gamepad');

      // Standard Mapping:
      // 0: A/Cross, 1: B/Circle, 2: X/Square, 3: Y/Triangle
      // 4: LB/L1, 5: RB/R1, 6: LT/L2, 7: RT/R2
      // 8: Back/Select, 9: Start/Options, 10: L3, 11: R3
      // 12: D-Up, 13: D-Down, 14: D-Left, 15: D-Right, 16: Guide
      if (btnJust(10)) sprintTogglePressed = true; // L3 click-to-toggle sprint
      if ((pad.buttons[6]?.value || 0) > 0.45) sprintHeld = true; // LT hold alternative
      if ((pad.buttons[7]?.value || 0) > 0.45) torchAimHeld = true; // RT aim torch

      if (btnJust(11)) cameraTogglePressed = true; // R3 camera toggle
      if (btnDown(0)) interactHeld = true;
      if (btnJust(0)) {
        interactPressed = true;
        holdBreathPressed = true;
      }
      if (btnDown(0) || btnDown(2)) holdBreathHeld = true;
      if (btnDown(1)) crouchHeld = true;
      if (btnJust(1)) crouchTogglePressed = true;
      if (btnJust(2)) ability1Pressed = true;
      if (btnJust(3)) torchPressed = true;
      if (btnJust(5)) ability2Pressed = true;
      if (btnDown(4)) leanInput -= 1;
      if (btnDown(5)) leanInput += 1;
      if (btnDown(12)) objectiveHeld = true;
      if (btnJust(13)) dropLanternPressed = true;
      if (btnJust(14)) consumable1Pressed = true;
      if (btnJust(15)) consumable2Pressed = true;
      if (btnJust(9)) pausePressed = true;
      if (btnJust(16) || btnJust(8)) quickSettingsPressed = true;

      this.prevPadButtons = pad.buttons.map((b) => Boolean(b?.pressed));
    }

    // Clamp move magnitude <= 1
    const moveLen = Math.hypot(moveX, moveY);
    if (moveLen > 1) {
      moveX /= moveLen;
      moveY /= moveLen;
    }

    // Clear per-frame accumulators
    this.keysJustPressed.clear();
    this.touchButtonsPressed.clear();
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;
    this.wheelDelta = 0;
    this.touchLookDeltaX = 0;
    this.touchLookDeltaY = 0;
    this.touchPinchDelta = 0;
    this.touchSwapShoulder = false;

    return {
      moveX,
      moveY,
      lookDeltaX,
      lookDeltaY,
      pinchZoomDelta,
      sprintHeld,
      sprintTogglePressed,
      crouchHeld,
      crouchTogglePressed,
      interactHeld,
      interactPressed,
      ability1Pressed,
      ability2Pressed,
      torchPressed,
      torchAimHeld,
      cameraTogglePressed,
      swapShoulderPressed,
      leanInput: Math.max(-1, Math.min(1, leanInput)),
      dropLanternPressed,
      holdBreathHeld,
      holdBreathPressed,
      consumable1Pressed,
      consumable2Pressed,
      objectiveHeld,
      pausePressed,
      quickSettingsPressed,
      perfHudPressed,
      hopPressed,
      lastInput: this.lastInput,
      gamepadConnected: this.gamepadConnected,
      gamepadBrand: this.gamepadBrand,
    };
  }

  public pulseRumble(dt: number, intensity: number, settings: GameSettings): void {
    if (settings.rumbleIntensity <= 0.02 || intensity <= 0.04) return;
    this.rumbleTimer -= dt;
    if (this.rumbleTimer > 0) return;
    this.rumbleTimer = 0.25;

    const scaled = Math.min(1, intensity * settings.rumbleIntensity);

    if (this.lastInput === 'touch' && navigator.vibrate) {
      try {
        navigator.vibrate(Math.round(35 + scaled * 75));
      } catch {}
    }

    if (this.activePadIndex !== null && navigator.getGamepads) {
      const pad = navigator.getGamepads()[this.activePadIndex];
      const actuator = (pad as unknown as { vibrationActuator?: { playEffect: (t: string, opts: object) => void } })?.vibrationActuator;
      if (actuator?.playEffect) {
        try {
          actuator.playEffect('dual-rumble', {
            startDelay: 0,
            duration: 140,
            weakMagnitude: scaled * 0.6,
            strongMagnitude: scaled,
          });
        } catch {}
      }
    }
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('mousemove', this.boundMouseMove);
    window.removeEventListener('mousedown', this.boundMouseDown);
    window.removeEventListener('mouseup', this.boundMouseUp);
    window.removeEventListener('wheel', this.boundWheel);
    document.removeEventListener('pointerlockchange', this.boundPointerLockChange);
    window.removeEventListener('gamepadconnected', this.boundGamepadConnected);
    window.removeEventListener('gamepaddisconnected', this.boundGamepadDisconnected);
    window.removeEventListener('blur', this.boundBlur);
  }
}
