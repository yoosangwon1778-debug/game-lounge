package com.gamelounge.game;

public enum EndReason {
    FIVE,       // 다섯 알을 이음
    BOARD_FULL, // 판이 가득 참
    TIMEOUT,    // 제한 시간이 지남
    RESIGN,     // 기권
    LEFT,       // 끊긴 뒤 돌아오지 않음
    BOTH_LEFT   // 둘 다 돌아오지 않아 무효
}
