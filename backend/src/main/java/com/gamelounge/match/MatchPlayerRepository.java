package com.gamelounge.match;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface MatchPlayerRepository extends JpaRepository<MatchPlayer, MatchPlayer.Id> {

    List<MatchPlayer> findByIdMatchIdOrderByIdSeat(Long matchId);

    List<MatchPlayer> findByUserId(Long userId);

    boolean existsByIdMatchIdAndUserId(Long matchId, Long userId);

    // 승·무·패는 저장해 두지 않고 끝난 판에서 세어요
    @Query("""
            select new com.gamelounge.match.MatchStats(
                coalesce(sum(case when m.winnerSeat = p.id.seat then 1 else 0 end), 0),
                coalesce(sum(case when m.winnerSeat is null then 1 else 0 end), 0),
                coalesce(sum(case when m.winnerSeat <> p.id.seat then 1 else 0 end), 0))
            from MatchPlayer p join Match m on m.id = p.id.matchId
            where p.userId = :userId and m.status = MatchStatus.FINISHED
            """)
    MatchStats countStats(Long userId);

    @Query("""
            select new com.gamelounge.match.MatchSummary(
                m.id, m.game, u.nickname, p.id.seat, m.winnerSeat, m.endReason,
                (select count(v) from Move v where v.id.matchId = m.id), m.endedAt)
            from MatchPlayer p
            join Match m on m.id = p.id.matchId
            join MatchPlayer o on o.id.matchId = m.id and o.id.seat <> p.id.seat
            join User u on u.id = o.userId
            where p.userId = :userId and m.status = MatchStatus.FINISHED
            order by m.id desc
            limit 30
            """)
    List<MatchSummary> findRecent(Long userId);
}
