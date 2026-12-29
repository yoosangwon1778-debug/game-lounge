import { useEffect, useRef } from "react";

// 체스 기보: 한 줄에 "번호, 백의 수, 흑의 수"
export default function ChessMoveList({ history, upto, onPick }) {
  const listRef = useRef(null);
  useEffect(() => {
    const el = listRef.current?.querySelector(".last");
    if (el) el.scrollIntoView({ block: "nearest" });
  }, [history.length, upto]);

  const current = upto ?? history.length;
  const rows = [];
  for (let i = 0; i < history.length; i += 2) rows.push([i, history[i], history[i + 1]]);

  const cell = (m, i) => {
    if (!m) return <span />;
    const n = i + 1;
    const cls = [n === current && "last", n > current && "future"].filter(Boolean).join(" ");
    return (
      <button type="button" className={cls} disabled={!onPick} onClick={() => onPick?.(n)}>
        {m.san}
      </button>
    );
  };

  return (
    <div className="kifu">
      <h2>수순</h2>
      {history.length === 0 ? (
        <p className="empty">첫 수를 두면 여기에 기록돼요.</p>
      ) : (
        <ol ref={listRef} className="san">
          {rows.map(([i, w, b]) => (
            <li key={i}>
              <span>{i / 2 + 1}</span>
              {cell(w, i)}
              {cell(b, i + 1)}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
