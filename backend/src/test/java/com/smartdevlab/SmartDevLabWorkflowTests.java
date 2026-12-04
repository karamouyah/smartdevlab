package com.smartdevlab;

import static org.junit.jupiter.api.Assertions.*;

import com.smartdevlab.domain.ComputeSession;
import com.smartdevlab.domain.EquipmentLoan;
import com.smartdevlab.domain.LabResource;
import com.smartdevlab.domain.SoftwareImage;
import com.smartdevlab.domain.UserAccount;
import com.smartdevlab.domain.enums.ReservationStatus;
import com.smartdevlab.domain.enums.ResourceCategory;
import com.smartdevlab.domain.enums.ResourceStatus;
import com.smartdevlab.domain.enums.SessionStatus;
import com.smartdevlab.repository.LabResourceRepository;
import com.smartdevlab.repository.SoftwareImageRepository;
import com.smartdevlab.repository.UserAccountRepository;
import com.smartdevlab.service.*;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
class SmartDevLabWorkflowTests {

    @Autowired private UserAccountRepository userRepo;
    @Autowired private LabResourceRepository resourceRepo;
    @Autowired private SoftwareImageRepository imageRepo;
    @Autowired private ReservationService reservationService;
    @Autowired private SessionOrchestrationService orchestrationService;
    @Autowired private TelemetryMonitorService telemetryService;
    @Autowired private LockerLoanService lockerService;
    @Autowired private AdminQuotaService adminService;

    @Test
    void computeBookingDeploymentAndFiveMinuteOverheatCutoff() {
        UserAccount student = userRepo.findByEmailIgnoreCase("student@smartdevlab.edu").orElseThrow();
        double startingQuota = student.getHourQuota();
        LabResource gpu = resourceRepo.findByCategoryOrderByNameAsc(ResourceCategory.COMPUTE).getFirst();
        SoftwareImage image = imageRepo.findByActiveTrueOrderByNameAsc().getFirst();

        Instant start = Instant.now().plus(1, ChronoUnit.MINUTES);
        Instant end = start.plus(2, ChronoUnit.HOURS);

        ComputeSession pending = reservationService.reserveCompute(student.getId(), gpu.getId(), image.getId(), start, end);
        UserAccount afterFreeze = userRepo.findById(student.getId()).orElseThrow();
        assertEquals(startingQuota - 2.0, afterFreeze.getHourQuota(), 0.01);

        // Overlapping reservation must fail
        assertThrows(ApiException.class, () ->
                reservationService.reserveCompute(student.getId(), gpu.getId(), image.getId(), start, end));

        // Deploy container and verify SSH/Web credentials
        ComputeSession running = orchestrationService.deployNow(pending.getReservation().getId());
        assertEquals(SessionStatus.RUNNING, running.getStatus());
        assertNotNull(running.getSshPassword());
        assertNotNull(running.getWebUrl());

        // Overheating at t=0 does not interrupt immediately
        Instant t0 = Instant.now();
        var r1 = telemetryService.ingest(running.getId(), 80.0, 4000, 16000, 91.5, false, t0);
        assertFalse(r1.interrupted());

        // Overheating sustained >= 5 minutes cleanly interrupts session and releases node
        var r2 = telemetryService.ingest(running.getId(), 85.0, 4000, 16000, 92.0, false, t0.plusSeconds(305));
        assertTrue(r2.interrupted());
        assertEquals(SessionStatus.FAULT_INTERRUPTED, r2.session().getStatus());
        assertNotNull(r2.session().getErrorLog());
        assertEquals(ReservationStatus.INTERRUPTED, r2.session().getReservation().getStatus());
        assertEquals(ResourceStatus.AVAILABLE, resourceRepo.findById(gpu.getId()).orElseThrow().getStatus());
    }

    @Test
    void smartLockerQrCheckoutOverduePenaltyAndReturnUnblock() {
        UserAccount student = userRepo.findByEmailIgnoreCase("pfe@smartdevlab.edu").orElseThrow();
        double initialQuota = student.getHourQuota();
        LabResource vr = resourceRepo.findByCategoryOrderByNameAsc(ResourceCategory.EQUIPMENT).getFirst();

        Instant start = Instant.now().minus(3, ChronoUnit.HOURS);
        Instant due = Instant.now().minus(1, ChronoUnit.HOURS);

        EquipmentLoan loan = reservationService.reserveEquipment(student.getId(), vr.getId(), start, due);
        assertTrue(loan.getQrToken().startsWith("SDL-QR-"));

        lockerService.scanQrAndUnlock(loan.getQrToken());
        lockerService.closeDoorAndStartLoan(loan.getQrToken());

        // Trigger overdue enforcement
        int penalized = lockerService.processOverdueLoans(Instant.now());
        assertEquals(1, penalized);

        UserAccount blockedStudent = userRepo.findById(student.getId()).orElseThrow();
        assertTrue(blockedStudent.isBlocked());
        assertTrue(blockedStudent.getHourQuota() < initialQuota);

        // Blocked student cannot make a new reservation
        LabResource secondKit = resourceRepo.findByCategoryOrderByNameAsc(ResourceCategory.EQUIPMENT).get(1);
        assertThrows(ApiException.class, () ->
                reservationService.reserveEquipment(student.getId(), secondKit.getId(),
                        Instant.now().plus(1, ChronoUnit.HOURS), Instant.now().plus(2, ChronoUnit.HOURS)));

        // Return kit at locker -> student is unblocked
        lockerService.validateReturn(loan.getQrToken());
        assertFalse(userRepo.findById(student.getId()).orElseThrow().isBlocked());
    }

    @Test
    void technicianIsolationAndBonusQuota() {
        UserAccount student = userRepo.findByEmailIgnoreCase("pfe@smartdevlab.edu").orElseThrow();
        double before = student.getHourQuota();
        UserAccount updated = adminService.grantBonusQuota(student.getId(), 15.0, "Final year PFE GPU boost");
        assertEquals(before + 15.0, updated.getHourQuota(), 0.01);

        LabResource node = resourceRepo.findByCategoryOrderByNameAsc(ResourceCategory.COMPUTE).get(1);
        adminService.setMaintenance(node.getId(), true);
        SoftwareImage image = imageRepo.findByActiveTrueOrderByNameAsc().getFirst();

        assertThrows(ApiException.class, () ->
                reservationService.reserveCompute(student.getId(), node.getId(), image.getId(),
                        Instant.now().plus(10, ChronoUnit.HOURS), Instant.now().plus(11, ChronoUnit.HOURS)));

        adminService.setMaintenance(node.getId(), false);
    }
}
