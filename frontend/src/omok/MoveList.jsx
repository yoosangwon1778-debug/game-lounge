import { useEffect, useRef } from "react";
import { BLACK, colorOfMove, label } from "./board";

export default function MoveList({ moves, upto, onPick }) {
  const listRef = useRef(null);
  // 새 수가 생기거나 다시 보기에서 수를 옮기면 그 수가 보이도록 스크롤
  useEffect(() => {
    const el = listRef.current?.querySelector("li.last");
    if (el) el.scrollIntoView({ block: "nearest" });
  }, [moves.length, upto]);

  return (
    <div className="kifu">
      <h2>수순</h2>
      {moves.length === 0 ? (
        <p className="empty">첫 수를 두면 여기에 기록돼요.</p>
      ) : (
        <ol ref={listRef}>
          {moves.map((m, i) => {
            const n = i + 1;
            const current = upto == null ? n === moves.length : n === upto;
            const future = upto != null && n > upto;
            return (
              <li key={n} className={[current && "last", future && "future"].filter(Boolean).join(" ")}>
                <button type="button" disabled={!onPick} onClick={() => onPick?.(n)}>
                  <span>{n}</span>
                  <i className={colorOfMove(i) === BLACK ? "b" : "w"} aria-label={colorOfMove(i) === BLACK ? "흑" : "백"} />
                  {label(m)}
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
