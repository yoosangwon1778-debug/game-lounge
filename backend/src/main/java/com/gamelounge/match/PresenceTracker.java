package com.gamelounge.match;

import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/**
 * 지금 누가 어느 방 화면을 보고 있는지 기억해요. DB가 아니라 메모리에만 있어서 서버가 한 대일 때만 맞아요.
 * 같은 사람이 창을 여러 개 열 수 있어서 연결(session)마다 따로 세요.
 */
@Component
public class PresenceTracker {

    public record Seat(String code, Long userId) {
    }

    private static final Duration FORGET_AFTER = Duration.ofHours(1);

    private final Instant startedAt = Instant.now();
    private final Map<String, Seat> sessions = new HashMap<>();
    private final Map<Seat, Instant> absentSince = new HashMap<>();

    public synchronized void enter(String sessionId, String code, Long userId) {
        Seat seat = new Seat(code, userId);
        sessions.put(sessionId, seat);
        absentSince.remove(seat);
    }

    // 마지막 창까지 닫혔으면 비운 자리를 돌려줘요
    public synchronized Optional<Seat> leave(String sessionId) {
        Seat seat = sessions.remove(sessionId);
        if (seat == null || sessions.containsValue(seat)) {
            return Optional.empty();
        }
        Instant now = Instant.now();
        absentSince.values().removeIf(since -> since.isBefore(now.minus(FORGET_AFTER)));
        absentSince.put(seat, now);
        return Optional.of(seat);
    }

    public synchronized boolean isPresent(String code, Long userId) {
        return sessions.containsValue(new Seat(code, userId));
    }

    // 언제부터 비웠는지. 지금 있으면 빈 값, 서버가 켜진 뒤 한 번도 안 왔으면 서버가 켜진 때부터로 쳐요
    public synchronized Optional<Instant> absentSince(String code, Long userId) {
        if (isPresent(code, userId)) {
            return Optional.empty();
        }
        return Optional.of(absentSince.getOrDefault(new Seat(code, userId), startedAt));
    }

    public synchronized Set<String> absentRooms() {
        return absentSince.keySet().stream().map(Seat::code).collect(Collectors.toSet());
    }
}
