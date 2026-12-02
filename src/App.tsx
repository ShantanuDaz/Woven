import { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Bot,
  Heart,
  RotateCcw,
  Home,
  Settings,
} from 'lucide-react';
import { GameEngine } from './engine/GameEngine';
import type { InputManager } from './engine/InputManager';
import { sunlitPiazzaLevel } from './levels/europe/sunlit-piazza';
import { useGameStore } from './store/useGameStore';
import { MobileControls } from './ui/MobileControls';
import { CharacterSetupPage } from './ui/CharacterSetupPage';
import { RestingHubPage } from './ui/RestingHubPage';
import { SettingsPage } from './ui/SettingsPage';
import { StoryIntroPage } from './ui/StoryIntroPage';
import { OpeningCinematicPage } from './ui/OpeningCinematicPage';

export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [inputManager, setInputManager] = useState<InputManager | null>(null);

  const screen = useGameStore((s) => s.screen);
  const bootstrap = useGameStore((s) => s.bootstrap);
  const setScreen = useGameStore((s) => s.setScreen);
  const openSettings = useGameStore((s) => s.openSettings);

  const levelName = useGameStore((s) => s.levelName);
  const levelSubtitle = useGameStore((s) => s.levelSubtitle);
  const hp = useGameStore((s) => s.hp);
  const maxHp = useGameStore((s) => s.maxHp);
  const shardsCollected = useGameStore((s) => s.shardsCollected);
  const shardsTotal = useGameStore((s) => s.shardsTotal);
  const botsCalmed = useGameStore((s) => s.botsCalmed);
  const botsTotal = useGameStore((s) => s.botsTotal);
  const animalsFreed = useGameStore((s) => s.animalsFreed);
  const animalsTotal = useGameStore((s) => s.animalsTotal);
  const activeTablet = useGameStore((s) => s.activeTablet);
  const nearbyInteractLabel = useGameStore((s) => s.nearbyInteractLabel);
  const levelCompleted = useGameStore((s) => s.levelCompleted);
  const isTouchDevice = useGameStore((s) => s.isTouchDevice);
  const fps = useGameStore((s) => s.fps);
  const setActiveTablet = useGameStore((s) => s.setActiveTablet);

  // Load IndexedDB profile + journeys on startup
  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  // Mount Lean 3D engine only when entering 'playing' screen
  useEffect(() => {
    if (screen !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new GameEngine(canvas);
    engineRef.current = engine;
    engine.loadLevel(sunlitPiazzaLevel);
    engine.start();
    setInputManager(engine.inputManager);

    const onResize = () => {
      engine.resize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      engine.dispose();
      engineRef.current = null;
      setInputManager(null);
    };
  }, [screen]);

  if (screen === 'loading') {
    return (
      <div className="screen-backdrop">
        <div className="loading-pill">Awakening Sanctuary...</div>
      </div>
    );
  }

  if (screen === 'opening-cinematic') {
    return <OpeningCinematicPage />;
  }

  if (screen === 'character-setup') {
    return <CharacterSetupPage />;
  }

  if (screen === 'resting-hub') {
    return <RestingHubPage />;
  }

  if (screen === 'settings') {
    return <SettingsPage />;
  }

  if (screen === 'story-intro') {
    return <StoryIntroPage />;
  }

  return (
    <div className="game-shell">
      <canvas ref={canvasRef} className="game-canvas" />

      {/* Top HUD */}
      <div className="hud-top">
        <div className="hud-panel">
          <div className="hud-title">{levelName}</div>
          <div className="hud-subtitle">{levelSubtitle}</div>
          <div className="hud-hearts" aria-label="Resonance Health">
            {Array.from({ length: maxHp }).map((_, i) => (
              <span key={i} className={`hud-pip ${i < hp ? 'active' : ''}`} />
            ))}
          </div>
        </div>

        <div className="hud-panel hud-stats">
          <span className="stat-chip">
            <Sparkles size={14} color="#ffe066" />
            Shards {shardsCollected}/{shardsTotal}
          </span>
          <span className="stat-chip">
            <Bot size={14} color="#5ef2ff" />
            Bots {botsCalmed}/{botsTotal}
          </span>
          <span className="stat-chip">
            <Heart size={14} color="#fb923c" />
            Wildlife {animalsFreed}/{animalsTotal}
          </span>
          <span className="stat-chip" style={{ color: '#94a3b8' }}>
            {fps} FPS
          </span>
          <button
            type="button"
            className="hud-btn"
            onClick={() => engineRef.current?.restartLevel()}
            title="Restart Level"
          >
            <RotateCcw size={14} />
            Reset
          </button>
          <button
            type="button"
            className="hud-btn"
            onClick={() => openSettings('playing')}
            title="Settings"
          >
            <Settings size={14} />
          </button>
          <button
            type="button"
            className="hud-btn"
            onClick={() => setScreen('resting-hub')}
            title="Return to Sanctuary"
          >
            <Home size={14} />
            Hub
          </button>
        </div>
      </div>

      {/* Interact Prompt */}
      {nearbyInteractLabel && !activeTablet && !isTouchDevice && (
        <div className="interact-prompt">{nearbyInteractLabel}</div>
      )}

      {/* Tablet Reader Modal */}
      {activeTablet && (
        <div
          className="tablet-modal-backdrop"
          onClick={() => setActiveTablet(null)}
        >
          <div className="tablet-modal" onClick={(e) => e.stopPropagation()}>
            <h2>{activeTablet.title}</h2>
            {activeTablet.lines.map((line, idx) => (
              <p key={idx}>{line}</p>
            ))}
            <button
              type="button"
              className="tablet-close"
              onClick={() => setActiveTablet(null)}
            >
              Continue (E / Space)
            </button>
          </div>
        </div>
      )}

      {/* Level Complete Modal */}
      {levelCompleted && (
        <div className="tablet-modal-backdrop">
          <div className="tablet-modal">
            <h2>{levelName} Restored</h2>
            <p>
              Resonance Shards gathered ({shardsCollected}/{shardsTotal}), Sentry Bots calmed (
              {botsCalmed}/{botsTotal}), and Wildlife freed ({animalsFreed}/{animalsTotal}).
            </p>
            <p style={{ color: '#94e2d5' }}>Your Journey timeline has been saved.</p>
            <div className="chip-row" style={{ marginTop: 14, justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => engineRef.current?.restartLevel()}
              >
                Replay Level
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setScreen('resting-hub')}
              >
                Return to Sanctuary
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Desktop Controls Bar */}
      {!isTouchDevice && (
        <div className="controls-footer">
          WASD Move · Mouse Aim · Click Mind Sever · Space Jump · Shift Dodge · E Read
        </div>
      )}

      {/* Mobile Touch Controls */}
      {isTouchDevice && inputManager && (
        <MobileControls inputManager={inputManager} />
      )}
    </div>
  );
}

export default App;
