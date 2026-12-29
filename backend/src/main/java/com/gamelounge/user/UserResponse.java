package com.gamelounge.user;

public record UserResponse(Long id, boolean guest, String email, String nickname) {

    public static UserResponse from(User user) {
        return new UserResponse(user.getId(), user.isGuest(), user.getEmail(), user.getNickname());
    }
}
