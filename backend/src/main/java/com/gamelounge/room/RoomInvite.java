package com.gamelounge.room;

import com.gamelounge.game.GameType;

// 초대 링크를 연 사람에게 보여 줄 내용. 들어오기 전에도 볼 수 있어서 꼭 필요한 것만 담아요
public record RoomInvite(String code, GameType game, String hostNickname, boolean member, boolean full,
                         boolean expired) {
}
