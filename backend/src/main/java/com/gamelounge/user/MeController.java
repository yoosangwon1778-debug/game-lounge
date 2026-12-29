package com.gamelounge.user;

import com.gamelounge.match.MatchPlayerRepository;
import com.gamelounge.match.MatchStats;
import com.gamelounge.match.MatchSummary;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/me")
public class MeController {

    public record History(MatchStats stats, List<MatchSummary> matches) {
    }

    private final UserRepository userRepository;
    private final MatchPlayerRepository matchPlayerRepository;

    public MeController(UserRepository userRepository, MatchPlayerRepository matchPlayerRepository) {
        this.userRepository = userRepository;
        this.matchPlayerRepository = matchPlayerRepository;
    }

    @GetMapping
    public UserResponse me(@AuthenticationPrincipal Long userId) {
        return userRepository.findById(userId).map(UserResponse::from)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }

    @GetMapping("/matches")
    public History matches(@AuthenticationPrincipal Long userId) {
        return new History(matchPlayerRepository.countStats(userId), matchPlayerRepository.findRecent(userId));
    }
}
