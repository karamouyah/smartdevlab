package com.smartdevlab.controller;

import com.smartdevlab.controller.ApiDtos.EquipmentLoanDto;
import com.smartdevlab.controller.ApiDtos.LockerQrRequest;
import com.smartdevlab.service.LockerLoanService;
import jakarta.validation.Valid;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/locker")
public class LockerController {

    private final LockerLoanService lockerLoanService;

    public LockerController(LockerLoanService lockerLoanService) {
        this.lockerLoanService = lockerLoanService;
    }

    @PostMapping("/scan-qr")
    public EquipmentLoanDto scanQr(@Valid @RequestBody LockerQrRequest req) {
        return EquipmentLoanDto.from(lockerLoanService.scanQrAndUnlock(req.qrToken()));
    }

    @PostMapping("/close-door")
    public EquipmentLoanDto closeDoor(@Valid @RequestBody LockerQrRequest req) {
        return EquipmentLoanDto.from(lockerLoanService.closeDoorAndStartLoan(req.qrToken()));
    }

    @PostMapping("/return")
    public EquipmentLoanDto validateReturn(@Valid @RequestBody LockerQrRequest req) {
        return EquipmentLoanDto.from(lockerLoanService.validateReturn(req.qrToken()));
    }

    @GetMapping("/loans")
    public List<EquipmentLoanDto> listLoans() {
        return lockerLoanService.listAllLoans().stream().map(EquipmentLoanDto::from).toList();
    }

    @PostMapping("/check-overdue")
    public Map<String, Integer> checkOverdue() {
        int penalized = lockerLoanService.processOverdueLoans(Instant.now());
        return Map.of("penalizedLoans", penalized);
    }
}
