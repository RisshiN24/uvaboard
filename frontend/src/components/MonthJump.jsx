// Month jumps shown in the header on the board: arrows plus one paper tag per month.
export default function MonthJump({ months, activeMonth, onJump, onStep }) {
  return (
    <div className="jump" aria-label="Jump through the board">
      <button className="ar" aria-label="Scroll back" onClick={() => onStep(-1)}>&#8592;</button>
      {months.map((m, i) => (
        <button key={m.key} className={i === activeMonth ? "on" : ""} onClick={() => onJump(m.x)}>
          {m.short}
        </button>
      ))}
      <button className="ar" aria-label="Scroll forward" onClick={() => onStep(1)}>&#8594;</button>
    </div>
  );
}
