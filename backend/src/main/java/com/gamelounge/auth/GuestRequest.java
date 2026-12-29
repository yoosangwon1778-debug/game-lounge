package com.gamelounge.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record GuestRequest(
        @NotBlank(message = "닉네임을 적어 주세요")
        @Size(max = 20, message = "닉네임은 20자까지 적을 수 있어요")
        String nickname
) {
    public GuestRequest {
        if (nickname != null) {
            nickname = nickname.strip();
        }
    }
}
