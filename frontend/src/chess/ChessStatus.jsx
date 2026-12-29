const DRAW_TEXT = {
  stalemate: ["스테일메이트로 비겼어요.", "둘 차례인 쪽이 체크는 아니지만 움직일 수 있는 수가 없습니다."],
  material: ["남은 기물로는 체크메이트를 만들 수 없어 비겼어요.", "양쪽 모두 킹을 몰아넣을 기물이 부족합니다."],
  repetition: ["같은 국면이 세 번 나와서 비겼어요.", "같은 수를 되풀이하면 무승부가 됩니다."],
  fifty: ["50수 동안 아무것도 잡지 않고 폰도 움직이지 않아 비겼어요.", "이것을 50수 규칙이라고 합니다."],
};

export default function ChessStatus({ state, turn, game, history }) {
  const { moves, phase, result, replay } = state;
  const last = history[history.length - 1];
  const full = Math.ceil(moves.length / 2);
  let main;
  let sub;

  if (replay) {
    main = replay.index === 0 ? "처음 배치에서 다시 봅니다." : `${replay.index}번째 수를 보고 있어요.`;
    sub = `전체 ${moves.length}수. 아래 버튼으로 한 수씩 넘길 수 있어요.`;
  } else if (phase === "over" && result.winner === "me") {
    main = `${full}수 만에 체크메이트로 이겼어요.`;
    sub = `마지막 수 ${last.san}(으)로 킹을 몰아넣었습니다.`;
  } else if (phase === "over" && result.winner === "cpu") {
    main = "컴퓨터에게 체크메이트를 당했어요.";
    sub = `컴퓨터의 마지막 수는 ${last.san}입니다. 수순을 다시 보며 어디서 막을 수 있었는지 찾아보세요.`;
  } else if (phase === "over") {
    [main, sub] = DRAW_TEXT[result.reason];
  } else if (turn === "cpu") {
    main = "컴퓨터가 수를 읽고 있어요.";
    sub = last ? `내 마지막 수는 ${last.san}입니다.` : "컴퓨터가 백으로 먼저 둡니다.";
  } else {
    main = game.inCheck() ? "체크예요. 킹을 지키세요." : "내 차례예요.";
    sub = last
      ? `컴퓨터는 ${last.san}(으)로 두었어요.`
      : "움직일 기물을 누른 뒤, 점으로 표시된 칸을 누르세요.";
  }

  return (
    <div className="result" aria-live="polite">
      <p>{main}</p>
      <small>{sub}</small>
    </div>
  );
}
