import { useEffect, useRef, useState } from 'react';
import type { InputManager } from './core/InputManager';
import { WovenGame } from './core/WovenGame';
import { awakeningRidgeConfig } from './regions/00_prologue/00_awakening_ridge/level.config';
import { awakeningRidgeHooks } from './regions/00_prologue/00_awakening_ridge/level.hooks';
import { sunlitPiazzaConfig } from './regions/01_europe/01_sunlit_plaza/level.config';
import { sunlitPiazzaHooks } from './regions/01_europe/01_sunlit_plaza/level.hooks';
import { CampaignState } from './state/CampaignState';
import { useGameStore } from './state/useGameStore';
import { HUDController } from './ui/HUDController';
import { LobbyUI } from './ui/LobbyUI';
import { MobileControls } from './ui/MobileControls';
import { SettingsPage } from './ui/SettingsPage';

export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gameRef = useRef<WovenGame | null>(null);
  const [inputManager, setInputManager] = useState<InputManager | null>(null);

  const screen = useGameStore((s) => s.screen);
  const setScreen = useGameStore((s) => s.setScreen);
  const bootstrap = useGameStore((s) => s.bootstrap);
  const isTouchDevice = useGameStore((s) => s.isTouchDevice);

  const isLive3D = screen === 'lobby' || screen === 'playing';

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  useEffect(() => {
    if (!isLive3D) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const game = new WovenGame(canvas);
    gameRef.current = game;
    game.setLobbyMode(screen === 'lobby');
    game.loadLevel(awakeningRidgeConfig, awakeningRidgeHooks);
    game.start();
    setInputManager(game.inputManager);

    const onResize = () => {
      game.resize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      game.dispose();
      gameRef.current = null;
      setInputManager(null);
    };
    // Mount once when entering live 3D ('lobby' or 'playing') so lobby -> playing has zero cut!
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLive3D]);

  useEffect(() => {
    if (screen === 'lobby' && gameRef.current) {
      gameRef.current.setLobbyMode(true);
      gameRef.current.loadLevel(awakeningRidgeConfig, awakeningRidgeHooks);
    }
  }, [screen]);

  const handleBeginJourney = (continueSave: boolean) => {
    const game = gameRef.current;
    if (!game) return;
    if (continueSave && CampaignState.load().tutorialCompleted) {
      game.setLobbyMode(false);
      game.loadLevel(sunlitPiazzaConfig, sunlitPiazzaHooks);
    } else {
      game.beginJourney();
    }
    setScreen('playing');
  };

  if (screen === 'loading') {
    return (
      <div className="screen-backdrop">
        <div className="loading-pill">Awakening Sanctuary...</div>
      </div>
    );
  }
  if (screen === 'settings') return <SettingsPage />;

  return (
    <div className="game-shell">
      <canvas ref={canvasRef} className="game-canvas" />

      {screen === 'lobby' && (
        <LobbyUI
          onBeginJourney={handleBeginJourney}
          onProfileChanged={() => gameRef.current?.refreshHeroProfile()}
          onGuestJoined={(peerId, cfg) => gameRef.current?.spawnLobbyGuest(peerId, cfg)}
          onGuestLeft={(peerId) => gameRef.current?.removeLobbyGuest(peerId)}
        />
      )}

      {screen === 'playing' && (
        <>
          <HUDController onRestart={() => gameRef.current?.restartLevel()} />

          {!isTouchDevice && (
            <div className="controls-footer">
              WASD Move · Mouse Aim · Click Mind Sever · Space Jump · Shift Dodge · E Read
            </div>
          )}

          {isTouchDevice && inputManager && <MobileControls inputManager={inputManager} />}
        </>
      )}
    </div>
  );
}

export default App;
