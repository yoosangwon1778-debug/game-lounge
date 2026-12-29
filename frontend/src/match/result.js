// 끝난 판을 보는 사람의 말로 바꿔요. match는 서버의 MatchView나 MatchSummary예요
const outcomeOf = (match) =>
  match.winnerSeat == null ? "draw" : match.winnerSeat === match.mySeat ? "win" : "lose";

const HOW = {
  FIVE: { win: "다섯 알을 먼저 이었어요.", lose: "상대가 다섯 알을 먼저 이었어요." },
  TIMEOUT: { win: "상대의 시간이 다 됐어요.", lose: "제한 시간 안에 두지 못했어요." },
  RESIGN: { win: "상대가 기권했어요.", lose: "기권했어요." },
  LEFT: { win: "상대가 자리를 떠나 돌아오지 않았어요.", lose: "연결이 끊긴 뒤 돌아오지 못했어요." },
  BOARD_FULL: { draw: "판이 가득 찼어요." },
};

const TITLE = { win: "이겼어요", lose: "졌어요", draw: "비겼어요" };

export function describeResult(match) {
  if (match.status === "VOID") {
    return { outcome: "void", title: "무효가 된 판이에요", how: "두 사람 모두 자리를 떠나서 전적에 넣지 않았어요." };
  }
  const outcome = outcomeOf(match);
  return { outcome, title: TITLE[outcome], how: HOW[match.endReason][outcome] };
}

// 서버의 이긴 줄을 Board가 쓰는 모양으로 바꿔요
export const toBoardWin = (win) =>
  win && { direction: win.direction, cells: win.cells.map(({ r, c }) => [r, c]) };
