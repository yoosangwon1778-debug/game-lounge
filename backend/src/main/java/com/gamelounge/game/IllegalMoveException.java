package com.gamelounge.game;

import com.gamelounge.common.PlayException;

public class IllegalMoveException extends PlayException {

    public IllegalMoveException(String message) {
        super(message);
    }
}
