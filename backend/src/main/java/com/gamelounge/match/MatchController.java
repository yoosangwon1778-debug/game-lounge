package com.gamelounge.match;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/matches")
public class MatchController {

    private final MatchService matchService;

    public MatchController(MatchService matchService) {
        this.matchService = matchService;
    }

    @GetMapping("/{id}")
    public MatchView get(@AuthenticationPrincipal Long userId, @PathVariable Long id) {
        return matchService.getMine(userId, id);
    }

    @PostMapping("/{id}/resign")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void resign(@AuthenticationPrincipal Long userId, @PathVariable Long id) {
        matchService.resign(userId, id);
    }
}
