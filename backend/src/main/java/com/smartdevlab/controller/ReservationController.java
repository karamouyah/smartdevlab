package com.smartdevlab.controller;

import com.smartdevlab.controller.ApiDtos.*;
import com.smartdevlab.security.SecurityConfig;
import com.smartdevlab.service.LockerLoanService;
import com.smartdevlab.service.ReservationService;
import com.smartdevlab.service.SessionOrchestrationService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class ReservationController {

    private final ReservationService reservationService;
    private final SessionOrchestrationService orchestrationService;
    private final LockerLoanService lockerLoanService;

    public ReservationController(
            ReservationService reservationService,
            SessionOrchestrationService orchestrationService,
            LockerLoanService lockerLoanService) {
        this.reservationService = reservationService;
        this.orchestrationService = orchestrationService;
        this.lockerLoanService = lockerLoanService;
    }

    @PostMapping("/reservations/compute")
    public ComputeSessionDto reserveCompute(Authentication auth, @Valid @RequestBody ComputeReservationRequest req) {
        UUID studentId = SecurityConfig.currentUserId(auth);
        return ComputeSessionDto.from(reservationService.reserveCompute(
                studentId, req.resourceId(), req.imageId(), req.startAt(), req.endAt()));
    }

    @PostMapping("/reservations/equipment")
    public EquipmentLoanDto reserveEquipment(Authentication auth, @Valid @RequestBody EquipmentReservationRequest req) {
        UUID studentId = SecurityConfig.currentUserId(auth);
        return EquipmentLoanDto.from(reservationService.reserveEquipment(
                studentId, req.resourceId(), req.startAt(), req.endAt()));
    }

    @PostMapping("/reservations/{id}/cancel")
    public ReservationDto cancel(Authentication auth, @PathVariable UUID id) {
        return ReservationDto.from(reservationService.cancelReservation(SecurityConfig.currentUserId(auth), id));
    }

    @GetMapping("/reservations/my")
    public List<ReservationDto> myReservations(Authentication auth) {
        return reservationService.listStudentReservations(SecurityConfig.currentUserId(auth)).stream()
                .map(ReservationDto::from)
                .toList();
    }

    @GetMapping("/sessions/my")
    public List<ComputeSessionDto> mySessions(Authentication auth) {
        return orchestrationService.listStudentSessions(SecurityConfig.currentUserId(auth)).stream()
                .map(ComputeSessionDto::from)
                .toList();
    }

    @PostMapping("/sessions/deploy/{reservationId}")
    public ComputeSessionDto deployNow(@PathVariable UUID reservationId) {
        return ComputeSessionDto.from(orchestrationService.deployNow(reservationId));
    }

    @PostMapping("/sessions/{sessionId}/complete")
    public ComputeSessionDto completeSession(@PathVariable UUID sessionId) {
        return ComputeSessionDto.from(orchestrationService.completeSession(sessionId));
    }

    @GetMapping("/loans/my")
    public List<EquipmentLoanDto> myLoans(Authentication auth) {
        return lockerLoanService.listStudentLoans(SecurityConfig.currentUserId(auth)).stream()
                .map(EquipmentLoanDto::from)
                .toList();
    }
}
