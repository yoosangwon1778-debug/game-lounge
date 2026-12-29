package com.gamelounge.room;

import com.gamelounge.common.PlayException;
import com.gamelounge.game.GameType;
import com.gamelounge.match.MatchService;
import com.gamelounge.user.User;
import com.gamelounge.user.UserRepository;
import java.security.SecureRandom;
import java.util.Base64;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class RoomService {

    private static final int CODE_BYTES = 12; // 무작위 96비트라서 맞혀 볼 수 없어요

    private final RoomRepository roomRepository;
    private final UserRepository userRepository;
    private final MatchService matchService;
    private final ApplicationEventPublisher eventPublisher;
    private final SecureRandom random = new SecureRandom();

    public RoomService(RoomRepository roomRepository, UserRepository userRepository, MatchService matchService,
                       ApplicationEventPublisher eventPublisher) {
        this.roomRepository = roomRepository;
        this.userRepository = userRepository;
        this.matchService = matchService;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public String create(Long userId, GameType game) {
        byte[] bytes = new byte[CODE_BYTES];
        random.nextBytes(bytes);
        String code = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        return roomRepository.save(new Room(code, game, userId)).getCode();
    }

    @Transactional(readOnly = true)
    public RoomInvite getInvite(Long userId, String code) {
        Room room = roomRepository.findByCode(code).orElseThrow(this::notFound);
        String host = userRepository.findById(room.getHostId()).map(User::getNickname).orElseThrow();
        return new RoomInvite(room.getCode(), room.getGame(), host,
                room.isMember(userId), room.isFull(), room.isExpired());
    }

    @Transactional
    public void join(Long userId, String code) {
        Room room = lock(code);
        if (room.isMember(userId)) {
            return; // 이미 들어와 있으면 그대로 성공이에요
        }
        if (room.isFull()) {
            throw new PlayException("이미 두 사람이 있는 방이에요");
        }
        if (room.isExpired()) {
            throw new PlayException("초대한 지 하루가 지나 끝난 방이에요");
        }
        room.join(userId);
        changed(code);
    }

    @Transactional
    public void setReady(Long userId, String code, boolean ready) {
        Room room = lockMine(userId, code);
        if (!room.isFull()) {
            throw new PlayException("아직 상대가 들어오지 않았어요");
        }
        if (matchService.isPlaying(room.getId())) {
            throw new PlayException("이미 대국 중이에요");
        }
        room.setReady(userId, ready);
        if (room.bothReady()) {
            matchService.start(room);
            room.clearReady();
        }
        changed(code);
    }

    // 초대받은 사람이 방에서 나가요. 자리가 비어서 다른 사람이 들어올 수 있어요
    @Transactional
    public void leave(Long userId, String code) {
        Room room = lockMine(userId, code);
        if (room.getHostId().equals(userId)) {
            throw new PlayException("방을 만든 사람은 나가기 대신 창을 닫으면 돼요");
        }
        if (matchService.isPlaying(room.getId())) {
            throw new PlayException("대국 중에는 나갈 수 없어요. 그만두려면 기권해 주세요");
        }
        room.removeOpponent();
        changed(code);
    }

    // 준비를 눌러 놓고 창을 닫은 사람과 판이 시작되지 않게, 끊기면 준비를 풀어요
    @Transactional
    public void cancelReady(Long userId, String code) {
        Room room = lock(code);
        if (room.isMember(userId) && room.isReady(userId)) {
            room.setReady(userId, false);
        }
    }

    @Transactional(readOnly = true)
    public boolean isMember(Long userId, String code) {
        return roomRepository.findByCode(code).filter(room -> room.isMember(userId)).isPresent();
    }

    private Room lock(String code) {
        return roomRepository.findByCodeForUpdate(code).orElseThrow(this::notFound);
    }

    // 내가 있는 방이 아니면 없는 방처럼 답해요
    private Room lockMine(Long userId, String code) {
        Room room = lock(code);
        if (!room.isMember(userId)) {
            throw notFound();
        }
        return room;
    }

    private void changed(String code) {
        eventPublisher.publishEvent(new RoomChanged(code));
    }

    private ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND);
    }
}
