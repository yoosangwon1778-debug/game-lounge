package com.gamelounge.auth;

import static org.assertj.core.api.Assertions.assertThat;

import com.gamelounge.LoungeTest;
import com.gamelounge.TestGame;
import com.gamelounge.TestPlayer;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.server.LocalServerPort;
import tools.jackson.databind.JsonNode;

@LoungeTest
class AuthTest {

    @LocalServerPort
    int port;

    @Test
    void 게스트는_닉네임만으로_들어온다() {
        TestPlayer player = TestPlayer.guest(port, "지나가던돌");

        JsonNode me = player.json(player.get("/api/me"));

        assertThat(me.get("guest").asBoolean()).isTrue();
        assertThat(me.get("nickname").asString()).isEqualTo("지나가던돌");
    }

    @Test
    void 로그인하지_않으면_401이다() {
        TestPlayer player = new TestPlayer(port);

        assertThat(player.get("/api/me").statusCode()).isEqualTo(401);
        assertThat(player.get("/api/me/matches").statusCode()).isEqualTo(401);
        assertThat(player.post("/api/rooms", "{\"game\":\"OMOK\"}").statusCode()).isEqualTo(401);
    }

    @Test
    void CSRF_토큰이_없으면_403이다() throws Exception {
        HttpResponse<String> response = HttpClient.newHttpClient().send(
                HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/auth/guest"))
                        .header("Content-Type", "application/json")
                        .POST(HttpRequest.BodyPublishers.ofString("{\"nickname\":\"가나다\"}")).build(),
                HttpResponse.BodyHandlers.ofString());

        assertThat(response.statusCode()).isIn(401, 403);
        assertThat(response.headers().allValues("Set-Cookie")).noneMatch(cookie -> cookie.startsWith("SESSION"));
    }

    @Test
    void 로그인하면_세션_번호가_바뀐다() {
        TestPlayer player = TestPlayer.guest(port, "게스트");
        String before = player.cookie("SESSION");

        signup(player, TestPlayer.newEmail());

        assertThat(before).isNotBlank();
        assertThat(player.cookie("SESSION")).isNotBlank().isNotEqualTo(before);
    }

    @Test
    void 비밀번호가_틀리면_이메일이_있는지_알려_주지_않는다() {
        String email = TestPlayer.newEmail();
        signup(new TestPlayer(port), email);
        TestPlayer other = new TestPlayer(port);

        HttpResponse<String> wrong = login(other, email, "틀린비밀번호1");
        HttpResponse<String> unknown = login(other, TestPlayer.newEmail(), "틀린비밀번호1");

        assertThat(wrong.statusCode()).isEqualTo(400);
        assertThat(unknown.statusCode()).isEqualTo(400);
        assertThat(wrong.body()).isEqualTo(unknown.body());
    }

    @Test
    void 같은_이메일로_두_번_가입할_수_없다() {
        String email = TestPlayer.newEmail();
        signup(new TestPlayer(port), email);
        TestPlayer other = new TestPlayer(port);

        HttpResponse<String> response = other.post("/api/auth/signup",
                "{\"email\":\"" + email + "\",\"password\":\"password12\",\"nickname\":\"둘째\"}");

        assertThat(response.statusCode()).isEqualTo(400);
        assertThat(other.json(response).has("email")).isTrue();
    }

    @Test
    void 게스트로_둔_판은_가입하거나_로그인해도_남는다() throws Exception {
        String email = TestPlayer.newEmail();
        signup(new TestPlayer(port), email);
        TestPlayer joining = TestPlayer.guest(port, "가입할사람");
        TestPlayer loggingIn = TestPlayer.guest(port, "로그인할사람");
        TestGame game = TestGame.start(joining, loggingIn);
        joining.post("/api/matches/" + game.matchId() + "/resign", "{}");
        joining.waitForEnd();

        signup(joining, TestPlayer.newEmail());
        login(loggingIn, email, "password12");

        assertThat(joining.json(joining.get("/api/me/matches")).get("stats").get("loss").asInt()).isEqualTo(1);
        assertThat(loggingIn.json(loggingIn.get("/api/me/matches")).get("stats").get("win").asInt()).isEqualTo(1);
        assertThat(loggingIn.json(loggingIn.get("/api/me")).get("guest").asBoolean()).isFalse();
        game.disconnect();
    }

    @Test
    void 로그아웃하면_다시_401이다() {
        TestPlayer player = TestPlayer.guest(port, "나갈사람");

        assertThat(player.post("/api/auth/logout", "").statusCode()).isEqualTo(204);

        assertThat(player.get("/api/me").statusCode()).isEqualTo(401);
    }

    private void signup(TestPlayer player, String email) {
        assertThat(player.post("/api/auth/signup",
                "{\"email\":\"" + email + "\",\"password\":\"password12\",\"nickname\":\"회원\"}").statusCode())
                .isEqualTo(201);
    }

    private HttpResponse<String> login(TestPlayer player, String email, String password) {
        return player.post("/api/auth/login", "{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}");
    }
}
