package com.gamelounge.match;

import static org.assertj.core.api.Assertions.assertThat;

import com.gamelounge.LoungeTest;
import com.gamelounge.TestGame;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.TestPropertySource;
import tools.jackson.databind.JsonNode;

// 기다리는 시간을 짧게 줄여서 시간패와 끊김을 확인해요
@LoungeTest
@TestPropertySource(properties = {"lounge.turn-time=4s", "lounge.absent-limit=2s"})
class MatchTimerTest {

    @LocalServerPort
    int port;

    @Autowired
    JdbcTemplate jdbc;

    @Test
    void 시간_안에_두지_않으면_진다() throws Exception {
        TestGame game = TestGame.start(port);

        JsonNode end = game.second().waitForEnd();

        assertThat(end.get("endReason").asString()).isEqualTo("TIMEOUT");
        assertThat(end.get("winnerSeat").asInt()).isEqualTo(1);
        game.disconnect();
    }

    @Test
    void 끊긴_뒤_돌아오지_않으면_진다() throws Exception {
        TestGame game = TestGame.start(port);
        game.play(0, 7, 7);

        game.first().disconnect();
        JsonNode end = game.second().waitForEnd();

        assertThat(end.get("endReason").asString()).isEqualTo("LEFT");
        assertThat(end.get("winnerSeat").asInt()).isEqualTo(1);
        game.second().disconnect();
    }

    @Test
    void 둘_다_떠나면_무효이고_전적에_넣지_않는다() throws Exception {
        TestGame game = TestGame.start(port);

        game.disconnect();
        String status = "PLAYING";
        for (int i = 0; i < 40 && status.equals("PLAYING"); i++) {
            TimeUnit.MILLISECONDS.sleep(250);
            status = jdbc.queryForObject("select status from matches where id = ?", String.class, game.matchId());
        }

        assertThat(status).isEqualTo("VOID");
        assertThat(game.first().json(game.first().get("/api/me/matches")).get("matches").size()).isZero();
    }
}
