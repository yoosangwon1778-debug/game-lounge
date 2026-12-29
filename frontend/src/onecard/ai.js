import { SUITS, isJoker, playable, power } from "./rules";

// 손에서 가장 많은 무늬 (7이나 조커를 낸 뒤 바꿀 무늬)
export function favoriteSuit(hand) {
  const count = Object.fromEntries(SUITS.map((s) => [s, 0]));
  for (const c of hand) if (!isJoker(c)) count[c.s]++;
  return SUITS.reduce((a, b) => (count[b] > count[a] ? b : a));
}

// 컴퓨터가 낼 카드. null이면 카드를 받는다.
// nextCount: 다음 차례 사람의 손패 수 (공격 카드를 아낄지 쓸지 정하는 데 씀)
export function chooseCard(hand, top, suit, attack, level, nextCount) {
  const options = playable(hand, top, suit, attack);
  if (!options.length) return null;
  if (level === "easy") return options[Math.floor(Math.random() * options.length)];

  const fav = favoriteSuit(hand);
  const score = (c) => {
    let v = 0;
    const p = power(c);
    if (attack > 0) return -p; // 막을 때는 가장 약한 카드로
    if (c.r === "7") v -= 30; // 무늬 바꾸기는 마지막 수단
    if (isJoker(c)) v -= 40;
    if (p) v += level === "hard" ? (nextCount <= 3 ? 25 : -15) : 5; // 어려움: 상대가 거의 끝났을 때 공격
    if (c.r === "K" && hand.length > 1) v += 12; // 한 번 더 둘 수 있음
    if (c.r === "J" || c.r === "Q") v += level === "hard" && nextCount <= 2 ? 20 : 4;
    if (c.s === fav) v += 8; // 많은 무늬를 이어 가기
    // 남는 카드와 이어질 수 있는 카드를 먼저
    v += hand.filter((o) => o !== c && (o.s === c.s || o.r === c.r)).length * 2;
    return v;
  };
  return options.reduce((best, c) => (score(c) > score(best) ? c : best));
}

// 고른 카드와 같은 숫자를 함께 낸다. 마지막에 놓일 카드는 내가 많이 가진 무늬로.
// 쉬움은 가끔 한 장만 낸다. 7은 무늬를 한 번만 바꾸므로 한 장만 쓰고 나머지는 아껴 둔다.
export function chooseCards(hand, top, suit, attack, level, nextCount) {
  const first = chooseCard(hand, top, suit, attack, level, nextCount);
  if (!first) return null;
  if (isJoker(first) || first.r === "7") return [first];
  if (level === "easy" && Math.random() < 0.5) return [first];
  const same = hand.filter((c) => c !== first && c.r === first.r);
  if (!same.length) return [first];
  const rest = hand.filter((c) => c !== first && c.r !== first.r);
  const fav = favoriteSuit(rest.length ? rest : hand);
  same.sort((a, b) => (a.s === fav) - (b.s === fav)); // 많은 무늬가 맨 뒤로
  return [first, ...same];
}
