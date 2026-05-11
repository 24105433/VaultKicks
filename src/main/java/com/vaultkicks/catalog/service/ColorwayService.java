package com.vaultkicks.catalog.service;

import com.vaultkicks.catalog.dto.CreateVariantInput;
import com.vaultkicks.catalog.dto.admin.ColorwayResponse;
import com.vaultkicks.catalog.dto.admin.CreateColorwayInput;
import com.vaultkicks.catalog.dto.admin.CreateImageInput;
import com.vaultkicks.catalog.dto.admin.UpdateColorwayInput;
import com.vaultkicks.catalog.entity.Colorway;
import com.vaultkicks.catalog.entity.Product;
import com.vaultkicks.catalog.entity.ProductImage;
import com.vaultkicks.catalog.entity.SizeVariant;
import com.vaultkicks.catalog.repository.ColorwayRepository;
import com.vaultkicks.catalog.repository.ProductRepository;
import com.vaultkicks.common.exception.BusinessException;
import com.vaultkicks.common.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
@PreAuthorize("hasRole('ADMIN')")
public class ColorwayService {

    private final ColorwayRepository colorwayRepository;
    private final ProductRepository productRepository;

    public List<ColorwayResponse> listForProduct(UUID productId) {
        return colorwayRepository.findByProduct_IdOrderByCreatedAtAsc(productId).stream()
                .map(ColorwayResponse::fromEntity)
                .toList();
    }

    @Transactional
    public ColorwayResponse create(UUID productId, CreateColorwayInput input) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + productId));

        if (colorwayRepository.existsBySkuIgnoreCase(input.sku())) {
            throw new BusinessException("SKU_ALREADY_EXISTS", "SKU already exists: " + input.sku());
        }

        Set<String> seen = new HashSet<>();
        for (CreateVariantInput v : input.variants()) {
            String normalized = v.sizeLabel().trim().toLowerCase();
            if (!seen.add(normalized)) {
                throw new BusinessException("DUPLICATE_SIZE_LABEL",
                        "Size labels must be unique within a colorway: " + v.sizeLabel().trim());
            }
        }

        Colorway colorway = Colorway.builder()
                .product(product)
                .sku(input.sku().trim())
                .name(input.name().trim())
                .basePrice(input.basePrice())
                .active(true)
                .build();

        for (CreateVariantInput v : input.variants()) {
            SizeVariant sv = SizeVariant.builder()
                    .colorway(colorway)
                    .sizeLabel(v.sizeLabel().trim())
                    .stockOnHand(v.stockOnHand())
                    .committedQty(0)
                    .priceOverride(v.priceOverride())
                    .active(true)
                    .build();
            colorway.getSizeVariants().add(sv);
        }

        List<CreateImageInput> imageInputs = input.images() != null ? input.images() : List.of();
        for (CreateImageInput img : imageInputs) {
            ProductImage pi = ProductImage.builder()
                    .colorway(colorway)
                    .imageUrl(img.imageUrl().trim())
                    .sortOrder(img.sortOrder())
                    .build();
            colorway.getImages().add(pi);
        }

        Colorway saved = colorwayRepository.save(colorway);
        return ColorwayResponse.fromEntity(saved);
    }

    @Transactional
    public ColorwayResponse update(UUID productId, UUID colorwayId, UpdateColorwayInput input) {
        Colorway colorway = colorwayRepository.findById(colorwayId)
                .orElseThrow(() -> new ResourceNotFoundException("Colorway not found: " + colorwayId));

        if (!colorway.getProduct().getId().equals(productId)) {
            throw new ResourceNotFoundException("Colorway not found in this product: " + colorwayId);
        }

        if (input.name() != null) {
            String trimmed = input.name().trim();
            if (trimmed.isEmpty()) {
                throw new BusinessException("VALIDATION_FAILED", "Colorway name cannot be empty");
            }
            colorway.setName(trimmed);
        }
        if (input.basePrice() != null) {
            colorway.setBasePrice(input.basePrice());
        }
        if (input.active() != null) {
            if (!input.active() && colorway.isActive()) {
                long activeCount = colorwayRepository.countByProduct_IdAndActive(productId, true);
                if (activeCount <= 1) {
                    throw new BusinessException("CANNOT_DEACTIVATE_LAST_COLORWAY",
                            "Cannot deactivate the only active colorway. Add another active colorway first.");
                }
            }
            colorway.setActive(input.active());
        }

        return ColorwayResponse.fromEntity(colorwayRepository.save(colorway));
    }
}
