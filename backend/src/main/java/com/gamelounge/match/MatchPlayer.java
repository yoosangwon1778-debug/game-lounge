package com.gamelounge.match;

import jakarta.persistence.Embeddable;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.io.Serializable;
import org.springframework.data.domain.Persistable;

// 어느 판의 어느 자리에 누가 앉았는지
@Entity
@Table(name = "match_players")
public class MatchPlayer implements Persistable<MatchPlayer.Id> {

    @Embeddable
    public record Id(Long matchId, int seat) implements Serializable {
    }

    @EmbeddedId
    private Id id;

    private Long userId;

    protected MatchPlayer() {
    }

    public MatchPlayer(Long matchId, int seat, Long userId) {
        this.id = new Id(matchId, seat);
        this.userId = userId;
    }

    public void moveTo(Long newUserId) {
        userId = newUserId;
    }

    @Override
    public Id getId() {
        return id;
    }

    // 번호를 우리가 정하는 엔티티라, 늘 새로 넣는 것이라고 JPA에 알려 줘요
    @Override
    public boolean isNew() {
        return true;
    }

    public Long getMatchId() {
        return id.matchId();
    }

    public int getSeat() {
        return id.seat();
    }

    public Long getUserId() {
        return userId;
    }
}
