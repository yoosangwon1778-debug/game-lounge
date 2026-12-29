package com.gamelounge.match;

import com.gamelounge.game.EndReason;
import com.gamelounge.game.GameType;
import java.util.List;

/**
 * 한 사람에게 보여 줄 판의 모습.
 *
 * @param names       자리 번호 순서의 닉네임
 * @param ply         다음에 둘 수의 번호. 수를 보낼 때 그대로 돌려보내요
 * @param turnSeat    지금 둘 차례인 자리. 끝난 판이면 null
 * @param remainingMs 남은 시간. 마감 시각 대신 보내서, 보는 사람의 시계가 틀려도 괜찮아요
 * @param state       게임마다 다른 판의 내용 (GameRule.view)
 */
public record MatchView(Long id, GameType game, MatchStatus status, int mySeat, List<String> names, int ply,
                        Integer turnSeat, long remainingMs, Object state, Integer winnerSeat, EndReason endReason) {
}
