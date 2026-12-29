import { Link, useNavigate } from "react-router-dom";
import Board from "../omok/Board";
import { BLACK } from "../omok/board";
import EnterForm from "../components/EnterForm";
import Nav from "../components/Nav";
import * as api from "../lib/api";
import { useReplay } from "../lib/useReplay";
import { SAMPLE_MOVES, SAMPLE_WIN } from "./sampleMatch";

const PRACTICE = [["omok", "오목"], ["chess", "체스"], ["onecard", "원카드"], ["blackjack", "블랙잭"]];

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function Lounge() {
  const navigate = useNavigate();
  const { index } = useReplay(SAMPLE_MOVES.length, {
    start: still ? SAMPLE_MOVES.length : 8,
    step: 900,
    autoPlay: !still,
  });

  const openRoom = async () => {
    const { code } = await api.createRoom("OMOK");
    navigate(`/r/${code}`);
  };

  return (
    <main className="app lounge">
      {/* 보여 주기만 하는 판이라 눌리거나 읽히지 않게 해요 */}
      <div className="show" inert>
        <Board moves={SAMPLE_MOVES.slice(0, index)} win={index === SAMPLE_MOVES.length ? SAMPLE_WIN : null}
          canPlay={false} myColor={BLACK} onPlace={() => {}} />
      </div>
      <header>
        <Nav />
        <h1>게임 라운지</h1>
        <p className="sub">친구에게 링크를 보내면 바로 한 판 둘 수 있어요. 가입하지 않아도 돼요.</p>
      </header>
      <aside>
        <EnterForm button="친구와 오목 두기" onEnter={openRoom} />
        <section className="practice">
          <h2>혼자라면 컴퓨터와</h2>
          <ul>
            {PRACTICE.map(([key, name]) => (
              <li key={key}><Link to={`/practice/${key}`}>{name}</Link></li>
            ))}
          </ul>
        </section>
      </aside>
    </main>
  );
}
