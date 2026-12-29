import { Link, useParams } from "react-router-dom";
import OmokGame from "../omok/OmokGame";
import ChessGame from "../chess/ChessGame";
import OneCardGame from "../onecard/OneCardGame";
import BlackjackGame from "../blackjack/BlackjackGame";
import NotFound from "./NotFound";

const GAMES = {
  omok: { title: "오목", sub: "15줄 판에서 먼저 다섯 알을 잇는 쪽이 이깁니다.", Component: OmokGame },
  chess: { title: "체스", sub: "상대 킹을 피할 곳 없이 몰아넣으면 이깁니다.", Component: ChessGame },
  onecard: { title: "원카드", sub: "손에 든 카드를 먼저 모두 내는 쪽이 이깁니다.", Component: OneCardGame },
  blackjack: { title: "블랙잭", sub: "21을 넘지 않으면서 딜러보다 21에 가까우면 이깁니다.", Component: BlackjackGame },
};

// 컴퓨터와 하는 연습. 전부 브라우저 안에서만 돌고 전적에 남지 않아요
export default function Practice() {
  const { game } = useParams();
  if (!Object.hasOwn(GAMES, game)) return <NotFound />;
  const { title, sub, Component } = GAMES[game];
  return (
    <main className={`app ${game}`}>
      <header>
        <nav className="tabs" aria-label="게임 고르기">
          <Link to="/">라운지</Link>
          {Object.entries(GAMES).map(([key, g]) => (
            <Link key={key} to={`/practice/${key}`} aria-current={key === game ? "page" : undefined}>{g.title}</Link>
          ))}
        </nav>
        <h1>{title}</h1>
        <p className="sub">{sub}</p>
      </header>
      {/* key로 게임을 바꿀 때마다 상태를 새로 만들어요 */}
      <Component key={game} />
    </main>
  );
}
