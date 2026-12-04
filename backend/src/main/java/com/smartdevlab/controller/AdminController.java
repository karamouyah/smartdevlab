package com.smartdevlab.controller;

import com.smartdevlab.controller.ApiDtos.*;
import com.smartdevlab.service.AdminQuotaService;
import com.smartdevlab.service.CatalogService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin")
public class AdminController {

    private final AdminQuotaService adminService;
    private final CatalogService catalogService;

    public AdminController(AdminQuotaService adminService, CatalogService catalogService) {
        this.adminService = adminService;
        this.catalogService = catalogService;
    }

    @GetMapping("/health")
    public List<ResourceHealthDto> infrastructureHealth() {
        return adminService.getInfrastructureHealth().stream()
                .map(ResourceHealthDto::from)
                .toList();
    }

    @PatchMapping("/nodes/{id}/isolate")
    public ResourceDto isolateNode(@PathVariable UUID id, @RequestBody IsolateNodeRequest req) {
        return ResourceDto.from(adminService.setMaintenance(id, req.isolated()));
    }

    @GetMapping("/students")
    public List<UserDto> listStudents() {
        return adminService.listStudents().stream().map(UserDto::from).toList();
    }

    @PostMapping("/quotas/bonus")
    public UserDto grantBonus(@Valid @RequestBody BonusQuotaRequest req) {
        return UserDto.from(adminService.grantBonusQuota(req.studentId(), req.hours(), req.note()));
    }

    @PostMapping("/images")
    public ImageDto createImage(@Valid @RequestBody CreateImageRequest req) {
        return ImageDto.from(catalogService.createImage(req.name(), req.version(), req.osBase(), req.dockerRef()));
    }

    @PatchMapping("/images/{id}")
    public ImageDto toggleImage(@PathVariable UUID id, @RequestBody ToggleImageRequest req) {
        return ImageDto.from(catalogService.setImageActive(id, req.active()));
    }
}
