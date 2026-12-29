CREATE TABLE users
(
    id            BIGINT       NOT NULL AUTO_INCREMENT,
    type          VARCHAR(10)  NOT NULL, -- GUEST, MEMBER
    email         VARCHAR(255) NULL,     -- 게스트는 비어 있어요
    password_hash VARCHAR(100) NULL,
    nickname      VARCHAR(50)  NOT NULL,
    created_at    DATETIME(6)  NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_users_email UNIQUE (email)
);
