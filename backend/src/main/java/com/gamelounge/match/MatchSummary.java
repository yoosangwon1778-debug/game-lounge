package com.gamelounge.match;

import com.gamelounge.game.EndReason;
import com.gamelounge.game.GameType;
import java.time.Instant;

public record MatchSummary(Long id, GameType game, String opponent, int mySeat, Integer winnerSeat,
                           EndReason endReason, long moveCount, Instant endedAt) {
}
