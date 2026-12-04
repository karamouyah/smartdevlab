package com.smartdevlab.domain;

import com.smartdevlab.domain.enums.ResourceCategory;
import com.smartdevlab.domain.enums.ResourceStatus;
import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "resources")
public class LabResource {

    @Id
    private UUID id;

    @Column(nullable = false, length = 120)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private ResourceCategory category;

    @Column(nullable = false, length = 64)
    private String hardwareType;

    @Column(nullable = false, length = 255)
    private String specs;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private ResourceStatus status;

    private Integer lockerDoorId;

    public LabResource() {}

    public LabResource(String name, ResourceCategory category, String hardwareType, String specs, Integer lockerDoorId) {
        this.id = UUID.randomUUID();
        this.name = name;
        this.category = category;
        this.hardwareType = hardwareType;
        this.specs = specs;
        this.status = ResourceStatus.AVAILABLE;
        this.lockerDoorId = lockerDoorId;
    }

    public UUID getId() { return id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public ResourceCategory getCategory() { return category; }
    public void setCategory(ResourceCategory category) { this.category = category; }
    public String getHardwareType() { return hardwareType; }
    public void setHardwareType(String hardwareType) { this.hardwareType = hardwareType; }
    public String getSpecs() { return specs; }
    public void setSpecs(String specs) { this.specs = specs; }
    public ResourceStatus getStatus() { return status; }
    public void setStatus(ResourceStatus status) { this.status = status; }
    public Integer getLockerDoorId() { return lockerDoorId; }
    public void setLockerDoorId(Integer lockerDoorId) { this.lockerDoorId = lockerDoorId; }
}
