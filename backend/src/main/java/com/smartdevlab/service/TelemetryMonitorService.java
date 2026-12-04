package com.smartdevlab.service;

import com.smartdevlab.domain.ComputeSession;
import com.smartdevlab.domain.LabResource;
import com.smartdevlab.domain.Reservation;
import com.smartdevlab.domain.TelemetryLog;
import com.smartdevlab.domain.enums.ReservationStatus;
import com.smartdevlab.domain.enums.ResourceStatus;
import com.smartdevlab.domain.enums.SessionStatus;
import com.smartdevlab.integration.OrchestratorAdapter;
import com.smartdevlab.repository.ComputeSessionRepository;
import com.smartdevlab.repository.LabResourceRepository;
import com.smartdevlab.repository.ReservationRepository;
import com.smartdevlab.repository.TelemetryLogRepository;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TelemetryMonitorService {

    private final ComputeSessionRepository sessionRepo;
    private final TelemetryLogRepository telemetryRepo;
    private final ReservationRepository reservationRepo;
    private final LabResourceRepository resourceRepo;
    private final OrchestratorAdapter orchestrator;
    private final double overheatThresholdC;
    private final long overheatDurationSeconds;

    public TelemetryMonitorService(
            ComputeSessionRepository sessionRepo,
            TelemetryLogRepository telemetryRepo,
            ReservationRepository reservationRepo,
            LabResourceRepository resourceRepo,
            OrchestratorAdapter orchestrator,
            @Value("${smartdevlab.monitoring.overheat-threshold-c:85.0}") double overheatThresholdC,
            @Value("${smartdevlab.monitoring.overheat-duration-seconds:300}") long overheatDurationSeconds) {
        this.sessionRepo = sessionRepo;
        this.telemetryRepo = telemetryRepo;
        this.reservationRepo = reservationRepo;
        this.resourceRepo = resourceRepo;
        this.orchestrator = orchestrator;
        this.overheatThresholdC = overheatThresholdC;
        this.overheatDurationSeconds = overheatDurationSeconds;
    }

    public record TelemetryOutcome(ComputeSession session, TelemetryLog log, boolean interrupted, String reason) {}

    @Transactional
    public TelemetryOutcome ingest(UUID sessionId, double cpuPct, int gpuMemMb, int gpuMemLimitMb,
                                   double tempC, boolean crashed, Instant timestamp) {
        ComputeSession session = sessionRepo.findById(sessionId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Compute session not found"));
        if (session.getStatus() != SessionStatus.RUNNING) {
            throw new ApiException(HttpStatus.CONFLICT, "Session is not RUNNING");
        }

        Instant now = timestamp != null ? timestamp : Instant.now();
        TelemetryLog savedLog = telemetryRepo.save(
                new TelemetryLog(session, cpuPct, gpuMemMb, gpuMemLimitMb, tempC, crashed, now));

        String faultReason = evaluateFault(session, gpuMemMb, gpuMemLimitMb, tempC, crashed, now);
        if (faultReason != null) {
            interruptSession(session, faultReason, now);
            return new TelemetryOutcome(session, savedLog, true, faultReason);
        }

        sessionRepo.save(session);
        return new TelemetryOutcome(session, savedLog, false, null);
    }

    public List<TelemetryLog> recentLogs(UUID sessionId) {
        return telemetryRepo.findTop30BySessionIdOrderByRecordedAtDesc(sessionId);
    }

    private String evaluateFault(ComputeSession session, int gpuMemMb, int gpuMemLimitMb,
                                 double tempC, boolean crashed, Instant now) {
        if (crashed) {
            return "Application process crashed unexpectedly inside container.";
        }
        if (gpuMemMb > gpuMemLimitMb) {
            return "Allocated GPU/RAM memory exceeded (" + gpuMemMb + " MB > " + gpuMemLimitMb + " MB limit).";
        }
        if (tempC >= overheatThresholdC) {
            if (session.getOverheatSince() == null) {
                session.setOverheatSince(now);
                return null;
            }
            long overheatedSecs = Duration.between(session.getOverheatSince(), now).getSeconds();
            if (overheatedSecs >= overheatDurationSeconds) {
                return "Server overheating (" + tempC + "°C >= " + overheatThresholdC
                        + "°C) sustained for " + overheatedSecs + "s (>= 5 minutes).";
            }
            return null;
        }
        session.setOverheatSince(null);
        return null;
    }

    private void interruptSession(ComputeSession session, String reason, Instant now) {
        if (session.getContainerId() != null) {
            orchestrator.stopContainer(session.getContainerId());
        }
        Reservation reservation = session.getReservation();
        LabResource node = reservation.getResource();

        String report = "[SmartDevLab Fault Report]\n"
                + "Timestamp: " + now + "\n"
                + "Node: " + node.getName() + " (" + node.getHardwareType() + ")\n"
                + "Container: " + session.getContainerId() + "\n"
                + "Reason: " + reason + "\n"
                + "Action: Session cleanly interrupted and compute node released.";

        session.setStatus(SessionStatus.FAULT_INTERRUPTED);
        session.setErrorLog(report);
        session.setEndedAt(now);
        sessionRepo.save(session);

        reservation.setStatus(ReservationStatus.INTERRUPTED);
        reservationRepo.save(reservation);

        if (node.getStatus() != ResourceStatus.MAINTENANCE) {
            node.setStatus(ResourceStatus.AVAILABLE);
            resourceRepo.save(node);
        }
    }
}
