package com.smartdevlab.service;

import com.smartdevlab.domain.*;
import com.smartdevlab.domain.enums.QuotaReason;
import com.smartdevlab.domain.enums.ReservationStatus;
import com.smartdevlab.domain.enums.ResourceStatus;
import com.smartdevlab.integration.SmartLockerGateway;
import com.smartdevlab.repository.*;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class LockerLoanService {

    private final EquipmentLoanRepository loanRepo;
    private final ReservationRepository reservationRepo;
    private final LabResourceRepository resourceRepo;
    private final UserAccountRepository userRepo;
    private final QuotaTransactionRepository quotaRepo;
    private final SmartLockerGateway lockerGateway;
    private final double overduePenaltyHours;

    public LockerLoanService(
            EquipmentLoanRepository loanRepo,
            ReservationRepository reservationRepo,
            LabResourceRepository resourceRepo,
            UserAccountRepository userRepo,
            QuotaTransactionRepository quotaRepo,
            SmartLockerGateway lockerGateway,
            @Value("${smartdevlab.locker.overdue-penalty-hours:5.0}") double overduePenaltyHours) {
        this.loanRepo = loanRepo;
        this.reservationRepo = reservationRepo;
        this.resourceRepo = resourceRepo;
        this.userRepo = userRepo;
        this.quotaRepo = quotaRepo;
        this.lockerGateway = lockerGateway;
        this.overduePenaltyHours = overduePenaltyHours;
    }

    @Transactional
    public EquipmentLoan scanQrAndUnlock(String qrToken) {
        EquipmentLoan loan = findByToken(qrToken);
        if (loan.getReturnedAt() != null) {
            throw new ApiException(HttpStatus.CONFLICT, "This equipment loan has already been returned");
        }
        if (loan.getReservation().getStatus() == ReservationStatus.CANCELLED) {
            throw new ApiException(HttpStatus.CONFLICT, "Reservation was cancelled");
        }
        if (loan.getCheckoutAt() != null) {
            throw new ApiException(HttpStatus.CONFLICT, "Equipment already checked out");
        }
        Integer doorId = loan.getReservation().getResource().getLockerDoorId();
        if (doorId != null) {
            lockerGateway.unlockDoor(doorId);
        }
        loan.setDoorUnlocked(true);
        return loanRepo.save(loan);
    }

    @Transactional
    public EquipmentLoan closeDoorAndStartLoan(String qrToken) {
        EquipmentLoan loan = findByToken(qrToken);
        if (!loan.isDoorUnlocked()) {
            throw new ApiException(HttpStatus.CONFLICT, "Scan QR code to unlock the locker door first");
        }
        if (loan.getCheckoutAt() != null) {
            throw new ApiException(HttpStatus.CONFLICT, "Loan countdown already started");
        }
        Integer doorId = loan.getReservation().getResource().getLockerDoorId();
        if (doorId != null) {
            lockerGateway.lockDoor(doorId);
        }
        loan.setDoorUnlocked(false);
        loan.setCheckoutAt(Instant.now());

        Reservation reservation = loan.getReservation();
        reservation.setStatus(ReservationStatus.ACTIVE);
        reservationRepo.save(reservation);

        LabResource eq = reservation.getResource();
        eq.setStatus(ResourceStatus.IN_USE);
        resourceRepo.save(eq);

        return loanRepo.save(loan);
    }

    @Transactional
    public EquipmentLoan validateReturn(String qrToken) {
        EquipmentLoan loan = findByToken(qrToken);
        if (loan.getCheckoutAt() == null) {
            throw new ApiException(HttpStatus.CONFLICT, "Equipment has not been checked out yet");
        }
        if (loan.getReturnedAt() != null) {
            throw new ApiException(HttpStatus.CONFLICT, "Equipment already returned");
        }

        Instant now = Instant.now();
        loan.setReturnedAt(now);
        loan.setDoorUnlocked(false);
        loanRepo.save(loan);

        Reservation reservation = loan.getReservation();
        reservation.setStatus(ReservationStatus.COMPLETED);
        reservationRepo.save(reservation);

        LabResource eq = reservation.getResource();
        if (eq.getStatus() != ResourceStatus.MAINTENANCE) {
            eq.setStatus(ResourceStatus.AVAILABLE);
            resourceRepo.save(eq);
        }

        // Unblock student once no overdue unreturned loans remain
        UserAccount student = userRepo.findByIdForUpdate(reservation.getStudent().getId()).orElseThrow();
        long remainingOverdue = loanRepo.countByReservationStudentIdAndCheckoutAtIsNotNullAndReturnedAtIsNullAndDueAtBefore(
                student.getId(), now);
        if (remainingOverdue == 0 && student.isBlocked()) {
            student.setBlocked(false);
            userRepo.save(student);
        }
        return loan;
    }

    @Transactional
    public int processOverdueLoans(Instant now) {
        List<EquipmentLoan> overdue = loanRepo.findOverdueUnpenalized(now);
        int count = 0;
        for (EquipmentLoan loan : overdue) {
            UserAccount student = userRepo.findByIdForUpdate(loan.getReservation().getStudent().getId()).orElseThrow();
            student.setBlocked(true);
            double newQuota = Math.max(0.0, Math.round((student.getHourQuota() - overduePenaltyHours) * 100.0) / 100.0);
            student.setHourQuota(newQuota);
            userRepo.save(student);

            quotaRepo.save(new QuotaTransaction(student, -overduePenaltyHours, QuotaReason.PENALTY,
                    "Overdue equipment penalty for " + loan.getReservation().getResource().getName()));

            loan.setPenaltyApplied(true);
            loan.setPenaltyHours(overduePenaltyHours);
            loanRepo.save(loan);
            count++;
        }
        return count;
    }

    public List<EquipmentLoan> listStudentLoans(UUID studentId) {
        return loanRepo.findByReservationStudentIdOrderByDueAtDesc(studentId);
    }

    public List<EquipmentLoan> listAllLoans() {
        return loanRepo.findAll();
    }

    private EquipmentLoan findByToken(String qrToken) {
        return loanRepo.findByQrToken(qrToken.trim())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Invalid smart locker QR token"));
    }
}
