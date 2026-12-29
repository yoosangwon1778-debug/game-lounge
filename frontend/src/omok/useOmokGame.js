import { useCallback, useEffect, useMemo, useReducer, useState } from "react";
import { BLACK, SIZE, buildBoard, colorOfMove, findWin } from "./board";
import { chooseMove } from "./ai";

const CPU_DELAY = 450; // 컴퓨터가 바로 두면 어색해서 잠깐 뜸을 들인다
const REPLAY_STEP = 600;

function fresh(level, meFirst) {
  return {
    moves: [],
    level,
    meFirst,
    phase: "playing", // playing | over
    winner: null, // me | cpu | draw
    win: null, // { cells, direction }
    times: { me: 0, cpu: 0 },
    turnStartedAt: Date.now(),
    replay: null, // { index, playing }
  };
}

const myColor = (s) => (s.meFirst ? BLACK : 3 - BLACK);
const whoseTurn = (s) => (colorOfMove(s.moves.length) === myColor(s) ? "me" : "cpu");

function reducer(s, a) {
  switch (a.type) {
    case "place": {
      if (s.phase !== "playing" || s.replay) return s;
      const mover = whoseTurn(s);
      if (a.by !== mover) return s;
      const board = buildBoard(s.moves);
      if (board[a.r][a.c]) return s;
      const moves = [...s.moves, { r: a.r, c: a.c }];
      board[a.r][a.c] = colorOfMove(s.moves.length);
      const times = { ...s.times, [mover]: s.times[mover] + (a.now - s.turnStartedAt) };
      const win = findWin(board, a.r, a.c);
      if (win) return { ...s, moves, times, phase: "over", winner: mover, win };
      if (moves.length === SIZE * SIZE) return { ...s, moves, times, phase: "over", winner: "draw" };
      return { ...s, moves, times, turnStartedAt: a.now };
    }
    case "undo": {
      // 내 차례에만, 컴퓨터 수와 내 마지막 수를 함께 무른다.
      if (s.phase !== "playing" || whoseTurn(s) !== "me") return s;
      const mineSoFar = s.moves.filter((_, i) => colorOfMove(i) === myColor(s)).length;
      if (mineSoFar === 0) return s;
      return { ...s, moves: s.moves.slice(0, -2), turnStartedAt: a.now };
    }
    case "new":
      return fresh(a.level ?? s.level, a.meFirst ?? s.meFirst);
    case "level":
      return { ...s, level: a.level };
    case "replay-open":
      return { ...s, replay: { index: 0, playing: true } };
    case "replay-close":
      return { ...s, replay: null };
    case "replay-go": {
      if (!s.replay) return s;
      const index = Math.max(0, Math.min(s.moves.length, a.index));
      const playing = a.playing ?? (index < s.moves.length && s.replay.playing);
      return { ...s, replay: { index, playing } };
    }
    default:
      return s;
  }
}

export function useOmokGame() {
  const [state, dispatch] = useReducer(reducer, undefined, () => fresh("normal", true));
  const [now, setNow] = useState(Date.now());

  const turn = whoseTurn(state);
  const board = useMemo(() => buildBoard(state.moves), [state.moves]);

  // 시계
  useEffect(() => {
    if (state.phase !== "playing") return undefined;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [state.phase]);

  // 컴퓨터 차례
  useEffect(() => {
    if (state.phase !== "playing" || turn !== "cpu" || state.replay) return undefined;
    const id = setTimeout(() => {
      const color = colorOfMove(state.moves.length);
      const { r, c } = chooseMove(buildBoard(state.moves), color, state.level);
      dispatch({ type: "place", by: "cpu", r, c, now: Date.now() });
    }, CPU_DELAY);
    return () => clearTimeout(id);
  }, [state.phase, state.moves, state.level, state.replay, turn]);

  // 수순 다시 보기 자동 재생
  useEffect(() => {
    const rp = state.replay;
    if (!rp || !rp.playing) return undefined;
    const id = setTimeout(() => dispatch({ type: "replay-go", index: rp.index + 1 }), REPLAY_STEP);
    return () => clearTimeout(id);
  }, [state.replay]);

  const clock = (who) => {
    const base = state.times[who];
    if (state.phase === "playing" && turn === who) return base + Math.max(0, now - state.turnStartedAt);
    return base;
  };

  return {
    state,
    board,
    turn,
    myColor: myColor(state),
    clock,
    place: useCallback((r, c) => dispatch({ type: "place", by: "me", r, c, now: Date.now() }), []),
    undo: useCallback(() => dispatch({ type: "undo", now: Date.now() }), []),
    newGame: useCallback((opts = {}) => dispatch({ type: "new", ...opts }), []),
    setLevel: useCallback((level) => dispatch({ type: "level", level }), []),
    replayOpen: useCallback(() => dispatch({ type: "replay-open" }), []),
    replayClose: useCallback(() => dispatch({ type: "replay-close" }), []),
    replayGo: useCallback((index, playing) => dispatch({ type: "replay-go", index, playing }), []),
  };
}
