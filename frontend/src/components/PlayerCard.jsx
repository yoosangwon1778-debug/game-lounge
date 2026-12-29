const fmt = (ms) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export default function PlayerCard({ name, meta, stone, active, result, time, extra }) {
  const cls = ["player", active && "active", result === "win" && "win"].filter(Boolean).join(" ");
  return (
    <div className={cls}>
      <div className={`stone ${stone}`} aria-hidden="true" />
      <div>
        <div className="pname">{name}</div>
        <div className="pmeta">{active ? "둘 차례" : meta}</div>
        {extra}
      </div>
      {result === "win" && <div className="badge">승</div>}
      {result === "draw" && <div className="badge draw">무</div>}
      {result !== "win" && result !== "draw" && (
        <div className="clock" aria-label={`쓴 시간 ${fmt(time)}`}>{fmt(time)}</div>
      )}
    </div>
  );
}
