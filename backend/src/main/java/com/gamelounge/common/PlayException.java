package com.gamelounge.common;

// 게임 규칙이나 방 상태 때문에 할 수 없는 일. message는 화면에 그대로 보여 줘요
public class PlayException extends RuntimeException {

    public PlayException(String message) {
        super(message);
    }
}
