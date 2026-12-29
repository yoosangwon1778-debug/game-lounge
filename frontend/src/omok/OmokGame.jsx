import { useOmokGame } from "./useOmokGame";
import { BLACK } from "./board";
import Board from "./Board";
import Status from "./Status";
import MoveList from "./MoveList";
import PlayerCard from "../components/PlayerCard";
import Settings from "../components/Settings";

const LEVEL_NAME = { easy: "쉬움", normal: "보통", hard: "어려움" };

export default function OmokGame() {
  const game = useOmokGame();
  const { state, turn, myColor, clock } = game;
  const { moves, phase, winner, win, replay, level, meFirst } = state;

  const shown = replay ? moves.slice(0, replay.index) : moves;
  const showWin = !replay || replay.index === moves.length ? win : null;
  const meStone = myColor === BLACK ? "b" : "w";
  const cpuStone = myColor === BLACK ? "w" : "b";
  const resultOf = (who) => (phase !== "over" ? null : winner === "draw" ? "draw" : winner === who ? "win" : "lose");
  const playing = phase === "playing";
  const canUndo = playing && turn === "me" && moves.length >= 2;

  return (
    <>
      <Board
        moves={shown}
        win={showWin}
        canPlay={playing && turn === "me" && !replay}
        myColor={myColor}
        onPlace={game.place}
      />

      <aside>

        <div className="players">
          <PlayerCard name="나" stone={meStone} meta={meFirst ? "흑, 먼저 둠" : "백, 나중에 둠"}
            active={playing && turn === "me"} result={resultOf("me")} time={clock("me")} />
          <PlayerCard name="컴퓨터" stone={cpuStone} meta={`${meFirst ? "백" : "흑"}, ${LEVEL_NAME[level]} 난이도`}
            active={playing && turn === "cpu"} result={resultOf("cpu")} time={clock("cpu")} />
        </div>

        <Status state={state} turn={turn} />

        <MoveList moves={moves} upto={replay?.index}
          onPick={replay ? (n) => game.replayGo(n, false) : null} />

        {replay ? (
          <div className="actions">
            <button type="button" onClick={() => game.replayGo(replay.index - 1, false)} disabled={replay.index === 0}>이전 수</button>
            <button type="button" onClick={() => game.replayGo(replay.index + 1, false)} disabled={replay.index === moves.length}>다음 수</button>
            <button type="button" onClick={() =>
              replay.index === moves.length ? game.replayGo(0, true) : game.replayGo(replay.index, !replay.playing)}>
              {replay.playing ? "멈춤" : replay.index === moves.length ? "처음부터" : "재생"}
            </button>
            <button type="button" className="primary" onClick={game.replayClose}>끝내기</button>
          </div>
        ) : playing ? (
          <>
            <Settings level={level} onLevel={game.setLevel}
              first={{ value: meFirst, options: [[true, "나"], [false, "컴퓨터"]], onChange: (v) => game.newGame({ meFirst: v }) }} />
            <div className="actions">
              <button type="button" onClick={game.undo} disabled={!canUndo}>한 수 무르기</button>
              <button type="button" onClick={() => game.newGame()}>새 판</button>
            </div>
          </>
        ) : (
          <div className="actions">
            <button type="button" className="primary" onClick={() => game.newGame()}>한 판 더</button>
            <button type="button" onClick={game.replayOpen}>수순 다시 보기</button>
          </div>
        )}
      </aside>
    </>
  );
}
