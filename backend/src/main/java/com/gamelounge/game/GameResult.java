package com.gamelounge.game;

// winnerSeat가 null이면 무승부
public record GameResult(Integer winnerSeat, EndReason reason) {
}
