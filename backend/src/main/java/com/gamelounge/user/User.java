package com.gamelounge.user;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private UserType type;

    private String email;
    private String passwordHash;
    private String nickname;

    @CreationTimestamp
    private Instant createdAt;

    protected User() {
    }

    private User(UserType type, String email, String passwordHash, String nickname) {
        this.type = type;
        this.email = email;
        this.passwordHash = passwordHash;
        this.nickname = nickname;
    }

    public static User guest(String nickname) {
        return new User(UserType.GUEST, null, null, nickname);
    }

    public static User member(String email, String passwordHash, String nickname) {
        return new User(UserType.MEMBER, email, passwordHash, nickname);
    }

    // 게스트가 가입하면 같은 행을 회원으로 바꿔요. 번호가 그대로라 전적도 그대로 남아요
    public void becomeMember(String email, String passwordHash, String nickname) {
        this.type = UserType.MEMBER;
        this.email = email;
        this.passwordHash = passwordHash;
        this.nickname = nickname;
    }

    public boolean isGuest() {
        return type == UserType.GUEST;
    }

    public Long getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public String getNickname() {
        return nickname;
    }
}
