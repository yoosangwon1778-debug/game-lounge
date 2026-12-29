package com.gamelounge.live;

import com.gamelounge.room.RoomChanged;
import com.gamelounge.room.RoomView;
import com.gamelounge.room.RoomViewService;
import java.util.Map;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class RoomBroadcaster {

    private static final int LOCK_COUNT = 64;

    private final RoomViewService roomViewService;
    private final SimpMessagingTemplate messagingTemplate;
    private final Object[] locks = new Object[LOCK_COUNT];

    public RoomBroadcaster(RoomViewService roomViewService, SimpMessagingTemplate messagingTemplate) {
        this.roomViewService = roomViewService;
        this.messagingTemplate = messagingTemplate;
        for (int i = 0; i < LOCK_COUNT; i++) {
            locks[i] = new Object();
        }
    }

    /**
     * 커밋이 끝난 뒤에만 불려요. 저장에 실패한 수가 상대 화면에 먼저 보이는 일이 없어요.
     * 다른 스레드(@Async)에서 돌려서, 수를 둔 요청이 보내기까지 기다리지 않아요.
     */
    @Async("applicationTaskExecutor")
    @TransactionalEventListener(fallbackExecution = true)
    public void send(RoomChanged event) {
        // 같은 방의 "읽기 + 보내기"를 한 번에 하나씩 해요. 그래야 옛날 판이 새 판을 덮지 않아요
        synchronized (locks[Math.floorMod(event.code().hashCode(), LOCK_COUNT)]) {
            for (Map.Entry<Long, RoomView> entry : roomViewService.getViews(event.code()).entrySet()) {
                messagingTemplate.convertAndSendToUser(entry.getKey().toString(), "/queue/room", entry.getValue());
            }
        }
    }
}
