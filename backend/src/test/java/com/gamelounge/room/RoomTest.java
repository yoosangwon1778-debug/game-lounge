package com.gamelounge.room;

import static org.assertj.core.api.Assertions.assertThat;

import com.gamelounge.LoungeTest;
import com.gamelounge.TestGame;
import com.gamelounge.TestPlayer;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import tools.jackson.databind.JsonNode;

@LoungeTest
class RoomTest {

    @LocalServerPort
    int port;

    @Autowired
    JdbcTemplate jdbc;

    @Test
    void 로그인_전에도_누가_초대했는지_보인다() {
        String code = TestPlayer.guest(port, "초대한사람").createRoom();
        TestPlayer visitor = new TestPlayer(port);

        JsonNode invite = visitor.json(visitor.get("/api/rooms/" + code));

        assertThat(invite.get("hostNickname").asString()).isEqualTo("초대한사람");
        assertThat(invite.get("member").asBoolean()).isFalse();
        assertThat(visitor.get("/api/rooms/nothing").statusCode()).isEqualTo(404);
    }

    @Test
    void 두_사람이_동시에_들어와도_한_사람만_들어온다() throws Exception {
        String code = TestPlayer.guest(port, "방장").createRoom();
        TestPlayer a = TestPlayer.guest(port, "가");
        TestPlayer b = TestPlayer.guest(port, "나");

        List<Integer> statuses;
        try (ExecutorService pool = Executors.newFixedThreadPool(2)) {
            Callable<Integer> joinA = () -> a.post("/api/rooms/" + code + "/join", "{}").statusCode();
            Callable<Integer> joinB = () -> b.post("/api/rooms/" + code + "/join", "{}").statusCode();
            List<Future<Integer>> results = pool.invokeAll(List.of(joinA, joinB));
            statuses = List.of(results.get(0).get(), results.get(1).get());
        }

        assertThat(statuses).containsExactlyInAnyOrder(204, 409);
    }

    @Test
    void 방에_없는_사람은_준비하거나_나갈_수_없다() {
        TestPlayer host = TestPlayer.guest(port, "방장");
        String code = host.createRoom();
        host.post("/api/rooms/" + code + "/join", "{}");
        TestPlayer stranger = TestPlayer.guest(port, "구경꾼");

        assertThat(stranger.post("/api/rooms/" + code + "/ready", "{\"ready\":true}").statusCode()).isEqualTo(404);
        assertThat(stranger.post("/api/rooms/" + code + "/leave", "{}").statusCode()).isEqualTo(404);
        assertThat(host.post("/api/rooms/" + code + "/ready", "{\"ready\":true}").statusCode()).isEqualTo(409);
    }

    @Test
    void 하루가_지난_초대로는_들어올_수_없다() {
        String code = TestPlayer.guest(port, "방장").createRoom();
        jdbc.update("update rooms set expires_at = '2020-01-01' where code = ?", code);

        assertThat(TestPlayer.guest(port, "늦은사람").post("/api/rooms/" + code + "/join", "{}").statusCode())
                .isEqualTo(409);
    }

    @Test
    void 손님이_나가면_다른_사람이_들어올_수_있고_앞_판은_보이지_않는다() throws Exception {
        TestPlayer host = TestPlayer.guest(port, "방장");
        TestPlayer visitor = TestPlayer.guest(port, "손님");
        TestGame game = TestGame.start(host, visitor);
        String code = game.code();
        assertThat(visitor.post("/api/rooms/" + code + "/leave", "{}").statusCode()).isEqualTo(409); // 대국 중

        visitor.post("/api/matches/" + game.matchId() + "/resign", "{}");
        visitor.waitForEnd();
        assertThat(visitor.post("/api/rooms/" + code + "/leave", "{}").statusCode()).isEqualTo(204);
        TestPlayer next = TestPlayer.guest(port, "다음손님");
        assertThat(next.post("/api/rooms/" + code + "/join", "{}").statusCode()).isEqualTo(204);
        next.enter(code);

        assertThat(next.waitFor("방", view -> true).get("match").isNull()).isTrue();
        assertThat(next.get("/api/matches/" + game.matchId()).statusCode()).isEqualTo(404);
        game.disconnect();
        next.disconnect();
    }

    @Test
    void 준비한_뒤_창을_닫으면_준비가_풀린다() throws Exception {
        TestPlayer host = TestPlayer.guest(port, "방장");
        TestPlayer visitor = TestPlayer.guest(port, "손님");
        String code = host.createRoom();
        visitor.post("/api/rooms/" + code + "/join", "{}");
        host.enter(code);
        visitor.enter(code);
        visitor.post("/api/rooms/" + code + "/ready", "{\"ready\":true}");
        host.waitFor("준비한 상대", view -> view.get("players").get(1).get("ready").asBoolean());

        visitor.disconnect();

        host.waitFor("나간 상대", view -> !view.get("players").get(1).get("ready").asBoolean()
                && !view.get("players").get(1).get("connected").asBoolean());
        host.disconnect();
    }
}
