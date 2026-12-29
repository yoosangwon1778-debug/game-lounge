import { useEffect, useRef, useState } from "react";
import { useOneCard } from "./useOneCard";
import { CardBack, CardFace } from "./Card";
import { RULES, SUITS, SUIT_GLYPH, SUIT_NAME, cardName, canPlay, isJoker } from "./rules";
import { Segmented } from "../components/Settings";

const LEVELS = [["easy", "쉬움"], ["normal", "보통"], ["hard", "어려움"]];
const OPPONENTS = [[1, "1명"], [2, "2명"], [3, "3명"]];
const ME = 0;

// 겹쳐 놓을 때 카드 사이 간격 (컨테이너 너비 대비 %)
const spread = (n, room, card) => (n <= 1 ? 0 : Math.min(card * 0.92, (room - card) / (n - 1)));

function Table({ s, onPlay, onTake, onSuit, onCancelSuit, onCall }) {
  const [picked, setPicked] = useState([]); // 함께 낼 카드 id (고른 순서)
  const top = s.discard[s.discard.length - 1];
  const under = s.discard.slice(-3, -1);
  const me = s.players[ME];
  const myTurn = s.phase === "playing" && s.turn === ME;
  const opps = s.players.slice(1);
  const handGap = spread(me.hand.length, 86, 11.5);

  // 차례가 바뀌거나 손패가 바뀌면 고른 카드를 푼다
  useEffect(() => setPicked([]), [s.turn, s.phase, me.hand.length]);

  const first = picked.length ? me.hand.find((c) => c.id === picked[0]) : null;
  const sameRank = (c) => first && !isJoker(c) && c.r === first.r;

  const clickCard = (c) => {
    if (!myTurn) return;
    if (picked.includes(c.id)) {
      // 첫 장을 빼면 전부 취소, 나머지는 그 장만 빼기
      setPicked(picked[0] === c.id ? [] : picked.filter((id) => id !== c.id));
      return;
    }
    if (first && sameRank(c)) {
      setPicked([...picked, c.id]);
      return;
    }
    if (!canPlay(c, top, s.suit, s.attack)) return;
    const partners = isJoker(c) ? [] : me.hand.filter((o) => o.id !== c.id && o.r === c.r);
    if (!partners.length) onPlay([c.id]);
    else setPicked([c.id]);
  };

  return (
    <div className="board-wrap table">
      <div className="board" aria-hidden="true" />
      <div className="felt">
        <div className="opps">
          {opps.map((p, k) => {
            const i = k + 1;
            const show = Math.min(p.hand.length, 12);
            const gap = spread(show, 26, 6.5);
            return (
              <div key={i} className={`opp${s.turn === i && s.phase !== "over" ? " turn" : ""}${p.out ? " out" : ""}`}>
                <div className="opp-hand" style={{ width: `${6.5 + gap * (show - 1)}cqw` }}>
                  {Array.from({ length: show }, (_, j) => (
                    <CardBack key={j} className="mini" style={{ left: `${j * gap}cqw` }} />
                  ))}
                </div>
                <div className="opp-name">
                  {p.name} <span>{p.out ? "파산" : `${p.hand.length}장`}</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="center">
          <button type="button" className="pile" onClick={onTake} disabled={!myTurn}
            aria-label={`카드 더미 ${s.deck.length}장. 눌러서 카드 받기`}>
            <CardBack className="stack2" />
            <CardBack className="stack1" />
            <CardBack />
            <span className="pile-count">{s.deck.length}</span>
          </button>
          <div className="discard" aria-label={`맨 위 카드 ${cardName(top)}`}>
            {under.map((c, i) => (
              <CardFace key={c.id} card={c} className={`under u${i}`} />
            ))}
            <CardFace key={top.id} card={top} className={`top from-${s.lastBy === null ? "none" : s.lastBy === ME ? "me" : "opp"}`} />
            {s.phase === "over" && s.winner !== null && (
              <svg className="ring" viewBox="0 0 200 200" aria-hidden="true">
                <defs>
                  <filter id="brush1" filterUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">
                    <feTurbulence type="fractalNoise" baseFrequency=".9 .06" numOctaves="2" seed="4" />
                    <feDisplacementMap in="SourceGraphic" scale="7" />
                  </filter>
                </defs>
                <g filter="url(#brush1)" className="win-stroke">
                  <path pathLength="1" d="M 30 70 A 82 88 0 1 1 52 166" />
                </g>
              </svg>
            )}
          </div>
          <div className="marks">
            {s.attack > 0 && <span className="attack">+{s.attack}</span>}
            {s.suit && <span className={`suit ${s.suit === "H" || s.suit === "D" ? "red" : ""}`}>{SUIT_GLYPH[s.suit]}로 바뀜</span>}
            {s.players.length > 2 && <span className="dir">{s.dir === 1 ? "시계 방향" : "반시계 방향"}</span>}
          </div>
        </div>

        <div className={`mine${myTurn ? " turn" : ""}`}>
          <div className="hand" style={{ width: `${11.5 + handGap * Math.max(0, me.hand.length - 1)}cqw` }}>
            {me.hand.map((c, j) => {
              const order = picked.indexOf(c.id);
              const ok = myTurn && (first ? order >= 0 || sameRank(c) : canPlay(c, top, s.suit, s.attack));
              return (
                <button key={c.id} type="button"
                  className={`hand-card${ok ? " ok" : ""}${order >= 0 ? " picked" : ""}`}
                  style={{ left: `${j * handGap}cqw` }} disabled={!ok} onClick={() => clickCard(c)}
                  aria-pressed={order >= 0} aria-label={`${cardName(c)}${order >= 0 ? `, ${order + 1}번째로 고름` : ok ? ", 낼 수 있음" : ""}`}>
                  <CardFace card={c} />
                  {order >= 0 && <span className="pick-no">{order + 1}</span>}
                </button>
              );
            })}
          </div>
        </div>

        {picked.length > 0 && (
          <div className="multi" role="group" aria-label="함께 낼 카드">
            <p>같은 숫자를 더 고를 수 있어요. 마지막에 고른 카드의 무늬가 다음 기준이 돼요.</p>
            <div>
              <button type="button" className="go" onClick={() => onPlay(picked)}>{picked.length}장 내기</button>
              <button type="button" onClick={() => setPicked([])}>취소</button>
            </div>
          </div>
        )}

        {s.oneCard && s.phase !== "over" && (
          <div className={`call${s.oneCard.player === ME ? " mine-call" : ""}`} key={`${s.oneCard.player}-${s.oneCard.until}`}>
            <button type="button" onClick={onCall} aria-keyshortcuts="O">원카드!</button>
            <p>
              {s.oneCard.player === ME
                ? "한 장 남았어요. 시간 안에 누르세요."
                : `${s.players[s.oneCard.player].name}${s.oneCard.player === 2 ? "가" : "이"} 한 장 남았어요. 먼저 누르면 1장 벌칙을 줘요.`}
            </p>
            <span className="timer" style={{ animationDuration: `${s.oneCard.ms}ms` }} />
          </div>
        )}

        {s.phase === "suit" && (
          <div className="suit-pick" role="dialog" aria-label="바꿀 무늬 고르기">
            <p>어떤 무늬로 바꿀까요?</p>
            <div>
              {SUITS.map((x) => (
                <button key={x} type="button" className={x === "H" || x === "D" ? "red" : ""} onClick={() => onSuit(x)}>
                  <span>{SUIT_GLYPH[x]}</span>{SUIT_NAME[x]}
                </button>
              ))}
            </div>
            <button type="button" className="text" onClick={onCancelSuit}>다른 카드 내기</button>
          </div>
        )}
      </div>
    </div>
  );
}

function statusText(s) {
  const top = s.discard[s.discard.length - 1];
  const me = s.players[ME];
  if (s.phase === "over") {
    if (me.out) return ["카드가 너무 많이 쌓여 파산했어요.", "공격이 쌓이기 전에 받아칠 카드를 아껴 두세요."];
    if (s.winner === ME) return [me.hand.length === 0 ? "카드를 모두 털었어요. 내가 이겼어요." : "다른 사람이 모두 파산해서 내가 이겼어요.", `마지막 카드는 ${cardName(top)}였습니다.`];
    const w = s.players[s.winner];
    return [`${w.name}에게 졌어요.`, `내 손에 ${me.hand.length}장이 남았어요.`];
  }
  if (s.oneCard?.player === ME) return ["한 장 남았어요. 원카드를 외치세요.", "늦으면 1장을 받아요."];
  if (s.phase === "suit") return ["바꿀 무늬를 고르세요.", "손에 많이 남은 무늬로 바꾸면 유리해요."];
  if (s.turn !== ME) return [`${s.players[s.turn].name} 차례예요.`, s.attack > 0 ? `지금 쌓인 공격은 ${s.attack}장이에요.` : "카드를 고르고 있어요."];
  const can = me.hand.some((c) => canPlay(c, top, s.suit, s.attack));
  if (s.attack > 0) {
    return [`공격을 받았어요. ${s.attack}장이 쌓였어요.`, can ? "공격 카드로 받아치거나 카드 더미를 눌러 받으세요." : "막을 카드가 없어요. 카드 더미를 눌러 받으세요."];
  }
  const suitNote = s.suit ? `지금 무늬는 ${SUIT_NAME[s.suit]}예요. ` : "";
  return ["내 차례예요.", suitNote + (can ? "낼 수 있는 카드가 위로 올라와 있어요. 같은 숫자가 더 있으면 함께 낼 수 있어요." : "낼 카드가 없어요. 카드 더미를 눌러 1장 받으세요.")];
}

export default function OneCardGame() {
  const g = useOneCard();
  const s = g.state;
  const [main, sub] = statusText(s);
  const logRef = useRef(null);
  const [showRules, setShowRules] = useState(false);
  const oneCardLive = s.oneCard && s.phase !== "over";
  const { callOneCard } = g;

  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [s.log.length]);

  // 단축키: O 키로 원카드
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "o" || e.key === "O") callOneCard();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [callOneCard]);

  return (
    <>
      <Table s={s} onPlay={g.playCards} onTake={g.take} onSuit={g.pickSuit} onCancelSuit={g.cancelSuit} onCall={g.callOneCard} />

      <aside>
        <div className="players oc-players">
          {s.players.map((p, i) => (
            <div key={i} className={`oc-player${s.turn === i && s.phase !== "over" ? " active" : ""}${s.winner === i ? " win" : ""}${p.out ? " out" : ""}`}>
              <span className="pname">{p.name}</span>
              <span className="pmeta">{p.out ? "파산" : `${p.hand.length}장`}</span>
              {s.winner === i && <span className="badge">승</span>}
            </div>
          ))}
        </div>

        <div className="result" aria-live="polite">
          <p>{main}</p>
          <small>{sub}</small>
        </div>

        <div className="kifu">
          <h2>
            기록
            <button type="button" className="rules-toggle" onClick={() => setShowRules((v) => !v)} aria-expanded={showRules}>
              {showRules ? "기록 보기" : "규칙 보기"}
            </button>
          </h2>
          {showRules ? (
            <ul className="rules">{RULES.map((r) => <li key={r}>{r}</li>)}</ul>
          ) : (
            <ol ref={logRef} className="log">
              {s.log.map((l) => <li key={l.id}>{l.text}</li>)}
            </ol>
          )}
        </div>

        {s.phase === "over" ? (
          <div className="actions">
            <button type="button" className="primary" onClick={() => g.newGame()}>한 판 더</button>
          </div>
        ) : (
          <>
            <div className="settings">
              <Segmented name="난이도" options={LEVELS} value={s.level} onChange={g.setLevel} />
              <Segmented name="상대 수" options={OPPONENTS} value={s.opponents} onChange={(n) => g.newGame({ opponents: n })} />
            </div>
            <div className="actions">
              <button type="button" className={`onecard${oneCardLive ? " primary live" : ""}`} onClick={g.callOneCard}
                disabled={!oneCardLive} aria-keyshortcuts="O">
                원카드!
              </button>
              <button type="button" onClick={g.take} disabled={!(s.phase === "playing" && s.turn === ME)}>
                {s.attack > 0 ? `${s.attack}장 받기` : "카드 받기"}
              </button>
              <button type="button" onClick={() => g.newGame()}>새 판</button>
            </div>
          </>
        )}
      </aside>
    </>
  );
}
