export function EndModal({ hud, onPlayAgain }) {
  return (
    <div
      className={`end-modal${hud.endOpen ? ' is-open' : ''}`}
      id="end-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="end-title"
    >
      <div className="end-card">
        <div className={`end-tag${!hud.endWon ? ' is-fail' : ''}`} id="end-tag">
          {hud.endTag}
        </div>
        <h2 id="end-title">{hud.endTitle}</h2>
        <p id="end-desc">{hud.endDesc}</p>
        <div className="end-stats">
          <div>
            <div className="end-stat-val" id="end-time">
              {hud.endTime}
            </div>
            <div className="end-stat-lbl">Time Left</div>
          </div>
          <div>
            <div className="end-stat-val" id="end-att">
              {hud.endAtt}
            </div>
            <div className="end-stat-lbl">Attendance</div>
          </div>
          <div>
            <div className="end-stat-val" id="end-extra">
              {hud.endExtra}
            </div>
            <div className="end-stat-lbl" id="end-extra-lbl">
              {hud.endExtraLbl}
            </div>
          </div>
        </div>
        <button type="button" className="play-again-btn" id="play-again-btn" onClick={onPlayAgain}>
          Play Again
        </button>
      </div>
    </div>
  );
}
