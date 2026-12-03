// Top row: logo, month jumps, and the nav pinned to the board as paper tags.
export default function BoardHeader({ months, activeMonth, onJump, onStep, savedOnly, setSavedOnly, savedCount, onPost }) {
  return (
    <header>
      <div className="logo"><i />UVA Events Board</div>
      <div className="jump" aria-label="Jump through the board">
        <button className="ar" aria-label="Scroll back" onClick={() => onStep(-1)}>&#8592;</button>
        {months.map((m, i) => (
          <button key={m.key} className={i === activeMonth ? "on" : ""} onClick={() => onJump(m.x)}>
            {m.short}
          </button>
        ))}
        <button className="ar" aria-label="Scroll forward" onClick={() => onStep(1)}>&#8594;</button>
      </div>
      <nav aria-label="Main">
        <button aria-pressed={!savedOnly} style={{ "--t": "-2deg" }} onClick={() => setSavedOnly(false)}>Board</button>
        <button aria-pressed={savedOnly} style={{ "--t": "1.5deg" }} onClick={() => setSavedOnly(true)}>
          Saved ({savedCount})
        </button>
        <button className="post" style={{ "--t": "-1deg" }} onClick={onPost}>+ Post a flyer</button>
      </nav>
      {/* TODO: initials from the signed-in user once auth exists */}
      <div className="avatar" title="Your profile"><span>JM</span></div>
    </header>
  );
}
