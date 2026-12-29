package com.gamelounge.room;

// 방에서 무언가 바뀌었다는 알림. 저장이 끝난 뒤 RoomBroadcaster가 받아서 두 사람에게 보내요
public record RoomChanged(String code) {
}
