package com.gamelounge.match;

import com.gamelounge.game.EndReason;
import com.gamelounge.game.GameType;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Duration;
import java.time.Instant;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "matches")
public class Match {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long roomId;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private GameType game;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private MatchStatus status;

    private Instant deadlineAt;
    private Integer winnerSeat;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private EndReason endReason;

    private Instant startedAt;
    private Instant endedAt;

    protected Match() {
    }

    public Match(Long roomId, GameType game, Duration turnTime) {
        this.roomId = roomId;
        this.game = game;
        this.status = MatchStatus.PLAYING;
        this.startedAt = Instant.now();
        this.deadlineAt = startedAt.plus(turnTime);
    }

    public void startTurn(Duration turnTime) {
        deadlineAt = Instant.now().plus(turnTime);
    }

    // winnerSeat가 null이면 무승부
    public void finish(Integer winnerSeat, EndReason reason) {
        end(MatchStatus.FINISHED, winnerSeat, reason);
    }

    public void cancel() {
        end(MatchStatus.VOID, null, EndReason.BOTH_LEFT);
    }

    private void end(MatchStatus status, Integer winnerSeat, EndReason reason) {
        this.status = status;
        this.winnerSeat = winnerSeat;
        this.endReason = reason;
        this.endedAt = Instant.now();
    }

    public boolean isPlaying() {
        return status == MatchStatus.PLAYING;
    }

    public Long getId() {
        return id;
    }

    public Long getRoomId() {
        return roomId;
    }

    public GameType getGame() {
        return game;
    }

    public MatchStatus getStatus() {
        return status;
    }

    public Instant getDeadlineAt() {
        return deadlineAt;
    }

    public Integer getWinnerSeat() {
        return winnerSeat;
    }

    public EndReason getEndReason() {
        return endReason;
    }

    public Instant getStartedAt() {
        return startedAt;
    }

    public Instant getEndedAt() {
        return endedAt;
    }
}
