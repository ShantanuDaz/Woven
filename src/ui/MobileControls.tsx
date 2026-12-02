import { useRef, useState } from 'react';
import { ArrowUp, Sparkles, Wind, BookOpen } from 'lucide-react';
import type { InputManager } from '../engine/InputManager';
import { useGameStore } from '../store/useGameStore';

interface MobileControlsProps {
  inputManager: InputManager | null;
}

export function MobileControls({ inputManager }: MobileControlsProps) {
  const nearbyInteract = useGameStore((s) => s.nearbyInteractLabel);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const touchIdRef = useRef<number | null>(null);
  const centerRef = useRef({ x: 0, y: 0 });

  const maxRadius = 40;

  const updateStick = (clientX: number, clientY: number) => {
    const dx = clientX - centerRef.current.x;
    const dy = clientY - centerRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxRadius);
    const nx = dist > 0 ? (dx / dist) * (clamped / maxRadius) : 0;
    const ny = dist > 0 ? (dy / dist) * (clamped / maxRadius) : 0;
    setKnobOffset({ x: nx * maxRadius, y: ny * maxRadius });
    inputManager?.setTouchMove(nx, ny);
  };

  const handleStickStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!inputManager || touchIdRef.current !== null) return;
    const touch = e.changedTouches[0];
    const rect = e.currentTarget.getBoundingClientRect();
    touchIdRef.current = touch.identifier;
    centerRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    updateStick(touch.clientX, touch.clientY);
  };

  const handleStickMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === touchIdRef.current) {
        updateStick(t.clientX, t.clientY);
        break;
      }
    }
  };

  const handleStickEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === touchIdRef.current) {
        touchIdRef.current = null;
        setKnobOffset({ x: 0, y: 0 });
        inputManager?.setTouchMove(0, 0);
        break;
      }
    }
  };

  return (
    <div className="mobile-overlay">
      <div
        className="touch-stick"
        onTouchStart={handleStickStart}
        onTouchMove={handleStickMove}
        onTouchEnd={handleStickEnd}
        onTouchCancel={handleStickEnd}
      >
        <div
          className="touch-knob"
          style={{ transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)` }}
        />
      </div>

      <div className="touch-actions">
        {nearbyInteract && (
          <button
            type="button"
            className="touch-btn read"
            onTouchStart={(e) => {
              e.preventDefault();
              inputManager?.queueTouchInteract();
            }}
          >
            <BookOpen size={18} />
            <span>READ</span>
          </button>
        )}

        <button
          type="button"
          className="touch-btn dodge"
          onTouchStart={(e) => {
            e.preventDefault();
            inputManager?.queueTouchDodge();
          }}
        >
          <Wind size={18} />
          <span>DODGE</span>
        </button>

        <button
          type="button"
          className="touch-btn jump"
          onTouchStart={(e) => {
            e.preventDefault();
            inputManager?.queueTouchJump();
          }}
        >
          <ArrowUp size={22} />
          <span>JUMP</span>
        </button>

        <button
          type="button"
          className="touch-btn sever"
          onTouchStart={(e) => {
            e.preventDefault();
            inputManager?.setTouchFire(true);
          }}
          onTouchEnd={(e) => {
            e.preventDefault();
            inputManager?.setTouchFire(false);
          }}
          onTouchCancel={() => inputManager?.setTouchFire(false)}
        >
          <Sparkles size={24} />
          <span>SEVER</span>
        </button>
      </div>
    </div>
  );
}
