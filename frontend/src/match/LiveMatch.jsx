import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BLACK, WHITE, label } from "../omok/board";
import Board from "../omok/Board";
import MoveList from "../omok/MoveList";
import * as api from "../lib/api";
import { describeResult, toBoardWin } from "./result";
import Seat from "./Seat";
import { useSecondsLeft } from "./useSecondsLeft";

const STONE = ["b", "w"];
const STONE_NAME = ["흑", "백"];

export default function LiveMatch({ room, me, opponent, header, onReady, guest }) {
  const { view, online, error, setError, play } = room;
  const { match } = view;
  const { mySeat, state, status, turnSeat, ply } = match;
  const playing = status === "PLAYING";
  const myTurn = playing && turnSeat === mySeat;
  const [sentPly, setSentPly] = useState(null); // 보내고 답을 기다리는 수
  const [confirming, setConfirming] = useState(false);
  const seconds = useSecondsLeft(match.remainingMs, view.receivedAt, playing);

  // 서버가 새 모습을 보내거나 연결이 바뀌면 다시 둘 수 있어요
  useEffect(() => setSentPly(null), [view, online]);
  useEffect(() => setConfirming(false), [match.id, status]);
  useEffect(() => setError(""), [match.id, ply, setError]); // 판이 바뀌면 지난 안내는 지워요
  useEffect(() => {
    document.title = myTurn ? "내 차례예요 - 게임 라운지" : "게임 라운지";
    return () => {
      document.title = "게임 라운지";
    };
  }, [myTurn]);

  const place = (r, c) => {
    if (play(match.id, ply, { r, c })) setSentPly(ply);
  };

  const resign = async () => {
    setConfirming(false);
    try {
      await api.resign(match.id);
    } catch (caught) {
      setError(caught.message);
    }
  };

  const seat = (index) => {
    const mine = index === mySeat;
    const active = playing && turnSeat === index;
    let note = `${STONE_NAME[index]}, ${index === 0 ? "먼저 둠" : "나중에 둠"}`;
    if (active) note = mine ? "내 차례" : "생각하는 중";
    if (!mine && !opponent?.connected) note = playing ? "연결이 끊겼어요" : "자리를 비웠어요";
    const won = !playing && match.winnerSeat === index;
    const drawn = status === "FINISHED" && match.winnerSeat == null;
    return (
      <Seat key={index} name={mine ? `${match.names[index]} (나)` : match.names[index]} stone={STONE[index]}
        note={note} active={active} seconds={active ? seconds : null} badge={won ? "승" : drawn ? "무" : null} />
    );
  };

  return (
    <>
      <Board moves={state.moves} win={toBoardWin(state.win)}
        canPlay={myTurn && online && sentPly == null}
        myColor={mySeat === 0 ? BLACK : WHITE} onPlace={place} />
      {header}
      <aside>
        <div className="players">{seat(mySeat)}{seat(1 - mySeat)}</div>

        <MatchStatus match={match} myTurn={myTurn} online={online} error={error} opponent={opponent} />

        <MoveList moves={state.moves} />

        {playing && (confirming ? (
          <div className="actions">
            <button type="button" className="danger" onClick={resign}>기권하기</button>
            <button type="button" onClick={() => setConfirming(false)}>계속 두기</button>
          </div>
        ) : (
          <div className="actions">
            <button type="button" onClick={() => setConfirming(true)}>기권</button>
          </div>
        ))}

        {!playing && (
          <>
            {opponent?.ready && !me.ready && <p className="note">상대가 한 판 더 두자고 해요.</p>}
            <div className="actions">
              {opponent && (
                <button type="button" className={me.ready ? "" : "primary"} disabled={!online} onClick={() => onReady(!me.ready)}>
                  {me.ready ? "기다리는 중, 취소" : "한 판 더"}
                </button>
              )}
              <Link className="button" to={`/matches/${match.id}`}>수순 다시 보기</Link>
            </div>
            {guest && <p className="note">지금 <Link to="/signup">가입하면</Link> 이 판도 내 전적에 남아요.</p>}
          </>
        )}
      </aside>
    </>
  );
}

function MatchStatus({ match, myTurn, online, error, opponent }) {
  const last = match.state.moves.at(-1);
  let main;
  let sub;
  if (!online) {
    main = "연결이 끊겼어요.";
    sub = "다시 연결하고 있어요. 1분 안에 돌아오면 이어서 둘 수 있어요.";
  } else if (match.status !== "PLAYING") {
    const result = describeResult(match);
    main = `${result.title}.`;
    sub = result.how;
  } else if (error) {
    main = `${error}.`;
    sub = myTurn ? "다른 자리에 두세요." : "상대가 두기를 기다려 주세요.";
  } else if (!opponent?.connected) {
    main = "상대의 연결이 끊겼어요.";
    sub = "1분 안에 돌아오지 않으면 이겨요.";
  } else if (myTurn) {
    main = last ? "내 차례예요." : "내 차례예요. 첫 돌을 놓으세요.";
    sub = last ? `상대는 ${label(last)}에 두었어요.` : "한 수에 60초씩 쓸 수 있어요.";
  } else {
    main = "상대가 둘 자리를 고르고 있어요.";
    sub = last ? `내 마지막 수는 ${label(last)}입니다.` : "상대가 흑으로 먼저 둡니다.";
  }
  return (
    <div className="result" aria-live="polite">
      <p>{main}</p>
      <small>{sub}</small>
    </div>
  );
}
