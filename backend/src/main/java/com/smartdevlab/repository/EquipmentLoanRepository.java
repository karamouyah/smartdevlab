package com.smartdevlab.repository;

import com.smartdevlab.domain.EquipmentLoan;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface EquipmentLoanRepository extends JpaRepository<EquipmentLoan, UUID> {
    Optional<EquipmentLoan> findByQrToken(String qrToken);
    Optional<EquipmentLoan> findByReservationId(UUID reservationId);
    List<EquipmentLoan> findByReservationStudentIdOrderByDueAtDesc(UUID studentId);

    @Query("""
        SELECT l FROM EquipmentLoan l
        WHERE l.checkoutAt IS NOT NULL
          AND l.returnedAt IS NULL
          AND l.dueAt < :now
          AND l.penaltyApplied = false
        """)
    List<EquipmentLoan> findOverdueUnpenalized(@Param("now") Instant now);

    long countByReservationStudentIdAndCheckoutAtIsNotNullAndReturnedAtIsNullAndDueAtBefore(
        UUID studentId, Instant now);
}
