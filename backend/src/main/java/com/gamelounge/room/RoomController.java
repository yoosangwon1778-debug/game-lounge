package com.gamelounge.room;

import com.gamelounge.game.GameType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/rooms")
public class RoomController {

    public record CreateRequest(@NotNull(message = "게임을 골라 주세요") GameType game) {
    }

    public record ReadyRequest(boolean ready) {
    }

    private final RoomService roomService;

    public RoomController(RoomService roomService) {
        this.roomService = roomService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, String> create(@AuthenticationPrincipal Long userId, @Valid @RequestBody CreateRequest body) {
        return Map.of("code", roomService.create(userId, body.game()));
    }

    // 로그인하기 전에도 볼 수 있어요. 그때는 userId가 null이에요
    @GetMapping("/{code}")
    public RoomInvite invite(@AuthenticationPrincipal Object principal, @PathVariable String code) {
        return roomService.getInvite(principal instanceof Long userId ? userId : null, code);
    }

    @PostMapping("/{code}/join")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void join(@AuthenticationPrincipal Long userId, @PathVariable String code) {
        roomService.join(userId, code);
    }

    @PostMapping("/{code}/ready")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void ready(@AuthenticationPrincipal Long userId, @PathVariable String code, @RequestBody ReadyRequest body) {
        roomService.setReady(userId, code, body.ready());
    }

    @PostMapping("/{code}/leave")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void leave(@AuthenticationPrincipal Long userId, @PathVariable String code) {
        roomService.leave(userId, code);
    }
}
