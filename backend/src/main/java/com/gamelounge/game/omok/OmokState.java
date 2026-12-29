package com.gamelounge.game.omok;

import java.util.List;

// 돌을 놓은 순서만 있으면 판을 다시 만들 수 있어요. win은 이긴 줄, 아직이면 null
public record OmokState(List<Stone> moves, WinLine win) {
}
