package com.gamelounge.live;

import com.gamelounge.common.PlayException;
import com.gamelounge.match.MatchService;
import com.gamelounge.match.PresenceTracker;
import com.gamelounge.room.RoomChanged;
import com.gamelounge.room.RoomService;
import java.security.Principal;
import java.util.Map;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.messaging.handler.annotation.MessageExceptionHandler;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.annotation.SendToUser;
import org.springframework.stereotype.Controller;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;
import tools.jackson.databind.JsonNode;

// 실시간 연결로 들어온 요청을 받아요. REST의 Controller와 같은 역할이에요
@Controller
public class LiveController {

    public record PlayRequest(Long matchId, int ply, JsonNode action) {
    }

    private final RoomService roomService;
    private final MatchService matchService;
    private final PresenceTracker presence;
    private final RoomBroadcaster broadcaster;

    public LiveController(RoomService roomService, MatchService matchService, PresenceTracker presence,
                          RoomBroadcaster broadcaster) {
        this.roomService = roomService;
        this.matchService = matchService;
        this.presence = presence;
        this.broadcaster = broadcaster;
    }

    // 방 화면을 열거나 다시 연결됐을 때. 지금 방의 모습 전체를 다시 보내 줘요
    @MessageMapping("/rooms/{code}/enter")
    public void enter(Principal principal, @DestinationVariable String code,
                      @Header(SimpMessageHeaderAccessor.SESSION_ID_HEADER) String sessionId) {
        Long userId = toUserId(principal);
        if (!roomService.isMember(userId, code)) {
            throw new PlayException("들어갈 수 없는 방이에요");
        }
        presence.enter(sessionId, code, userId);
        broadcaster.send(new RoomChanged(code));
    }

    @MessageMapping("/rooms/{code}/play")
    public void play(Principal principal, @DestinationVariable String code, @Payload PlayRequest request) {
        try {
            matchService.play(toUserId(principal), request.matchId(), request.ply(), request.action());
        } catch (PlayException e) {
            // 화면이 옛날 판일 수 있으니 지금 판을 다시 보내고, 이유는 아래 handle이 알려 줘요
            if (roomService.isMember(toUserId(principal), code)) {
                broadcaster.send(new RoomChanged(code));
            }
            throw e;
        }
    }

    @EventListener
    public void onDisconnect(SessionDisconnectEvent event) {
        presence.leave(event.getSessionId()).ifPresent(seat -> {
            roomService.cancelReady(seat.userId(), seat.code());
            broadcaster.send(new RoomChanged(seat.code()));
        });
    }

    @MessageExceptionHandler(PlayException.class)
    @SendToUser(value = "/queue/errors", broadcast = false) // 여러 창 중 요청을 보낸 창에만
    public Map<String, String> handle(PlayException e) {
        return Map.of("message", e.getMessage());
    }

    // LoginSession이 넣은 회원 번호가 이름(name)으로 들어 있어요
    private Long toUserId(Principal principal) {
        return Long.valueOf(principal.getName());
    }
}
