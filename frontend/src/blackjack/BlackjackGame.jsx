import { useEffect, useRef, useState } from "react";
import { useBlackjack } from "./useBlackjack";
import { CardBack, CardFace } from "../onecard/Card";
import { CHIPS, MIN_BET, RESULT_TEXT, RULES, canSplitPair, score } from "./rules";

const won = (r) => r === "win" || r === "blackjack";

function Chip({ value, ...rest }) {
  return <span className={`chip c${value}`} {...rest}>{value}</span>;
}

// 건 금액을 칩 더미로 보여 준다 (큰 칩부터)
function ChipStack({ amount }) {
  const chips = [];
  let left = amount;
  for (const v of [...CHIPS].reverse()) {
    while (left >= v && chips.length < 12) {
      chips.push(v);
      left -= v;
    }
  }
  return (
    <div className="chip-stack" aria-label={`건 칩 ${amount}`}>
      {chips.map((v, i) => <Chip key={i} value={v} style={{ bottom: `${i * 1.3}cqw` }} aria-hidden="true" />)}
    </div>
  );
}

function Hand({ cards, hideSecond, label, total, result, active, bet, ring }) {
  return (
    <div className={`bj-hand${active ? " active" : ""}`}>
      <div className="bj-cards" style={{ width: `${11.5 + 4.6 * Math.max(0, cards.length - 1)}cqw` }}>
        {cards.map((c, i) =>
          hideSecond && i === 1 ? (
            <CardBack key={`b${i}`} style={{ left: `${i * 4.6}cqw` }} />
          ) : (
            <CardFace key={`${i}-${c.id}`} card={c} className="dealt" style={{ left: `${i * 4.6}cqw` }} />
          ),
        )}
      </div>
      <div className="bj-label">
        <span className="who">{label}</span>
        <span className={`total${ring ? " ringed" : ""}`}>
          {total}
          {ring && (
            <svg className="ring" viewBox="0 0 100 100" aria-hidden="true">
              <defs>
                <filter id="brush2" filterUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
                  <feTurbulence type="fractalNoise" baseFrequency=".9 .06" numOctaves="2" seed="4" />
                  <feDisplacementMap in="SourceGraphic" scale="5" />
                </filter>
              </defs>
              <g filter="url(#brush2)" className="win-stroke">
                <path pathLength="1" d="M 18 34 A 38 38 0 1 1 26 80" />
              </g>
            </svg>
          )}
        </span>
        {bet != null && <span className="bet">{bet}</span>}
        {result && <span className={`res ${result}`}>{RESULT_TEXT[result]}</span>}
      </div>
    </div>
  );
}

function statusText(s) {
  if (s.phase === "bet") {
    if (s.chips < MIN_BET) return ["칩을 모두 잃었어요.", "칩 다시 받기를 누르면 1,000칩으로 새로 시작해요."];
    return ["얼마를 걸까요?", `칩을 눌러 금액을 정하고 딜을 누르세요. 최소 ${MIN_BET}칩이에요.`];
  }
  if (s.phase === "play") {
    const h = s.hands[s.active];
    const t = score(h.cards);
    const which = s.hands.length > 1 ? `${s.active + 1}번째 손, ` : "";
    return [`${which}지금 ${t.total}${t.soft ? " (A를 11로 셈)" : ""}이에요.`, "히트로 1장 더 받거나 스탠드로 멈추세요."];
  }
  if (s.phase === "dealer") return ["딜러가 카드를 받고 있어요.", "딜러는 17 이상이 될 때까지 받아요."];
  const net = s.hands.reduce((n, h) => n + h.payout - h.bet, 0);
  const d = score(s.dealer).total;
  const main = net > 0 ? `${net}칩을 땄어요.` : net < 0 ? `${-net}칩을 잃었어요.` : "본전이에요.";
  let sub;
  if (s.hands.some((h) => h.result === "blackjack")) sub = "블랙잭! 건 돈의 1.5배를 받았어요.";
  else if (s.hands.every((h) => h.result === "bust")) sub = "21을 넘어서 버스트했어요. 딜러는 카드를 더 받지 않아요.";
  else if (s.dealer.length === 2 && d === 21) sub = "딜러가 블랙잭이에요.";
  else if (d > 21) sub = `딜러가 ${d}점으로 버스트했어요.`;
  else sub = `딜러는 ${d}점에서 멈췄어요.`;
  return [main, sub];
}

export default function BlackjackGame() {
  const g = useBlackjack();
  const s = g.state;
  const [main, sub] = statusText(s);
  const [showRules, setShowRules] = useState(false);
  const logRef = useRef(null);
  const h = s.hands[s.active];
  const playing = s.phase === "play";
  const canDouble = playing && h && h.cards.length === 2 && s.chips >= h.bet;
  const canSplit = playing && s.hands.length === 1 && h && canSplitPair(h.cards) && s.chips >= h.bet;
  const hideHole = s.phase === "play";
  const dealerShown = hideHole ? s.dealer.slice(0, 1) : s.dealer;

  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [s.history.length]);

  // 단축키: H 히트, S 스탠드, D 더블, P 스플릿, Enter 딜·다음 판
  const { hit, stand, double, split, deal, next } = g;
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.("input, textarea")) return;
      const k = e.key.toLowerCase();
      if (k === "h") hit();
      else if (k === "s") stand();
      else if (k === "d") double();
      else if (k === "p") split();
      else if (k === "enter" && !e.target.closest?.("button")) {
        deal();
        next();
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [hit, stand, double, split, deal, next]);

  return (
    <>
      <div className="board-wrap table bj-table">
        <div className="board" aria-hidden="true" />
        <div className="felt bj-felt">
          <div className="bj-dealer">
            {s.dealer.length > 0 ? (
              <Hand cards={s.dealer} hideSecond={hideHole} label="딜러"
                total={score(dealerShown).total + (hideHole ? " + ?" : "")} />
            ) : (
              <p className="bj-hint">딜러는 16 이하면 받고 17 이상이면 멈춥니다</p>
            )}
          </div>

          <div className="bj-mid">
            <div className="shoe" aria-label={`남은 카드 ${s.shoe.length}장`}>
              <CardBack className="mini" />
              <span>{s.shoe.length}</span>
            </div>
            {s.phase === "bet" ? (
              <div className="bet-area">
                {s.bet > 0 ? <ChipStack amount={s.bet} /> : <span className="bet-empty">여기에 칩을 걸어요</span>}
                <span className="bet-amount">{s.bet > 0 ? `${s.bet}칩` : ""}</span>
              </div>
            ) : (
              <p className="pays">블랙잭은 3 대 2로 지급</p>
            )}
            {s.shuffled && <span className="shuffle-note">카드를 새로 섞었어요</span>}
          </div>

          <div className="bj-player">
            {s.hands.map((hand, i) => (
              <Hand key={i} cards={hand.cards} label={s.hands.length > 1 ? `${i + 1}번째 손` : "나"}
                total={score(hand.cards).total} result={hand.result} bet={hand.bet}
                active={playing && i === s.active && s.hands.length > 1}
                ring={s.phase === "done" && won(hand.result)} />
            ))}
          </div>
        </div>
      </div>

      <aside>
        <div className="bank">
          <div>
            <span className="bank-label">잔고</span>
            <strong>{s.chips.toLocaleString()}</strong>
          </div>
          <div className="bank-best">최고 {s.best.toLocaleString()}</div>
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
          ) : s.history.length === 0 ? (
            <p className="empty">판이 끝나면 여기에 결과가 쌓여요.</p>
          ) : (
            <ol ref={logRef} className="log">
              {s.history.map((e) => (
                <li key={e.id}>
                  {e.id}판: {e.text}
                  <em className={e.net > 0 ? "plus" : e.net < 0 ? "minus" : ""}>{e.net > 0 ? `+${e.net}` : e.net}</em>
                </li>
              ))}
            </ol>
          )}
        </div>

        {s.phase === "bet" && s.chips >= MIN_BET && (
          <>
            <div className="chip-row" role="group" aria-label="칩 걸기">
              {CHIPS.map((v) => (
                <button key={v} type="button" onClick={() => g.chip(v)} disabled={s.bet + v > s.chips && s.bet >= s.chips}
                  aria-label={`${v}칩 걸기`}>
                  <Chip value={v} />
                </button>
              ))}
              <button type="button" className="allin" onClick={() => g.chip(s.chips - s.bet)}>올인</button>
            </div>
            <div className="actions">
              <button type="button" className="primary" onClick={g.deal} disabled={s.bet < MIN_BET}>딜</button>
              <button type="button" onClick={g.clearBet} disabled={s.bet === 0}>다시 걸기</button>
            </div>
          </>
        )}
        {s.phase === "bet" && s.chips < MIN_BET && (
          <div className="actions">
            <button type="button" className="primary" onClick={g.refill}>칩 다시 받기</button>
          </div>
        )}
        {(s.phase === "play" || s.phase === "dealer") && (
          <div className="actions">
            <button type="button" className="primary" onClick={g.hit} disabled={!playing} aria-keyshortcuts="H">히트</button>
            <button type="button" onClick={g.stand} disabled={!playing} aria-keyshortcuts="S">스탠드</button>
            <button type="button" onClick={g.double} disabled={!canDouble} aria-keyshortcuts="D">더블</button>
            <button type="button" onClick={g.split} disabled={!canSplit} aria-keyshortcuts="P">스플릿</button>
          </div>
        )}
        {s.phase === "done" && (
          <div className="actions">
            <button type="button" className="primary" onClick={g.next}>다음 판</button>
          </div>
        )}
      </aside>
    </>
  );
}
