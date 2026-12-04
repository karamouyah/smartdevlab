package com.smartdevlab.service;

import com.smartdevlab.domain.ComputeSession;
import com.smartdevlab.domain.LabResource;
import com.smartdevlab.domain.Reservation;
import com.smartdevlab.domain.enums.ReservationStatus;
import com.smartdevlab.domain.enums.ResourceCategory;
import com.smartdevlab.domain.enums.ResourceStatus;
import com.smartdevlab.domain.enums.SessionStatus;
import com.smartdevlab.integration.OrchestratorAdapter;
import com.smartdevlab.repository.ComputeSessionRepository;
import com.smartdevlab.repository.LabResourceRepository;
import com.smartdevlab.repository.ReservationRepository;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SessionOrchestrationService {

    private final ReservationRepository reservationRepo;
    private final ComputeSessionRepository sessionRepo;
    private final LabResourceRepository resourceRepo;
    private final OrchestratorAdapter orchestrator;

    public SessionOrchestrationService(
            ReservationRepository reservationRepo,
            ComputeSessionRepository sessionRepo,
            LabResourceRepository resourceRepo,
            OrchestratorAdapter orchestrator) {
        this.reservationRepo = reservationRepo;
        this.sessionRepo = sessionRepo;
        this.resourceRepo = resourceRepo;
        this.orchestrator = orchestrator;
    }

    @Transactional
    public int deployDueComputeSessions(Instant now) {
        List<Reservation> due = reservationRepo.findDueByCategoryAndStatus(
                ResourceCategory.COMPUTE, ReservationStatus.RESERVED, now);
        int deployed = 0;
        for (Reservation r : due) {
            if (r.getResource().getStatus() == ResourceStatus.MAINTENANCE) {
                continue;
            }
            deploySession(r, now);
            deployed++;
        }
        return deployed;
    }

    @Transactional
    public ComputeSession deployNow(UUID reservationId) {
        Reservation reservation = reservationRepo.findById(reservationId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Reservation not found"));
        if (reservation.getStatus() != ReservationStatus.RESERVED) {
            throw new ApiException(HttpStatus.CONFLICT, "Reservation is not in RESERVED state");
        }
        if (reservation.getResource().getStatus() == ResourceStatus.MAINTENANCE) {
            throw new ApiException(HttpStatus.CONFLICT, "Node is isolated for maintenance");
        }
        return deploySession(reservation, Instant.now());
    }

    @Transactional
    public ComputeSession completeSession(UUID sessionId) {
        ComputeSession session = sessionRepo.findById(sessionId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Session not found"));
        if (session.getStatus() != SessionStatus.RUNNING) {
            throw new ApiException(HttpStatus.CONFLICT, "Session is not RUNNING");
        }
        if (session.getContainerId() != null) {
            orchestrator.stopContainer(session.getContainerId());
        }
        session.setStatus(SessionStatus.STOPPED);
        session.setEndedAt(Instant.now());

        Reservation reservation = session.getReservation();
        reservation.setStatus(ReservationStatus.COMPLETED);
        reservationRepo.save(reservation);

        LabResource node = reservation.getResource();
        if (node.getStatus() != ResourceStatus.MAINTENANCE) {
            node.setStatus(ResourceStatus.AVAILABLE);
            resourceRepo.save(node);
        }
        return sessionRepo.save(session);
    }

    public List<ComputeSession> listStudentSessions(UUID studentId) {
        return sessionRepo.findByReservationStudentIdOrderByStartedAtDesc(studentId);
    }

    private ComputeSession deploySession(Reservation reservation, Instant now) {
        ComputeSession session = sessionRepo.findByReservationId(reservation.getId())
                .orElseGet(() -> new ComputeSession(reservation));

        OrchestratorAdapter.DeploymentResult deployed = orchestrator.deployContainer(
                reservation.getResource(), reservation.getImage(), reservation.getStudent().getEmail());

        session.setContainerId(deployed.containerId());
        session.setSshHost(deployed.sshHost());
        session.setSshUsername(deployed.sshUsername());
        session.setSshPassword(deployed.sshPassword());
        session.setWebUrl(deployed.webUrl());
        session.setStatus(SessionStatus.RUNNING);
        session.setStartedAt(now);

        reservation.setStatus(ReservationStatus.ACTIVE);
        reservationRepo.save(reservation);

        LabResource node = reservation.getResource();
        node.setStatus(ResourceStatus.IN_USE);
        resourceRepo.save(node);

        return sessionRepo.save(session);
    }
}
