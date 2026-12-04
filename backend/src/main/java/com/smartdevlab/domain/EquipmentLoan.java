package com.smartdevlab.domain;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "equipment_loans")
public class EquipmentLoan {

    @Id
    private UUID id;

    @OneToOne(optional = false, fetch = FetchType.EAGER)
    @JoinColumn(name = "reservation_id", nullable = false, unique = true)
    private Reservation reservation;

    @Column(nullable = false, unique = true, length = 120)
    private String qrToken;

    @Column(nullable = false)
    private boolean doorUnlocked;

    private Instant checkoutAt;

    @Column(nullable = false)
    private Instant dueAt;

    private Instant returnedAt;

    @Column(nullable = false)
    private boolean penaltyApplied;

    @Column(nullable = false)
    private double penaltyHours;

    public EquipmentLoan() {}

    public EquipmentLoan(Reservation reservation, String qrToken, Instant dueAt) {
        this.id = UUID.randomUUID();
        this.reservation = reservation;
        this.qrToken = qrToken;
        this.doorUnlocked = false;
        this.dueAt = dueAt;
        this.penaltyApplied = false;
        this.penaltyHours = 0.0;
    }

    public UUID getId() { return id; }
    public Reservation getReservation() { return reservation; }
    public String getQrToken() { return qrToken; }
    public boolean isDoorUnlocked() { return doorUnlocked; }
    public void setDoorUnlocked(boolean doorUnlocked) { this.doorUnlocked = doorUnlocked; }
    public Instant getCheckoutAt() { return checkoutAt; }
    public void setCheckoutAt(Instant checkoutAt) { this.checkoutAt = checkoutAt; }
    public Instant getDueAt() { return dueAt; }
    public Instant getReturnedAt() { return returnedAt; }
    public void setReturnedAt(Instant returnedAt) { this.returnedAt = returnedAt; }
    public boolean isPenaltyApplied() { return penaltyApplied; }
    public void setPenaltyApplied(boolean penaltyApplied) { this.penaltyApplied = penaltyApplied; }
    public double getPenaltyHours() { return penaltyHours; }
    public void setPenaltyHours(double penaltyHours) { this.penaltyHours = penaltyHours; }
}
