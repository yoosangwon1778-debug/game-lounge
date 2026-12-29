package com.gamelounge;

import static org.assertj.core.api.Assertions.assertThat;

import java.lang.reflect.Type;
import java.net.CookieManager;
import java.net.HttpCookie;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.UUID;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import java.util.function.Predicate;
import java.util.stream.Collectors;
import org.springframework.messaging.simp.stomp.StompFrameHandler;
import org.springframework.messaging.simp.stomp.StompHeaders;
import org.springframework.messaging.simp.stomp.StompSession;
import org.springframework.messaging.simp.stomp.StompSessionHandlerAdapter;
import org.springframework.web.socket.WebSocketHttpHeaders;
import org.springframework.web.socket.client.standard.StandardWebSocketClient;
import org.springframework.web.socket.messaging.WebSocketStompClient;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

// 브라우저 하나를 흉내 내요. 쿠키를 기억하고, CSRF 토큰을 붙이고, 실시간 연결을 열 수 있어요
public class TestPlayer {

    private static final Duration WAIT = Duration.ofSeconds(8);

    private final int port;
    private final JsonMapper json = new JsonMapper();
    private final CookieManager cookies = new CookieManager();
    private final HttpClient http = HttpClient.newBuilder().cookieHandler(cookies).build();
    private final BlockingQueue<JsonNode> views = new LinkedBlockingQueue<>();
    public final BlockingQueue<String> errors = new LinkedBlockingQueue<>();
    private StompSession session;

    public TestPlayer(int port) {
        this.port = port;
        get("/api/me"); // CSRF 토큰 쿠키를 받아요
    }

    public static TestPlayer guest(int port, String nickname) {
        TestPlayer player = new TestPlayer(port);
        assertThat(player.post("/api/auth/guest", "{\"nickname\":\"" + nickname + "\"}").statusCode()).isEqualTo(201);
        return player;
    }

    public static String newEmail() {
        return "t" + UUID.randomUUID().toString().substring(0, 12) + "@example.com";
    }

    public HttpResponse<String> get(String path) {
        return send(HttpRequest.newBuilder(uri(path)).GET());
    }

    public HttpResponse<String> post(String path, String body) {
        return send(HttpRequest.newBuilder(uri(path)).header("Content-Type", "application/json")
                .header("X-XSRF-TOKEN", cookie("XSRF-TOKEN"))
                .POST(HttpRequest.BodyPublishers.ofString(body)));
    }

    public JsonNode json(HttpResponse<String> response) {
        return json.readTree(response.body());
    }

    public String createRoom() {
        return json(post("/api/rooms", "{\"game\":\"OMOK\"}")).get("code").asString();
    }

    public String cookie(String name) {
        return cookies.getCookieStore().getCookies().stream()
                .filter(cookie -> cookie.getName().equals(name)).map(HttpCookie::getValue).findFirst().orElse("");
    }

    // origin이 null이면 브라우저가 아닌 프로그램처럼 Origin 없이 연결해요
    public void connect(String origin) throws Exception {
        WebSocketHttpHeaders headers = new WebSocketHttpHeaders();
        headers.add("Cookie", cookies.getCookieStore().getCookies().stream()
                .map(cookie -> cookie.getName() + "=" + cookie.getValue()).collect(Collectors.joining("; ")));
        if (origin != null) {
            headers.setOrigin(origin);
        }
        WebSocketStompClient client = new WebSocketStompClient(new StandardWebSocketClient());
        client.setInboundMessageSizeLimit(1024 * 1024);
        session = client.connectAsync("ws://localhost:" + port + "/ws", headers, new StompSessionHandlerAdapter() {
        }).get(5, TimeUnit.SECONDS);
        subscribe("/user/queue/room", body -> views.add(json.readTree(body)));
        subscribe("/user/queue/errors", body -> errors.add(json.readTree(body).get("message").asString()));
    }

    public void enter(String code) throws Exception {
        connect(null);
        sendLive("/app/rooms/" + code + "/enter", "{}");
    }

    public void subscribe(String destination, java.util.function.Consumer<String> onBody) {
        session.subscribe(destination, new StompFrameHandler() {
            @Override
            public Type getPayloadType(StompHeaders headers) {
                return byte[].class;
            }

            @Override
            public void handleFrame(StompHeaders headers, Object payload) {
                onBody.accept(new String((byte[]) payload, StandardCharsets.UTF_8));
            }
        });
    }

    public void sendLive(String destination, String body) {
        session.send(destination, body.getBytes(StandardCharsets.UTF_8));
    }

    public void play(String code, long matchId, int ply, int r, int c) {
        sendLive("/app/rooms/" + code + "/play", """
                {"matchId":%d,"ply":%d,"action":{"r":%d,"c":%d}}""".formatted(matchId, ply, r, c));
    }

    public boolean isConnected() {
        return session.isConnected();
    }

    public void disconnect() {
        session.disconnect();
    }

    // 조건에 맞는 방 모습이 올 때까지 기다려요. 순서대로 온 것을 하나씩 확인해요
    public JsonNode waitFor(String what, Predicate<JsonNode> condition) throws InterruptedException {
        long end = System.nanoTime() + WAIT.toNanos();
        JsonNode last = null;
        while (System.nanoTime() < end) {
            JsonNode view = views.poll(100, TimeUnit.MILLISECONDS);
            if (view != null) {
                last = view;
                if (condition.test(view)) {
                    return view;
                }
            }
        }
        throw new AssertionError(what + "을(를) 받지 못했어요. 마지막 모습: " + last);
    }

    public JsonNode waitForPly(int ply) throws InterruptedException {
        return waitFor(ply + "수까지 둔 판", view -> view.get("match").isObject() && view.get("match").get("ply").asInt() == ply)
                .get("match");
    }

    public JsonNode waitForStart() throws InterruptedException {
        return waitFor("시작한 판", view -> view.get("match").isObject()
                && view.get("match").get("status").asString().equals("PLAYING")).get("match");
    }

    public JsonNode waitForEnd() throws InterruptedException {
        return waitFor("끝난 판", view -> view.get("match").isObject()
                && !view.get("match").get("status").asString().equals("PLAYING")).get("match");
    }

    private HttpResponse<String> send(HttpRequest.Builder request) {
        try {
            return http.send(request.build(), HttpResponse.BodyHandlers.ofString());
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private URI uri(String path) {
        return URI.create("http://localhost:" + port + path);
    }
}
