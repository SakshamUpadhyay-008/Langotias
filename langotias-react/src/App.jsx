import { useEffect, useRef, useState } from 'react';
import { createLangotiasEngine } from './game/LangotiasGameEngine.js';
import { HudOverlay } from './components/HudOverlay.jsx';
import { TouchControls } from './components/TouchControls.jsx';
import { EndModal } from './components/EndModal.jsx';
import { StatusBanner } from './components/StatusBanner.jsx';

const INITIAL_HUD = {
  zone: 'Outside Main Gate',
  coords: 'X -148 Z 105',
  heading: 'Facing E',
  timeText: '05:00',
  isUrgent: false,
  attendance: 74,
  attendanceText: 'Attendance 74%',
  attendanceSafe: false,
  objectiveText: 'Lv 1: Sneak past Gate Guard (No ID!)',
  objectiveClear: false,
  chaiBoostSeconds: 0,
  suspicionVisible: false,
  suspicionPct: 0,
  suspicionText: 'Guard watching! Hide or wait',
  toastVisible: false,
  toastText: '',
  toastTone: 'info',
  endOpen: false,
  endWon: false,
  endTag: 'ATTENDANCE SAVED',
  endTitle: 'Present Sir!',
  endDesc: 'Prof. Sharma marked you present in Room C-404 just before closing the register.',
  endTime: '02:14',
  endAtt: '75.0%',
  endExtra: '0',
  endExtraLbl: 'Gate Catches',
  fxUltra: true
};

export default function App() {
  const gameCanvasRef = useRef(null);
  const minimapCanvasRef = useRef(null);
  const engineRef = useRef(null);

  const [hud, setHud] = useState(INITIAL_HUD);
  const [ready, setReady] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [touchPadVisible, setTouchPadVisible] = useState(false);

  useEffect(() => {
    const canvas = gameCanvasRef.current;
    const minimapCanvas = minimapCanvasRef.current;
    if (!canvas || !minimapCanvas) return undefined;

    const engine = createLangotiasEngine({
      canvas,
      minimapCanvas,
      onHudUpdate: (nextHud) => setHud(nextHud),
      onReady: () => setReady(true),
      onError: (err) => {
        setErrorMessage(
          err?.message || 'WebGL failed to initialize. Check hardware acceleration and reload.'
        );
      }
    });
    engineRef.current = engine;

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  return (
    <>
      <canvas ref={gameCanvasRef} id="game-canvas" aria-label="LANGOTIAS 3D Campus Game" />

      <HudOverlay
        hud={hud}
        minimapCanvasRef={minimapCanvasRef}
        touchPadVisible={touchPadVisible}
        onRestart={() => engineRef.current?.resetRun()}
        onToggleFx={() => engineRef.current?.toggleFxUltra()}
        onToggleTouchPad={() => setTouchPadVisible((prev) => !prev)}
      />

      <EndModal hud={hud} onPlayAgain={() => engineRef.current?.resetRun()} />

      <TouchControls
        visible={touchPadVisible}
        onTouchMove={(x, y) => engineRef.current?.setTouchInput(x, y)}
        onInteract={() => engineRef.current?.triggerInteract()}
        onSprintChange={(active) => engineRef.current?.setTouchSprint(active)}
        onJump={() => engineRef.current?.queueJump()}
      />

      <StatusBanner ready={ready} errorMessage={errorMessage} />
    </>
  );
}
