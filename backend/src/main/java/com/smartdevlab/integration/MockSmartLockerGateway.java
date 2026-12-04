package com.smartdevlab.integration;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class MockSmartLockerGateway implements SmartLockerGateway {

    private static final Logger log = LoggerFactory.getLogger(MockSmartLockerGateway.class);

    @Override
    public void unlockDoor(int doorId) {
        log.info("[SmartLocker] Relay UNLOCKED locker door #{}", doorId);
    }

    @Override
    public void lockDoor(int doorId) {
        log.info("[SmartLocker] Relay LOCKED locker door #{}", doorId);
    }
}
