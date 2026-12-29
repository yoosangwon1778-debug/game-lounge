import { useEffect, useState } from "react";

// 서버가 보낸 남은 시간을 1초씩 줄여 보여 줘요. 진짜 시간패는 서버가 정해요
export function useSecondsLeft(remainingMs, receivedAt, running) {
  const [now, setNow] = useState(() => performance.now());

  useEffect(() => {
    if (!running) return undefined;
    setNow(performance.now());
    const id = setInterval(() => setNow(performance.now()), 250);
    return () => clearInterval(id);
  }, [running, receivedAt]);

  return Math.max(0, Math.ceil((remainingMs - Math.max(0, now - receivedAt)) / 1000));
}
