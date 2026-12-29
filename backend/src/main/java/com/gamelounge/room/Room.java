package com.gamelounge.room;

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

// 초대 링크 하나가 방 하나예요. 같은 방에서 여러 판을 둘 수 있어요
@Entity
@Table(name = "rooms")
public class Room {

    private static final Duration INVITE_LIFE = Duration.ofHours(24);

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String code;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private GameType game;

    private Long hostId;
    private Long opponentId;
    private boolean hostReady;
    private boolean opponentReady;
    private Instant createdAt;
    private Instant expiresAt; // 이때까지 아무도 안 들어오면 초대가 끝나요

    protected Room() {
    }

    public Room(String code, GameType game, Long hostId) {
        this.code = code;
        this.game = game;
        this.hostId = hostId;
        this.createdAt = Instant.now();
        this.expiresAt = createdAt.plus(INVITE_LIFE);
    }

    public boolean isMember(Long userId) {
        return hostId.equals(userId) || (opponentId != null && opponentId.equals(userId));
    }

    public boolean isFull() {
        return opponentId != null;
    }

    public boolean isExpired() {
        return !isFull() && Instant.now().isAfter(expiresAt);
    }

    public void join(Long userId) {
        opponentId = userId;
        clearReady();
    }

    public void removeOpponent() {
        opponentId = null;
        expiresAt = Instant.now().plus(INVITE_LIFE);
        clearReady();
    }

    public void setReady(Long userId, boolean ready) {
        if (hostId.equals(userId)) {
            hostReady = ready;
        } else {
            opponentReady = ready;
        }
    }

    public boolean isReady(Long userId) {
        return hostId.equals(userId) ? hostReady : opponentReady;
    }

    public boolean bothReady() {
        return hostReady && opponentReady;
    }

    public void clearReady() {
        hostReady = false;
        opponentReady = false;
    }

    public Long getId() {
        return id;
    }

    public String getCode() {
        return code;
    }

    public GameType getGame() {
        return game;
    }

    public Long getHostId() {
        return hostId;
    }

    public Long getOpponentId() {
        return opponentId;
    }
}
