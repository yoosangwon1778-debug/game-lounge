package com.gamelounge.game.omok;

import com.gamelounge.game.EndReason;
import com.gamelounge.game.GameResult;
import com.gamelounge.game.GameRule;
import com.gamelounge.game.GameType;
import com.gamelounge.game.IllegalMoveException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedList;
import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/**
 * 오목 규칙. 화면의 board.js를 Java로 옮긴 것이에요.
 * 15줄 판에서 흑(0번 자리)이 먼저 두고, 다섯 알 이상을 먼저 이으면 이겨요.
 * 3-3이나 4-4 같은 금수는 없어요.
 */
@Component
public class OmokRule implements GameRule<OmokState, Stone> {

    static final int SIZE = 15;
    private static final int EMPTY = -1;

    private record Direction(int dr, int dc, String name) {
    }

    private static final List<Direction> DIRECTIONS = List.of(
            new Direction(0, 1, "가로"),
            new Direction(1, 0, "세로"),
            new Direction(1, 1, "대각선"),
            new Direction(1, -1, "대각선"));

    @Override
    public GameType type() {
        return GameType.OMOK;
    }

    @Override
    public OmokState init() {
        return new OmokState(List.of(), null);
    }

    @Override
    public Stone parse(JsonNode json) {
        JsonNode r = json == null ? null : json.get("r");
        JsonNode c = json == null ? null : json.get("c");
        if (r == null || c == null || !r.isInt() || !c.isInt()) {
            throw new IllegalMoveException("돌을 놓을 자리가 올바르지 않아요");
        }
        return new Stone(r.intValue(), c.intValue());
    }

    @Override
    public int turn(OmokState state) {
        return state.moves().size() % 2;
    }

    @Override
    public OmokState apply(OmokState state, Stone stone) {
        if (result(state).isPresent()) {
            throw new IllegalMoveException("이미 끝난 판이에요");
        }
        if (!inside(stone.r(), stone.c())) {
            throw new IllegalMoveException("판 밖에는 둘 수 없어요");
        }
        if (state.moves().contains(stone)) {
            throw new IllegalMoveException("이미 돌이 있는 자리예요");
        }
        List<Stone> moves = new ArrayList<>(state.moves());
        moves.add(stone);
        return new OmokState(List.copyOf(moves), findWin(moves));
    }

    @Override
    public Optional<GameResult> result(OmokState state) {
        if (state.win() != null) {
            int lastSeat = (state.moves().size() - 1) % 2; // 마지막에 둔 사람이 이겨요
            return Optional.of(new GameResult(lastSeat, EndReason.FIVE));
        }
        if (state.moves().size() == SIZE * SIZE) {
            return Optional.of(new GameResult(null, EndReason.BOARD_FULL));
        }
        return Optional.empty();
    }

    @Override
    public Object view(OmokState state, int seat) {
        return state; // 오목은 숨길 것이 없어요
    }

    // 마지막 돌에서 양쪽으로 같은 색이 몇 개 이어지는지 네 방향을 세어 봐요
    private WinLine findWin(List<Stone> moves) {
        int[][] board = toBoard(moves);
        Stone last = moves.getLast();
        int color = board[last.r()][last.c()];
        for (Direction d : DIRECTIONS) {
            LinkedList<Stone> cells = new LinkedList<>();
            cells.add(last);
            for (int r = last.r() + d.dr(), c = last.c() + d.dc();
                 inside(r, c) && board[r][c] == color; r += d.dr(), c += d.dc()) {
                cells.addLast(new Stone(r, c));
            }
            for (int r = last.r() - d.dr(), c = last.c() - d.dc();
                 inside(r, c) && board[r][c] == color; r -= d.dr(), c -= d.dc()) {
                cells.addFirst(new Stone(r, c));
            }
            if (cells.size() >= 5) {
                return new WinLine(List.copyOf(cells), d.name());
            }
        }
        return null;
    }

    private int[][] toBoard(List<Stone> moves) {
        int[][] board = new int[SIZE][SIZE];
        for (int[] row : board) {
            Arrays.fill(row, EMPTY);
        }
        for (int i = 0; i < moves.size(); i++) {
            board[moves.get(i).r()][moves.get(i).c()] = i % 2;
        }
        return board;
    }

    private boolean inside(int r, int c) {
        return r >= 0 && r < SIZE && c >= 0 && c < SIZE;
    }
}
