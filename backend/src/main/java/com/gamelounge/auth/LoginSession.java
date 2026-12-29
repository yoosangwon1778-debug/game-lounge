package com.gamelounge.auth;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.util.List;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.stereotype.Component;

// 로그인한 회원 번호를 세션에 넣어요. Earlog에서 쓴 방식과 같아요
@Component
public class LoginSession {

    private final HttpSessionSecurityContextRepository repository = new HttpSessionSecurityContextRepository();

    public void start(Long userId, HttpServletRequest request, HttpServletResponse response) {
        if (request.getSession(false) != null) {
            request.changeSessionId(); // 로그인 전의 세션 번호를 훔쳐 두어도 쓸 수 없게 해요
        }
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(userId, null, List.of()));
        repository.saveContext(context, request, response);
    }
}
