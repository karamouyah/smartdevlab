package com.smartdevlab.domain;

import com.smartdevlab.domain.enums.ReservationStatus;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "reservations")
public class Reservation {

    @Id
    private UUID id;

    @ManyToOne(optional = false, fetch = FetchType.EAGER)
    @JoinColumn(name = "student_id", nullable = false)
    private UserAccount student;

    @ManyToOne(optional = false, fetch = FetchType.EAGER)
    @JoinColumn(name = "resource_id", nullable = false)
    private LabResource resource;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "image_id")
    private SoftwareImage image;

    @Column(nullable = false)
    private Instant startAt;

    @Column(nullable = false)
    private Instant endAt;

    @Column(nullable = false)
    private double frozenHours;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private ReservationStatus status;

    public Reservation() {}

    public Reservation(UserAccount student, LabResource resource, SoftwareImage image,
                       Instant startAt, Instant endAt, double frozenHours) {
        this.id = UUID.randomUUID();
        this.student = student;
        this.resource = resource;
        this.image = image;
        this.startAt = startAt;
        this.endAt = endAt;
        this.frozenHours = frozenHours;
        this.status = ReservationStatus.RESERVED;
    }

    public UUID getId() { return id; }
    public UserAccount getStudent() { return student; }
    public LabResource getResource() { return resource; }
    public SoftwareImage getImage() { return image; }
    public Instant getStartAt() { return startAt; }
    public Instant getEndAt() { return endAt; }
    public double getFrozenHours() { return frozenHours; }
    public void setFrozenHours(double frozenHours) { this.frozenHours = frozenHours; }
    public ReservationStatus getStatus() { return status; }
    public void setStatus(ReservationStatus status) { this.status = status; }
}
