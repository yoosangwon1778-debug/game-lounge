import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { BLACK } from "../omok/board";
import Board from "../omok/Board";
import MoveList from "../omok/MoveList";
import Nav from "../components/Nav";
import Seat from "../match/Seat";
import * as api from "../lib/api";
import { useReplay } from "../lib/useReplay";
import { describeResult, toBoardWin } from "../match/result";
import NotFound from "./NotFound";

export default function Review() {
  const { id } = useParams();
  const [match, setMatch] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;
    setMatch(null);
    setError(null);
    api.getMatch(id).then((found) => alive && setMatch(found), (caught) => alive && setError(caught));
    return () => {
      alive = false;
    };
  }, [id]);

  if (error) {
    return error.status === 0
      ? <NotFound title="판을 불러오지 못했어요" text={error.message} />
      : <NotFound title="볼 수 없는 판이에요" text="내가 둔 판만 다시 볼 수 있어요. 로그인했는지 확인해 주세요." />;
  }
  if (!match) return null;
  if (match.status === "PLAYING") return <NotFound title="아직 두고 있는 판이에요" text="끝난 뒤에 다시 볼 수 있어요." />;
  return <ReviewBoard key={match.id} match={match} />;
}

function ReviewBoard({ match }) {
  const { moves, win } = match.state;
  const { index, playing, go, toggle } = useReplay(moves.length, { start: moves.length });
  const atEnd = index === moves.length;
  const result = describeResult(match);

  return (
    <main className="app room">
      <Board moves={moves.slice(0, index)} win={atEnd ? toBoardWin(win) : null} canPlay={false} myColor={BLACK} onPlace={() => {}} />
      <header>
        <Nav />
        <h1>복기</h1>
        <p className="sub">{result.title}. {result.how}</p>
      </header>
      <aside>
        <div className="players">
          {match.names.map((name, seat) => (
            <Seat key={seat} name={seat === match.mySeat ? `${name} (나)` : name} stone={seat === 0 ? "b" : "w"}
              note={seat === 0 ? "흑, 먼저 둠" : "백, 나중에 둠"}
              badge={match.winnerSeat === seat ? "승" : match.status === "FINISHED" && match.winnerSeat == null ? "무" : null} />
          ))}
        </div>
        <div className="result compact" aria-live={playing ? "off" : "polite"}>
          <p>{index === 0 ? "빈 판이에요." : `${moves.length}수 중 ${index}수째예요.`}</p>
        </div>
        <MoveList moves={moves} upto={index} onPick={go} />
        <div className="actions">
          <button type="button" onClick={() => go(index - 1)} disabled={index === 0}>이전 수</button>
          <button type="button" onClick={() => go(index + 1)} disabled={atEnd}>다음 수</button>
          <button type="button" onClick={toggle} disabled={moves.length === 0}>
            {playing ? "멈춤" : atEnd ? "처음부터 재생" : "재생"}
          </button>
        </div>
        <p className="note"><Link to="/me">내 전적으로 돌아가기</Link></p>
      </aside>
    </main>
  );
}
