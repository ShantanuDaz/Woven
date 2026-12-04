import { EventBus } from '../../../core/EventBus';
import { CampaignState } from '../../../state/CampaignState';
import type { LevelHooks, LoadedLevel } from '../../../world/LevelLoader';

const STORY_LINES = [
  'Ten years ago, the living grid put humanity to sleep to save an exhausted Earth.',
  'While the world healed in quiet, static crept into the roots—trapping the creatures of the forest.',
  'You have woken with a rare Resonance. Let’s remember how to move through this world.',
];

let storyStep = 0;
let phase: 'story' | 'tasks' | 'done' = 'story';
let taskIndex = 0;
let partySize = 1;

const moveKeys = { W: false, A: false, S: false, D: false };
let jumpedAcrossCreek = false;
let dashedOnce = false;
let openedTablet = false;
let closedTablet = false;
let shownSeverCaption = false;
let barrierLowered = false;

let unsubs: Array<() => void> = [];

function cleanupListeners(): void {
  for (let i = 0; i < unsubs.length; i++) {
    unsubs[i]();
  }
  unsubs = [];
}

function emitCurrentTask(): void {
  if (phase !== 'tasks') return;
  const totalTasks = 6;

  if (taskIndex === 0) {
    EventBus.emit('TUTORIAL_TASK_UPDATE', {
      active: true,
      taskIndex: 0,
      totalTasks,
      title: 'Awaken Movement',
      subtitle: 'Press each directional key to lower the glade barrier',
      keys: [
        { id: 'W', label: 'W', done: moveKeys.W },
        { id: 'A', label: 'A', done: moveKeys.A },
        { id: 'S', label: 'S', done: moveKeys.S },
        { id: 'D', label: 'D', done: moveKeys.D },
      ],
      readyCount: moveKeys.W && moveKeys.A && moveKeys.S && moveKeys.D ? partySize : 0,
      partySize,
    });
  } else if (taskIndex === 1) {
    EventBus.emit('TUTORIAL_TASK_UPDATE', {
      active: true,
      taskIndex: 1,
      totalTasks,
      title: 'Cross the Forest Creek',
      subtitle: 'Jump across the broken cedar bridge over the turquoise stream',
      keys: [{ id: 'SPACE', label: 'SPACE', done: jumpedAcrossCreek }],
      readyCount: jumpedAcrossCreek ? partySize : 0,
      partySize,
    });
  } else if (taskIndex === 2) {
    EventBus.emit('TUTORIAL_TASK_UPDATE', {
      active: true,
      taskIndex: 2,
      totalTasks,
      title: 'Resonance Dash',
      subtitle: 'Surge forward along the woodland trail',
      keys: [{ id: 'SHIFT', label: 'SHIFT', done: dashedOnce }],
      readyCount: dashedOnce ? partySize : 0,
      partySize,
    });
  } else if (taskIndex === 3) {
    EventBus.emit('TUTORIAL_TASK_UPDATE', {
      active: true,
      taskIndex: 3,
      totalTasks,
      title: 'Sever the Static',
      subtitle: 'Aim at the collared forest creature and pulse to free it',
      keys: [
        { id: 'AIM', label: 'Aim', done: false },
        { id: 'CLICK', label: 'Click', done: false },
      ],
      readyCount: 0,
      partySize,
    });
  } else if (taskIndex === 4) {
    EventBus.emit('TUTORIAL_TASK_UPDATE', {
      active: true,
      taskIndex: 4,
      totalTasks,
      title: 'Read the Archive',
      subtitle: 'Inspect the carved Stone Tablet near the coral-blossom tree',
      keys: [{ id: 'E', label: 'E', done: closedTablet }],
      readyCount: closedTablet ? partySize : 0,
      partySize,
    });
  } else {
    EventBus.emit('TUTORIAL_TASK_UPDATE', {
      active: true,
      taskIndex: 5,
      totalTasks,
      title: 'Open the Symmetry Gate',
      subtitle: 'Stand on a Symmetry Medallion with Echo or your party, then enter the gate',
      keys: [{ id: 'GATE', label: 'Medallion', done: false }],
      readyCount: 0,
      partySize,
    });
  }
}

function startPhase2(): void {
  phase = 'tasks';
  taskIndex = 0;
  EventBus.emit('STORY_BANNER_SHOW', { active: false });
  EventBus.emit('PLAYER_INPUT_LOCKED', { locked: false });
  emitCurrentTask();
}

export const awakeningRidgeHooks: LevelHooks = {
  onEnter(): void {
    cleanupListeners();
    storyStep = 0;
    phase = 'story';
    taskIndex = 0;
    moveKeys.W = false;
    moveKeys.A = false;
    moveKeys.S = false;
    moveKeys.D = false;
    jumpedAcrossCreek = false;
    dashedOnce = false;
    openedTablet = false;
    closedTablet = false;
    shownSeverCaption = false;
    barrierLowered = false;

    // Phase 1: Living World Story Banner with locked player input
    EventBus.emit('PLAYER_INPUT_LOCKED', { locked: true });
    EventBus.emit('TUTORIAL_TASK_UPDATE', {
      active: false,
      taskIndex: 0,
      totalTasks: 6,
      title: '',
      subtitle: '',
      keys: [],
      readyCount: 0,
      partySize,
    });
    EventBus.emit('STORY_BANNER_SHOW', {
      active: true,
      text: STORY_LINES[0],
      step: 0,
      total: STORY_LINES.length,
    });

    unsubs.push(
      EventBus.on('STORY_BANNER_ADVANCE', () => {
        if (phase !== 'story') return;
        storyStep += 1;
        if (storyStep < STORY_LINES.length) {
          EventBus.emit('STORY_BANNER_SHOW', {
            active: true,
            text: STORY_LINES[storyStep],
            step: storyStep,
            total: STORY_LINES.length,
          });
        } else {
          startPhase2();
        }
      }),
      EventBus.on('STORY_BANNER_SKIP', () => {
        if (phase === 'story') startPhase2();
      }),
      EventBus.on('PARTY_SIZE_CHANGED', ({ partySize: nextSize }) => {
        partySize = Math.max(1, nextSize);
        emitCurrentTask();
      }),
      EventBus.on('INPUT_ACTION', ({ action }) => {
        if (phase !== 'tasks') return;
        if (taskIndex === 0 && (action === 'W' || action === 'A' || action === 'S' || action === 'D')) {
          if (!moveKeys[action]) {
            moveKeys[action] = true;
            const doneCount =
              (moveKeys.W ? 1 : 0) +
              (moveKeys.A ? 1 : 0) +
              (moveKeys.S ? 1 : 0) +
              (moveKeys.D ? 1 : 0);
            EventBus.emit('TUTORIAL_KEY_PRESSED', { keyId: action, stepIndex: doneCount - 1 });
            if (doneCount === 4) {
              barrierLowered = true;
              taskIndex = 1;
            }
            emitCurrentTask();
          }
        } else if (taskIndex === 2 && action === 'DASH' && !dashedOnce) {
          dashedOnce = true;
          EventBus.emit('TUTORIAL_KEY_PRESSED', { keyId: 'SHIFT', stepIndex: 2 });
          taskIndex = 3;
          emitCurrentTask();
        }
      }),
      EventBus.on('TABLET_OPEN', () => {
        if (phase === 'tasks' && taskIndex === 4) {
          openedTablet = true;
        }
      }),
      EventBus.on('TABLET_CLOSE', () => {
        if (phase === 'tasks' && taskIndex === 4 && openedTablet && !closedTablet) {
          closedTablet = true;
          EventBus.emit('TUTORIAL_KEY_PRESSED', { keyId: 'E', stepIndex: 4 });
          taskIndex = 5;
          emitCurrentTask();
        }
      })
    );
  },

  onUpdate(dt: number, elapsed: number, level: LoadedLevel): void {
    // Pulse Symmetry Medallions
    for (let i = 0; i < level.symmetryPlates.length; i++) {
      const plate = level.symmetryPlates[i];
      plate.ringMat.emissiveIntensity = plate.active
        ? 2.1
        : 1.1 + Math.sin(elapsed * 2.5 + i) * 0.25;
    }

    // Smoothly lower the soft vine/stone barrier once Task 1 (Move) completes
    if (level.tutorialBarrier) {
      const targetY = barrierLowered ? -0.4 : 0.9;
      level.tutorialBarrier.position.y +=
        (targetY - level.tutorialBarrier.position.y) * Math.min(1, 5.5 * dt);
    }

    if (phase !== 'tasks') return;

    const hero = level.heroPosUniform.value;

    // Task 2: Jump across the broken cedar bridge over the turquoise stream
    if (taskIndex === 1 && !jumpedAcrossCreek) {
      if (hero.z < -9.2 && hero.y <= 0.55) {
        jumpedAcrossCreek = true;
        EventBus.emit('TUTORIAL_KEY_PRESSED', { keyId: 'SPACE', stepIndex: 1 });
        taskIndex = 2;
        emitCurrentTask();
      }
    }

    // Task 4: Free the static-collared forest creature
    if (taskIndex === 3) {
      if (!shownSeverCaption && hero.z < -12.6) {
        shownSeverCaption = true;
        EventBus.emit('CAPTION_SHOW', {
          text: 'Do not destroy. Sever the static, and set them free.',
          durationMs: 5500,
        });
      }
      const fox = level.wildlife[0];
      if (fox && fox.freed) {
        EventBus.emit('TUTORIAL_KEY_PRESSED', { keyId: 'CLICK', stepIndex: 3 });
        taskIndex = 4;
        emitCurrentTask();
      }
    }
  },

  onComplete(): void {
    phase = 'done';
    cleanupListeners();
    EventBus.emit('PLAYER_INPUT_LOCKED', { locked: false });
    EventBus.emit('STORY_BANNER_SHOW', { active: false });
    EventBus.emit('TUTORIAL_TASK_UPDATE', {
      active: false,
      taskIndex: 5,
      totalTasks: 6,
      title: '',
      subtitle: '',
      keys: [],
      readyCount: partySize,
      partySize,
    });
    EventBus.emit('TUTORIAL_COMPLETE');
    CampaignState.markTutorialCompleted();
  },
};
