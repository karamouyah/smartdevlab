package com.smartdevlab.repository;

import com.smartdevlab.domain.Reservation;
import com.smartdevlab.domain.enums.ReservationStatus;
import com.smartdevlab.domain.enums.ResourceCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface ReservationRepository extends JpaRepository<Reservation, UUID> {

    List<Reservation> findByStudentIdOrderByStartAtDesc(UUID studentId);

    @Query("""
        SELECT COUNT(r) FROM Reservation r
        WHERE r.resource.id = :resourceId
          AND r.status IN (:reservedStatus, :activeStatus)
          AND r.startAt < :endAt
          AND r.endAt > :startAt
        """)
    long countOverlapping(
        @Param("resourceId") UUID resourceId,
        @Param("startAt") Instant startAt,
        @Param("endAt") Instant endAt,
        @Param("reservedStatus") ReservationStatus reservedStatus,
        @Param("activeStatus") ReservationStatus activeStatus
    );

    @Query("""
        SELECT r FROM Reservation r
        WHERE r.resource.category = :category
          AND r.status = :status
          AND r.startAt <= :now
        """)
    List<Reservation> findDueByCategoryAndStatus(
        @Param("category") ResourceCategory category,
        @Param("status") ReservationStatus status,
        @Param("now") Instant now
    );
}
