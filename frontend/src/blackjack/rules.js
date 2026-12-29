import { SUITS, RANKS, shuffle } from "../onecard/rules";

export const DECKS = 4; // 카드 4벌을 섞어 쓰는 신발(shoe)
export const RESHUFFLE_AT = 52; // 이만큼 남으면 새로 섞는다
export const START_CHIPS = 1000;
export const MIN_BET = 10;
export const CHIPS = [10, 50, 100, 500];

export function newShoe() {
  const cards = [];
  let id = 0;
  for (let d = 0; d < DECKS; d++) for (const s of SUITS) for (const r of RANKS) cards.push({ id: id++, s, r });
  return shuffle(cards);
}

const rankValue = (r) => (r === "A" ? 1 : ["J", "Q", "K"].includes(r) ? 10 : Number(r));

// 합계와 소프트 여부 (A 하나를 11로 셀 수 있으면 soft)
export function score(cards) {
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    total += rankValue(c.r);
    if (c.r === "A") aces++;
  }
  const soft = aces > 0 && total + 10 <= 21;
  return { total: soft ? total + 10 : total, soft };
}

export const isBlackjack = (cards) => cards.length === 2 && score(cards).total === 21;
export const isBust = (cards) => score(cards).total > 21;
export const canSplitPair = (cards) => cards.length === 2 && rankValue(cards[0].r) === rankValue(cards[1].r);

// 딜러는 16 이하면 받고 17 이상(소프트 17 포함)이면 멈춘다
export const dealerShouldHit = (cards) => score(cards).total < 17;

// 한 손의 결과와 돌려받는 칩 (건 돈 포함)
export function settle(hand, dealer, splitHand) {
  const p = score(hand.cards).total;
  const d = score(dealer).total;
  const pBJ = !splitHand && isBlackjack(hand.cards);
  const dBJ = isBlackjack(dealer);
  if (p > 21) return { result: "bust", payout: 0 };
  if (pBJ && !dBJ) return { result: "blackjack", payout: hand.bet * 2.5 };
  if (dBJ && !pBJ) return { result: "lose", payout: 0 };
  if (d > 21) return { result: "win", payout: hand.bet * 2 };
  if (p > d) return { result: "win", payout: hand.bet * 2 };
  if (p === d) return { result: "push", payout: hand.bet };
  return { result: "lose", payout: 0 };
}

export const RESULT_TEXT = { blackjack: "블랙잭", win: "승", push: "무", lose: "패", bust: "버스트" };

export const RULES = [
  "카드 합이 21에 더 가까운 쪽이 이겨요. 21을 넘으면 바로 져요.",
  "2~10은 숫자 그대로, J·Q·K는 10, A는 1이나 11 중 유리한 쪽으로 셉니다.",
  "히트는 1장 더, 스탠드는 멈추기, 더블은 건 돈을 두 배로 하고 딱 1장만 더 받기예요.",
  "같은 숫자 2장이면 스플릿으로 두 손으로 나눌 수 있어요. A를 나누면 1장씩만 받아요.",
  "딜러는 16 이하면 반드시 받고 17 이상이면 멈춰요.",
  "처음 2장이 21이면 블랙잭, 건 돈의 1.5배를 받아요. 같은 점수면 무승부예요.",
];
