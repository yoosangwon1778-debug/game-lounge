package com.gamelounge.match;

import java.time.Instant;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class MatchTimer {

    private static final Logger log = LoggerFactory.getLogger(MatchTimer.class);

    private final MatchRepository matchRepository;
    private final MatchService matchService;
    private final PresenceTracker presence;

    public MatchTimer(MatchRepository matchRepository, MatchService matchService, PresenceTracker presence) {
        this.matchRepository = matchRepository;
        this.matchService = matchService;
        this.presence = presence;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void onStart() {
        matchService.resetDeadlines();
    }

    // 앞 검사가 끝나고 1초 뒤에 다시 돌아요
    @Scheduled(fixedDelay = 1000, initialDelay = 5000)
    public void check() {
        Set<String> absentRooms = presence.absentRooms();
        for (Long matchId : matchRepository.findIdsToCheck(Instant.now(), absentRooms)) {
            try {
                matchService.finishIfOver(matchId);
            } catch (RuntimeException e) {
                log.warn("{}번 판의 시간을 확인하지 못했어요", matchId, e); // 한 판의 오류로 나머지가 멈추지 않게 해요
            }
        }
    }
}
