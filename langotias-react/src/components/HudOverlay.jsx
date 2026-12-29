export function HudOverlay({
  hud,
  minimapCanvasRef,
  touchPadVisible,
  onRestart,
  onToggleFx,
  onToggleTouchPad
}) {
  const toastClass = `stealth-toast${hud.toastVisible ? ' is-shown' : ''}${
    hud.toastTone === 'danger' ? ' is-danger' : hud.toastTone === 'success' ? ' is-success' : ''
  }`;

  return (
    <div className="hud-layer">
      {/* Top-left compact title & live zone chip */}
      <div className="title-pill">
        <div>
          <div className="brand-mark">LANGOTIAS</div>
          <div className="brand-sub">5-Min Attendance Rush</div>
        </div>
        <div className="zone-chip" id="zone-label">
          {hud.zone}
        </div>
      </div>

      {/* Top-center timer, attendance meter & active level goal */}
      <div className="game-hud" aria-label="Game Status">
        <div className="stat-block">
          <span className="stat-label">Class Timer</span>
          <span className={`stat-value${hud.isUrgent ? ' is-urgent' : ''}`} id="timer-label">
            {hud.timeText}
          </span>
        </div>

        <div className="stat-block">
          <span className="stat-label" id="attendance-text">
            {hud.attendanceText}
          </span>
          <div className="meter-track">
            <div
              className={`meter-fill${hud.attendanceSafe ? ' is-safe' : ''}`}
              id="attendance-fill"
              style={{ width: `${hud.attendance}%` }}
            />
          </div>
        </div>

        <div className={`objective-pill${hud.objectiveClear ? ' is-clear' : ''}`} id="objective-pill">
          {hud.objectiveText}
        </div>

        <div className={`boost-badge${hud.chaiBoostSeconds > 0 ? ' is-active' : ''}`} id="boost-badge">
          {hud.chaiBoostSeconds > 0 ? `CHAI BOOST ${hud.chaiBoostSeconds}s` : 'CHAI BOOST!'}
        </div>
      </div>

      {/* Floating toast prompt (Bunty, Guard warnings, Level clears) */}
      <div className={toastClass} id="stealth-toast">
        {hud.toastText}
      </div>

      {/* Guard suspicion bar */}
      <div className={`suspicion-wrap${hud.suspicionVisible ? ' is-active' : ''}`} id="suspicion-wrap">
        <div className="stat-label" id="suspicion-text">
          {hud.suspicionText}
        </div>
        <div className="meter-track is-full">
          <div
            className="meter-fill is-alert"
            id="suspicion-fill"
            style={{ width: `${hud.suspicionPct}%` }}
          />
        </div>
      </div>

      {/* Top-right 2D campus mini-map & compass footer */}
      <div className="minimap-card">
        <canvas
          ref={minimapCanvasRef}
          id="minimap-canvas"
          width={176}
          height={176}
          aria-label="Campus Mini-Map"
        />
        <div className="minimap-footer">
          <span id="coords-label">{hud.coords}</span>
          <span id="heading-label">{hud.heading}</span>
        </div>
      </div>

      {/* Bottom-left controls legend + quick action toggles */}
      <div className="controls-bar">
        <span className="control-item desktop-only">
          <span className="keycap">WASD</span> / <span className="keycap">Arrows</span> Walk
        </span>
        <span className="control-item desktop-only">
          <span className="keycap">Shift</span> Sprint
        </span>
        <span className="control-item desktop-only">
          <span className="keycap">Space</span> Jump
        </span>
        <span className="control-item desktop-only">
          <span className="keycap">Drag</span> Camera
        </span>
        <span className="control-item desktop-only">
          <span className="keycap">E</span> Interact
        </span>
        <button type="button" className="hud-btn" id="reset-btn" onClick={onRestart}>
          Restart
        </button>
        <button
          type="button"
          className={`hud-btn${hud.fxUltra ? ' is-active' : ''}`}
          id="fx-toggle"
          onClick={onToggleFx}
        >
          {hud.fxUltra ? 'FX: Ultra' : 'FX: Lite'}
        </button>
        <button
          type="button"
          className={`hud-btn${touchPadVisible ? ' is-active' : ''}`}
          id="joystick-toggle"
          onClick={onToggleTouchPad}
        >
          Touch Pad
        </button>
      </div>
    </div>
  );
}
