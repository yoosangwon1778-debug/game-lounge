package com.gamelounge.live;

import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Lazy;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.scheduling.TaskScheduler;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketTransportRegistration;

/**
 * 실시간 통신 설정.
 * 브라우저 → 서버: /app/...        (LiveController가 받아요)
 * 서버 → 브라우저: /user/queue/... (그 사람에게만 보내요)
 */
@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    private static final int MAX_MESSAGE_BYTES = 4 * 1024;
    private static final long[] HEARTBEAT_MS = {10_000, 10_000};

    private final InboundGuard inboundGuard;
    private final TaskScheduler heartbeatScheduler;

    public WebSocketConfig(InboundGuard inboundGuard, @Lazy TaskScheduler messageBrokerTaskScheduler) {
        this.inboundGuard = inboundGuard;
        this.heartbeatScheduler = messageBrokerTaskScheduler;
    }

    // setAllowedOrigins를 쓰지 않아서, 스프링 기본값대로 같은 주소에서 온 연결만 받아요
    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws");
        registry.setPreserveReceiveOrder(true); // 한 사람이 보낸 메시지는 보낸 순서대로 처리해요
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        registry.setApplicationDestinationPrefixes("/app");
        // 10초마다 살아 있는지 확인해서, 말없이 끊긴 연결도 알아채요
        registry.enableSimpleBroker("/queue")
                .setHeartbeatValue(HEARTBEAT_MS)
                .setTaskScheduler(heartbeatScheduler);
        registry.setPreservePublishOrder(true); // 새 판이 옛 판보다 먼저 도착하지 않게 해요
    }

    @Override
    public void configureWebSocketTransport(WebSocketTransportRegistration registration) {
        registration.setMessageSizeLimit(MAX_MESSAGE_BYTES);
    }

    @Override
    public void configureClientInboundChannel(ChannelRegistration registration) {
        registration.interceptors(inboundGuard);
    }
}
