import { useEffect, useState } from "react";

const VIEW = 808;
const PAD = 44;
const SQ = (VIEW - PAD * 2) / 8;
const FILES = "abcdefgh";
// 채워진 기물 글자 + 텍스트 표시 선택자(FE0E): 폰이 이모지로 바뀌지 않게
const GLYPH = { k: "\u265A", q: "\u265B", r: "\u265C", b: "\u265D", n: "\u265E", p: "\u265F" };
const NAME = { k: "킹", q: "퀸", r: "룩", b: "비숍", n: "나이트", p: "폰" };

export default function ChessBoard({ game, lastMove, mated, canPlay, myColor, onMove }) {
  const flip = myColor === "b";
  const [selected, setSelected] = useState(null);
  const [cursor, setCursor] = useState(flip ? "e7" : "e2");
  const [keyboard, setKeyboard] = useState(false);

  // 국면이 바뀌면 선택을 푼다
  const fen = game.fen();
  useEffect(() => setSelected(null), [fen, canPlay]);

  // 화면 위치 (열 0~7, 행 0~7) <-> 칸 이름
  const toXY = (sq) => {
    const f = FILES.indexOf(sq[0]);
    const r = Number(sq[1]) - 1;
    return flip ? { col: 7 - f, row: r } : { col: f, row: 7 - r };
  };
  const toSq = (col, row) => (flip ? `${FILES[7 - col]}${row + 1}` : `${FILES[col]}${8 - row}`);
  const cx = (sq) => PAD + toXY(sq).col * SQ + SQ / 2;
  const cy = (sq) => PAD + toXY(sq).row * SQ + SQ / 2;

  const targets = selected && canPlay ? game.moves({ square: selected, verbose: true }) : [];
  const targetOf = (sq) => targets.find((m) => m.to === sq);

  const pick = (sq) => {
    if (!canPlay) return;
    const t = targetOf(sq);
    if (t) {
      onMove(selected, sq);
      setSelected(null);
      return;
    }
    const piece = game.get(sq);
    setSelected(piece && piece.color === myColor && sq !== selected ? sq : null);
  };

  const onKeyDown = (e) => {
    const step = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
    if (step) {
      e.preventDefault();
      setKeyboard(true);
      const { col, row } = toXY(cursor);
      setCursor(toSq(Math.max(0, Math.min(7, col + step[0])), Math.max(0, Math.min(7, row + step[1]))));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setKeyboard(true);
      pick(cursor);
    } else if (e.key === "Escape") {
      setSelected(null);
    }
  };

  const squares = [];
  const pieces = [];
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const sq = toSq(col, row);
      const x = PAD + col * SQ;
      const y = PAD + row * SQ;
      const dark = (col + row) % 2 === 1;
      const classes = ["sq", dark ? "dark" : "light"];
      if (lastMove && (lastMove.from === sq || lastMove.to === sq)) classes.push("lastmv");
      if (selected === sq) classes.push("sel");
      squares.push(
        <rect key={sq} className={classes.join(" ")} x={x} y={y} width={SQ} height={SQ} onClick={() => pick(sq)} />,
      );
      const p = game.get(sq);
      if (p) {
        const check = p.type === "k" && p.color === game.turn() && game.inCheck();
        if (check) pieces.push(<circle key={`chk${sq}`} className="check" cx={x + SQ / 2} cy={y + SQ / 2} r={SQ * 0.46} />);
        pieces.push(
          <text key={`p${sq}`} className={`piece ${p.color}`} x={x + SQ / 2} y={y + SQ / 2}
            filter="url(#psh)" aria-hidden="true">
            {GLYPH[p.type]}{"\uFE0E"}
          </text>,
        );
      }
    }
  }

  const marks = targets.map((m) =>
    m.captured || m.flags.includes("e") ? (
      <circle key={`t${m.to}`} className="hit" cx={cx(m.to)} cy={cy(m.to)} r={SQ * 0.44} />
    ) : (
      <circle key={`t${m.to}`} className="dot" cx={cx(m.to)} cy={cy(m.to)} r={SQ * 0.14} />
    ),
  );

  const labels = [];
  for (let i = 0; i < 8; i++) {
    labels.push(<text key={`f${i}`} className="coord" x={PAD + i * SQ + SQ / 2} y={VIEW - PAD / 2}>{flip ? FILES[7 - i] : FILES[i]}</text>);
    labels.push(<text key={`r${i}`} className="coord" x={PAD / 2} y={PAD + i * SQ + SQ / 2}>{flip ? i + 1 : 8 - i}</text>);
  }

  // 체크메이트: 잡힌 킹 둘레에 주홍 붓 동그라미
  let ring = null;
  if (mated) {
    const x = cx(mated);
    const y = cy(mated);
    const r = SQ * 0.5;
    const a0 = (-160 * Math.PI) / 180;
    const a1 = a0 + (345 * Math.PI) / 180; // 끝이 살짝 겹치게 거의 한 바퀴
    const d = `M ${x + r * Math.cos(a0)} ${y + r * Math.sin(a0)} A ${r} ${r} 0 1 1 ${x + r * 1.08 * Math.cos(a1)} ${y + r * 1.08 * Math.sin(a1)}`;
    ring = (
      <g filter="url(#brush)" className="win-stroke">
        <path pathLength="1" d={d} />
      </g>
    );
  }

  const status = selected ? `${selected} ${NAME[game.get(selected)?.type] ?? ""} 선택됨` : "";
  const cur = toXY(cursor);

  return (
    <div className="board-wrap">
      <div className="board" aria-hidden="true" />
      <svg
        viewBox={`0 0 ${VIEW} ${VIEW}`}
        className={`grid chessboard${canPlay ? " playable" : ""}${keyboard ? " kb" : ""}`}
        tabIndex={0}
        role="application"
        aria-label={`체스판. 방향키로 칸을 옮기고 Enter로 기물을 고른 뒤 다시 Enter로 둡니다. ${status}`}
        onKeyDown={onKeyDown}
        onKeyUp={(e) => e.key === "Tab" && setKeyboard(true)}
        onPointerDown={() => setKeyboard(false)}
        onBlur={() => setKeyboard(false)}
      >
        <defs>
          <filter id="psh" x="-30%" y="-30%" width="160%" height="170%">
            <feDropShadow dx="1.5" dy="3" stdDeviation="2" floodOpacity=".45" />
          </filter>
          <filter id="brush" filterUnits="userSpaceOnUse" x="0" y="0" width={VIEW} height={VIEW}>
            <feTurbulence type="fractalNoise" baseFrequency=".9 .06" numOctaves="2" seed="4" />
            <feDisplacementMap in="SourceGraphic" scale="9" />
          </filter>
        </defs>
        <rect className="frame" x={PAD} y={PAD} width={SQ * 8} height={SQ * 8} />
        {squares}
        {labels}
        <g pointerEvents="none">
          {pieces}
          {marks}
          {keyboard && <rect className="cursor" x={PAD + cur.col * SQ + 4} y={PAD + cur.row * SQ + 4} width={SQ - 8} height={SQ - 8} rx="6" />}
          {ring}
        </g>
      </svg>
    </div>
  );
}
