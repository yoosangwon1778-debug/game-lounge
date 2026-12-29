CREATE TABLE rooms
(
    id             BIGINT      NOT NULL AUTO_INCREMENT,
    code           VARCHAR(32) NOT NULL,
    game           VARCHAR(20) NOT NULL,
    host_id        BIGINT      NOT NULL,
    opponent_id    BIGINT      NULL,
    host_ready     BOOLEAN     NOT NULL,
    opponent_ready BOOLEAN     NOT NULL,
    created_at     DATETIME(6) NOT NULL,
    expires_at     DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_rooms_code UNIQUE (code),
    CONSTRAINT fk_rooms_host FOREIGN KEY (host_id) REFERENCES users (id),
    CONSTRAINT fk_rooms_opponent FOREIGN KEY (opponent_id) REFERENCES users (id)
);

CREATE TABLE matches
(
    id          BIGINT      NOT NULL AUTO_INCREMENT,
    room_id     BIGINT      NOT NULL,
    game        VARCHAR(20) NOT NULL,
    status      VARCHAR(10) NOT NULL, -- PLAYING, FINISHED, VOID
    deadline_at DATETIME(6) NOT NULL, -- 지금 차례인 사람의 마감 시각
    winner_seat INT         NULL,     -- 비어 있으면 무승부, 무효 또는 진행 중
    end_reason  VARCHAR(20) NULL,
    started_at  DATETIME(6) NOT NULL,
    ended_at    DATETIME(6) NULL,
    PRIMARY KEY (id),
    INDEX idx_matches_room (room_id, id),
    INDEX idx_matches_status (status),
    CONSTRAINT fk_matches_room FOREIGN KEY (room_id) REFERENCES rooms (id)
);

CREATE TABLE match_players
(
    match_id BIGINT NOT NULL,
    seat     INT    NOT NULL, -- 오목은 0이 흑(선공), 1이 백
    user_id  BIGINT NOT NULL,
    PRIMARY KEY (match_id, seat),
    INDEX idx_match_players_user (user_id, match_id),
    CONSTRAINT fk_match_players_match FOREIGN KEY (match_id) REFERENCES matches (id),
    CONSTRAINT fk_match_players_user FOREIGN KEY (user_id) REFERENCES users (id)
);

-- (match_id, ply)가 기본 키라서 같은 번호의 수는 두 번 저장되지 않아요
CREATE TABLE moves
(
    match_id  BIGINT      NOT NULL,
    ply       INT         NOT NULL, -- 0부터 세는 수 번호
    seat      INT         NOT NULL,
    action    JSON        NOT NULL, -- 게임마다 모양이 달라요. 오목은 {"r":7,"c":7}
    played_at DATETIME(6) NOT NULL,
    PRIMARY KEY (match_id, ply),
    CONSTRAINT fk_moves_match FOREIGN KEY (match_id) REFERENCES matches (id)
);
