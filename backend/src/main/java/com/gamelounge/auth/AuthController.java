package com.gamelounge.auth;

import com.gamelounge.user.UserResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final LoginSession loginSession;

    public AuthController(AuthService authService, LoginSession loginSession) {
        this.authService = authService;
        this.loginSession = loginSession;
    }

    @PostMapping("/guest")
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse guest(@Valid @RequestBody GuestRequest body,
                              HttpServletRequest request, HttpServletResponse response) {
        return start(authService.enterAsGuest(body), request, response);
    }

    @PostMapping("/signup")
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse signup(@AuthenticationPrincipal Object principal, @Valid @RequestBody SignupRequest body,
                               HttpServletRequest request, HttpServletResponse response) {
        return start(authService.signup(toUserId(principal), body), request, response);
    }

    @PostMapping("/login")
    public UserResponse login(@AuthenticationPrincipal Object principal, @Valid @RequestBody LoginRequest body,
                              HttpServletRequest request, HttpServletResponse response) {
        return start(authService.login(toUserId(principal), body), request, response);
    }

    private UserResponse start(UserResponse user, HttpServletRequest request, HttpServletResponse response) {
        loginSession.start(user.id(), request, response);
        return user;
    }

    // 로그인하지 않은 요청이면 principal이 회원 번호가 아니라 글자("anonymousUser")예요
    private Long toUserId(Object principal) {
        return principal instanceof Long userId ? userId : null;
    }
}
