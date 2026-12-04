package com.smartdevlab.domain;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "telemetry_logs")
public class TelemetryLog {

    @Id
    private UUID id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "session_id", nullable = false)
    private ComputeSession session;

    @Column(nullable = false)
    private double cpuPct;

    @Column(nullable = false)
    private int gpuMemMb;

    @Column(nullable = false)
    private int gpuMemLimitMb;

    @Column(nullable = false)
    private double tempC;

    @Column(nullable = false)
    private boolean crashed;

    @Column(nullable = false)
    private Instant recordedAt;

    public TelemetryLog() {}

    public TelemetryLog(ComputeSession session, double cpuPct, int gpuMemMb, int gpuMemLimitMb,
                        double tempC, boolean crashed, Instant recordedAt) {
        this.id = UUID.randomUUID();
        this.session = session;
        this.cpuPct = cpuPct;
        this.gpuMemMb = gpuMemMb;
        this.gpuMemLimitMb = gpuMemLimitMb;
        this.tempC = tempC;
        this.crashed = crashed;
        this.recordedAt = recordedAt != null ? recordedAt : Instant.now();
    }

    public UUID getId() { return id; }
    public ComputeSession getSession() { return session; }
    public double getCpuPct() { return cpuPct; }
    public int getGpuMemMb() { return gpuMemMb; }
    public int getGpuMemLimitMb() { return gpuMemLimitMb; }
    public double getTempC() { return tempC; }
    public boolean isCrashed() { return crashed; }
    public Instant getRecordedAt() { return recordedAt; }
}
