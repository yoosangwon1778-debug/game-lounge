package com.gamelounge.room;

import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface RoomRepository extends JpaRepository<Room, Long> {

    Optional<Room> findByCode(String code);

    // SELECT ... FOR UPDATE. 두 사람이 동시에 들어오거나 준비를 눌러도 하나씩 처리해요
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from Room r where r.code = :code")
    Optional<Room> findByCodeForUpdate(String code);

    @Modifying
    @Query("update Room r set r.hostId = :memberId where r.hostId = :guestId and (r.opponentId is null or r.opponentId <> :memberId)")
    void moveHost(Long guestId, Long memberId);

    @Modifying
    @Query("update Room r set r.opponentId = :memberId where r.opponentId = :guestId and r.hostId <> :memberId")
    void moveOpponent(Long guestId, Long memberId);
}
