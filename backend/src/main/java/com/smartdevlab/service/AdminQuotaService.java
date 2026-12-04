package com.smartdevlab.service;

import com.smartdevlab.domain.LabResource;
import com.smartdevlab.domain.QuotaTransaction;
import com.smartdevlab.domain.TelemetryLog;
import com.smartdevlab.domain.UserAccount;
import com.smartdevlab.domain.enums.QuotaReason;
import com.smartdevlab.domain.enums.ResourceStatus;
import com.smartdevlab.domain.enums.UserRole;
import com.smartdevlab.repository.LabResourceRepository;
import com.smartdevlab.repository.QuotaTransactionRepository;
import com.smartdevlab.repository.TelemetryLogRepository;
import com.smartdevlab.repository.UserAccountRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminQuotaService {

    private final LabResourceRepository resourceRepo;
    private final TelemetryLogRepository telemetryRepo;
    private final UserAccountRepository userRepo;
    private final QuotaTransactionRepository quotaRepo;

    public AdminQuotaService(
            LabResourceRepository resourceRepo,
            TelemetryLogRepository telemetryRepo,
            UserAccountRepository userRepo,
            QuotaTransactionRepository quotaRepo) {
        this.resourceRepo = resourceRepo;
        this.telemetryRepo = telemetryRepo;
        this.userRepo = userRepo;
        this.quotaRepo = quotaRepo;
    }

    public record ResourceHealth(LabResource resource, TelemetryLog latestTelemetry) {}

    public List<ResourceHealth> getInfrastructureHealth() {
        return resourceRepo.findAllByOrderByCategoryAscNameAsc().stream()
                .map(r -> new ResourceHealth(
                        r,
                        telemetryRepo.findTop1BySessionReservationResourceIdOrderByRecordedAtDesc(r.getId()).orElse(null)))
                .toList();
    }

    @Transactional
    public LabResource setMaintenance(UUID resourceId, boolean isolate) {
        LabResource resource = resourceRepo.findByIdForUpdate(resourceId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Resource not found"));
        resource.setStatus(isolate ? ResourceStatus.MAINTENANCE : ResourceStatus.AVAILABLE);
        return resourceRepo.save(resource);
    }

    @Transactional
    public UserAccount grantBonusQuota(UUID studentId, double bonusHours, String note) {
        if (bonusHours <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Bonus hours must be positive");
        }
        UserAccount student = userRepo.findByIdForUpdate(studentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Student not found"));
        student.setHourQuota(Math.round((student.getHourQuota() + bonusHours) * 100.0) / 100.0);
        userRepo.save(student);
        quotaRepo.save(new QuotaTransaction(student, bonusHours, QuotaReason.BONUS,
                (note == null || note.isBlank()) ? "Final-year / project quota allocation" : note.trim()));
        return student;
    }

    public List<UserAccount> listStudents() {
        return userRepo.findByRoleOrderByFullNameAsc(UserRole.STUDENT);
    }

    public List<QuotaTransaction> listQuotaHistory(UUID userId) {
        return quotaRepo.findTop20ByUserIdOrderByCreatedAtDesc(userId);
    }
}
