import { Chess } from "chess.js";

// 기물 가치와 위치 점수표 (Tomasz Michniewski의 Simplified Evaluation Function 기반).
// 표는 백 기준, a8부터 h1 순서. 흑은 위아래를 뒤집어 읽는다.
const VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };

const PST = {
  p: [
    0, 0, 0, 0, 0, 0, 0, 0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
    5, 5, 10, 25, 25, 10, 5, 5,
    0, 0, 0, 20, 20, 0, 0, 0,
    5, -5, -10, 0, 0, -10, -5, 5,
    5, 10, 10, -20, -20, 10, 10, 5,
    0, 0, 0, 0, 0, 0, 0, 0,
  ],
  n: [
    -50, -40, -30, -30, -30, -30, -40, -50,
    -40, -20, 0, 0, 0, 0, -20, -40,
    -30, 0, 10, 15, 15, 10, 0, -30,
    -30, 5, 15, 20, 20, 15, 5, -30,
    -30, 0, 15, 20, 20, 15, 0, -30,
    -30, 5, 10, 15, 15, 10, 5, -30,
    -40, -20, 0, 5, 5, 0, -20, -40,
    -50, -40, -30, -30, -30, -30, -40, -50,
  ],
  b: [
    -20, -10, -10, -10, -10, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 5, 10, 10, 5, 0, -10,
    -10, 5, 5, 10, 10, 5, 5, -10,
    -10, 0, 10, 10, 10, 10, 0, -10,
    -10, 10, 10, 10, 10, 10, 10, -10,
    -10, 5, 0, 0, 0, 0, 5, -10,
    -20, -10, -10, -10, -10, -10, -10, -20,
  ],
  r: [
    0, 0, 0, 0, 0, 0, 0, 0,
    5, 10, 10, 10, 10, 10, 10, 5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    0, 0, 0, 5, 5, 0, 0, 0,
  ],
  q: [
    -20, -10, -10, -5, -5, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 5, 5, 5, 5, 0, -10,
    -5, 0, 5, 5, 5, 5, 0, -5,
    0, 0, 5, 5, 5, 5, 0, -5,
    -10, 5, 5, 5, 5, 5, 0, -10,
    -10, 0, 5, 0, 0, 0, 0, -10,
    -20, -10, -10, -5, -5, -10, -10, -20,
  ],
  k: [
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -20, -30, -30, -40, -40, -30, -30, -20,
    -10, -20, -20, -20, -20, -20, -20, -10,
    20, 20, 0, 0, 0, 0, 20, 20,
    20, 30, 10, 0, 0, 10, 30, 20,
  ],
};

const MATE = 100000;

// 백 입장 점수
function evaluate(game) {
  let score = 0;
  const rows = game.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = rows[r][c];
      if (!p) continue;
      const idx = p.color === "w" ? r * 8 + c : (7 - r) * 8 + c;
      const v = VALUE[p.type] + PST[p.type][idx];
      score += p.color === "w" ? v : -v;
    }
  }
  return score;
}

// 잡는 수를 먼저 (가치 높은 기물을 싼 기물로 잡는 순서)
function ordered(moves) {
  return moves.sort((a, b) => {
    const sa = (a.captured ? 10 * VALUE[a.captured] - VALUE[a.piece] : 0) + (a.promotion ? 800 : 0);
    const sb = (b.captured ? 10 * VALUE[b.captured] - VALUE[b.piece] : 0) + (b.promotion ? 800 : 0);
    return sb - sa;
  });
}

class Timeout extends Error {}
let deadline = Infinity;
let nodes = 0;
const tick = () => {
  if ((++nodes & 1023) === 0 && Date.now() > deadline) throw new Timeout();
};

function quiesce(game, alpha, beta, sign, depth) {
  tick();
  const stand = sign * evaluate(game);
  if (depth === 0) return stand;
  if (stand >= beta) return beta;
  if (stand > alpha) alpha = stand;
  const caps = ordered(game.moves({ verbose: true }).filter((m) => m.captured));
  for (const m of caps) {
    game.move(m);
    const score = -quiesce(game, -beta, -alpha, -sign, depth - 1);
    game.undo();
    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }
  return alpha;
}

function negamax(game, depth, alpha, beta, sign, ply, qdepth) {
  tick();
  const moves = game.moves({ verbose: true });
  if (moves.length === 0) return game.inCheck() ? -MATE + ply : 0;
  if (depth === 0) return qdepth ? quiesce(game, alpha, beta, sign, qdepth) : sign * evaluate(game);
  let best = -Infinity;
  for (const m of ordered(moves)) {
    game.move(m);
    const score = -negamax(game, depth - 1, -beta, -alpha, -sign, ply + 1, qdepth);
    game.undo();
    if (score > best) best = score;
    if (score > alpha) alpha = score;
    if (alpha >= beta) break;
  }
  return best;
}

const LEVELS = {
  easy: { depth: 1, qdepth: 0, noise: 120, ms: 1000 },
  normal: { depth: 2, qdepth: 3, noise: 15, ms: 1500 },
  hard: { depth: 3, qdepth: 4, noise: 0, ms: 2500 },
};

// 한 깊이의 탐색. 뿌리에서도 알파베타를 써서 앞선 최선보다 나쁜 수는 일찍 잘라낸다.
// margin: 최선과 이만큼 차이 나는 수까지는 정확한 점수를 구한다 (무작위로 고를 후보).
function searchRoot(game, moves, depth, qdepth, sign, margin) {
  let alpha = -Infinity;
  const scored = [];
  for (const m of moves) {
    game.move(m);
    let score;
    try {
      score = -negamax(game, depth - 1, -Infinity, -(alpha - margin), -sign, 1, qdepth);
    } finally {
      game.undo();
    }
    scored.push({ move: m, score });
    if (score > alpha) alpha = score;
  }
  return scored.sort((a, b) => b.score - a.score); // 같은 점수면 먼저 찾은 수가 앞에 남는다
}

export function chooseChessMove(fen, level = "normal") {
  const cfg = LEVELS[level] ?? LEVELS.normal;
  const game = new Chess(fen);
  const sign = game.turn() === "w" ? 1 : -1;
  let moves = ordered(game.moves({ verbose: true }));
  let best = null;

  // 얕은 깊이부터 차례로 읽고, 시간이 다 되면 마지막으로 끝까지 읽은 결과를 쓴다.
  deadline = Date.now() + cfg.ms;
  nodes = 0;
  for (let depth = 1; depth <= cfg.depth; depth++) {
    try {
      const scored = searchRoot(game, moves, depth, depth === cfg.depth ? cfg.qdepth : 0, sign, cfg.noise);
      best = scored;
      moves = scored.map((x) => x.move); // 다음 깊이는 좋은 수부터
    } catch (e) {
      if (!(e instanceof Timeout)) throw e;
      break;
    }
  }
  deadline = Infinity;

  // 비슷한 점수의 수 중에서 고르게 해서 매 판 같은 수만 두지 않게 한다.
  const top = best[0].score;
  const pool = cfg.noise ? best.filter((x) => x.score > top - cfg.noise) : [best[0]];
  const { from, to, promotion } = pool[Math.floor(Math.random() * pool.length)].move;
  return { from, to, promotion };
}
