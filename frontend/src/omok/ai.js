import { SIZE, BLACK, WHITE, DIRECTIONS, inside } from "./board";

// 다섯 칸 창(window) 평가.
// 어떤 칸에 돌을 놓았다고 가정하고, 그 칸을 지나는 모든 다섯 칸 창 중
// 상대 돌이 없는 창마다 내 돌 수에 따라 점수를 더한다.
// 열린 줄일수록 창이 많이 살아 있어서 점수가 자연스럽게 커진다.
const WINDOW_SCORE = [0, 1, 12, 160, 4000, 1_000_000];

function cellValue(board, r, c, color) {
  const other = color === BLACK ? WHITE : BLACK;
  let total = 0;
  for (const { dr, dc } of DIRECTIONS) {
    for (let start = -4; start <= 0; start++) {
      let mine = 1; // 놓으려는 돌
      let blocked = false;
      for (let k = 0; k < 5; k++) {
        const off = start + k;
        if (off === 0) continue;
        const rr = r + dr * off;
        const cc = c + dc * off;
        if (!inside(rr, cc)) { blocked = true; break; }
        const v = board[rr][cc];
        if (v === other) { blocked = true; break; }
        if (v === color) mine++;
      }
      if (!blocked) total += WINDOW_SCORE[Math.min(mine, 5)];
    }
  }
  return total;
}

// 이미 놓인 돌에서 두 칸 이내의 빈 칸만 후보로 본다.
function candidates(board) {
  const list = [];
  let any = false;
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (board[r][c]) { any = true; continue; }
      let near = false;
      for (let dr = -2; dr <= 2 && !near; dr++) {
        for (let dc = -2; dc <= 2 && !near; dc++) {
          const rr = r + dr;
          const cc = c + dc;
          if (inside(rr, cc) && board[rr][cc]) near = true;
        }
      }
      if (near) list.push([r, c]);
    }
  }
  if (!any) return [[7, 7]];
  return list;
}

const LEVELS = {
  easy:   { defense: 0.6, lookahead: false, slack: 0.35 },
  normal: { defense: 0.95, lookahead: false, slack: 0 },
  hard:   { defense: 1.05, lookahead: true, slack: 0 },
};

function scoreMoves(board, color, defenseWeight) {
  const other = color === BLACK ? WHITE : BLACK;
  return candidates(board)
    .map(([r, c]) => ({
      r, c,
      score: cellValue(board, r, c, color) + defenseWeight * cellValue(board, r, c, other),
    }))
    .sort((a, b) => b.score - a.score);
}

export function chooseMove(board, color, level = "normal") {
  const cfg = LEVELS[level] ?? LEVELS.normal;
  const other = color === BLACK ? WHITE : BLACK;
  const ranked = scoreMoves(board, color, cfg.defense);
  if (ranked.length === 1) return ranked[0];

  // 이기는 수와 꼭 막아야 하는 수는 어떤 난이도든 놓치지 않는다.
  const win = ranked.find(({ r, c }) => cellValue(board, r, c, color) >= WINDOW_SCORE[5]);
  if (win) return win;
  const mustBlock = ranked.find(({ r, c }) => cellValue(board, r, c, other) >= WINDOW_SCORE[5]);
  if (mustBlock) return mustBlock;

  if (cfg.slack > 0) {
    // 쉬움: 최고 점수에서 크게 벗어나지 않는 수 중 하나를 무작위로 고른다.
    const top = ranked[0].score;
    const pool = ranked.slice(0, 6).filter((m) => m.score >= top * (1 - cfg.slack));
    return pool[Math.floor(Math.random() * pool.length)];
  }

  if (!cfg.lookahead) return ranked[0];

  // 어려움: 상위 후보마다 상대의 가장 좋은 응수까지 한 수 더 내다본다.
  let best = ranked[0];
  let bestValue = -Infinity;
  for (const move of ranked.slice(0, 10)) {
    board[move.r][move.c] = color;
    const reply = scoreMoves(board, other, 0)[0]; // 상대가 공격으로 얻을 수 있는 최댓값
    board[move.r][move.c] = 0;
    const value = move.score - 0.7 * (reply ? reply.score : 0);
    if (value > bestValue) {
      bestValue = value;
      best = move;
    }
  }
  return best;
}
