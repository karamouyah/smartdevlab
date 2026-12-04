package com.smartdevlab.controller;

import com.smartdevlab.controller.ApiDtos.ImageDto;
import com.smartdevlab.controller.ApiDtos.ResourceDto;
import com.smartdevlab.domain.enums.ResourceCategory;
import com.smartdevlab.service.CatalogService;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class CatalogController {

    private final CatalogService catalogService;

    public CatalogController(CatalogService catalogService) {
        this.catalogService = catalogService;
    }

    @GetMapping("/resources")
    public List<ResourceDto> listResources(@RequestParam(required = false) ResourceCategory category) {
        return catalogService.listResources(category).stream().map(ResourceDto::from).toList();
    }

    @GetMapping("/images")
    public List<ImageDto> listActiveImages(@RequestParam(defaultValue = "false") boolean includeInactive) {
        return catalogService.listImages(includeInactive).stream().map(ImageDto::from).toList();
    }
}
