import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { Chess } from "chess.js";

const CPU_DELAY = 350;
const REPLAY_STEP = 800;

// 수 목록만 상태로 들고, 국면은 매번 처음부터 다시 둬서 만든다.
export function replayMoves(moves) {
  const game = new Chess();
  for (const m of moves) game.move(m);
  return game;
}

function outcome(game) {
  if (game.isCheckmate()) return { reason: "checkmate", loser: game.turn() };
  if (game.isStalemate()) return { reason: "stalemate" };
  if (game.isInsufficientMaterial()) return { reason: "material" };
  if (game.isThreefoldRepetition()) return { reason: "repetition" };
  if (game.isDraw()) return { reason: "fifty" };
  return null;
}

function fresh(level, meWhite) {
  return {
    moves: [], // { from, to, promotion }
    level,
    meWhite,
    phase: "playing",
    result: null, // { reason, winner: me | cpu | draw }
    times: { me: 0, cpu: 0 },
    turnStartedAt: Date.now(),
    replay: null,
  };
}

const myColor = (s) => (s.meWhite ? "w" : "b");
const whoseTurn = (s) => ((s.moves.length % 2 === 0 ? "w" : "b") === myColor(s) ? "me" : "cpu");

function reducer(s, a) {
  switch (a.type) {
    case "move": {
      if (s.phase !== "playing" || s.replay || a.by !== whoseTurn(s) || a.ply !== s.moves.length) return s;
      const game = replayMoves(s.moves);
      let played;
      try {
        played = game.move({ from: a.from, to: a.to, promotion: a.promotion ?? "q" });
      } catch {
        return s; // 둘 수 없는 수
      }
      const moves = [...s.moves, { from: played.from, to: played.to, promotion: played.promotion }];
      const times = { ...s.times, [a.by]: s.times[a.by] + (a.now - s.turnStartedAt) };
      const end = outcome(game);
      if (end) {
        const winner = end.reason === "checkmate" ? (end.loser === myColor(s) ? "cpu" : "me") : "draw";
        return { ...s, moves, times, phase: "over", result: { reason: end.reason, winner } };
      }
      return { ...s, moves, times, turnStartedAt: a.now };
    }
    case "undo": {
      if (s.phase !== "playing" || whoseTurn(s) !== "me") return s;
      const back = s.moves.length - 2;
      if (back < 0 || (back === 0 && !s.meWhite)) return s;
      return { ...s, moves: s.moves.slice(0, back), turnStartedAt: a.now };
    }
    case "new":
      return fresh(a.level ?? s.level, a.meWhite ?? s.meWhite);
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

export function useChessGame() {
  const [state, dispatch] = useReducer(reducer, undefined, () => fresh("normal", true));
  const [now, setNow] = useState(Date.now());
  const workerRef = useRef(null);
  const turn = whoseTurn(state);

  const game = useMemo(() => replayMoves(state.moves), [state.moves]);
  const shown = useMemo(
    () => (state.replay ? replayMoves(state.moves.slice(0, state.replay.index)) : game),
    [state.replay, state.moves, game],
  );

  useEffect(() => {
    const worker = new Worker(new URL("./worker.js", import.meta.url), { type: "module" });
    worker.onmessage = ({ data }) => {
      dispatch({ type: "move", by: "cpu", ply: data.id, ...data.move, now: Date.now() });
    };
    workerRef.current = worker;
    return () => worker.terminate();
  }, []);

  useEffect(() => {
    if (state.phase !== "playing") return undefined;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [state.phase]);

  // 컴퓨터 차례: 워커에 국면을 보내고, 답이 오면 그때의 수 번호(ply)와 맞을 때만 둔다.
  useEffect(() => {
    if (state.phase !== "playing" || turn !== "cpu" || state.replay) return undefined;
    const id = setTimeout(() => {
      workerRef.current?.postMessage({ id: state.moves.length, fen: game.fen(), level: state.level });
    }, CPU_DELAY);
    return () => clearTimeout(id);
  }, [state.phase, state.moves.length, state.level, state.replay, turn, game]);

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
    game,
    shown,
    turn,
    myColor: myColor(state),
    clock,
    move: useCallback(
      (from, to, ply) => dispatch({ type: "move", by: "me", from, to, ply, now: Date.now() }),
      [],
    ),
    undo: useCallback(() => dispatch({ type: "undo", now: Date.now() }), []),
    newGame: useCallback((opts = {}) => dispatch({ type: "new", ...opts }), []),
    setLevel: useCallback((level) => dispatch({ type: "level", level }), []),
    replayOpen: useCallback(() => dispatch({ type: "replay-open" }), []),
    replayClose: useCallback(() => dispatch({ type: "replay-close" }), []),
    replayGo: useCallback((index, playing) => dispatch({ type: "replay-go", index, playing }), []),
  };
}
