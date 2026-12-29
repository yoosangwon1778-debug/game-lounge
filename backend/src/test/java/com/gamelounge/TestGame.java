package com.gamelounge;

import static org.assertj.core.api.Assertions.assertThat;

import tools.jackson.databind.JsonNode;

// 두 사람이 방에 들어와 준비까지 마친 판. first가 흑이에요
public record TestGame(String code, long matchId, TestPlayer first, TestPlayer second) {

    public static TestGame start(int port) throws Exception {
        return start(TestPlayer.guest(port, "방장"), TestPlayer.guest(port, "손님"));
    }

    public static TestGame start(TestPlayer host, TestPlayer visitor) throws Exception {
        String code = host.createRoom();
        assertThat(visitor.post("/api/rooms/" + code + "/join", "{}").statusCode()).isEqualTo(204);
        host.enter(code);
        visitor.enter(code);
        host.waitFor("상대가 연결된 방", view -> view.get("players").size() == 2
                && view.get("players").get(1).get("connected").asBoolean());
        return ready(code, host, visitor);
    }

    public static TestGame ready(String code, TestPlayer host, TestPlayer visitor) throws Exception {
        assertThat(host.post("/api/rooms/" + code + "/ready", "{\"ready\":true}").statusCode()).isEqualTo(204);
        assertThat(visitor.post("/api/rooms/" + code + "/ready", "{\"ready\":true}").statusCode()).isEqualTo(204);
        JsonNode match = host.waitForStart();
        visitor.waitForStart();
        boolean hostFirst = match.get("mySeat").asInt() == 0;
        return new TestGame(code, match.get("id").asLong(), hostFirst ? host : visitor, hostFirst ? visitor : host);
    }

    public TestPlayer player(int seat) {
        return seat == 0 ? first : second;
    }

    // 한 수를 두고, 두 사람 모두 화면에 받을 때까지 기다려요
    public void play(int ply, int r, int c) throws Exception {
        player(ply % 2).play(code, matchId, ply, r, c);
        first.waitForPly(ply + 1);
        second.waitForPly(ply + 1);
    }

    public void disconnect() {
        first.disconnect();
        second.disconnect();
    }
}
