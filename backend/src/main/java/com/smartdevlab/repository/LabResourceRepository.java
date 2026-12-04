package com.smartdevlab.repository;

import com.smartdevlab.domain.LabResource;
import com.smartdevlab.domain.enums.ResourceCategory;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface LabResourceRepository extends JpaRepository<LabResource, UUID> {
    List<LabResource> findByCategoryOrderByNameAsc(ResourceCategory category);
    List<LabResource> findAllByOrderByCategoryAscNameAsc();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM LabResource r WHERE r.id = :id")
    Optional<LabResource> findByIdForUpdate(@Param("id") UUID id);
}
