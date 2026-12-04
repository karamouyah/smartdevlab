package com.smartdevlab.config;

import com.smartdevlab.domain.*;
import com.smartdevlab.domain.enums.*;
import com.smartdevlab.repository.*;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DataInitializer implements CommandLineRunner {

    private final UserAccountRepository userRepo;
    private final SoftwareImageRepository imageRepo;
    private final LabResourceRepository resourceRepo;
    private final ReservationRepository reservationRepo;
    private final ComputeSessionRepository sessionRepo;
    private final TelemetryLogRepository telemetryRepo;
    private final EquipmentLoanRepository loanRepo;
    private final QuotaTransactionRepository quotaRepo;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(
            UserAccountRepository userRepo,
            SoftwareImageRepository imageRepo,
            LabResourceRepository resourceRepo,
            ReservationRepository reservationRepo,
            ComputeSessionRepository sessionRepo,
            TelemetryLogRepository telemetryRepo,
            EquipmentLoanRepository loanRepo,
            QuotaTransactionRepository quotaRepo,
            PasswordEncoder passwordEncoder) {
        this.userRepo = userRepo;
        this.imageRepo = imageRepo;
        this.resourceRepo = resourceRepo;
        this.reservationRepo = reservationRepo;
        this.sessionRepo = sessionRepo;
        this.telemetryRepo = telemetryRepo;
        this.loanRepo = loanRepo;
        this.quotaRepo = quotaRepo;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (userRepo.count() > 0) {
            return;
        }

        Instant now = Instant.now();

        // 1. Users (Students & Technician/Admin)
        var amine = userRepo.save(new UserAccount("Amine Benali", "student@smartdevlab.edu",
                passwordEncoder.encode("student123"), UserRole.STUDENT, 22.0));
        var sara = userRepo.save(new UserAccount("Sara Idrissi (PFE)", "pfe@smartdevlab.edu",
                passwordEncoder.encode("student123"), UserRole.STUDENT, 38.0));
        var youssef = userRepo.save(new UserAccount("Youssef El Amrani", "youssef@smartdevlab.edu",
                passwordEncoder.encode("student123"), UserRole.STUDENT, 14.5));
        var nadia = new UserAccount("Nadia Tazi", "nadia@smartdevlab.edu",
                passwordEncoder.encode("student123"), UserRole.STUDENT, 8.0);
        nadia.setBlocked(true);
        userRepo.save(nadia);
        userRepo.save(new UserAccount("Karim Technician", "admin@smartdevlab.edu",
                passwordEncoder.encode("admin123"), UserRole.TECHNICIAN, 0.0));

        // 2. Software Images
        var pytorch = imageRepo.save(new SoftwareImage("PyTorch AI Lab", "2.4-cuda12", "Ubuntu 22.04 LTS", "smartdevlab/pytorch:2.4-cu12", true));
        var ros2 = imageRepo.save(new SoftwareImage("ROS 2 Robotics", "Jazzy", "Ubuntu 24.04 LTS", "smartdevlab/ros2:jazzy", true));
        var embedded = imageRepo.save(new SoftwareImage("Embedded Linux SDK", "6.6-rt", "Debian 12 ARM64", "smartdevlab/embedded-linux:6.6", true));
        var tensorflow = imageRepo.save(new SoftwareImage("TensorFlow Studio", "2.18-gpu", "Ubuntu 22.04 LTS", "smartdevlab/tensorflow:2.18-gpu", true));
        imageRepo.save(new SoftwareImage("Legacy CUDA 11 Lab", "11.8", "Ubuntu 20.04 LTS", "smartdevlab/cuda:11.8", false));

        // 3. Hardware Resources (Compute Nodes & Physical Equipment)
        var gpuA100 = resourceRepo.save(new LabResource("GPU-Node-A100-01", ResourceCategory.COMPUTE, "GPU Server",
                "2x NVIDIA A100 80GB • 64 vCPU • 256GB RAM", null));
        var gpuL40s = resourceRepo.save(new LabResource("GPU-Node-L40S-02", ResourceCategory.COMPUTE, "GPU Server",
                "1x NVIDIA L40S 48GB • 32 vCPU • 128GB RAM", null));
        var gpuRtx = new LabResource("GPU-Node-RTX4090-03", ResourceCategory.COMPUTE, "GPU Server",
                "2x NVIDIA RTX 4090 24GB • 32 vCPU • 128GB RAM", null);
        gpuRtx.setStatus(ResourceStatus.MAINTENANCE);
        resourceRepo.save(gpuRtx);

        var iotJetson = new LabResource("IoT-Cluster-Jetson-01", ResourceCategory.COMPUTE, "IoT Testbed",
                "4x Jetson Orin Nano + 4x Raspberry Pi 5", null);
        iotJetson.setStatus(ResourceStatus.IN_USE);
        resourceRepo.save(iotJetson);

        var iotRpi = resourceRepo.save(new LabResource("IoT-Cluster-RPi5-02", ResourceCategory.COMPUTE, "IoT Testbed",
                "8x Raspberry Pi 5 8GB + PoE Managed Switch", null));

        var sensorKit1 = resourceRepo.save(new LabResource("IoT-Sensor-Kit-01", ResourceCategory.EQUIPMENT, "IoT Sensor Kit",
                "ESP32 + LoRaWAN + LiDAR + Env Sensors", 201));
        resourceRepo.save(new LabResource("IoT-Sensor-Kit-02", ResourceCategory.EQUIPMENT, "IoT Sensor Kit",
                "STM32 + Zigbee + IMU + Camera Module", 202));

        var vrQuest1 = resourceRepo.save(new LabResource("VR-Headset-Quest3-01", ResourceCategory.EQUIPMENT, "VR Headset",
                "Meta Quest 3 + PCVR Link Cable", 101));
        var vrQuest2 = new LabResource("VR-Headset-Quest3-02", ResourceCategory.EQUIPMENT, "VR Headset",
                "Meta Quest 3 + Touch Controllers", 102);
        vrQuest2.setStatus(ResourceStatus.IN_USE);
        resourceRepo.save(vrQuest2);

        var vrVive = new LabResource("VR-Headset-Vive-02", ResourceCategory.EQUIPMENT, "VR Headset",
                "HTC Vive Pro 2 Full Kit + Base Stations", 103);
        vrVive.setStatus(ResourceStatus.IN_USE);
        resourceRepo.save(vrVive);

        // 4. Compute Reservations, Sessions & Telemetry Logs
        // 4a. Active RUNNING compute session for Amine on IoT-Cluster-Jetson-01
        var activeRes = new Reservation(amine, iotJetson, ros2, now.minus(35, ChronoUnit.MINUTES), now.plus(85, ChronoUnit.MINUTES), 2.0);
        activeRes.setStatus(ReservationStatus.ACTIVE);
        reservationRepo.save(activeRes);

        var activeSession = new ComputeSession(activeRes);
        activeSession.setContainerId("sdl-iot-testbed-7f3a9c12");
        activeSession.setSshHost("iot-cluster-jetson-01.lab.smartdevlab.edu");
        activeSession.setSshUsername("stu_7f3a9");
        activeSession.setSshPassword("LabRos2#2026");
        activeSession.setWebUrl("https://ide.smartdevlab.edu/sessions/7f3a9c12");
        activeSession.setStatus(SessionStatus.RUNNING);
        activeSession.setStartedAt(now.minus(35, ChronoUnit.MINUTES));
        sessionRepo.save(activeSession);

        telemetryRepo.save(new TelemetryLog(activeSession, 46.5, 3200, 8192, 54.2, false, now.minus(20, ChronoUnit.MINUTES)));
        telemetryRepo.save(new TelemetryLog(activeSession, 58.0, 4120, 8192, 59.8, false, now.minus(10, ChronoUnit.MINUTES)));
        telemetryRepo.save(new TelemetryLog(activeSession, 63.4, 4650, 8192, 62.1, false, now.minus(2, ChronoUnit.MINUTES)));

        // 4b. Upcoming RESERVED compute slot for Amine on IoT-Cluster-RPi5-02
        var pendingRes = reservationRepo.save(
                new Reservation(amine, iotRpi, embedded, now.plus(30, ChronoUnit.MINUTES), now.plus(150, ChronoUnit.MINUTES), 2.0));
        sessionRepo.save(new ComputeSession(pendingRes));

        // 4c. Past FAULT_INTERRUPTED session (>5 min overheat) for Amine on GPU-Node-A100-01
        var faultRes = new Reservation(amine, gpuA100, pytorch, now.minus(28, ChronoUnit.HOURS), now.minus(26, ChronoUnit.HOURS), 2.0);
        faultRes.setStatus(ReservationStatus.INTERRUPTED);
        reservationRepo.save(faultRes);

        var faultSession = new ComputeSession(faultRes);
        faultSession.setContainerId("sdl-gpu-server-91bc44d0");
        faultSession.setStatus(SessionStatus.FAULT_INTERRUPTED);
        faultSession.setStartedAt(now.minus(28, ChronoUnit.HOURS));
        faultSession.setEndedAt(now.minus(27, ChronoUnit.HOURS));
        faultSession.setErrorLog("""
                [SmartDevLab Fault Report]
                Timestamp: %s
                Node: GPU-Node-A100-01 (GPU Server)
                Container: sdl-gpu-server-91bc44d0
                Reason: Server overheating (91.4°C >= 85.0°C) sustained for 312s (>= 5 minutes).
                Action: Session cleanly interrupted and compute node released.""".formatted(now.minus(27, ChronoUnit.HOURS)));
        sessionRepo.save(faultSession);
        telemetryRepo.save(new TelemetryLog(faultSession, 94.2, 74200, 81920, 91.4, false, now.minus(27, ChronoUnit.HOURS)));

        // 4d. Past COMPLETED session for Sara on GPU-Node-L40S-02
        var doneRes = new Reservation(sara, gpuL40s, tensorflow, now.minus(20, ChronoUnit.HOURS), now.minus(18, ChronoUnit.HOURS), 2.0);
        doneRes.setStatus(ReservationStatus.COMPLETED);
        reservationRepo.save(doneRes);

        var doneSession = new ComputeSession(doneRes);
        doneSession.setContainerId("sdl-gpu-server-44de10a8");
        doneSession.setStatus(SessionStatus.STOPPED);
        doneSession.setStartedAt(now.minus(20, ChronoUnit.HOURS));
        doneSession.setEndedAt(now.minus(18, ChronoUnit.HOURS));
        sessionRepo.save(doneSession);
        telemetryRepo.save(new TelemetryLog(doneSession, 71.0, 28400, 49152, 67.5, false, now.minus(18, ChronoUnit.HOURS)));

        // 5. Smart Locker Equipment Loans
        // 5a. Ready for pickup by Amine (scan QR at Locker #101!)
        var pickupRes = reservationRepo.save(
                new Reservation(amine, vrQuest1, null, now.plus(10, ChronoUnit.MINUTES), now.plus(6, ChronoUnit.HOURS), 0.0));
        loanRepo.save(new EquipmentLoan(pickupRes, "SDL-QR-Q30101AA", now.plus(6, ChronoUnit.HOURS)));

        // 5b. Active countdown loan for Youssef on VR-Headset-Quest3-02 (Locker #102)
        var activeLoanRes = new Reservation(youssef, vrQuest2, null, now.minus(1, ChronoUnit.HOURS), now.plus(4, ChronoUnit.HOURS), 0.0);
        activeLoanRes.setStatus(ReservationStatus.ACTIVE);
        reservationRepo.save(activeLoanRes);
        var activeLoan = new EquipmentLoan(activeLoanRes, "SDL-QR-Q30102BB", now.plus(4, ChronoUnit.HOURS));
        activeLoan.setCheckoutAt(now.minus(55, ChronoUnit.MINUTES));
        loanRepo.save(activeLoan);

        // 5c. Overdue & penalized loan for Nadia on VR-Headset-Vive-02 (Locker #103)
        var overdueRes = new Reservation(nadia, vrVive, null, now.minus(8, ChronoUnit.HOURS), now.minus(2, ChronoUnit.HOURS), 0.0);
        overdueRes.setStatus(ReservationStatus.ACTIVE);
        reservationRepo.save(overdueRes);
        var overdueLoan = new EquipmentLoan(overdueRes, "SDL-QR-VV0103CC", now.minus(2, ChronoUnit.HOURS));
        overdueLoan.setCheckoutAt(now.minus(8, ChronoUnit.HOURS));
        overdueLoan.setPenaltyApplied(true);
        overdueLoan.setPenaltyHours(5.0);
        loanRepo.save(overdueLoan);

        // 5d. Returned historical loan for Amine on IoT-Sensor-Kit-01 (Locker #201)
        var retRes = new Reservation(amine, sensorKit1, null, now.minus(48, ChronoUnit.HOURS), now.minus(42, ChronoUnit.HOURS), 0.0);
        retRes.setStatus(ReservationStatus.COMPLETED);
        reservationRepo.save(retRes);
        var retLoan = new EquipmentLoan(retRes, "SDL-QR-KT0201DD", now.minus(42, ChronoUnit.HOURS));
        retLoan.setCheckoutAt(now.minus(48, ChronoUnit.HOURS));
        retLoan.setReturnedAt(now.minus(43, ChronoUnit.HOURS));
        loanRepo.save(retLoan);

        // 6. Quota Audit Ledger
        quotaRepo.save(new QuotaTransaction(amine, 25.0, QuotaReason.INITIAL, "Semester starter quota"));
        quotaRepo.save(new QuotaTransaction(amine, -2.0, QuotaReason.FREEZE, "Frozen for GPU-Node-A100-01"));
        quotaRepo.save(new QuotaTransaction(amine, -2.0, QuotaReason.FREEZE, "Frozen for IoT-Cluster-Jetson-01"));
        quotaRepo.save(new QuotaTransaction(amine, -2.0, QuotaReason.FREEZE, "Frozen for IoT-Cluster-RPi5-02"));
        quotaRepo.save(new QuotaTransaction(amine, 3.0, QuotaReason.BONUS, "Lab workshop bonus hours"));

        quotaRepo.save(new QuotaTransaction(sara, 25.0, QuotaReason.INITIAL, "Semester starter quota"));
        quotaRepo.save(new QuotaTransaction(sara, 15.0, QuotaReason.BONUS, "Final-year PFE GPU allocation"));
        quotaRepo.save(new QuotaTransaction(sara, -2.0, QuotaReason.FREEZE, "Frozen for GPU-Node-L40S-02"));

        quotaRepo.save(new QuotaTransaction(youssef, 14.5, QuotaReason.INITIAL, "Semester starter quota"));
        quotaRepo.save(new QuotaTransaction(nadia, 13.0, QuotaReason.INITIAL, "Semester starter quota"));
        quotaRepo.save(new QuotaTransaction(nadia, -5.0, QuotaReason.PENALTY, "Overdue equipment penalty for VR-Headset-Vive-02"));
    }
}
