package com.gamelounge.match;

import static org.assertj.core.api.Assertions.assertThat;

import com.gamelounge.GameLoungeApplication;
import com.gamelounge.TestGame;
import java.net.ServerSocket;
import org.junit.jupiter.api.Test;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.context.ConfigurableApplicationContext;

class RestartTest {

    @Test
    void 서버를_껐다_켜도_로그인과_두던_판이_남는다() throws Exception {
        int port;
        try (ServerSocket socket = new ServerSocket(0)) {
            port = socket.getLocalPort();
        }
        TestGame game;
        try (ConfigurableApplicationContext server = run(port)) {
            game = TestGame.start(port);
            game.play(0, 7, 7);
        }

        try (ConfigurableApplicationContext server = run(port)) {
            game.first().enter(game.code());
            game.second().enter(game.code());

            assertThat(game.second().waitForPly(1).get("remainingMs").asLong()).isGreaterThan(50_000);
            game.play(1, 8, 8);
            game.disconnect();
        }
    }

    private ConfigurableApplicationContext run(int port) {
        return new SpringApplicationBuilder(GameLoungeApplication.class)
                .profiles("test").run("--server.port=" + port);
    }
}
