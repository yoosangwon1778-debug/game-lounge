// 원카드 규칙. 상태를 바꾸지 않는 순수 함수들만 둔다.
//
// 카드: { id, s, r }  s = S H D C (무늬), 조커는 s = "X"
//                     r = A 2..10 J Q K, 조커는 BJ(흑백) CJ(컬러)
export const SUITS = ["S", "H", "D", "C"];
export const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
export const SUIT_GLYPH = { S: "\u2660", H: "\u2665", D: "\u2666", C: "\u2663" };
export const SUIT_NAME = { S: "스페이드", H: "하트", D: "다이아", C: "클로버" };
export const isRed = (c) => c.s === "H" || c.s === "D" || c.r === "CJ";
export const isJoker = (c) => c.s === "X";

export const HAND_SIZE = 7;
export const BANKRUPT = 20; // 이만큼 쌓이면 파산

export function newDeck() {
  const deck = [];
  let id = 0;
  for (const s of SUITS) for (const r of RANKS) deck.push({ id: id++, s, r });
  deck.push({ id: id++, s: "X", r: "BJ" }, { id: id++, s: "X", r: "CJ" });
  return shuffle(deck);
}

export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// 공격 카드의 세기 (상대가 받을 장수)
export function power(c) {
  if (c.r === "CJ") return 7;
  if (c.r === "BJ") return 5;
  if (c.r === "A") return c.s === "S" ? 5 : 3;
  if (c.r === "2") return 2;
  return 0;
}

export const cardName = (c) =>
  c.r === "BJ" ? "흑백 조커" : c.r === "CJ" ? "컬러 조커" : `${SUIT_GLYPH[c.s]}${c.r}`;

// 지금 낼 수 있는 카드인가
export function canPlay(card, top, suit, attack) {
  const active = suit ?? top.s;
  if (attack > 0) {
    if (top.r === "2" && card.r === "3" && card.s === active) return true; // 같은 무늬 3으로 2 막기
    const p = power(card);
    if (!p || p < power(top)) return false;
    if (isJoker(card) || isJoker(top)) return true;
    return card.s === active || card.r === top.r;
  }
  if (isJoker(card) || isJoker(top)) return true;
  return card.s === active || card.r === top.r;
}

export const playable = (hand, top, suit, attack) => hand.filter((c) => canPlay(c, top, suit, attack));

export const RULES = [
  "같은 무늬나 같은 숫자를 냅니다. 조커는 언제든 낼 수 있어요.",
  "같은 숫자는 여러 장을 한 번에 낼 수 있어요. 마지막에 낸 카드의 무늬가 다음 기준이 돼요.",
  "공격: 2는 2장, A는 3장, ♠A와 흑백 조커는 5장, 컬러 조커는 7장. 같거나 센 공격 카드로 받아치면 장수가 쌓이고, 여러 장을 겹쳐 내면 합쳐져요.",
  "같은 무늬 3으로 2의 공격을 막을 수 있어요.",
  "J는 한 장마다 한 사람씩 건너뛰고, Q는 순서를 뒤집고, K는 한 번 더 냅니다. 7을 내면 무늬를 바꿔요.",
  "카드가 한 장 남으면 바로 원카드를 외치세요. 늦으면 1장을 받아요.",
  `손에 카드가 ${BANKRUPT}장을 넘으면 파산해서 탈락해요.`,
];
