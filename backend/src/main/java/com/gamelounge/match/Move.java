package com.gamelounge.match;

import jakarta.persistence.Embeddable;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.time.Instant;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.springframework.data.domain.Persistable;

@Entity
@Table(name = "moves")
public class Move implements Persistable<Move.Id> {

    @Embeddable
    public record Id(Long matchId, int ply) implements Serializable {
    }

    @EmbeddedId
    private Id id;

    private int seat;

    @JdbcTypeCode(SqlTypes.JSON)
    private String action;

    private Instant playedAt;

    protected Move() {
    }

    public Move(Long matchId, int ply, int seat, String action) {
        this.id = new Id(matchId, ply);
        this.seat = seat;
        this.action = action;
        this.playedAt = Instant.now();
    }

    @Override
    public Id getId() {
        return id;
    }

    // true라서 바로 INSERT해요. 같은 번호가 이미 있으면 덮어쓰지 않고 DB가 거절해요
    @Override
    public boolean isNew() {
        return true;
    }

    public String getAction() {
        return action;
    }
}
