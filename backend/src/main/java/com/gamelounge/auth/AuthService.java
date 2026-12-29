package com.gamelounge.auth;

import com.gamelounge.common.FieldErrorException;
import com.gamelounge.match.MatchPlayer;
import com.gamelounge.match.MatchPlayerRepository;
import com.gamelounge.room.RoomRepository;
import com.gamelounge.user.User;
import com.gamelounge.user.UserRepository;
import com.gamelounge.user.UserResponse;
import java.nio.charset.StandardCharsets;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final MatchPlayerRepository matchPlayerRepository;
    private final RoomRepository roomRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthService(UserRepository userRepository, MatchPlayerRepository matchPlayerRepository,
                       RoomRepository roomRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.matchPlayerRepository = matchPlayerRepository;
        this.roomRepository = roomRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public UserResponse enterAsGuest(GuestRequest request) {
        return UserResponse.from(userRepository.save(User.guest(request.nickname())));
    }

    // currentUserId: 지금 게스트로 들어와 있으면 그 번호, 아니면 null
    @Transactional
    public UserResponse signup(Long currentUserId, SignupRequest request) {
        if (request.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new FieldErrorException("password", "비밀번호가 너무 길어요"); // BCrypt는 72바이트까지만 봐요
        }
        if (userRepository.existsByEmail(request.email())) {
            throw new FieldErrorException("email", "이미 가입된 이메일이에요");
        }
        String passwordHash = passwordEncoder.encode(request.password());

        User guest = findGuest(currentUserId);
        if (guest != null) {
            guest.becomeMember(request.email(), passwordHash, request.nickname());
            return UserResponse.from(guest);
        }
        return UserResponse.from(userRepository.save(
                User.member(request.email(), passwordHash, request.nickname())));
    }

    @Transactional
    public UserResponse login(Long currentUserId, LoginRequest request) {
        User member = userRepository.findByEmail(request.email()).orElse(null);
        if (member == null || !passwordEncoder.matches(request.password(), member.getPasswordHash())) {
            throw new FieldErrorException("password", "이메일 또는 비밀번호가 맞지 않아요");
        }
        User guest = findGuest(currentUserId);
        if (guest != null) {
            moveGuestRecords(guest.getId(), member.getId());
        }
        return UserResponse.from(member);
    }

    private User findGuest(Long userId) {
        if (userId == null) {
            return null;
        }
        return userRepository.findById(userId).filter(User::isGuest).orElse(null);
    }

    // 게스트로 둔 판과 방을 회원에게 옮겨요
    private void moveGuestRecords(Long guestId, Long memberId) {
        for (MatchPlayer player : matchPlayerRepository.findByUserId(guestId)) {
            // 같은 사람이 게스트와 회원으로 자기 자신과 둔 판은 옮기지 않아요
            if (!matchPlayerRepository.existsByIdMatchIdAndUserId(player.getMatchId(), memberId)) {
                player.moveTo(memberId);
            }
        }
        roomRepository.moveHost(guestId, memberId);
        roomRepository.moveOpponent(guestId, memberId);
    }
}
