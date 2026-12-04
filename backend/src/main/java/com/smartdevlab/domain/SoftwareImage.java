package com.smartdevlab.domain;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "software_images")
public class SoftwareImage {

    @Id
    private UUID id;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(nullable = false, length = 40)
    private String version;

    @Column(nullable = false, length = 80)
    private String osBase;

    @Column(nullable = false, length = 180)
    private String dockerRef;

    @Column(nullable = false)
    private boolean active = true;

    public SoftwareImage() {}

    public SoftwareImage(String name, String version, String osBase, String dockerRef, boolean active) {
        this.id = UUID.randomUUID();
        this.name = name;
        this.version = version;
        this.osBase = osBase;
        this.dockerRef = dockerRef;
        this.active = active;
    }

    public UUID getId() { return id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getVersion() { return version; }
    public void setVersion(String version) { this.version = version; }
    public String getOsBase() { return osBase; }
    public void setOsBase(String osBase) { this.osBase = osBase; }
    public String getDockerRef() { return dockerRef; }
    public void setDockerRef(String dockerRef) { this.dockerRef = dockerRef; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
