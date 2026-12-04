package com.smartdevlab.domain;

import com.smartdevlab.domain.enums.SessionStatus;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "compute_sessions")
public class ComputeSession {

    @Id
    private UUID id;

    @OneToOne(optional = false, fetch = FetchType.EAGER)
    @JoinColumn(name = "reservation_id", nullable = false, unique = true)
    private Reservation reservation;

    @Column(length = 120)
    private String containerId;

    @Column(length = 160)
    private String sshHost;

    @Column(length = 80)
    private String sshUsername;

    @Column(length = 120)
    private String sshPassword;

    @Column(length = 255)
    private String webUrl;

    private Instant overheatSince;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private SessionStatus status;

    @Column(columnDefinition = "TEXT")
    private String errorLog;

    private Instant startedAt;
    private Instant endedAt;

    public ComputeSession() {}

    public ComputeSession(Reservation reservation) {
        this.id = UUID.randomUUID();
        this.reservation = reservation;
        this.status = SessionStatus.PENDING;
    }

    public UUID getId() { return id; }
    public Reservation getReservation() { return reservation; }
    public String getContainerId() { return containerId; }
    public void setContainerId(String containerId) { this.containerId = containerId; }
    public String getSshHost() { return sshHost; }
    public void setSshHost(String sshHost) { this.sshHost = sshHost; }
    public String getSshUsername() { return sshUsername; }
    public void setSshUsername(String sshUsername) { this.sshUsername = sshUsername; }
    public String getSshPassword() { return sshPassword; }
    public void setSshPassword(String sshPassword) { this.sshPassword = sshPassword; }
    public String getWebUrl() { return webUrl; }
    public void setWebUrl(String webUrl) { this.webUrl = webUrl; }
    public Instant getOverheatSince() { return overheatSince; }
    public void setOverheatSince(Instant overheatSince) { this.overheatSince = overheatSince; }
    public SessionStatus getStatus() { return status; }
    public void setStatus(SessionStatus status) { this.status = status; }
    public String getErrorLog() { return errorLog; }
    public void setErrorLog(String errorLog) { this.errorLog = errorLog; }
    public Instant getStartedAt() { return startedAt; }
    public void setStartedAt(Instant startedAt) { this.startedAt = startedAt; }
    public Instant getEndedAt() { return endedAt; }
    public void setEndedAt(Instant endedAt) { this.endedAt = endedAt; }
}
