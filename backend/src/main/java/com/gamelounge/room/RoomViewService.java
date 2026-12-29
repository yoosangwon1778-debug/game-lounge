package com.gamelounge.room;

import com.gamelounge.match.MatchService;
import com.gamelounge.match.PresenceTracker;
import com.gamelounge.user.User;
import com.gamelounge.user.UserRepository;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RoomViewService {

    private final RoomRepository roomRepository;
    private final UserRepository userRepository;
    private final MatchService matchService;
    private final PresenceTracker presence;

    public RoomViewService(RoomRepository roomRepository, UserRepository userRepository, MatchService matchService,
                           PresenceTracker presence) {
        this.roomRepository = roomRepository;
        this.userRepository = userRepository;
        this.matchService = matchService;
        this.presence = presence;
    }

    // 회원 번호 → 그 사람이 볼 방의 모습. 사람마다 "나"와 숨길 것이 달라서 따로 만들어요
    @Transactional(readOnly = true)
    public Map<Long, RoomView> getViews(String code) {
        Room room = roomRepository.findByCode(code).orElse(null);
        Map<Long, RoomView> views = new LinkedHashMap<>();
        if (room == null) {
            return views;
        }
        List<Long> members = new ArrayList<>(List.of(room.getHostId()));
        if (room.isFull()) {
            members.add(room.getOpponentId());
        }
        for (Long viewer : members) {
            List<RoomView.Player> players = members.stream().map(id -> toPlayer(room, id, viewer)).toList();
            views.put(viewer, new RoomView(room.getCode(), room.getGame(), players,
                    matchService.getLatestView(room.getId(), viewer)));
        }
        return views;
    }

    private RoomView.Player toPlayer(Room room, Long id, Long viewer) {
        String nickname = userRepository.findById(id).map(User::getNickname).orElseThrow();
        return new RoomView.Player(nickname, id.equals(viewer), id.equals(room.getHostId()),
                presence.isPresent(room.getCode(), id), room.isReady(id));
    }
}
