import { useMemo } from "react";
import { useChessGame } from "./useChessGame";
import ChessBoard from "./ChessBoard";
import ChessStatus from "./ChessStatus";
import ChessMoveList from "./ChessMoveList";
import PlayerCard from "../components/PlayerCard";
import Settings from "../components/Settings";

const LEVEL_NAME = { easy: "쉬움", normal: "보통", hard: "어려움" };
const GLYPH = { q: "\u265B", r: "\u265C", b: "\u265D", n: "\u265E", p: "\u265F" };
const VALUE = { q: 9, r: 5, b: 3, n: 3, p: 1 };
const ORDER = "qrbnp";

// color 쪽이 잡은 기물 (상대 색 기물)
function Captured({ history, color }) {
  const taken = history.filter((m) => m.color === color && m.captured).map((m) => m.captured);
  if (!taken.length) return null;
  taken.sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  const lead = (side) =>
    history.filter((m) => m.color === side && m.captured).reduce((n, m) => n + VALUE[m.captured], 0);
  const diff = lead(color) - lead(color === "w" ? "b" : "w");
  return (
    <div className={`captured ${color === "w" ? "of-b" : "of-w"}`} aria-label={`잡은 기물 ${taken.length}개`}>
      {taken.map((t, i) => <span key={i}>{GLYPH[t]}{"\uFE0E"}</span>)}
      {diff > 0 && <em>+{diff}</em>}
    </div>
  );
}

export default function ChessGame() {
  const g = useChessGame();
  const { state, game, shown, turn, myColor, clock } = g;
  const { moves, phase, result, replay, level, meWhite } = state;

  const history = useMemo(() => game.history({ verbose: true }), [game]);
  const shownHistory = replay ? history.slice(0, replay.index) : history;
  const lastMove = shownHistory[shownHistory.length - 1];
  const atEnd = !replay || replay.index === moves.length;

  // 체크메이트 당한 킹의 칸
  const mated = useMemo(() => {
    if (!atEnd || result?.reason !== "checkmate") return null;
    const loser = game.turn();
    for (const row of game.board()) for (const p of row) if (p && p.type === "k" && p.color === loser) return p.square;
    return null;
  }, [atEnd, result, game]);

  const cpuColor = myColor === "w" ? "b" : "w";
  const resultOf = (who) => (phase !== "over" ? null : result.winner === "draw" ? "draw" : result.winner === who ? "win" : "lose");
  const playing = phase === "playing";
  const canUndo = playing && turn === "me" && moves.length >= (meWhite ? 2 : 3);

  return (
    <>
      <ChessBoard
        game={shown}
        lastMove={lastMove}
        mated={mated}
        canPlay={playing && turn === "me" && !replay}
        myColor={myColor}
        onMove={(from, to) => g.move(from, to, moves.length)}
      />

      <aside>
        <div className="players">
          <PlayerCard name="나" stone={myColor} meta={meWhite ? "백, 먼저 둠" : "흑, 나중에 둠"}
            active={playing && turn === "me"} result={resultOf("me")} time={clock("me")}
            extra={<Captured history={shownHistory} color={myColor} />} />
          <PlayerCard name="컴퓨터" stone={cpuColor} meta={`${meWhite ? "흑" : "백"}, ${LEVEL_NAME[level]} 난이도`}
            active={playing && turn === "cpu"} result={resultOf("cpu")} time={clock("cpu")}
            extra={<Captured history={shownHistory} color={cpuColor} />} />
        </div>

        <ChessStatus state={state} turn={turn} game={game} history={history} />

        <ChessMoveList history={history} upto={replay?.index}
          onPick={replay ? (n) => g.replayGo(n, false) : null} />

        {replay ? (
          <div className="actions">
            <button type="button" onClick={() => g.replayGo(replay.index - 1, false)} disabled={replay.index === 0}>이전 수</button>
            <button type="button" onClick={() => g.replayGo(replay.index + 1, false)} disabled={replay.index === moves.length}>다음 수</button>
            <button type="button" onClick={() =>
              replay.index === moves.length ? g.replayGo(0, true) : g.replayGo(replay.index, !replay.playing)}>
              {replay.playing ? "멈춤" : replay.index === moves.length ? "처음부터" : "재생"}
            </button>
            <button type="button" className="primary" onClick={g.replayClose}>끝내기</button>
          </div>
        ) : playing ? (
          <>
            <Settings level={level} onLevel={g.setLevel}
              first={{ name: "내 기물", value: meWhite, options: [[true, "백"], [false, "흑"]], onChange: (v) => g.newGame({ meWhite: v }) }} />
            <div className="actions">
              <button type="button" onClick={g.undo} disabled={!canUndo}>한 수 무르기</button>
              <button type="button" onClick={() => g.newGame()}>새 판</button>
            </div>
          </>
        ) : (
          <div className="actions">
            <button type="button" className="primary" onClick={() => g.newGame()}>한 판 더</button>
            <button type="button" onClick={g.replayOpen}>수순 다시 보기</button>
          </div>
        )}
      </aside>
    </>
  );
}
