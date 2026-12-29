package com.gamelounge.match;

import com.gamelounge.common.LoungeProperties;
import com.gamelounge.common.PlayException;
import com.gamelounge.game.EndReason;
import com.gamelounge.game.GameResult;
import com.gamelounge.game.GameRule;
import com.gamelounge.game.GameRules;
import com.gamelounge.room.Room;
import com.gamelounge.room.RoomChanged;
import com.gamelounge.room.RoomRepository;
import com.gamelounge.user.User;
import com.gamelounge.user.UserRepository;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.ThreadLocalRandom;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@Service
public class MatchService {

    private final MatchRepository matchRepository;
    private final MatchPlayerRepository playerRepository;
    private final MoveRepository moveRepository;
    private final RoomRepository roomRepository;
    private final UserRepository userRepository;
    private final GameRules gameRules;
    private final PresenceTracker presence;
    private final LoungeProperties properties;
    private final JsonMapper jsonMapper;
    private final ApplicationEventPublisher eventPublisher;

    public MatchService(MatchRepository matchRepository, MatchPlayerRepository playerRepository,
                        MoveRepository moveRepository, RoomRepository roomRepository, UserRepository userRepository,
                        GameRules gameRules, PresenceTracker presence, LoungeProperties properties,
                        JsonMapper jsonMapper, ApplicationEventPublisher eventPublisher) {
        this.matchRepository = matchRepository;
        this.playerRepository = playerRepository;
        this.moveRepository = moveRepository;
        this.roomRepository = roomRepository;
        this.userRepository = userRepository;
        this.gameRules = gameRules;
        this.presence = presence;
        this.properties = properties;
        this.jsonMapper = jsonMapper;
        this.eventPublisher = eventPublisher;
    }

    @Transactional(readOnly = true)
    public boolean isPlaying(Long roomId) {
        return matchRepository.existsByRoomIdAndStatus(roomId, MatchStatus.PLAYING);
    }

    // 두 사람이 모두 준비했을 때 RoomService가 불러요 (방을 잠근 상태)
    @Transactional
    public void start(Room room) {
        boolean hostFirst = isHostFirst(room);
        Match match = matchRepository.save(new Match(room.getId(), room.getGame(), properties.turnTime()));
        playerRepository.save(new MatchPlayer(match.getId(), 0, hostFirst ? room.getHostId() : room.getOpponentId()));
        playerRepository.save(new MatchPlayer(match.getId(), 1, hostFirst ? room.getOpponentId() : room.getHostId()));
    }

    // 첫 판은 무작위, 같은 상대와 다시 두면 자리를 바꿔요
    private boolean isHostFirst(Room room) {
        return matchRepository.findFirstByRoomIdOrderByIdDesc(room.getId())
                .map(last -> playerRepository.findByIdMatchIdOrderByIdSeat(last.getId()))
                .filter(players -> players.stream().allMatch(player -> room.isMember(player.getUserId())))
                .map(players -> !players.getFirst().getUserId().equals(room.getHostId()))
                .orElseGet(() -> ThreadLocalRandom.current().nextBoolean());
    }

    /**
     * 수 하나를 두는 곳. 브라우저가 보낸 것은 "여기에 두고 싶다"는 부탁일 뿐이고, 여기서 모두 다시 확인해요.
     */
    @Transactional
    public void play(Long userId, Long matchId, int ply, JsonNode actionJson) {
        // 1. 판을 잠가요. 잠금을 얻은 뒤에 수순을 읽어야 가장 새로운 수순을 볼 수 있어요
        Match match = matchRepository.findByIdForUpdate(matchId).orElseThrow(this::notMine);

        // 2. 누가 뒀는지는 로그인 정보로 알아내요. 요청에 적힌 것은 믿지 않아요
        int seat = findSeat(matchId, userId).orElseThrow(this::notMine);
        if (!match.isPlaying()) {
            throw new PlayException("이미 끝난 판이에요");
        }
        if (Instant.now().isAfter(match.getDeadlineAt())) {
            throw new PlayException("제한 시간이 지났어요");
        }

        // 3. 저장된 수순으로 판을 다시 만들고, 차례와 수 번호를 확인해요
        GameRule<Object, Object> rule = gameRules.get(match.getGame());
        List<Move> moves = moveRepository.findByIdMatchIdOrderByIdPly(matchId);
        Object state = replay(rule, moves);
        if (ply != moves.size()) {
            throw new PlayException("그사이 판이 바뀌었어요"); // 같은 수가 두 번 온 경우도 여기서 걸려요
        }
        if (rule.turn(state) != seat) {
            throw new PlayException("아직 내 차례가 아니에요");
        }

        // 4. 둘 수 있는 수인지는 게임 규칙이 판단해요
        Object action = rule.parse(actionJson);
        Object next = rule.apply(state, action);
        moveRepository.save(new Move(matchId, ply, seat, jsonMapper.writeValueAsString(action)));

        // 5. 끝났으면 결과를, 아니면 다음 차례의 마감 시각을 같은 트랜잭션에 저장해요
        Optional<GameResult> result = rule.result(next);
        if (result.isPresent()) {
            match.finish(result.get().winnerSeat(), result.get().reason());
        } else {
            match.startTurn(properties.turnTime());
        }
        changed(match);
    }

    @Transactional
    public void resign(Long userId, Long matchId) {
        Match match = matchRepository.findByIdForUpdate(matchId).orElseThrow(this::notFound);
        int seat = findSeat(matchId, userId).orElseThrow(this::notFound);
        if (!match.isPlaying()) {
            throw new PlayException("이미 끝난 판이에요");
        }
        match.finish(1 - seat, EndReason.RESIGN);
        changed(match);
    }

    // MatchTimer가 1초마다 불러요. 시간이 지났거나 자리를 오래 비웠으면 판을 끝내요
    @Transactional
    public void finishIfOver(Long matchId) {
        Match match = matchRepository.findByIdForUpdate(matchId).orElseThrow();
        if (!match.isPlaying()) {
            return; // 잠금을 기다리는 사이에 끝났어요
        }
        String code = roomRepository.findById(match.getRoomId()).orElseThrow().getCode();
        List<MatchPlayer> players = playerRepository.findByIdMatchIdOrderByIdSeat(matchId);
        Instant now = Instant.now();
        Optional<Duration> first = absentFor(match, code, players.get(0).getUserId(), now);
        Optional<Duration> second = absentFor(match, code, players.get(1).getUserId(), now);

        if (first.isPresent() && second.isPresent()) {
            // 둘 다 없을 때는 시간패로 하지 않고, 둘 다 오래 비우면 무효로 해요
            if (isTooLong(first) && isTooLong(second)) {
                match.cancel();
                changed(match);
            }
            return;
        }
        if (isTooLong(first) || isTooLong(second)) {
            match.finish(isTooLong(first) ? 1 : 0, EndReason.LEFT);
            changed(match);
        } else if (now.isAfter(match.getDeadlineAt())) {
            GameRule<Object, Object> rule = gameRules.get(match.getGame());
            int late = rule.turn(replay(rule, moveRepository.findByIdMatchIdOrderByIdPly(matchId)));
            match.finish(1 - late, EndReason.TIMEOUT);
            changed(match);
        }
    }

    // 자리를 비운 시간. 지금 있으면 빈 값
    private Optional<Duration> absentFor(Match match, String code, Long userId, Instant now) {
        return presence.absentSince(code, userId)
                .map(since -> since.isBefore(match.getStartedAt()) ? match.getStartedAt() : since)
                .map(since -> Duration.between(since, now));
    }

    private boolean isTooLong(Optional<Duration> absence) {
        return absence.filter(time -> time.compareTo(properties.absentLimit()) >= 0).isPresent();
    }

    // 서버가 꺼져 있던 시간만큼 손해 보지 않게, 켜질 때 진행 중인 판의 시간을 처음부터 다시 세요
    @Transactional
    public void resetDeadlines() {
        matchRepository.resetDeadlines(Instant.now().plus(properties.turnTime()));
    }

    @Transactional(readOnly = true)
    public MatchView getLatestView(Long roomId, Long userId) {
        return matchRepository.findFirstByRoomIdOrderByIdDesc(roomId)
                .filter(match -> playerRepository.existsByIdMatchIdAndUserId(match.getId(), userId))
                .map(match -> toView(match, userId))
                .orElse(null); // 새로 들어온 상대에게는 앞사람이 둔 판을 보여 주지 않아요
    }

    @Transactional(readOnly = true)
    public MatchView getMine(Long userId, Long matchId) {
        return matchRepository.findById(matchId)
                .filter(match -> playerRepository.existsByIdMatchIdAndUserId(matchId, userId))
                .map(match -> toView(match, userId))
                .orElseThrow(this::notFound);
    }

    private MatchView toView(Match match, Long userId) {
        List<MatchPlayer> players = playerRepository.findByIdMatchIdOrderByIdSeat(match.getId());
        List<String> names = players.stream()
                .map(player -> userRepository.findById(player.getUserId()).map(User::getNickname).orElseThrow())
                .toList();
        int mySeat = players.get(0).getUserId().equals(userId) ? 0 : 1;

        GameRule<Object, Object> rule = gameRules.get(match.getGame());
        List<Move> moves = moveRepository.findByIdMatchIdOrderByIdPly(match.getId());
        Object state = replay(rule, moves);
        long remaining = match.isPlaying()
                ? Math.max(0, Duration.between(Instant.now(), match.getDeadlineAt()).toMillis()) : 0;
        return new MatchView(match.getId(), match.getGame(), match.getStatus(), mySeat, names, moves.size(),
                match.isPlaying() ? rule.turn(state) : null, remaining, rule.view(state, mySeat),
                match.getWinnerSeat(), match.getEndReason());
    }

    private Object replay(GameRule<Object, Object> rule, List<Move> moves) {
        Object state = rule.init();
        for (Move move : moves) {
            state = rule.apply(state, rule.parse(jsonMapper.readTree(move.getAction())));
        }
        return state;
    }

    private Optional<Integer> findSeat(Long matchId, Long userId) {
        return playerRepository.findByIdMatchIdOrderByIdSeat(matchId).stream()
                .filter(player -> player.getUserId().equals(userId))
                .map(MatchPlayer::getSeat)
                .findFirst();
    }

    private void changed(Match match) {
        String code = roomRepository.findById(match.getRoomId()).orElseThrow().getCode();
        eventPublisher.publishEvent(new RoomChanged(code));
    }

    private PlayException notMine() {
        return new PlayException("참가한 판이 아니에요");
    }

    private ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND);
    }
}
