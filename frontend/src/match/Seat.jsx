const LOW_SECONDS = 10;

// 대국 옆에 보이는 사람 한 줄. seconds는 차례인 사람에게만 줘요
export default function Seat({ name, stone, note, active, seconds, badge }) {
  const low = seconds != null && seconds <= LOW_SECONDS;
  return (
    <div className={["player", active && "active", badge === "승" && "win"].filter(Boolean).join(" ")}>
      <div className={`stone ${stone}`} aria-hidden="true" />
      <div>
        <div className="pname">{name}</div>
        <div className="pmeta">{note}</div>
      </div>
      {badge && <div className={badge === "승" ? "badge" : "badge draw"}>{badge}</div>}
      {seconds != null && (
        <div className={low ? "clock low" : "clock"} aria-label={`남은 시간 ${seconds}초`}>{seconds}</div>
      )}
    </div>
  );
}
