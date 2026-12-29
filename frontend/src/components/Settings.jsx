const LEVELS = [
  ["easy", "쉬움"],
  ["normal", "보통"],
  ["hard", "어려움"],
];

function Segmented({ name, options, value, onChange }) {
  return (
    <div className="seg" role="radiogroup" aria-label={name}>
      <span className="seg-name">{name}</span>
      {options.map(([v, text]) => (
        <button key={String(v)} type="button" role="radio" aria-checked={value === v}
          className={value === v ? "on" : ""} onClick={() => onChange(v)}>
          {text}
        </button>
      ))}
    </div>
  );
}

export { Segmented };

// first: { name?, value, options: [[value, text]], onChange } — 바꾸면 새 판이 시작된다
export default function Settings({ level, onLevel, first }) {
  return (
    <div className="settings">
      <Segmented name="난이도" options={LEVELS} value={level} onChange={onLevel} />
      <Segmented name={first.name ?? "먼저 둘 사람"} options={first.options} value={first.value} onChange={first.onChange} />
    </div>
  );
}
