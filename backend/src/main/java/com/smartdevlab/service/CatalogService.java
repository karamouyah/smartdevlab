package com.smartdevlab.service;

import com.smartdevlab.domain.LabResource;
import com.smartdevlab.domain.SoftwareImage;
import com.smartdevlab.domain.enums.ResourceCategory;
import com.smartdevlab.repository.LabResourceRepository;
import com.smartdevlab.repository.SoftwareImageRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CatalogService {

    private final LabResourceRepository resourceRepo;
    private final SoftwareImageRepository imageRepo;

    public CatalogService(LabResourceRepository resourceRepo, SoftwareImageRepository imageRepo) {
        this.resourceRepo = resourceRepo;
        this.imageRepo = imageRepo;
    }

    public List<LabResource> listResources(ResourceCategory category) {
        return category == null
                ? resourceRepo.findAllByOrderByCategoryAscNameAsc()
                : resourceRepo.findByCategoryOrderByNameAsc(category);
    }

    public List<SoftwareImage> listImages(boolean includeInactive) {
        return includeInactive
                ? imageRepo.findAllByOrderByNameAsc()
                : imageRepo.findByActiveTrueOrderByNameAsc();
    }

    @Transactional
    public SoftwareImage createImage(String name, String version, String osBase, String dockerRef) {
        SoftwareImage image = new SoftwareImage(name.trim(), version.trim(), osBase.trim(), dockerRef.trim(), true);
        return imageRepo.save(image);
    }

    @Transactional
    public SoftwareImage setImageActive(UUID imageId, boolean active) {
        SoftwareImage image = imageRepo.findById(imageId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Software image not found"));
        image.setActive(active);
        return imageRepo.save(image);
    }
}
