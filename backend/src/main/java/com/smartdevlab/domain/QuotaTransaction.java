package com.smartdevlab.domain;

import com.smartdevlab.domain.enums.QuotaReason;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "quota_transactions")
public class QuotaTransaction {

    @Id
    private UUID id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private UserAccount user;

    @Column(nullable = false)
    private double deltaHours;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 64)
    private QuotaReason reason;

    @Column(length = 255)
    private String note;

    @Column(nullable = false)
    private Instant createdAt;

    public QuotaTransaction() {}

    public QuotaTransaction(UserAccount user, double deltaHours, QuotaReason reason, String note) {
        this.id = UUID.randomUUID();
        this.user = user;
        this.deltaHours = deltaHours;
        this.reason = reason;
        this.note = note;
        this.createdAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UserAccount getUser() { return user; }
    public double getDeltaHours() { return deltaHours; }
    public QuotaReason getReason() { return reason; }
    public String getNote() { return note; }
    public Instant getCreatedAt() { return createdAt; }
}
