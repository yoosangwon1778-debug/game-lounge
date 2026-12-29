import { useCallback, useEffect, useReducer } from "react";
import {
  MIN_BET, RESHUFFLE_AT, START_CHIPS, RESULT_TEXT,
  canSplitPair, dealerShouldHit, isBlackjack, isBust, newShoe, score, settle,
} from "./rules";

const DEALER_STEP = 650;
const STORE = "blackjack-chips";

function loadChips() {
  try {
    const v = JSON.parse(localStorage.getItem(STORE));
    if (v && Number.isFinite(v.chips)) return v;
  } catch {
    /* 저장소를 못 쓰면 처음 칩으로 시작 */
  }
  return { chips: START_CHIPS, best: START_CHIPS };
}

function saveChips(chips, best) {
  try {
    localStorage.setItem(STORE, JSON.stringify({ chips, best }));
  } catch {
    /* 무시 */
  }
}

function init() {
  const { chips, best } = loadChips();
  return {
    chips,
    best,
    bet: 0,
    lastBet: 0,
    phase: "bet", // bet | play | dealer | done
    shoe: newShoe(),
    dealer: [],
    hands: [], // { cards, bet, done, doubled, fromSplit, result, payout }
    active: 0,
    history: [], // 최근 판 결과
    round: 0,
    shuffled: false,
  };
}

function drawCard(s) {
  let shoe = s.shoe;
  let shuffled = false;
  if (shoe.length <= RESHUFFLE_AT) {
    shoe = newShoe();
    shuffled = true;
  }
  return { card: shoe[0], shoe: shoe.slice(1), shuffled };
}

function drawInto(s, n) {
  const cards = [];
  let shoe = s.shoe;
  let shuffled = false;
  for (let i = 0; i < n; i++) {
    const d = drawCard({ shoe });
    cards.push(d.card);
    shoe = d.shoe;
    shuffled ||= d.shuffled;
  }
  return { cards, shoe, shuffled };
}

// 다음에 둘 손으로 넘어가고, 다 끝났으면 딜러 차례
function advance(s) {
  let i = s.active;
  while (i < s.hands.length && s.hands[i].done) i++;
  if (i < s.hands.length) return { ...s, active: i };
  const allBust = s.hands.every((h) => isBust(h.cards));
  return allBust ? finish(s) : { ...s, phase: "dealer", active: -1 };
}

function finish(s) {
  let chips = s.chips;
  const hands = s.hands.map((h) => {
    const r = settle(h, s.dealer, h.fromSplit);
    chips += r.payout;
    return { ...h, ...r };
  });
  const net = hands.reduce((n, h) => n + h.payout - h.bet, 0);
  const best = Math.max(s.best, chips);
  saveChips(chips, best);
  const entry = {
    id: s.round,
    text: hands.map((h) => `${RESULT_TEXT[h.result]} ${score(h.cards).total}`).join(", ") + ` 대 딜러 ${score(s.dealer).total}`,
    net,
  };
  return { ...s, hands, chips, best, phase: "done", history: [...s.history.slice(-30), entry] };
}

function reducer(s, a) {
  switch (a.type) {
    case "chip":
      if (s.phase !== "bet") return s;
      return { ...s, bet: Math.min(s.chips, s.bet + a.amount) };
    case "clear-bet":
      return s.phase === "bet" ? { ...s, bet: 0 } : s;
    case "deal": {
      if (s.phase !== "bet" || s.bet < MIN_BET || s.bet > s.chips) return s;
      const d = drawInto(s, 4);
      const [p1, d1, p2, d2] = d.cards;
      let next = {
        ...s,
        chips: s.chips - s.bet,
        lastBet: s.bet,
        shoe: d.shoe,
        shuffled: d.shuffled,
        dealer: [d1, d2],
        hands: [{ cards: [p1, p2], bet: s.bet, done: false, doubled: false, fromSplit: false }],
        active: 0,
        phase: "play",
        round: s.round + 1,
      };
      // 나나 딜러가 블랙잭이면 바로 끝
      if (isBlackjack(next.hands[0].cards) || isBlackjack(next.dealer)) {
        next.hands = [{ ...next.hands[0], done: true }];
        return finish(next);
      }
      return next;
    }
    case "hit": {
      if (s.phase !== "play") return s;
      const h = s.hands[s.active];
      const d = drawCard(s);
      const cards = [...h.cards, d.card];
      const done = score(cards).total >= 21;
      const hands = s.hands.map((x, i) => (i === s.active ? { ...x, cards, done } : x));
      return advance({ ...s, shoe: d.shoe, shuffled: d.shuffled, hands });
    }
    case "stand": {
      if (s.phase !== "play") return s;
      const hands = s.hands.map((x, i) => (i === s.active ? { ...x, done: true } : x));
      return advance({ ...s, hands });
    }
    case "double": {
      if (s.phase !== "play") return s;
      const h = s.hands[s.active];
      if (h.cards.length !== 2 || s.chips < h.bet) return s;
      const d = drawCard(s);
      const hands = s.hands.map((x, i) =>
        i === s.active ? { ...x, cards: [...x.cards, d.card], bet: x.bet * 2, doubled: true, done: true } : x,
      );
      return advance({ ...s, chips: s.chips - h.bet, shoe: d.shoe, shuffled: d.shuffled, hands });
    }
    case "split": {
      if (s.phase !== "play" || s.hands.length > 1) return s; // 한 번만 나눌 수 있다
      const h = s.hands[0];
      if (!canSplitPair(h.cards) || s.chips < h.bet) return s;
      const d = drawInto(s, 2);
      const aces = h.cards[0].r === "A";
      const mk = (c, extra) => ({ cards: [c, extra], bet: h.bet, done: aces || score([c, extra]).total === 21, doubled: false, fromSplit: true });
      const hands = [mk(h.cards[0], d.cards[0]), mk(h.cards[1], d.cards[1])];
      return advance({ ...s, chips: s.chips - h.bet, shoe: d.shoe, shuffled: d.shuffled, hands, active: 0 });
    }
    case "dealer-step": {
      if (s.phase !== "dealer") return s;
      if (!dealerShouldHit(s.dealer)) return finish(s);
      const d = drawCard(s);
      return { ...s, dealer: [...s.dealer, d.card], shoe: d.shoe, shuffled: d.shuffled };
    }
    case "next":
      if (s.phase !== "done") return s;
      return {
        ...s,
        phase: "bet",
        bet: Math.min(s.lastBet, s.chips),
        dealer: [],
        hands: [],
        active: 0,
        shuffled: false,
      };
    case "refill": {
      if (s.chips >= MIN_BET || s.phase === "play" || s.phase === "dealer") return s;
      saveChips(START_CHIPS, s.best);
      return { ...s, chips: START_CHIPS, bet: 0, phase: "bet", dealer: [], hands: [] };
    }
    default:
      return s;
  }
}

export function useBlackjack() {
  const [state, dispatch] = useReducer(reducer, undefined, init);

  // 딜러는 한 장씩 천천히 받는다 (처음엔 숨긴 카드를 뒤집는 시간)
  useEffect(() => {
    if (state.phase !== "dealer") return undefined;
    const id = setTimeout(() => dispatch({ type: "dealer-step" }), DEALER_STEP);
    return () => clearTimeout(id);
  }, [state.phase, state.dealer.length]);

  return {
    state,
    chip: useCallback((amount) => dispatch({ type: "chip", amount }), []),
    clearBet: useCallback(() => dispatch({ type: "clear-bet" }), []),
    deal: useCallback(() => dispatch({ type: "deal" }), []),
    hit: useCallback(() => dispatch({ type: "hit" }), []),
    stand: useCallback(() => dispatch({ type: "stand" }), []),
    double: useCallback(() => dispatch({ type: "double" }), []),
    split: useCallback(() => dispatch({ type: "split" }), []),
    next: useCallback(() => dispatch({ type: "next" }), []),
    refill: useCallback(() => dispatch({ type: "refill" }), []),
  };
}
