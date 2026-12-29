package com.gamelounge.game;

import java.util.Optional;
import tools.jackson.databind.JsonNode;

/**
 * 게임 하나의 규칙. 방, 시간, 저장 코드는 이 인터페이스만 알고 어떤 게임인지는 몰라요.
 * 새 게임을 넣을 때는 이 인터페이스를 구현한 클래스와 GameType 값을 추가해요.
 *
 * @param <S> 판의 상태. 바뀌지 않는 값으로 만들어요
 * @param <A> 한 수
 */
public interface GameRule<S, A> {

    GameType type();

    S init();

    // 브라우저가 보낸 JSON을 한 수로 바꿔요. 모양이 틀리면 IllegalMoveException
    A parse(JsonNode json);

    // 지금 둘 차례인 자리 (0 또는 1)
    int turn(S state);

    // 수를 둔 다음 상태. 둘 수 없는 수면 IllegalMoveException
    S apply(S state, A action);

    // 끝났으면 결과, 아니면 빈 값
    Optional<GameResult> result(S state);

    // seat에 앉은 사람에게 보여도 되는 것만 담아요. 상대 패를 숨기는 게임은 여기서 빼요
    Object view(S state, int seat);
}
