package com.gamelounge.room;

import com.gamelounge.game.GameType;
import com.gamelounge.match.MatchView;
import java.util.List;

// 한 사람에게 보내는 방의 지금 모습 전체. match는 아직 한 판도 안 뒀으면 null
public record RoomView(String code, GameType game, List<Player> players, MatchView match) {

    public record Player(String nickname, boolean me, boolean host, boolean connected, boolean ready) {
    }
}
