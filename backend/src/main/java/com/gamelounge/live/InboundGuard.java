package com.gamelounge.live;

import com.gamelounge.common.RateLimiter;
import java.time.Duration;
import java.util.Set;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessagingException;
import org.springframework.messaging.simp.SimpMessageType;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.stereotype.Component;

/**
 * 브라우저에서 온 실시간 메시지가 처음 거치는 문지기.
 * 이게 없으면 브라우저가 /queue/... 로 직접 보내서 서버가 보낸 것처럼 꾸밀 수 있어요.
 */
@Component
public class InboundGuard implements ChannelInterceptor {

    private static final Set<String> SUBSCRIBABLE = Set.of("/user/queue/room", "/user/queue/errors");

    private final RateLimiter limiter = new RateLimiter(20, Duration.ofSeconds(1));

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        SimpMessageType type = SimpMessageHeaderAccessor.getMessageType(message.getHeaders());
        String destination = SimpMessageHeaderAccessor.getDestination(message.getHeaders());
        String sessionId = SimpMessageHeaderAccessor.getSessionId(message.getHeaders());

        if (type == SimpMessageType.SUBSCRIBE && (destination == null || !SUBSCRIBABLE.contains(destination))) {
            throw new MessagingException("구독할 수 없는 주소예요");
        }
        if (type == SimpMessageType.MESSAGE) {
            if (destination == null || !destination.startsWith("/app/")) {
                throw new MessagingException("보낼 수 없는 주소예요");
            }
            if (!limiter.tryAcquire(sessionId)) {
                throw new MessagingException("메시지를 너무 자주 보냈어요");
            }
        }
        if (type == SimpMessageType.DISCONNECT) {
            limiter.forget(sessionId);
        }
        return message;
    }
}
