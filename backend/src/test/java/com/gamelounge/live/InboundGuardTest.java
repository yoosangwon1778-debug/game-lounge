package com.gamelounge.live;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.gamelounge.LoungeTest;
import com.gamelounge.TestGame;
import com.gamelounge.TestPlayer;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.server.LocalServerPort;

@LoungeTest
class InboundGuardTest {

    @LocalServerPort
    int port;

    @Test
    void 로그인하지_않으면_실시간_연결이_안_된다() {
        assertThatThrownBy(() -> new TestPlayer(port).connect(null)).hasMessageContaining("401");
    }

    @Test
    void 다른_사이트에서_온_연결은_거절한다() throws Exception {
        TestPlayer player = TestPlayer.guest(port, "회원");

        assertThatThrownBy(() -> player.connect("https://evil.example")).hasMessageContaining("403");
        player.connect("http://localhost:" + port);
        assertThat(player.isConnected()).isTrue();
        player.disconnect();
    }

    @Test
    void 서버인_척_메시지를_보내거나_남의_알림을_구독할_수_없다() throws Exception {
        TestGame game = TestGame.start(port);
        TestPlayer liar = TestPlayer.guest(port, "거짓말쟁이");
        liar.connect(null);
        TestPlayer spy = TestPlayer.guest(port, "엿보는사람");
        spy.connect(null);
        BlockingQueue<String> stolen = new LinkedBlockingQueue<>();

        for (int seat = 0; seat < 2; seat++) {
            liar.sendLive("/user/" + userId(game.player(seat)) + "/queue/errors", "{\"message\":\"가짜\"}");
        }
        spy.subscribe("/queue/**", stolen::add);
        TimeUnit.MILLISECONDS.sleep(500);
        game.play(0, 7, 7); // 진짜 알림은 두 사람에게 가요

        assertThat(game.first().errors).isEmpty();
        assertThat(game.second().errors).isEmpty();
        assertThat(stolen).isEmpty();
        game.disconnect();
        liar.disconnect();
        spy.disconnect();
    }

    private long userId(TestPlayer player) {
        return player.json(player.get("/api/me")).get("id").asLong();
    }
}
