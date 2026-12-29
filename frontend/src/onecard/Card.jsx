import { SUIT_GLYPH, isRed } from "./rules";

export function CardFace({ card, className = "", ...rest }) {
  const red = isRed(card);
  if (card.s === "X") {
    return (
      <div className={`card face joker ${red ? "red" : "black"} ${className}`} {...rest}>
        <span className="jk">조커</span>
        <span className="big">★</span>
      </div>
    );
  }
  const g = SUIT_GLYPH[card.s];
  return (
    <div className={`card face ${red ? "red" : "black"} ${className}`} {...rest}>
      <span className="corner tl"><b>{card.r}</b><i>{g}</i></span>
      <span className="big">{g}</span>
      <span className="corner br"><b>{card.r}</b><i>{g}</i></span>
    </div>
  );
}

export function CardBack({ className = "", ...rest }) {
  return <div className={`card back ${className}`} {...rest} />;
}
