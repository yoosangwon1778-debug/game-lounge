import { chooseChessMove } from "./engine";

// 수 읽기는 오래 걸릴 수 있어서 화면이 멈추지 않도록 워커에서 돌린다.
self.onmessage = ({ data }) => {
  const move = chooseChessMove(data.fen, data.level);
  self.postMessage({ id: data.id, move });
};
