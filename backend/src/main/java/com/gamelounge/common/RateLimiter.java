package com.gamelounge.common;

import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

// 정해진 시간 동안 같은 key가 limit번까지만 통과해요
public class RateLimiter {

    private static final int CLEAN_UP_SIZE = 10_000;

    private record Window(long startedAt, int count) {
    }

    private final int limit;
    private final long lengthNanos;
    private final Map<String, Window> windows = new ConcurrentHashMap<>();

    public RateLimiter(int limit, Duration length) {
        this.limit = limit;
        this.lengthNanos = length.toNanos();
    }

    public boolean tryAcquire(String key) {
        long now = System.nanoTime();
        if (windows.size() > CLEAN_UP_SIZE) {
            windows.values().removeIf(window -> now - window.startedAt() >= lengthNanos);
        }
        // compute는 같은 key를 한 번에 하나씩만 처리해서, 동시에 와도 횟수가 어긋나지 않아요
        Window window = windows.compute(key, (k, old) ->
                old == null || now - old.startedAt() >= lengthNanos
                        ? new Window(now, 1)
                        : new Window(old.startedAt(), old.count() + 1));
        return window.count() <= limit;
    }

    public void forget(String key) {
        windows.remove(key);
    }
}
