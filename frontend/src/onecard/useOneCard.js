import { useCallback, useEffect, useReducer } from "react";
import { BANKRUPT, HAND_SIZE, SUIT_NAME, canPlay, cardName, isJoker, newDeck, power, shuffle } from "./rules";
import { chooseCards, favoriteSuit } from "./ai";

const CPU_DELAY = 850;
const MY_ONECARD_MS = 3000; // 내가 원카드를 외쳐야 하는 시간
const CPU_WINDOW_MS = 2600; // 컴퓨터가 한 장 남았을 때 내가 먼저 외칠 수 있는 시간
const CPU_ONECARD = { easy: [0.5, 1600], normal: [0.9, 1000], hard: [1, 550] }; // [외칠 확률, 걸리는 시간]

const ME = 0;
// 조사: "나"는 "내가/나는", 컴퓨터 1·3은 받침이 있어 "이/은", 컴퓨터 2는 "가/는"
const subj = (i) => (i === ME ? "내가" : `컴퓨터 ${i}${i === 2 ? "가" : "이"}`);
const topic = (i) => (i === ME ? "나는" : `컴퓨터 ${i}${i === 2 ? "는" : "은"}`);

function deal(opponents, level) {
  let deck = newDeck();
  const players = [{ name: "나", hand: [], out: false }];
  for (let i = 1; i <= opponents; i++) players.push({ name: `컴퓨터 ${i}`, hand: [], out: false });
  for (const p of players) {
    p.hand = deck.slice(0, HAND_SIZE);
    deck = deck.slice(HAND_SIZE);
  }
  // 첫 카드는 효과 없는 숫자 카드로
  let k = deck.findIndex((c) => !isJoker(c) && !power(c) && !["7", "J", "Q", "K"].includes(c.r));
  const first = deck[k];
  deck = [...deck.slice(0, k), ...deck.slice(k + 1)];
  return {
    players,
    deck,
    discard: [first],
    turn: ME,
    dir: 1,
    suit: null,
    attack: 0,
    phase: "playing", // playing | suit (내가 7이나 조커를 내고 무늬 고르는 중) | over
    winner: null,
    oneCard: null, // { player, until }
    lastBy: null,
    log: [{ id: 0, text: `첫 카드는 ${cardName(first)}입니다.` }],
    seq: 1,
    level,
    opponents,
  };
}

const active = (s) => s.players.map((p, i) => (p.out ? -1 : i)).filter((i) => i >= 0);

function step(s, from, n = 1) {
  let i = from;
  const total = s.players.length;
  while (n > 0) {
    i = (i + s.dir + total) % total;
    if (!s.players[i].out) n--;
  }
  return i;
}

function addLog(s, text) {
  return { ...s, log: [...s.log.slice(-40), { id: s.seq, text }], seq: s.seq + 1 };
}

// count장 뽑기. 더미가 모자라면 버린 카드를 섞어서 채운다.
function draw(s, who, count) {
  let deck = s.deck;
  let discard = s.discard;
  const got = [];
  for (let i = 0; i < count; i++) {
    if (!deck.length) {
      if (discard.length <= 1) break;
      deck = shuffle(discard.slice(0, -1));
      discard = discard.slice(-1);
    }
    got.push(deck[0]);
    deck = deck.slice(1);
  }
  const players = s.players.map((p, i) => (i === who ? { ...p, hand: [...p.hand, ...got] } : p));
  let next = { ...s, deck, discard, players };
  // 파산
  if (players[who].hand.length > BANKRUPT) {
    next.players = next.players.map((p, i) => (i === who ? { ...p, out: true } : p));
    next = addLog(next, `${topic(who)} 카드가 ${BANKRUPT}장을 넘어 파산했어요.`);
    const left = active(next);
    // 내가 파산하면 그 자리에서 끝, 컴퓨터만 남은 사람이 하나면 그 사람이 승리
    if (who === ME) return { ...next, phase: "over", winner: null, oneCard: null };
    if (left.length === 1) return { ...next, phase: "over", winner: left[0], oneCard: null };
  }
  return next;
}

// 같은 숫자 여러 장을 한 번에 낼 수 있다. 첫 장은 바닥 카드에 맞아야 하고,
// 나머지는 첫 장과 숫자가 같아야 한다. 맨 마지막 카드가 바닥 맨 위에 놓인다.
export function validGroup(hand, ids, top, suit, attack) {
  const cards = ids.map((id) => hand.find((c) => c.id === id));
  if (!cards.length || cards.some((c) => !c) || new Set(ids).size !== ids.length) return null;
  const [first, ...rest] = cards;
  if (!canPlay(first, top, suit, attack)) return null;
  if (rest.length && (isJoker(first) || rest.some((c) => c.r !== first.r))) return null;
  return cards;
}

function play(s, who, ids, chosenSuit) {
  const p = s.players[who];
  const top = s.discard[s.discard.length - 1];
  const cards = validGroup(p.hand, ids, top, s.suit, s.attack);
  if (!cards) return s;
  const card = cards[cards.length - 1];
  const rank = cards[0].r;
  const n = cards.length;

  const hand = p.hand.filter((c) => !ids.includes(c.id));
  let next = {
    ...s,
    players: s.players.map((q, i) => (i === who ? { ...q, hand } : q)),
    discard: [...s.discard, ...cards],
    suit: null,
    lastBy: who,
  };
  const name = p.name;
  const total = cards.reduce((sum, c) => sum + power(c), 0);
  let note = "";
  if (s.attack > 0 && rank === "3") {
    next.attack = 0;
    note = " 2의 공격을 막았어요.";
  } else if (total) {
    next.attack = s.attack + total;
    note = ` 다음 사람이 ${next.attack}장을 받아야 해요.`;
  }
  if (rank === "7") {
    next.suit = chosenSuit;
    note = ` 무늬를 ${SUIT_NAME[chosenSuit]}로 바꿨어요.`;
  }
  next = addLog(next, `${name}: ${cards.map(cardName).join(" ")}.${note}`);

  if (hand.length === 0) {
    return addLog({ ...next, phase: "over", winner: who, oneCard: null }, `${subj(who)} 카드를 모두 털었어요.`);
  }
  if (hand.length === 1) {
    const ms = who === ME ? MY_ONECARD_MS : CPU_WINDOW_MS;
    next.oneCard = { player: who, ms, until: Date.now() + ms };
  } else if (next.oneCard?.player === who) next.oneCard = null;

  if (rank === "K") return { ...next, turn: who }; // 한 번 더 (여러 장이어도 한 번)
  if (rank === "Q") {
    if (n % 2 === 1) next.dir = -s.dir; // 두 장이면 원래 방향
    if (active(next).length === 2) return { ...next, turn: who }; // 둘이서는 Q도 한 번 더
  }
  const skip = rank === "J" ? 1 + n : 1; // J 한 장마다 한 명씩 건너뜀
  return { ...next, turn: step(next, who, skip) };
}

function take(s, who) {
  const n = s.attack > 0 ? s.attack : 1;
  let next = addLog(s, `${s.players[who].name}: 카드 ${n}장을 받았어요.`);
  next = draw(next, who, n);
  if (next.phase === "over") return next;
  next.attack = 0;
  if (next.oneCard?.player === who) next.oneCard = null;
  return { ...next, turn: step(next, who) };
}

function reducer(s, a) {
  switch (a.type) {
    case "new":
      return deal(a.opponents ?? s.opponents, a.level ?? s.level);
    case "level":
      return { ...s, level: a.level };
    case "play": {
      if (s.phase !== "playing" || s.turn !== a.who) return s;
      const top = s.discard[s.discard.length - 1];
      const cards = validGroup(s.players[a.who].hand, a.ids, top, s.suit, s.attack);
      if (!cards) return s;
      if (a.who === ME && cards[0].r === "7" && !a.suit) return { ...s, phase: "suit", pending: a.ids };
      return play(s, a.who, a.ids, a.suit);
    }
    case "suit":
      if (s.phase !== "suit") return s;
      return play({ ...s, phase: "playing", pending: null }, ME, s.pending, a.suit);
    case "cancel-suit":
      return s.phase === "suit" ? { ...s, phase: "playing", pending: null } : s;
    case "take":
      if (s.phase !== "playing" || s.turn !== a.who) return s;
      return take(s, a.who);
    case "onecard": {
      // a.who가 "원카드!"를 외침
      const oc = s.oneCard;
      if (!oc || s.phase === "over") return s;
      if (oc.player === a.who) {
        return addLog({ ...s, oneCard: null }, `${s.players[a.who].name}: 원카드!`);
      }
      const late = draw({ ...s, oneCard: null }, oc.player, 1);
      return addLog(late, `${subj(a.who)} 먼저 외쳐서 ${subj(oc.player)} 1장을 받았어요.`);
    }
    case "onecard-timeout": {
      const oc = s.oneCard;
      if (!oc || oc.player !== a.player || s.phase === "over") return s;
      const late = draw({ ...s, oneCard: null }, oc.player, 1);
      return addLog(late, `${subj(oc.player)} 원카드를 늦게 외쳐서 1장을 받았어요.`);
    }
    default:
      return s;
  }
}

export function useOneCard() {
  const [state, dispatch] = useReducer(reducer, undefined, () => deal(1, "normal"));
  const { turn, phase, level, oneCard } = state;
  const cpuTurn = phase === "playing" && turn !== ME;

  // 컴퓨터 차례
  useEffect(() => {
    if (!cpuTurn) return undefined;
    const id = setTimeout(() => {
      const s = state;
      const me = s.players[turn];
      const top = s.discard[s.discard.length - 1];
      const nextCount = s.players[step(s, turn)].hand.length;
      const group = chooseCards(me.hand, top, s.suit, s.attack, s.level, nextCount);
      if (!group) dispatch({ type: "take", who: turn });
      else {
        const rest = me.hand.filter((c) => !group.includes(c));
        dispatch({ type: "play", who: turn, ids: group.map((c) => c.id), suit: favoriteSuit(rest.length ? rest : me.hand) });
      }
    }, CPU_DELAY + Math.random() * 300);
    return () => clearTimeout(id);
  }, [cpuTurn, turn, state]);

  // 원카드 외치기 시간: 컴퓨터는 확률과 반응 속도로, 나는 시간 안에 버튼을 눌러야 한다.
  useEffect(() => {
    if (!oneCard || phase === "over") return undefined;
    const timers = [];
    const left = Math.max(0, oneCard.until - Date.now());
    timers.push(setTimeout(() => dispatch({ type: "onecard-timeout", player: oneCard.player }), left));
    const [chance, ms] = CPU_ONECARD[level];
    if (oneCard.player !== ME && Math.random() < chance) {
      timers.push(setTimeout(() => dispatch({ type: "onecard", who: oneCard.player }), ms * (0.7 + Math.random() * 0.6)));
    }
    if (oneCard.player === ME && level === "hard") {
      // 어려움: 내가 늦으면 시간이 다 되기 전에 컴퓨터가 먼저 외친다
      const caller = state.players.findIndex((p, i) => i !== ME && !p.out);
      timers.push(setTimeout(() => dispatch({ type: "onecard", who: caller }), MY_ONECARD_MS - 600));
    }
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [oneCard, phase, level]);

  return {
    state,
    playCards: useCallback((ids) => dispatch({ type: "play", who: ME, ids }), []),
    pickSuit: useCallback((suit) => dispatch({ type: "suit", suit }), []),
    cancelSuit: useCallback(() => dispatch({ type: "cancel-suit" }), []),
    take: useCallback(() => dispatch({ type: "take", who: ME }), []),
    callOneCard: useCallback(() => dispatch({ type: "onecard", who: ME }), []),
    newGame: useCallback((opts = {}) => dispatch({ type: "new", ...opts }), []),
    setLevel: useCallback((l) => dispatch({ type: "level", level: l }), []),
  };
}
