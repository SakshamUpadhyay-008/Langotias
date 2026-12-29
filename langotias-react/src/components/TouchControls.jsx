import { useRef, useState } from 'react';

const MAX_JOY_RADIUS = 40;

export function TouchControls({
  visible,
  onTouchMove,
  onInteract,
  onSprintChange,
  onJump
}) {
  const zoneRef = useRef(null);
  const activePointerRef = useRef(null);
  const [puckOffset, setPuckOffset] = useState({ x: 0, y: 0 });
  const [pressedAct, setPressedAct] = useState(false);
  const [pressedSprint, setPressedSprint] = useState(false);
  const [pressedJump, setPressedJump] = useState(false);

  const updateFromPointer = (clientX, clientY) => {
    const zone = zoneRef.current;
    if (!zone) return;
    const rect = zone.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_JOY_RADIUS) {
      dx = (dx / dist) * MAX_JOY_RADIUS;
      dy = (dy / dist) * MAX_JOY_RADIUS;
    }
    setPuckOffset({ x: dx, y: dy });
    onTouchMove(dx / MAX_JOY_RADIUS, dy / MAX_JOY_RADIUS);
  };

  const releaseJoystick = () => {
    activePointerRef.current = null;
    setPuckOffset({ x: 0, y: 0 });
    onTouchMove(0, 0);
  };

  return (
    <div className={`touch-controls${visible ? ' is-visible' : ''}`} id="touch-controls">
      <div
        ref={zoneRef}
        className="joystick-zone"
        id="joystick-zone"
        aria-label="Movement Joystick"
        onPointerDown={(e) => {
          e.stopPropagation();
          activePointerRef.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.pointerId !== activePointerRef.current) return;
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerUp={releaseJoystick}
        onPointerCancel={releaseJoystick}
      >
        <div
          className="joystick-puck"
          id="joystick-puck"
          style={{ transform: `translate(${puckOffset.x}px, ${puckOffset.y}px)` }}
        />
      </div>

      <div className="touch-actions">
        <button
          type="button"
          className={`action-pill${pressedAct ? ' is-pressed' : ''}`}
          id="touch-distract"
          onPointerDown={(e) => {
            e.stopPropagation();
            setPressedAct(true);
            onInteract();
          }}
          onPointerUp={() => setPressedAct(false)}
          onPointerCancel={() => setPressedAct(false)}
        >
          ACT
        </button>

        <button
          type="button"
          className={`action-pill${pressedSprint ? ' is-pressed' : ''}`}
          id="touch-sprint"
          onPointerDown={(e) => {
            e.stopPropagation();
            setPressedSprint(true);
            onSprintChange(true);
          }}
          onPointerUp={() => {
            setPressedSprint(false);
            onSprintChange(false);
          }}
          onPointerCancel={() => {
            setPressedSprint(false);
            onSprintChange(false);
          }}
        >
          RUN
        </button>

        <button
          type="button"
          className={`action-pill${pressedJump ? ' is-pressed' : ''}`}
          id="touch-jump"
          onPointerDown={(e) => {
            e.stopPropagation();
            setPressedJump(true);
            onJump();
          }}
          onPointerUp={() => setPressedJump(false)}
          onPointerCancel={() => setPressedJump(false)}
        >
          JUMP
        </button>
      </div>
    </div>
  );
}
