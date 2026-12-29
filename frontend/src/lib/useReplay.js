import { useCallback, useEffect, useState } from "react";

// 수순을 한 수씩 넘겨 보거나 자동으로 재생해요. index는 지금까지 놓인 돌의 수예요
export function useReplay(total, { start = 0, step = 600, autoPlay = false } = {}) {
  const [index, setIndex] = useState(start);
  const [playing, setPlaying] = useState(autoPlay);

  useEffect(() => {
    if (!playing) return undefined;
    if (index >= total) {
      setPlaying(false);
      return undefined;
    }
    const id = setTimeout(() => setIndex(index + 1), step);
    return () => clearTimeout(id);
  }, [playing, index, total, step]);

  const go = useCallback((next) => {
    setPlaying(false);
    setIndex(Math.max(0, Math.min(total, next)));
  }, [total]);

  const toggle = useCallback(() => {
    if (index >= total) setIndex(0);
    setPlaying((now) => (index >= total ? true : !now));
  }, [index, total]);

  return { index, playing, go, toggle };
}
