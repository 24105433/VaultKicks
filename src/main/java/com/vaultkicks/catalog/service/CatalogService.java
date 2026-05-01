package com.vaultkicks.catalog.service;

import com.vaultkicks.catalog.dto.ProductDetailResponse;
import com.vaultkicks.catalog.dto.ProductSummaryResponse;
import com.vaultkicks.catalog.entity.Product;
import com.vaultkicks.catalog.entity.SizeVariant;
import com.vaultkicks.catalog.repository.ProductRepository;
import com.vaultkicks.common.enums.VerificationStatus;
import com.vaultkicks.common.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class CatalogService {

    private final ProductRepository productRepository;

    /**
     * Public catalog listing — only AUTHENTIC_VERIFIED + active products (IC-03).
     */
    public Page<ProductSummaryResponse> listPublic(Pageable pageable) {
        return productRepository
                .findByVerificationStatusAndActive(VerificationStatus.AUTHENTIC_VERIFIED, true, pageable)
                .map(this::toSummary);
    }

    /**
     * Public product search by free-text query.
     */
    public Page<ProductSummaryResponse> searchPublic(String query, Pageable pageable) {
        if (query == null || query.isBlank()) {
            return listPublic(pageable);
        }
        return productRepository
                .searchPurchasable(query.trim(), VerificationStatus.AUTHENTIC_VERIFIED, pageable)
                .map(this::toSummary);
    }

    /**
     * Public product detail — IC-03 enforced (404 for unverified products).
     */
    public ProductDetailResponse getPublicById(UUID id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + id));
        if (!product.isPurchasable()) {
            throw new ResourceNotFoundException("Product not found: " + id);  // hide existence from public
        }
        return toDetail(product);
    }

    private ProductSummaryResponse toSummary(Product p) {
        String primaryImage = p.getImages().stream()
                .min(Comparator.comparingInt(img -> img.getSortOrder()))
                .map(img -> img.getImageUrl())
                .orElse(null);

        boolean inStock = p.getSizeVariants().stream()
                .filter(SizeVariant::isActive)
                .anyMatch(sv -> sv.availableStock() > 0);

        return new ProductSummaryResponse(
                p.getId(),
                p.getSku(),
                p.getBrand(),
                p.getModel(),
                p.getColorway(),
                p.getCondition(),
                p.getBasePrice(),
                primaryImage,
                inStock
        );
    }

    private ProductDetailResponse toDetail(Product p) {
        List<String> imageUrls = p.getImages().stream()
                .sorted(Comparator.comparingInt(img -> img.getSortOrder()))
                .map(img -> img.getImageUrl())
                .toList();

        List<ProductDetailResponse.SizeVariantResponse> variants = p.getSizeVariants().stream()
                .filter(SizeVariant::isActive)
                .sorted(Comparator.comparing(SizeVariant::getSizeLabel))
                .map(sv -> new ProductDetailResponse.SizeVariantResponse(
                        sv.getId(),
                        sv.getSizeLabel(),
                        sv.availableStock(),
                        sv.effectivePrice()
                ))
                .toList();

        return new ProductDetailResponse(
                p.getId(),
                p.getSku(),
                p.getBrand(),
                p.getModel(),
                p.getColorway(),
                p.getDescription(),
                p.getCondition(),
                p.getBasePrice(),
                imageUrls,
                variants
        );
    }
}
