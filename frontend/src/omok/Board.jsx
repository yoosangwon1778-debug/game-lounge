import { useRef, useState } from "react";
import { SIZE, STAR_POINTS, colorOfMove, BLACK, label } from "./board";

const VIEW = 808;
const PAD = 44;
const GAP = (VIEW - PAD * 2) / (SIZE - 1);
const R = GAP * 0.46;
const pos = (i) => PAD + i * GAP;

export default function Board({ moves, win, canPlay, myColor, onPlace }) {
  const svgRef = useRef(null);
  const [hover, setHover] = useState(null);
  const [cursor, setCursor] = useState({ r: 7, c: 7 });
  const [keyboard, setKeyboard] = useState(false);

  const taken = new Set(moves.map(({ r, c }) => r * SIZE + c));
  const isFree = (r, c) => !taken.has(r * SIZE + c);

  const cellFromPointer = (e) => {
    const rect = svgRef.current.getBoundingClientRect();
    const scale = VIEW / rect.width;
    const x = (e.clientX - rect.left) * scale;
    const y = (e.clientY - rect.top) * scale;
    const c = Math.round((x - PAD) / GAP);
    const r = Math.round((y - PAD) / GAP);
    if (r < 0 || r >= SIZE || c < 0 || c >= SIZE) return null;
    if (Math.hypot(x - pos(c), y - pos(r)) > GAP * 0.55) return null;
    return { r, c };
  };

  const onMove = (e) => {
    setKeyboard(false);
    const cell = cellFromPointer(e);
    setHover(cell && isFree(cell.r, cell.c) ? cell : null);
  };

  const onClick = (e) => {
    const cell = cellFromPointer(e);
    if (canPlay && cell && isFree(cell.r, cell.c)) {
      onPlace(cell.r, cell.c);
      setHover(null);
    }
  };

  const onKeyDown = (e) => {
    const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (step) {
      e.preventDefault();
      setKeyboard(true);
      setCursor(({ r, c }) => ({
        r: Math.max(0, Math.min(SIZE - 1, r + step[0])),
        c: Math.max(0, Math.min(SIZE - 1, c + step[1])),
      }));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setKeyboard(true);
      if (canPlay && isFree(cursor.r, cursor.c)) onPlace(cursor.r, cursor.c);
    }
  };

  const last = moves[moves.length - 1];
  const ghost = canPlay && (keyboard ? (isFree(cursor.r, cursor.c) ? cursor : null) : hover);
  const lines = [];
  for (let i = 0; i < SIZE; i++) {
    const edge = i === 0 || i === SIZE - 1;
    lines.push(<line key={`h${i}`} x1={pos(0)} y1={pos(i)} x2={pos(SIZE - 1)} y2={pos(i)} strokeWidth={edge ? 2 : 1.1} />);
    lines.push(<line key={`v${i}`} x1={pos(i)} y1={pos(0)} x2={pos(i)} y2={pos(SIZE - 1)} strokeWidth={edge ? 2 : 1.1} />);
  }

  let stroke = null;
  if (win) {
    const [a, z] = [win.cells[0], win.cells[win.cells.length - 1]];
    const dx = pos(a[1]) - pos(z[1]);
    const dy = pos(a[0]) - pos(z[0]);
    const len = Math.hypot(dx, dy);
    const ext = GAP * 0.55;
    const ux = dx / len;
    const uy = dy / len;
    const x1 = pos(a[1]) + ux * ext;
    const y1 = pos(a[0]) + uy * ext;
    const x2 = pos(z[1]) - ux * ext;
    const y2 = pos(z[0]) - uy * ext;
    stroke = (
      <g filter="url(#brush)" className="win-stroke">
        <line x1={x1} y1={y1} x2={x2} y2={y2} pathLength="1" />
      </g>
    );
  }

  const status = last
    ? `${moves.length}수째, 마지막 돌은 ${colorOfMove(moves.length - 1) === BLACK ? "흑" : "백"} ${label(last)}`
    : "빈 판";

  return (
    <div className="board-wrap">
      <div className="board" aria-hidden="true" />
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VIEW} ${VIEW}`}
        className={`grid${canPlay ? " playable" : ""}${keyboard ? " kb" : ""}`}
        tabIndex={0}
        role="application"
        aria-label={`오목판 15줄. 방향키로 움직이고 Enter로 돌을 놓아요. ${status}`}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
        onClick={onClick}
        onKeyDown={onKeyDown}
        onKeyUp={(e) => e.key === "Tab" && setKeyboard(true)}
        onBlur={() => setKeyboard(false)}
      >
        <defs>
          <radialGradient id="gb" cx="34%" cy="30%" r="70%">
            <stop offset="0" stopColor="#707070" /><stop offset=".32" stopColor="#222" /><stop offset="1" stopColor="#030303" />
          </radialGradient>
          <radialGradient id="gw" cx="34%" cy="30%" r="72%">
            <stop offset="0" stopColor="#fff" /><stop offset=".45" stopColor="#f2f0e9" /><stop offset="1" stopColor="#c9c4b7" />
          </radialGradient>
          <filter id="sh" x="-30%" y="-30%" width="160%" height="170%">
            <feDropShadow dx="1.5" dy="3" stdDeviation="2.2" floodOpacity=".45" />
          </filter>
          {/* 가로·세로 줄은 높이나 너비가 0이라 bbox 기준 필터 영역이 사라지므로 판 전체를 영역으로 쓴다 */}
          <filter id="brush" filterUnits="userSpaceOnUse" x="0" y="0" width={VIEW} height={VIEW}>
            <feTurbulence type="fractalNoise" baseFrequency=".9 .06" numOctaves="2" seed="4" />
            <feDisplacementMap in="SourceGraphic" scale="9" />
          </filter>
        </defs>

        <g className="lines">{lines}</g>
        {STAR_POINTS.map(([r, c]) => (
          <circle key={`s${r}-${c}`} cx={pos(c)} cy={pos(r)} r="4.5" className="star" />
        ))}

        {moves.map(({ r, c }, i) => (
          <circle
            key={`${r}-${c}`}
            className="stone"
            cx={pos(c)}
            cy={pos(r)}
            r={R}
            fill={colorOfMove(i) === BLACK ? "url(#gb)" : "url(#gw)"}
            filter="url(#sh)"
          />
        ))}

        {ghost && (
          <circle cx={pos(ghost.c)} cy={pos(ghost.r)} r={R} className="ghost"
            fill={myColor === BLACK ? "url(#gb)" : "url(#gw)"} />
        )}
        {keyboard && (
          <rect className="cursor" x={pos(cursor.c) - GAP / 2} y={pos(cursor.r) - GAP / 2} width={GAP} height={GAP} rx="6" />
        )}

        {stroke}
        {last && <circle className="last" cx={pos(last.c)} cy={pos(last.r)} r={R + 5} />}
      </svg>
    </div>
  );
}
