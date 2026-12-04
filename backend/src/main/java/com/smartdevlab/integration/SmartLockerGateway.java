package com.smartdevlab.integration;

public interface SmartLockerGateway {
    void unlockDoor(int doorId);
    void lockDoor(int doorId);
}
