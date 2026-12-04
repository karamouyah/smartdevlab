package com.smartdevlab.controller;

import com.smartdevlab.domain.*;
import com.smartdevlab.domain.enums.*;
import com.smartdevlab.service.AdminQuotaService;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.UUID;

public final class ApiDtos {

    private ApiDtos() {}

    // Requests
    public record LoginRequest(@NotBlank @Email String email, @NotBlank String password) {}
    public record RegisterRequest(@NotBlank String fullName, @NotBlank @Email String email, @NotBlank @Size(min = 6) String password) {}
    public record CreateImageRequest(@NotBlank String name, @NotBlank String version, @NotBlank String osBase, @NotBlank String dockerRef) {}
    public record ToggleImageRequest(boolean active) {}
    public record ComputeReservationRequest(@NotNull UUID resourceId, @NotNull UUID imageId, @NotNull Instant startAt, @NotNull Instant endAt) {}
    public record EquipmentReservationRequest(@NotNull UUID resourceId, @NotNull Instant startAt, @NotNull Instant endAt) {}
    public record TelemetryIngestRequest(@NotNull UUID sessionId, @PositiveOrZero double cpuPct, @PositiveOrZero int gpuMemMb,
                                         @Positive int gpuMemLimitMb, double tempC, boolean crashed, Instant timestamp) {}
    public record LockerQrRequest(@NotBlank String qrToken) {}
    public record IsolateNodeRequest(boolean isolated) {}
    public record BonusQuotaRequest(@NotNull UUID studentId, @Positive double hours, String note) {}

    // Responses
    public record UserDto(UUID id, String fullName, String email, UserRole role, double hourQuota, boolean blocked) {
        public static UserDto from(UserAccount u) {
            return new UserDto(u.getId(), u.getFullName(), u.getEmail(), u.getRole(), u.getHourQuota(), u.isBlocked());
        }
    }

    public record AuthResponse(String token, UserDto user) {}

    public record ResourceDto(UUID id, String name, ResourceCategory category, String hardwareType,
                              String specs, ResourceStatus status, Integer lockerDoorId) {
        public static ResourceDto from(LabResource r) {
            return new ResourceDto(r.getId(), r.getName(), r.getCategory(), r.getHardwareType(),
                    r.getSpecs(), r.getStatus(), r.getLockerDoorId());
        }
    }

    public record ImageDto(UUID id, String name, String version, String osBase, String dockerRef, boolean active) {
        public static ImageDto from(SoftwareImage i) {
            return new ImageDto(i.getId(), i.getName(), i.getVersion(), i.getOsBase(), i.getDockerRef(), i.isActive());
        }
    }

    public record ReservationDto(UUID id, UUID studentId, String studentName, ResourceDto resource, ImageDto image,
                                 Instant startAt, Instant endAt, double frozenHours, ReservationStatus status) {
        public static ReservationDto from(Reservation r) {
            return new ReservationDto(
                    r.getId(), r.getStudent().getId(), r.getStudent().getFullName(),
                    ResourceDto.from(r.getResource()),
                    r.getImage() != null ? ImageDto.from(r.getImage()) : null,
                    r.getStartAt(), r.getEndAt(), r.getFrozenHours(), r.getStatus());
        }
    }

    public record ComputeSessionDto(UUID id, ReservationDto reservation, String containerId, String sshHost,
                                    String sshUsername, String sshPassword, String webUrl, Instant overheatSince,
                                    SessionStatus status, String errorLog, Instant startedAt, Instant endedAt) {
        public static ComputeSessionDto from(ComputeSession s) {
            return new ComputeSessionDto(
                    s.getId(), ReservationDto.from(s.getReservation()), s.getContainerId(),
                    s.getSshHost(), s.getSshUsername(), s.getSshPassword(), s.getWebUrl(),
                    s.getOverheatSince(), s.getStatus(), s.getErrorLog(), s.getStartedAt(), s.getEndedAt());
        }
    }

    public record TelemetryDto(UUID id, double cpuPct, int gpuMemMb, int gpuMemLimitMb,
                               double tempC, boolean crashed, Instant recordedAt) {
        public static TelemetryDto from(TelemetryLog t) {
            return new TelemetryDto(t.getId(), t.getCpuPct(), t.getGpuMemMb(), t.getGpuMemLimitMb(),
                    t.getTempC(), t.isCrashed(), t.getRecordedAt());
        }
    }

    public record TelemetryOutcomeDto(ComputeSessionDto session, TelemetryDto log, boolean interrupted, String reason) {}

    public record EquipmentLoanDto(UUID id, ReservationDto reservation, String qrToken, boolean doorUnlocked,
                                   Instant checkoutAt, Instant dueAt, Instant returnedAt,
                                   boolean penaltyApplied, double penaltyHours) {
        public static EquipmentLoanDto from(EquipmentLoan l) {
            return new EquipmentLoanDto(
                    l.getId(), ReservationDto.from(l.getReservation()), l.getQrToken(), l.isDoorUnlocked(),
                    l.getCheckoutAt(), l.getDueAt(), l.getReturnedAt(), l.isPenaltyApplied(), l.getPenaltyHours());
        }
    }

    public record ResourceHealthDto(ResourceDto resource, TelemetryDto latestTelemetry) {
        public static ResourceHealthDto from(AdminQuotaService.ResourceHealth rh) {
            return new ResourceHealthDto(
                    ResourceDto.from(rh.resource()),
                    rh.latestTelemetry() != null ? TelemetryDto.from(rh.latestTelemetry()) : null);
        }
    }

    public record QuotaTransactionDto(UUID id, double deltaHours, QuotaReason reason, String note, Instant createdAt) {
        public static QuotaTransactionDto from(QuotaTransaction q) {
            return new QuotaTransactionDto(q.getId(), q.getDeltaHours(), q.getReason(), q.getNote(), q.getCreatedAt());
        }
    }
}
