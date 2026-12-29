export function StatusBanner({ ready, errorMessage }) {
  const hidden = ready && !errorMessage;

  return (
    <div className={`status-banner${hidden ? ' is-hidden' : ''}`} id="status-banner">
      <div className="status-box">
        <h1 id="status-title">
          {errorMessage ? 'Could not start 3D campus' : 'Loading LANGOTIAS...'}
        </h1>
        <p id="status-text">
          {errorMessage
            ? errorMessage
            : 'Waking up Gate Guards, campus students, Bunty at the quad, and Prof. Sharma in Block C.'}
        </p>
      </div>
    </div>
  );
}
