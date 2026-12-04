import { useEffect, useRef, useState } from 'react';
import { Bot, Heart, Home, RotateCcw, Settings, Sparkles } from 'lucide-react';
import { EventBus } from '../core/EventBus';
import { useGameStore } from '../state/useGameStore';

interface StoryBannerState {
  active: boolean;
  text: string;
  step: number;
  total: number;
}

interface TaskCardState {
  active: boolean;
  taskIndex: number;
  totalTasks: number;
  title: string;
  subtitle: string;
  keys: Array<{ id: string; label: string; done: boolean }>;
  readyCount: number;
  partySize: number;
}

interface HUDControllerProps {
  onRestart: () => void;
}

/**
 * Decoupled HUD controller: listens to EventBus events from gameplay systems
 * and renders HUD, Lore Tablet modal, and Level Complete overlay.
 */
export function HUDController({ onRestart }: HUDControllerProps) {
  const levelId = useGameStore((s) => s.levelId);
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
  const setScreen = useGameStore((s) => s.setScreen);
  const openSettings = useGameStore((s) => s.openSettings);

  const [captionText, setCaptionText] = useState<string | null>(null);
  const [tutorialPrompt, setTutorialPrompt] = useState<string | null>(null);
  const [storyBanner, setStoryBanner] = useState<StoryBannerState>({
    active: false,
    text: '',
    step: 0,
    total: 3,
  });
  const [taskCard, setTaskCard] = useState<TaskCardState>({
    active: false,
    taskIndex: 0,
    totalTasks: 6,
    title: '',
    subtitle: '',
    keys: [],
    readyCount: 0,
    partySize: 1,
  });
  const captionTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const store = useGameStore.getState();
    const unsubs = [
      EventBus.on('LEVEL_STATS', (stats) => {
        store.setLevelStats(stats);
        setCaptionText(null);
        setTutorialPrompt(null);
        setStoryBanner((prev) => (prev.active ? { ...prev, active: false } : prev));
        setTaskCard((prev) => (prev.active ? { ...prev, active: false } : prev));
      }),
      EventBus.on('FPS_UPDATE', ({ fps: nextFps }) => store.setFps(nextFps)),
      EventBus.on('HERO_DAMAGED', ({ hp: nextHp }) => store.setHp(nextHp)),
      EventBus.on('SHARD_COLLECTED', () => store.incrementShards()),
      EventBus.on('ENTITY_SEVERED', ({ kind }) => {
        if (kind === 'bot') store.incrementBotsCalmed();
        else store.incrementAnimalsFreed();
      }),
      EventBus.on('TABLET_OPEN', ({ title, lines }) => store.setActiveTablet({ title, lines })),
      EventBus.on('TABLET_CLOSE', () => store.setActiveTablet(null)),
      EventBus.on('INTERACT_PROMPT', ({ label }) => store.setNearbyInteractLabel(label)),
      EventBus.on('CAPTION_SHOW', ({ text, durationMs = 5200 }) => {
        setCaptionText(text);
        if (captionTimerRef.current !== null) {
          window.clearTimeout(captionTimerRef.current);
        }
        captionTimerRef.current = window.setTimeout(() => {
          setCaptionText(null);
          captionTimerRef.current = null;
        }, durationMs);
      }),
      EventBus.on('TUTORIAL_PROMPT', ({ label }) => setTutorialPrompt(label)),
      EventBus.on('STORY_BANNER_SHOW', ({ active, text = '', step = 0, total = 3 }) => {
        setStoryBanner({ active, text, step, total });
      }),
      EventBus.on('TUTORIAL_TASK_UPDATE', (payload) => {
        setTaskCard(payload);
      }),
      EventBus.on('TUTORIAL_COMPLETE', () => {
        setTaskCard((prev) => ({ ...prev, active: false }));
      }),
      EventBus.on('LEVEL_COMPLETE', ({ levelId, levelName: name }) => {
        if (levelId !== '00_awakening_ridge') {
          void store.completeCurrentLevel(levelId, name);
        }
      }),
    ];
    return () => {
      if (captionTimerRef.current !== null) {
        window.clearTimeout(captionTimerRef.current);
      }
      for (const unsub of unsubs) unsub();
    };
  }, []);

  useEffect(() => {
    if (!storyBanner.active) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        EventBus.emit('STORY_BANNER_ADVANCE');
      } else if (e.code === 'Escape') {
        EventBus.emit('STORY_BANNER_SKIP');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [storyBanner.active]);

  return (
    <>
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
          {levelId !== '00_awakening_ridge' && (
            <>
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
            </>
          )}
          <span className="stat-chip" style={{ color: '#94a3b8' }}>
            {fps} FPS
          </span>
          <button
            type="button"
            className="hud-btn"
            onClick={onRestart}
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
            onClick={() => setScreen('lobby')}
            title="Return to Lobby"
          >
            <Home size={14} />
            Lobby
          </button>
        </div>
      </div>

      {nearbyInteractLabel && !activeTablet && !isTouchDevice && (
        <div className="interact-prompt">{nearbyInteractLabel}</div>
      )}

      {tutorialPrompt && !activeTablet && !nearbyInteractLabel && !isTouchDevice && (
        <div className="tutorial-prompt">{tutorialPrompt}</div>
      )}

      {captionText && !activeTablet && !storyBanner.active && (
        <div className="story-caption">{captionText}</div>
      )}

      {storyBanner.active && !activeTablet && (
        <div
          className="onboarding-story-banner"
          role="button"
          tabIndex={0}
          onClick={() => EventBus.emit('STORY_BANNER_ADVANCE')}
        >
          <div className="onboarding-story-step">
            Prologue · {storyBanner.step + 1} / {storyBanner.total}
          </div>
          <div className="onboarding-story-text">{storyBanner.text}</div>
          <div className="onboarding-story-actions">
            <span className="onboarding-continue-hint">[Space / Click] Continue</span>
            <button
              type="button"
              className="onboarding-skip-btn"
              onClick={(e) => {
                e.stopPropagation();
                EventBus.emit('STORY_BANNER_SKIP');
              }}
            >
              Skip
            </button>
          </div>
        </div>
      )}

      {taskCard.active && !storyBanner.active && !activeTablet && (
        <div className="onboarding-task-card">
          <div className="onboarding-task-header">
            <span className="onboarding-task-badge">
              Step {taskCard.taskIndex + 1}/{taskCard.totalTasks}
            </span>
            <span className="onboarding-task-title">{taskCard.title}</span>
            {taskCard.partySize > 1 && (
              <span className="onboarding-party-counter">
                {taskCard.readyCount}/{taskCard.partySize} Ready
              </span>
            )}
          </div>
          <div className="onboarding-task-subtitle">{taskCard.subtitle}</div>
          <div className="onboarding-keycaps">
            {taskCard.keys.map((k) => (
              <span key={k.id} className={`onboarding-keycap ${k.done ? 'done' : ''}`}>
                {k.label}
              </span>
            ))}
          </div>
        </div>
      )}

      {activeTablet && (
        <div className="tablet-modal-backdrop" onClick={() => setActiveTablet(null)}>
          <div className="tablet-modal" onClick={(e) => e.stopPropagation()}>
            <h2>{activeTablet.title}</h2>
            {activeTablet.lines.map((line, idx) => (
              <p key={idx}>{line}</p>
            ))}
            <button type="button" className="tablet-close" onClick={() => setActiveTablet(null)}>
              Continue (E / Space)
            </button>
          </div>
        </div>
      )}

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
              <button type="button" className="btn-secondary" onClick={onRestart}>
                Replay Level
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setScreen('lobby')}
              >
                Return to Lobby
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
