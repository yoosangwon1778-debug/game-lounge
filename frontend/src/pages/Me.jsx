import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import Nav from "../components/Nav";
import * as api from "../lib/api";
import { describeResult } from "../match/result";
import NotFound from "./NotFound";

const dateFormat = new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric", hour: "numeric", minute: "2-digit" });
const SHORT = { win: "승", lose: "패", draw: "무" };

export default function Me() {
  const { user, loading } = useAuth();
  const [history, setHistory] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setHistory(await api.getHistory());
    } catch (caught) {
      setError(caught);
    }
  }, []);

  useEffect(() => {
    if (user) load();
  }, [user?.id, load]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return null;
  if (!user) return <NotFound title="들어온 뒤에 볼 수 있어요" text="로그인하거나 게스트로 한 판 두면 전적이 생겨요." />;

  return (
    <main className="page">
      <Nav />
      <h1>내 전적</h1>
      {error && (
        <>
          <p className="sub">{error.message}</p>
          <div className="actions"><button type="button" onClick={load}>다시 시도</button></div>
        </>
      )}
      {history && !error && <History history={history} />}
      {user.guest && (
        <p className="note">
          지금은 게스트예요. <Link to="/signup">가입하면</Link> 다른 기기에서도 이 전적을 볼 수 있어요.
        </p>
      )}
    </main>
  );
}

// "2번 이기고 1번 졌어요."처럼, 0번인 것은 빼고 말해요
function toSentence({ win, loss, draw }, total) {
  const parts = [[win, "이기고", "이겼어요"], [loss, "지고", "졌어요"], [draw, "비기고", "비겼어요"]]
    .filter(([count]) => count > 0);
  if (parts.length === 1 && total > 1) return `모두 ${parts[0][2]}.`;
  return `${parts.map(([count, more, end], i) => `${count}번 ${i === parts.length - 1 ? end : more}`).join(" ")}.`;
}

function History({ history: { stats, matches } }) {
  const total = stats.win + stats.draw + stats.loss;
  if (total === 0) {
    return (
      <>
        <p className="sub">아직 끝난 판이 없어요.</p>
        <div className="actions"><Link className="button primary" to="/">첫 판 두러 가기</Link></div>
      </>
    );
  }
  return (
    <>
      <p className="record">{total}판을 두었어요. {toSentence(stats, total)}</p>
      <ul className="matches">
        {matches.map((match) => {
          const { outcome, how } = describeResult(match);
          return (
            <li key={match.id}>
              <Link to={`/matches/${match.id}`}>
                <b className={outcome}>{SHORT[outcome]}</b>
                <span className="who">
                  <i className={match.mySeat === 0 ? "b" : "w"} role="img" aria-label={match.mySeat === 0 ? "내가 흑" : "내가 백"} />
                  {match.opponent}
                </span>
                <span className="how">{how}</span>
                <span className="when">{match.moveCount}수<br />{dateFormat.format(new Date(match.endedAt))}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
