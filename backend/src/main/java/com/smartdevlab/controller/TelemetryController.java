package com.smartdevlab.controller;

import com.smartdevlab.controller.ApiDtos.ComputeSessionDto;
import com.smartdevlab.controller.ApiDtos.TelemetryDto;
import com.smartdevlab.controller.ApiDtos.TelemetryIngestRequest;
import com.smartdevlab.controller.ApiDtos.TelemetryOutcomeDto;
import com.smartdevlab.service.TelemetryMonitorService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/telemetry")
public class TelemetryController {

    private final TelemetryMonitorService telemetryService;

    public TelemetryController(TelemetryMonitorService telemetryService) {
        this.telemetryService = telemetryService;
    }

    @PostMapping("/ingest")
    public TelemetryOutcomeDto ingest(@Valid @RequestBody TelemetryIngestRequest req) {
        var outcome = telemetryService.ingest(
                req.sessionId(), req.cpuPct(), req.gpuMemMb(), req.gpuMemLimitMb(),
                req.tempC(), req.crashed(), req.timestamp());
        return new TelemetryOutcomeDto(
                ComputeSessionDto.from(outcome.session()),
                TelemetryDto.from(outcome.log()),
                outcome.interrupted(),
                outcome.reason());
    }

    @GetMapping("/sessions/{sessionId}")
    public List<TelemetryDto> logs(@PathVariable UUID sessionId) {
        return telemetryService.recentLogs(sessionId).stream().map(TelemetryDto::from).toList();
    }
}
