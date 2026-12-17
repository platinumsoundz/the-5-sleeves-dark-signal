import { useCallback, useEffect, useRef, useState } from 'react';
import { CipherFragmentsModal } from './components/CipherFragmentsModal';
import { GameHUD } from './components/GameHUD';
import { HowToPlayModal } from './components/HowToPlayModal';
import { PauseModal } from './components/PauseModal';
import { QuickSettingsModal } from './components/QuickSettingsModal';
import { ResultsScreen } from './components/ResultsScreen';
import { SettingsModal } from './components/SettingsModal';
import { SetupScreen } from './components/SetupScreen';
import { StartupAndPreview } from './components/StartupAndPreview';
import { TitleScreen } from './components/TitleScreen';
import { TouchControlsOverlay } from './components/TouchControlsOverlay';
import { TouchLayoutEditor } from './components/TouchLayoutEditor';
import { DarkSignalEngine, RunConfig } from './game/gameEngine';
import { audioSynth } from './systems/audioSynth';
import { generateReadableSeed } from './systems/rng';
import {
  loadProgress,
  loadSettings,
  resetAllProgress,
  resetAllSettings,
  saveCheckpoint,
  saveProgress,
  saveSettings,
} from './systems/saveSystem';
import {
  GameSettings,
  HudSnapshot,
  RunResults,
  SaveProgress,
  ScreenState,
} from './types/game';

const INITIAL_HUD: HudSnapshot = {
  objectiveText: 'Recover 3 Soul Lanterns',
  lanternsBanked: 0,
  lanternsCarried: 0,
  lanternsTotal: 3,
  relaysRestored: 0,
  relaysTotal: 2,
  survivorsRescued: 0,
  survivorsFollowing: 0,
  survivorsTaken: 0,
  survivorPanic: false,
  stamina: 100,
  staminaLocked: false,
  energy: 100,
  fatigue: 0,
  spiritRestLock: false,
  signalLevel: 0,
  signalTrailMasked: false,
  possession: 0,
  huntActive: false,
  kaelState: 'DORMANT',
  kaelEyeFill: 0,
  kaelAlertSense: 'none',
  kaelDistance: 60,
  kaelBearingDeg: 0,
  concealment: 'hidden',
  inHaven: true,
  torchOn: false,
  torchAimed: false,
  cameraMode: 'third',
  shoulderSide: 'right',
  hidingType: null,
  holdBreathNeeded: false,
  holdBreathProgress: 1,
  holdBreathWarning: false,
  hidingQuietSeconds: 0,
  interactPrompt: null,
  interactRisk: null,
  interactHoldProgress: 0,
  ability1Cooldown: 0,
  ability1MaxCooldown: 16,
  ability1Active: 0,
  ability2Cooldown: 0,
  ability2MaxCooldown: 20,
  ability2Active: 0,
  consumables: { signalTonic: 0, quietCloth: 0, quietClothArmed: false },
  windAngleDeg: 25,
  windStrength: 0.5,
  subtitle: null,
  tutorialHint: null,
  statusBanner: null,
  heartbeatRateBpm: 50,
  heartbeatIntensity: 0,
  captureCorruption: 0,
  revealedTicks: [],
  elapsedMinutes: 0,
  elapsedSeconds: 0,
  gamepadConnected: false,
  gamepadBrand: 'xbox',
  lastInput: 'keyboard',
  perfStats: { fps: 60, frameMs: 16.6, tier: 'balanced' },
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<DarkSignalEngine | null>(null);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);

  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [progress, setProgress] = useState<SaveProgress>(() => loadProgress());

  const [screen, setScreen] = useState<ScreenState>(() =>
    settings.showIntroCards ? 'startup' : 'title'
  );
  const [introPlayedSession, setIntroPlayedSession] = useState<boolean>(false);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [activeRunConfig, setActiveRunConfig] = useState<RunConfig | null>(null);
  const [results, setResults] = useState<RunResults | null>(null);

  // Overlay modals
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showCipherModal, setShowCipherModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showQuickSettings, setShowQuickSettings] = useState(false);
  const [showTouchEditor, setShowTouchEditor] = useState(false);

  // Mount Three.js engine once
  useEffect(() => {
    if (!canvasMountRef.current) return;
    const engine = new DarkSignalEngine(canvasMountRef.current, settings, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onPauseRequest: () => {
        setScreen((prev) => (prev === 'playing' ? 'paused' : prev));
      },
      onQuickSettingsRequest: () => {
        setScreen((prev) => (prev === 'playing' ? 'paused' : prev));
        setShowQuickSettings(true);
      },
      onTogglePerfHud: () => {
        setSettings((prev) => {
          const next = { ...prev, showPerfHud: !prev.showPerfHud };
          saveSettings(next);
          return next;
        });
      },
      onRunComplete: (res) => {
        setResults(res);
        setProgress(loadProgress());
        setScreen(res.won ? 'results_win' : 'results_lose');
      },
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync screen state & settings to engine
  useEffect(() => {
    engineRef.current?.setScreenState(screen);
  }, [screen]);

  useEffect(() => {
    saveSettings(settings);
    engineRef.current?.updateSettings(settings);
  }, [settings]);

  // Wake Lock during active play on mobile
  useEffect(() => {
    if (screen === 'playing' && 'wakeLock' in navigator) {
      void (navigator as unknown as { wakeLock: { request: (t: string) => Promise<{ release: () => Promise<void> }> } })
        .wakeLock.request('screen')
        .then((wl) => {
          wakeLockRef.current = wl;
        })
        .catch(() => {});
    } else if (wakeLockRef.current) {
      void wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
    }
  }, [screen]);

  const handleStartNight = useCallback((cfg: RunConfig) => {
    const p = loadProgress();
    p.lastElement = cfg.element;
    p.lastOutfit = cfg.outfitVariant;
    p.lastHoodUp = cfg.hoodUp;
    p.lastSkinTone = cfg.skinTone ?? 0;
    p.lastCamera = cfg.cameraDefault;
    saveProgress(p);
    setProgress(p);

    setActiveRunConfig(cfg);
    setResults(null);
    setShowQuickSettings(false);
    setShowSettingsModal(false);
    setScreen('playing');
    engineRef.current?.startNight(cfg);
  }, []);

  const handleResumeCheckpoint = useCallback(() => {
    const p = loadProgress();
    if (!p.checkpoint) return;
    handleStartNight({
      seed: p.checkpoint.seed,
      element: p.checkpoint.element,
      outfitVariant: p.checkpoint.outfitVariant,
      hoodUp: p.checkpoint.hoodUp,
      skinTone: p.checkpoint.skinTone ?? p.lastSkinTone ?? 0,
      difficulty: p.checkpoint.difficulty,
      cameraDefault: p.lastCamera,
      checkpoint: p.checkpoint,
    });
  }, [handleStartNight]);

  const handleExitToTitle = useCallback(() => {
    setShowQuickSettings(false);
    setShowHowToPlay(false);
    setScreen('title');
    setProgress(loadProgress());
  }, []);

  const handleStartupDone = useCallback(() => {
    if (introPlayedSession) {
      setScreen('title');
    } else {
      setScreen('preview');
    }
  }, [introPlayedSession]);

  const handlePreviewDone = useCallback(() => {
    setIntroPlayedSession(true);
    setScreen('title');
  }, []);

  const handleSkipAll = useCallback(() => {
    setIntroPlayedSession(true);
    setSettings((prev) => ({ ...prev, showIntroCards: false }));
    setScreen('title');
  }, []);

  const inputManager = engineRef.current?.getInputManager();

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-[#060711] ${
        settings.largeText ? 'large-text-ui' : ''
      }`}
    >
      {/* Dedicated WebGL Mount Container */}
      <div
        ref={canvasMountRef}
        onClick={() => {
          audioSynth.unlock();
          if (screen === 'playing') {
            engineRef.current?.lockPointerForPlay();
          }
        }}
        className="fixed inset-0 w-full h-full"
      />

      {/* Startup & Preview Cards */}
      {(screen === 'startup' || screen === 'preview') && (
        <StartupAndPreview
          mode={screen}
          reduceMotion={settings.reduceMotion}
          lastInput={hud.lastInput}
          gamepadBrand={hud.gamepadBrand}
          onStartupDone={handleStartupDone}
          onPreviewDone={handlePreviewDone}
          onSkipAll={handleSkipAll}
        />
      )}

      {/* Title Screen */}
      {screen === 'title' && (
        <TitleScreen
          hasCheckpoint={Boolean(progress.checkpoint)}
          unlockedFragmentCount={progress.unlockedFragments.length}
          onPlay={() => setScreen('setup')}
          onResumeCheckpoint={handleResumeCheckpoint}
          onHowToPlay={() => setShowHowToPlay(true)}
          onCipherFragments={() => {
            setProgress(loadProgress());
            setShowCipherModal(true);
          }}
          onSettings={() => setShowSettingsModal(true)}
        />
      )}

      {/* Night Setup Screen */}
      {screen === 'setup' && (
        <SetupScreen
          initialDifficulty={settings.difficulty}
          initialElement={progress.lastElement}
          initialOutfit={progress.lastOutfit}
          initialHoodUp={progress.lastHoodUp}
          initialSkinTone={progress.lastSkinTone ?? 0}
          initialCamera={settings.cameraDefault}
          onBack={() => setScreen('title')}
          onStartNight={handleStartNight}
        />
      )}

      {/* Gameplay HUD + Touch Controls */}
      {screen === 'playing' && inputManager && (
        <>
          <GameHUD
            hud={hud}
            settings={settings}
            element={activeRunConfig?.element || 'wind'}
            difficulty={activeRunConfig?.difficulty || settings.difficulty}
            inputManager={inputManager}
            onPause={() => setScreen('paused')}
            onToggleCamera={() => engineRef.current?.toggleCameraMode()}
          />
          {hud.lastInput === 'touch' && (
            <TouchControlsOverlay
              layout={settings.touchLayout}
              element={activeRunConfig?.element || 'wind'}
              hud={hud}
              inputManager={inputManager}
            />
          )}
        </>
      )}

      {/* Pause Menu */}
      {screen === 'paused' && !showQuickSettings && !showHowToPlay && !showTouchEditor && (
        <PauseModal
          onResume={() => {
            setScreen('playing');
            engineRef.current?.lockPointerForPlay();
          }}
          onQuickSettings={() => setShowQuickSettings(true)}
          onHowToPlay={() => setShowHowToPlay(true)}
          onRestartNight={() => {
            if (activeRunConfig) {
              saveCheckpoint(null);
              handleStartNight({ ...activeRunConfig, checkpoint: null });
            }
          }}
          onExitToTitle={handleExitToTitle}
        />
      )}

      {/* Results Screen (Win / Lose) */}
      {(screen === 'results_win' || screen === 'results_lose') && results && (
        <ResultsScreen
          results={results}
          onPlayAgainSameSeed={() => {
            if (activeRunConfig) {
              saveCheckpoint(null);
              handleStartNight({ ...activeRunConfig, checkpoint: null });
            }
          }}
          onNewNight={() => {
            if (activeRunConfig) {
              saveCheckpoint(null);
              handleStartNight({
                ...activeRunConfig,
                seed: generateReadableSeed(),
                checkpoint: null,
              });
            }
          }}
          onChangeElement={() => {
            saveCheckpoint(null);
            setScreen('setup');
          }}
          onRetryFromCheckpoint={() => {
            const p = loadProgress();
            if (activeRunConfig && p.checkpoint) {
              handleStartNight({ ...activeRunConfig, checkpoint: p.checkpoint });
            } else if (activeRunConfig) {
              handleStartNight(activeRunConfig);
            }
          }}
          onSwitchToStory={() => {
            const p = loadProgress();
            setSettings((prev) => ({ ...prev, difficulty: 'story' }));
            if (activeRunConfig) {
              handleStartNight({
                ...activeRunConfig,
                difficulty: 'story',
                checkpoint: p.checkpoint || null,
              });
            }
          }}
          onExitToTitle={handleExitToTitle}
        />
      )}

      {/* Modals */}
      {showHowToPlay && (
        <HowToPlayModal
          lastInput={hud.lastInput}
          gamepadBrand={hud.gamepadBrand}
          keyBindings={settings.keyBindings}
          onClose={() => setShowHowToPlay(false)}
        />
      )}

      {showCipherModal && (
        <CipherFragmentsModal
          progress={progress}
          onClose={() => setShowCipherModal(false)}
        />
      )}

      {showSettingsModal && (
        <SettingsModal
          settings={settings}
          onChange={setSettings}
          onOpenTouchEditor={() => setShowTouchEditor(true)}
          onResetSettings={() => setSettings(resetAllSettings())}
          onResetSave={() => setProgress(resetAllProgress())}
          onReplayIntro={() => {
            setShowSettingsModal(false);
            setIntroPlayedSession(false);
            setScreen('startup');
          }}
          onClose={() => setShowSettingsModal(false)}
        />
      )}

      {showQuickSettings && (
        <QuickSettingsModal
          settings={settings}
          onChange={setSettings}
          onOpenTouchEditor={() => setShowTouchEditor(true)}
          onExitToTitle={handleExitToTitle}
          onClose={() => setShowQuickSettings(false)}
        />
      )}

      {showTouchEditor && (
        <TouchLayoutEditor
          layout={settings.touchLayout}
          onChange={(nextLayout) =>
            setSettings((prev) => ({ ...prev, touchLayout: nextLayout }))
          }
          onClose={() => setShowTouchEditor(false)}
        />
      )}
    </div>
  );
}
