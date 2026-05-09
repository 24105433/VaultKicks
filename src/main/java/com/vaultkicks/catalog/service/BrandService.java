package com.vaultkicks.catalog.service;

import com.vaultkicks.catalog.dto.BrandResponse;
import com.vaultkicks.catalog.entity.Brand;
import com.vaultkicks.catalog.repository.BrandRepository;
import com.vaultkicks.common.exception.BusinessException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class BrandService {

    private final BrandRepository brandRepository;

    public List<BrandResponse> listAll() {
        return brandRepository.findAll().stream()
                .sorted(Comparator.comparing(Brand::getName, String.CASE_INSENSITIVE_ORDER))
                .map(BrandResponse::fromEntity)
                .toList();
    }

    @Transactional
    public BrandResponse create(String name) {
        String trimmed = name == null ? "" : name.trim();
        if (trimmed.isEmpty()) {
            throw new BusinessException("BRAND_NAME_REQUIRED", "Brand name cannot be empty");
        }
        if (trimmed.length() > 100) {
            throw new BusinessException("BRAND_NAME_TOO_LONG", "Brand name must be at most 100 characters");
        }
        if (brandRepository.existsByNameIgnoreCase(trimmed)) {
            throw new BusinessException("BRAND_ALREADY_EXISTS", "Brand already exists: " + trimmed);
        }
        Brand saved = brandRepository.save(Brand.builder().name(trimmed).build());
        return BrandResponse.fromEntity(saved);
    }
}
