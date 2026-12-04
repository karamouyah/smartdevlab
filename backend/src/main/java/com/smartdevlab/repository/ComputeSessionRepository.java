package com.smartdevlab.repository;

import com.smartdevlab.domain.ComputeSession;
import com.smartdevlab.domain.enums.SessionStatus;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ComputeSessionRepository extends JpaRepository<ComputeSession, UUID> {
    Optional<ComputeSession> findByReservationId(UUID reservationId);
    List<ComputeSession> findByReservationStudentIdOrderByStartedAtDesc(UUID studentId);
    List<ComputeSession> findByStatus(SessionStatus status);
}
