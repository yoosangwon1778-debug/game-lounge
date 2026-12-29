package com.gamelounge.match;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MoveRepository extends JpaRepository<Move, Move.Id> {

    List<Move> findByIdMatchIdOrderByIdPly(Long matchId);
}
