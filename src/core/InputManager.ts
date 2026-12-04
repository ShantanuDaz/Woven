import type { HeroInputState } from './types';
import type { Engine } from './Engine';
import { useGameStore } from '../state/useGameStore';

const INV_SQRT2 = Math.SQRT1_2;

export class InputManager {
  private readonly keys = new Set<string>();
  private pointerNdcX = 0;
  private pointerNdcY = 0;
  private hasMouseMoved = false;
  private mouseDown = false;

  private jumpQueued = false;
  private dodgeQueued = false;
  private interactQueued = false;

  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchFireHeld = false;

  private readonly canvas: HTMLCanvasElement;
  private readonly engine: Engine;
  private readonly aimOut = { x: 0, z: 0 };

  constructor(canvas: HTMLCanvasElement, engine: Engine) {
    this.canvas = canvas;
    this.engine = engine;
    this.bindEvents();
  }

  public setTouchMove(x: number, y: number): void {
    this.touchMoveX = x;
    this.touchMoveY = y;
  }

  public queueTouchJump(): void {
    this.jumpQueued = true;
  }

  public queueTouchDodge(): void {
    this.dodgeQueued = true;
  }

  public queueTouchInteract(): void {
    this.interactQueued = true;
  }

  public setTouchFire(held: boolean): void {
    this.touchFireHeld = held;
  }

  public getPressedMoveKeys(): Array<'W' | 'A' | 'S' | 'D'> {
    const out: Array<'W' | 'A' | 'S' | 'D'> = [];
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) out.push('W');
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) out.push('A');
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) out.push('S');
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) out.push('D');
    return out;
  }

  public sample(heroY: number): HeroInputState {
    let sx = this.touchMoveX;
    let sy = this.touchMoveY;

    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) sx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) sx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) sy -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) sy += 1;

    const moveX = (sx + sy) * INV_SQRT2;
    const moveZ = (sy - sx) * INV_SQRT2;

    let hasPointerAim = false;
    if (this.hasMouseMoved && !useGameStore.getState().isTouchDevice) {
      hasPointerAim = this.engine.screenToWorldOnPlane(
        this.pointerNdcX,
        this.pointerNdcY,
        heroY + 0.8,
        this.aimOut
      );
    }

    const state: HeroInputState = {
      moveX,
      moveZ,
      aimX: this.aimOut.x,
      aimZ: this.aimOut.z,
      hasPointerAim,
      jumpPressed: this.jumpQueued,
      dodgePressed: this.dodgeQueued,
      firePressed: this.mouseDown || this.touchFireHeld,
      interactPressed: this.interactQueued,
    };

    this.jumpQueued = false;
    this.dodgeQueued = false;
    this.interactQueued = false;
    return state;
  }

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    this.keys.add(e.code);
    if (e.code === 'Space' && !e.repeat) this.jumpQueued = true;
    if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !e.repeat) this.dodgeQueued = true;
    if (e.code === 'KeyE' && !e.repeat) this.interactQueued = true;
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private readonly onPointerMove = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') {
      useGameStore.getState().setIsTouchDevice(true);
      return;
    }
    const rect = this.canvas.getBoundingClientRect();
    this.pointerNdcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdcY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    this.hasMouseMoved = true;
  };

  private readonly onPointerDown = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') {
      useGameStore.getState().setIsTouchDevice(true);
      return;
    }
    if (e.button === 0) this.mouseDown = true;
  };

  private readonly onPointerUp = (e: PointerEvent): void => {
    if (e.button === 0) this.mouseDown = false;
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointerup', this.onPointerUp);
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointerup', this.onPointerUp);
  }
}
