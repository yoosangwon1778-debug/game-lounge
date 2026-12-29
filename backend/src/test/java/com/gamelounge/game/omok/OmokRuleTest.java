package com.gamelounge.game.omok;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.gamelounge.game.EndReason;
import com.gamelounge.game.GameResult;
import com.gamelounge.game.IllegalMoveException;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import tools.jackson.databind.json.JsonMapper;

class OmokRuleTest {

    private final OmokRule rule = new OmokRule();

    @ParameterizedTest(name = "{2} 다섯 알")
    @CsvSource({"0,1,가로", "1,0,세로", "1,1,대각선", "1,-1,대각선"})
    void 다섯_알을_이으면_이긴다(int dr, int dc, String direction) {
        List<Stone> moves = new ArrayList<>();
        for (int i = 0; i < 5; i++) {
            moves.add(new Stone(5 + dr * i, 7 + dc * i)); // 흑
            if (i < 4) {
                moves.add(new Stone(14, i * 3)); // 백은 떨어뜨려 놓아요
            }
        }

        OmokState state = play(moves);

        assertThat(rule.result(state)).contains(new GameResult(0, EndReason.FIVE));
        assertThat(state.win().direction()).isEqualTo(direction);
        assertThat(state.win().cells()).hasSize(5);
    }

    @Test
    void 네_알로는_끝나지_않는다() {
        OmokState state = play(List.of(new Stone(0, 0), new Stone(1, 0), new Stone(0, 1), new Stone(1, 1),
                new Stone(0, 2), new Stone(1, 2), new Stone(0, 3)));

        assertThat(rule.result(state)).isEmpty();
        assertThat(rule.turn(state)).isEqualTo(1);
    }

    @Test
    void 가운데를_채워_여섯_알이_돼도_이긴다() {
        List<Stone> moves = new ArrayList<>();
        int[] black = {0, 1, 2, 4, 5, 3};
        for (int i = 0; i < black.length; i++) {
            moves.add(new Stone(0, black[i]));
            if (i < 5) {
                moves.add(new Stone(14, i * 3));
            }
        }

        assertThat(play(moves).win().cells()).hasSize(6);
    }

    @Test
    void 줄의_끝과_다음_줄의_처음은_이어지지_않는다() {
        OmokState state = play(List.of(new Stone(3, 12), new Stone(9, 0), new Stone(3, 13), new Stone(9, 3),
                new Stone(3, 14), new Stone(9, 6), new Stone(4, 0), new Stone(9, 9), new Stone(4, 1)));

        assertThat(rule.result(state)).isEmpty();
    }

    @Test
    void 판이_가득_차면_무승부다() {
        // 두 칸씩 번갈아 놓는 무늬라 어느 쪽도 다섯 알이 이어지지 않아요
        List<Stone> black = new ArrayList<>();
        List<Stone> white = new ArrayList<>();
        for (int r = 0; r < 15; r++) {
            for (int c = 0; c < 15; c++) {
                ((c + 2 * r) % 4 < 2 ? black : white).add(new Stone(r, c));
            }
        }
        while (black.size() > 113) {
            white.add(black.removeLast());
        }
        List<Stone> moves = new ArrayList<>();
        for (int i = 0; i < 225; i++) {
            moves.add(i % 2 == 0 ? black.get(i / 2) : white.get(i / 2));
        }

        assertThat(rule.result(play(moves))).contains(new GameResult(null, EndReason.BOARD_FULL));
    }

    @Test
    void 돌이_있는_자리와_판_밖에는_둘_수_없다() {
        OmokState state = play(List.of(new Stone(7, 7)));

        assertThatThrownBy(() -> rule.apply(state, new Stone(7, 7))).isInstanceOf(IllegalMoveException.class);
        assertThatThrownBy(() -> rule.apply(state, new Stone(15, 0))).isInstanceOf(IllegalMoveException.class);
        assertThatThrownBy(() -> rule.apply(state, new Stone(0, -1))).isInstanceOf(IllegalMoveException.class);
    }

    @ParameterizedTest
    @ValueSource(strings = {"{}", "null", "[]", "{\"r\":1}", "{\"r\":\"1\",\"c\":2}", "{\"r\":1.5,\"c\":2}",
            "{\"r\":99999999999,\"c\":2}"})
    void 모양이_틀린_수는_거절한다(String json) {
        assertThatThrownBy(() -> rule.parse(new JsonMapper().readTree(json))).isInstanceOf(IllegalMoveException.class);
    }

    private OmokState play(List<Stone> moves) {
        OmokState state = rule.init();
        for (Stone stone : moves) {
            state = rule.apply(state, stone);
        }
        return state;
    }
}
