package com.smartdevlab.repository;

import com.smartdevlab.domain.TelemetryLog;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TelemetryLogRepository extends JpaRepository<TelemetryLog, UUID> {
    List<TelemetryLog> findTop30BySessionIdOrderByRecordedAtDesc(UUID sessionId);
    Optional<TelemetryLog> findTop1BySessionReservationResourceIdOrderByRecordedAtDesc(UUID resourceId);
}
