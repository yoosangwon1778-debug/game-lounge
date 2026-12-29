package com.gamelounge.match;

import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface MatchRepository extends JpaRepository<Match, Long> {

    // SELECT ... FOR UPDATE. 먼저 잠근 쪽이 끝날 때까지 다른 요청은 여기서 기다려요
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select m from Match m where m.id = :id")
    Optional<Match> findByIdForUpdate(Long id);

    Optional<Match> findFirstByRoomIdOrderByIdDesc(Long roomId);

    boolean existsByRoomIdAndStatus(Long roomId, MatchStatus status);

    // 끝났는지 살펴볼 판: 마감이 지났거나, 자리를 비운 사람이 있는 방의 판
    @Query("""
            select m.id from Match m join Room r on r.id = m.roomId
            where m.status = MatchStatus.PLAYING and (m.deadlineAt <= :now or r.code in :absentRooms)
            """)
    List<Long> findIdsToCheck(Instant now, Collection<String> absentRooms);

    @Modifying
    @Query("update Match m set m.deadlineAt = :deadline where m.status = MatchStatus.PLAYING")
    int resetDeadlines(Instant deadline);
}
