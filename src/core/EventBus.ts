export type GameEventMap = {
  ENTITY_SEVERED: { id: string; kind: 'bot' | 'wildlife' };
  KEY_UNLOCKED: { levelId: string };
  SHARD_COLLECTED: { id: string; collected: number; total: number };
  TABLET_OPEN: { id: string; title: string; lines: string[] };
  TABLET_CLOSE: undefined;
  HERO_DAMAGED: { hp: number; maxHp: number };
  LEVEL_COMPLETE: { levelId: string; levelName: string };
  INTERACT_PROMPT: { label: string | null };
  CAPTION_SHOW: { text: string; durationMs?: number };
  TUTORIAL_PROMPT: { label: string | null };
  PLAYER_INPUT_LOCKED: { locked: boolean };
  STORY_BANNER_SHOW: {
    active: boolean;
    text?: string;
    step?: number;
    total?: number;
  };
  STORY_BANNER_ADVANCE: undefined;
  STORY_BANNER_SKIP: undefined;
  TUTORIAL_TASK_UPDATE: {
    active: boolean;
    taskIndex: number;
    totalTasks: number;
    title: string;
    subtitle: string;
    keys: Array<{ id: string; label: string; done: boolean }>;
    readyCount: number;
    partySize: number;
  };
  TUTORIAL_KEY_PRESSED: { keyId: string; stepIndex?: number };
  TUTORIAL_COMPLETE: undefined;
  INPUT_ACTION: { action: 'W' | 'A' | 'S' | 'D' | 'JUMP' | 'DASH' | 'SEVER' };
  PARTY_SIZE_CHANGED: { partySize: number };
  GAMEPLAY_STARTED: undefined;
  FPS_UPDATE: { fps: number };
  LEVEL_STATS: {
    levelId: string;
    levelName: string;
    levelSubtitle: string;
    shardsTotal: number;
    botsTotal: number;
    animalsTotal: number;
  };
  CINEMATIC_BEAT: { actIndex: number; title: string };
  CINEMATIC_COMPLETE: undefined;
};

type Listener<T> = (payload: T) => void;

class EventBusImpl {
  private readonly listeners = new Map<keyof GameEventMap, Set<Listener<never>>>();

  public on<K extends keyof GameEventMap>(
    event: K,
    listener: Listener<GameEventMap[K]>
  ): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(listener as Listener<never>);
    return () => {
      set?.delete(listener as Listener<never>);
    };
  }

  public emit<K extends keyof GameEventMap>(
    event: K,
    ...args: GameEventMap[K] extends undefined ? [] : [GameEventMap[K]]
  ): void {
    const set = this.listeners.get(event);
    if (!set) return;
    const payload = args[0] as GameEventMap[K];
    for (const fn of set) {
      (fn as Listener<GameEventMap[K]>)(payload);
    }
  }

  public clear(): void {
    this.listeners.clear();
  }
}

export const EventBus = new EventBusImpl();
