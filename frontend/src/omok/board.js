// 15줄 판, 흑이 먼저 둔다. 좌표는 0부터 시작하는 [행, 열].
export const SIZE = 15;
export const BLACK = 1;
export const WHITE = 2;

export const DIRECTIONS = [
  { dr: 0, dc: 1, name: "가로" },
  { dr: 1, dc: 0, name: "세로" },
  { dr: 1, dc: 1, name: "대각선" },
  { dr: 1, dc: -1, name: "대각선" },
];

export const STAR_POINTS = [
  [3, 3], [3, 11], [7, 7], [11, 3], [11, 11],
];

export const inside = (r, c) => r >= 0 && r < SIZE && c >= 0 && c < SIZE;

// i번째 수(0부터)의 돌 색
export const colorOfMove = (i) => (i % 2 === 0 ? BLACK : WHITE);

export function buildBoard(moves) {
  const board = Array.from({ length: SIZE }, () => new Array(SIZE).fill(0));
  moves.forEach(({ r, c }, i) => {
    board[r][c] = colorOfMove(i);
  });
  return board;
}

// (r, c)에 방금 놓은 돌로 다섯 이상이 이어졌으면 그 줄의 칸들과 방향 이름을 돌려준다.
// 자유룰: 여섯 이상(장목)도 승리로 본다.
export function findWin(board, r, c) {
  const color = board[r][c];
  if (!color) return null;
  for (const { dr, dc, name } of DIRECTIONS) {
    const cells = [[r, c]];
    for (const sign of [1, -1]) {
      let rr = r + dr * sign;
      let cc = c + dc * sign;
      while (inside(rr, cc) && board[rr][cc] === color) {
        if (sign === 1) cells.push([rr, cc]);
        else cells.unshift([rr, cc]);
        rr += dr * sign;
        cc += dc * sign;
      }
    }
    if (cells.length >= 5) return { cells, direction: name };
  }
  return null;
}

// 화면에 보이는 좌표 "행-열" (1부터)
export const label = ({ r, c }) => `${r + 1}-${c + 1}`;
