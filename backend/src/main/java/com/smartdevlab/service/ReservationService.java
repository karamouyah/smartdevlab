package com.smartdevlab.service;

import com.smartdevlab.domain.*;
import com.smartdevlab.domain.enums.*;
import com.smartdevlab.repository.*;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReservationService {

    private final UserAccountRepository userRepo;
    private final LabResourceRepository resourceRepo;
    private final SoftwareImageRepository imageRepo;
    private final ReservationRepository reservationRepo;
    private final ComputeSessionRepository sessionRepo;
    private final EquipmentLoanRepository loanRepo;
    private final QuotaTransactionRepository quotaRepo;

    public ReservationService(
            UserAccountRepository userRepo,
            LabResourceRepository resourceRepo,
            SoftwareImageRepository imageRepo,
            ReservationRepository reservationRepo,
            ComputeSessionRepository sessionRepo,
            EquipmentLoanRepository loanRepo,
            QuotaTransactionRepository quotaRepo) {
        this.userRepo = userRepo;
        this.resourceRepo = resourceRepo;
        this.imageRepo = imageRepo;
        this.reservationRepo = reservationRepo;
        this.sessionRepo = sessionRepo;
        this.loanRepo = loanRepo;
        this.quotaRepo = quotaRepo;
    }

    @Transactional
    public ComputeSession reserveCompute(UUID studentId, UUID resourceId, UUID imageId,
                                         Instant startAt, Instant endAt) {
        validateTimeWindow(startAt, endAt);

        UserAccount student = lockStudentAndEnsureUnblocked(studentId);
        LabResource resource = lockAvailableResource(resourceId, ResourceCategory.COMPUTE);

        SoftwareImage image = imageRepo.findById(imageId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Software image not found"));
        if (!image.isActive()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Selected software image is disabled");
        }

        ensureNoOverlap(resource.getId(), startAt, endAt);

        double hours = round2(Duration.between(startAt, endAt).toMinutes() / 60.0);
        if (hours <= 0.0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Duration must be at least 1 minute");
        }
        if (student.getHourQuota() < hours) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "Insufficient hour quota: required " + hours + "h, available " + student.getHourQuota() + "h");
        }

        // Freeze quota hours atomically on reservation
        student.setHourQuota(round2(student.getHourQuota() - hours));
        userRepo.save(student);

        Reservation reservation = reservationRepo.save(
                new Reservation(student, resource, image, startAt, endAt, hours));
        quotaRepo.save(new QuotaTransaction(student, -hours, QuotaReason.FREEZE,
                "Frozen for compute slot on " + resource.getName()));

        return sessionRepo.save(new ComputeSession(reservation));
    }

    @Transactional
    public EquipmentLoan reserveEquipment(UUID studentId, UUID resourceId, Instant startAt, Instant endAt) {
        validateTimeWindow(startAt, endAt);

        UserAccount student = lockStudentAndEnsureUnblocked(studentId);
        LabResource resource = lockAvailableResource(resourceId, ResourceCategory.EQUIPMENT);
        ensureNoOverlap(resource.getId(), startAt, endAt);

        Reservation reservation = reservationRepo.save(
                new Reservation(student, resource, null, startAt, endAt, 0.0));

        String qrToken = "SDL-QR-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        return loanRepo.save(new EquipmentLoan(reservation, qrToken, endAt));
    }

    @Transactional
    public Reservation cancelReservation(UUID studentId, UUID reservationId) {
        Reservation reservation = reservationRepo.findById(reservationId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Reservation not found"));
        if (!reservation.getStudent().getId().equals(studentId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Cannot cancel another student's reservation");
        }
        if (reservation.getStatus() != ReservationStatus.RESERVED) {
            throw new ApiException(HttpStatus.CONFLICT, "Only RESERVED bookings can be cancelled");
        }

        reservation.setStatus(ReservationStatus.CANCELLED);
        if (reservation.getFrozenHours() > 0) {
            UserAccount student = userRepo.findByIdForUpdate(studentId).orElseThrow();
            student.setHourQuota(round2(student.getHourQuota() + reservation.getFrozenHours()));
            userRepo.save(student);
            quotaRepo.save(new QuotaTransaction(student, reservation.getFrozenHours(), QuotaReason.RELEASE,
                    "Released from cancelled reservation on " + reservation.getResource().getName()));
        }
        return reservationRepo.save(reservation);
    }

    public List<Reservation> listStudentReservations(UUID studentId) {
        return reservationRepo.findByStudentIdOrderByStartAtDesc(studentId);
    }

    private UserAccount lockStudentAndEnsureUnblocked(UUID studentId) {
        UserAccount student = userRepo.findByIdForUpdate(studentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Student not found"));
        if (student.isBlocked()) {
            throw new ApiException(HttpStatus.FORBIDDEN,
                    "Account blocked due to unreturned equipment. Return overdue hardware first.");
        }
        return student;
    }

    private LabResource lockAvailableResource(UUID resourceId, ResourceCategory expectedCategory) {
        LabResource resource = resourceRepo.findByIdForUpdate(resourceId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Resource not found"));
        if (resource.getCategory() != expectedCategory) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Resource category mismatch");
        }
        if (resource.getStatus() == ResourceStatus.MAINTENANCE) {
            throw new ApiException(HttpStatus.CONFLICT, "Resource is isolated for maintenance");
        }
        return resource;
    }

    private void ensureNoOverlap(UUID resourceId, Instant startAt, Instant endAt) {
        long overlaps = reservationRepo.countOverlapping(
                resourceId, startAt, endAt, ReservationStatus.RESERVED, ReservationStatus.ACTIVE);
        if (overlaps > 0) {
            throw new ApiException(HttpStatus.CONFLICT, "Resource is already reserved during the requested time slot");
        }
    }

    private void validateTimeWindow(Instant startAt, Instant endAt) {
        if (startAt == null || endAt == null || !endAt.isAfter(startAt)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "endAt must be strictly after startAt");
        }
    }

    private double round2(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}
