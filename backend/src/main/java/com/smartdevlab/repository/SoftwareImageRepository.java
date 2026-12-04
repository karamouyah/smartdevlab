package com.smartdevlab.repository;

import com.smartdevlab.domain.SoftwareImage;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SoftwareImageRepository extends JpaRepository<SoftwareImage, UUID> {
    List<SoftwareImage> findByActiveTrueOrderByNameAsc();
    List<SoftwareImage> findAllByOrderByNameAsc();
}
