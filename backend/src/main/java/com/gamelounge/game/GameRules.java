package com.gamelounge.game;

import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;

// 스프링이 찾은 GameRule들을 모아 두고, 게임 종류로 꺼내 줘요
@Component
public class GameRules {

    private final Map<GameType, GameRule<?, ?>> rules = new EnumMap<>(GameType.class);

    public GameRules(List<GameRule<?, ?>> found) {
        for (GameRule<?, ?> rule : found) {
            rules.put(rule.type(), rule);
        }
    }

    // 상태와 수의 타입은 같은 규칙 안에서만 오가므로 Object로 다뤄도 안전해요
    @SuppressWarnings("unchecked")
    public GameRule<Object, Object> get(GameType type) {
        return (GameRule<Object, Object>) rules.get(type);
    }
}
