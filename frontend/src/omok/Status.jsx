import { label } from "./board";

const along = (d) => (d === "대각선" ? "대각선으로" : `${d}로`);

// 판 옆의 한 줄 안내. 지금 무엇을 하면 되는지, 끝났다면 어떻게 끝났는지.
export default function Status({ state, turn }) {
  const { moves, phase, winner, win, replay } = state;
  const last = moves[moves.length - 1];
  let main;
  let sub;

  if (replay) {
    main = replay.index === 0 ? "빈 판에서 다시 봅니다." : `${replay.index}수째를 보고 있어요.`;
    sub = `전체 ${moves.length}수. 아래 버튼으로 한 수씩 넘길 수 있어요.`;
  } else if (phase === "over" && winner === "me") {
    main = `${moves.length}수 만에 ${along(win.direction)} 다섯 알을 이었어요.`;
    sub = `${label(last)}에 둔 마지막 수가 결정타였습니다.`;
  } else if (phase === "over" && winner === "cpu") {
    main = `컴퓨터가 ${along(win.direction)} 다섯 알을 이었어요.`;
    sub = "수순을 다시 보면서 어디서 막을 수 있었는지 찾아보세요.";
  } else if (phase === "over") {
    main = "판이 가득 찼어요. 무승부예요.";
    sub = "누구도 다섯 알을 잇지 못했습니다.";
  } else if (turn === "cpu") {
    main = "컴퓨터가 둘 자리를 고르고 있어요.";
    sub = last ? `내 마지막 수는 ${label(last)}입니다.` : "컴퓨터가 흑으로 먼저 둡니다.";
  } else {
    main = moves.length === 0 ? "내 차례예요. 아무 교차점에나 첫 돌을 놓으세요." : "내 차례예요.";
    sub = last
      ? `컴퓨터는 ${label(last)}에 두었어요.`
      : "키보드로는 방향키로 움직이고 Enter로 놓을 수 있어요.";
  }

  return (
    <div className="result" aria-live="polite">
      <p>{main}</p>
      <small>{sub}</small>
    </div>
  );
}
