package com.smartdevlab.scheduler;

import com.smartdevlab.service.LockerLoanService;
import com.smartdevlab.service.SessionOrchestrationService;
import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class SmartDevLabScheduler {

    private static final Logger log = LoggerFactory.getLogger(SmartDevLabScheduler.class);

    private final SessionOrchestrationService orchestrationService;
    private final LockerLoanService lockerLoanService;

    public SmartDevLabScheduler(SessionOrchestrationService orchestrationService, LockerLoanService lockerLoanService) {
        this.orchestrationService = orchestrationService;
        this.lockerLoanService = lockerLoanService;
    }

    @Scheduled(fixedDelay = 15000)
    public void runAutomationJobs() {
        Instant now = Instant.now();
        int deployed = orchestrationService.deployDueComputeSessions(now);
        int penalized = lockerLoanService.processOverdueLoans(now);
        if (deployed > 0 || penalized > 0) {
            log.info("[Scheduler] Deployed {} compute session(s), penalized {} overdue loan(s)", deployed, penalized);
        }
    }
}
