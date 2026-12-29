package com.gamelounge.match;

import static org.assertj.core.api.Assertions.assertThat;

import com.gamelounge.LoungeTest;
import com.gamelounge.TestGame;
import com.gamelounge.TestPlayer;
import com.gamelounge.common.PlayException;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@LoungeTest
class MatchTest {

    @LocalServerPort
    int port;

    @Autowired
    MatchService matchService;

    @Autowired
    JdbcTemplate jdbc;

    @Test
    void 다섯_알을_이으면_끝나고_전적과_복기에_남는다() throws Exception {
        TestGame game = TestGame.start(port);
        for (int i = 0; i < 4; i++) {
            game.play(i * 2, 7, 3 + i);
            game.play(i * 2 + 1, 8, 3 + i);
        }
        game.first().play(game.code(), game.matchId(), 8, 7, 7);

        JsonNode end = game.second().waitForEnd();

        assertThat(end.get("winnerSeat").asInt()).isZero();
        assertThat(end.get("endReason").asString()).isEqualTo("FIVE");
        assertThat(end.get("state").get("win").get("cells").size()).isEqualTo(5);

        JsonNode history = game.first().json(game.first().get("/api/me/matches"));
        assertThat(history.get("stats").toString()).isEqualTo("{\"win\":1,\"draw\":0,\"loss\":0}");
        assertThat(history.get("matches").get(0).get("moveCount").asInt()).isEqualTo(9);
        JsonNode review = game.second().json(game.second().get("/api/matches/" + game.matchId()));
        assertThat(review.get("state").get("moves").size()).isEqualTo(9);
        assertThat(TestPlayer.guest(port, "남").get("/api/matches/" + game.matchId()).statusCode()).isEqualTo(404);
        game.disconnect();
    }

    @Test
    void 차례가_아니거나_둘_수_없는_수는_저장되지_않는다() throws Exception {
        TestGame game = TestGame.start(port);

        game.second().play(game.code(), game.matchId(), 0, 7, 7);
        assertThat(game.second().errors.poll(5, TimeUnit.SECONDS)).contains("차례");

        game.play(0, 7, 7);
        game.second().play(game.code(), game.matchId(), 1, 7, 7);
        assertThat(game.second().errors.poll(5, TimeUnit.SECONDS)).contains("이미 돌이");

        game.first().play(game.code(), game.matchId(), 0, 3, 3); // 지난 번호로 다시 보냄
        assertThat(game.first().errors.poll(5, TimeUnit.SECONDS)).contains("그사이");

        assertThat(countMoves(game.matchId())).isEqualTo(1);
        game.disconnect();
    }

    @Test
    void 참가하지_않은_사람은_남의_판에_둘_수_없다() throws Exception {
        TestGame game = TestGame.start(port);
        TestPlayer stranger = TestPlayer.guest(port, "끼어든사람");
        stranger.connect(null);

        stranger.sendLive("/app/rooms/" + game.code() + "/enter", "{}");
        assertThat(stranger.errors.poll(5, TimeUnit.SECONDS)).contains("들어갈 수 없는");
        stranger.play(game.code(), game.matchId(), 0, 7, 7);
        assertThat(stranger.errors.poll(5, TimeUnit.SECONDS)).contains("참가한 판이 아니");

        assertThat(stranger.post("/api/matches/" + game.matchId() + "/resign", "{}").statusCode()).isEqualTo(404);
        assertThat(countMoves(game.matchId())).isZero();
        game.disconnect();
        stranger.disconnect();
    }

    @Test
    void 같은_수가_스무_번_동시에_와도_한_번만_둔다() throws Exception {
        TestGame game = TestGame.start(port);
        Long userId = jdbc.queryForObject("select user_id from match_players where match_id = ? and seat = 0",
                Long.class, game.matchId());
        List<Callable<Boolean>> requests = new ArrayList<>();
        for (int i = 0; i < 20; i++) {
            JsonNode action = new JsonMapper().readTree("{\"r\":" + i % 10 + ",\"c\":5}");
            requests.add(() -> {
                try {
                    matchService.play(userId, game.matchId(), 0, action);
                    return true;
                } catch (PlayException e) {
                    return false;
                }
            });
        }

        int accepted = 0;
        try (ExecutorService pool = Executors.newFixedThreadPool(20)) {
            for (Future<Boolean> result : pool.invokeAll(requests)) {
                accepted += result.get() ? 1 : 0;
            }
        }

        assertThat(accepted).isEqualTo(1);
        assertThat(countMoves(game.matchId())).isEqualTo(1);
        game.disconnect();
    }

    @Test
    void 다시_연결하면_지금_판을_그대로_받는다() throws Exception {
        TestGame game = TestGame.start(port);
        game.play(0, 7, 7);
        game.second().disconnect();
        game.first().waitFor("끊긴 상대", view -> view.get("players").valueStream()
                .anyMatch(player -> !player.get("connected").asBoolean()));

        game.second().enter(game.code());

        assertThat(game.second().waitForPly(1).get("turnSeat").asInt()).isEqualTo(1);
        game.play(1, 8, 8);
        game.disconnect();
    }

    @Test
    void 한_판_더_두면_흑과_백이_바뀐다() throws Exception {
        TestPlayer host = TestPlayer.guest(port, "방장");
        TestPlayer visitor = TestPlayer.guest(port, "손님");
        TestGame first = TestGame.start(host, visitor);
        host.post("/api/matches/" + first.matchId() + "/resign", "{}");
        host.waitForEnd();
        visitor.waitForEnd();

        TestGame second = TestGame.ready(first.code(), host, visitor);

        assertThat(second.matchId()).isNotEqualTo(first.matchId());
        assertThat(second.first()).isSameAs(first.second());
        second.disconnect();
    }

    private int countMoves(long matchId) {
        return jdbc.queryForObject("select count(*) from moves where match_id = ?", Integer.class, matchId);
    }
}
