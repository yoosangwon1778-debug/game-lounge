import { useCallback, useEffect, useRef, useState } from "react";
import { Client, TickerStrategy } from "@stomp/stompjs";
import { useAuth } from "../contexts/AuthContext";

/**
 * 방 하나와 실시간으로 연결해요. 방에 들어와 있는 사람만 써요.
 * view: 서버가 보내 준 방의 지금 모습. 화면은 이것만 그대로 그려요
 * online: 지금 연결돼 있는지
 * error: 방금 거절된 이유
 */
export function useRoom(code) {
  const { user, checkLogin } = useAuth();
  const [view, setView] = useState(null);
  const [online, setOnline] = useState(false);
  const [error, setError] = useState("");
  const clientRef = useRef(null);
  const userId = user.id;

  useEffect(() => {
    const scheme = location.protocol === "https:" ? "wss" : "ws";
    const client = new Client({
      brokerURL: `${scheme}://${location.host}/ws`,
      reconnectDelay: 1500, // 끊기면 1.5초마다 다시 연결해요
      connectionTimeout: 8000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      discardWebsocketOnCommFailure: true, // 신호가 끊기면 닫힘 인사를 기다리지 않고 바로 다시 연결해요
      heartbeatStrategy: TickerStrategy.Worker, // 다른 탭을 보고 있어도 신호가 느려지지 않아요
      onConnect: () => {
        client.subscribe("/user/queue/room", (message) => {
          const next = JSON.parse(message.body);
          if (next.code !== code) return; // 다른 창에 열어 둔 다른 방의 소식이에요
          // 남은 시간은 받은 순간부터 이 컴퓨터의 시계로 줄여 가요
          setView({ ...next, receivedAt: performance.now() });
          setOnline(true);
        });
        client.subscribe("/user/queue/errors", (message) => {
          setError(JSON.parse(message.body).message);
        });
        // 들어왔다고 알리면 서버가 지금 모습을 보내 줘요. 다시 연결됐을 때도 같아요
        client.publish({ destination: `/app/rooms/${code}/enter`, body: "{}" });
      },
      onWebSocketClose: () => {
        setOnline(false);
        checkLogin(); // 로그인이 풀려서 끊긴 것일 수도 있어요
      },
    });
    clientRef.current = client;
    client.activate();
    return () => {
      client.deactivate();
    };
  }, [code, userId, checkLogin]);

  const play = useCallback((matchId, ply, action) => {
    const client = clientRef.current;
    if (!client?.connected) return false;
    setError("");
    client.publish({ destination: `/app/rooms/${code}/play`, body: JSON.stringify({ matchId, ply, action }) });
    return true;
  }, [code]);

  return { view, online, error, setError, play };
}
