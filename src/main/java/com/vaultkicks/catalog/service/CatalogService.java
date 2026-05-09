package com.vaultkicks.catalog.service;

import com.vaultkicks.catalog.dto.ProductDetailResponse;
import com.vaultkicks.catalog.dto.ProductSummaryResponse;
import com.vaultkicks.catalog.entity.Product;
import com.vaultkicks.catalog.entity.SizeVariant;
import com.vaultkicks.catalog.repository.ProductRepository;
import com.vaultkicks.common.enums.VerificationStatus;
import com.vaultkicks.common.exception.ResourceNotFoundException;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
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
        return listProducts(pageable, null, null, null, null);
    }

    /**
     * Public product search by free-text query.
     */
    public Page<ProductSummaryResponse> searchPublic(String query, Pageable pageable) {
        return listProducts(pageable, query, null, null, null);
    }

    /**
     * Public product listing/search with optional brand and price-range filters.
     */
    public Page<ProductSummaryResponse> listProducts(
            Pageable pageable, String q, String brand, BigDecimal minPrice, BigDecimal maxPrice) {
        Specification<Product> spec = buildSpecification(q, brand, minPrice, maxPrice);
        return productRepository.findAll(spec, pageable).map(this::toSummary);
    }

    private Specification<Product> buildSpecification(
            String q, String brand, BigDecimal minPrice, BigDecimal maxPrice) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isTrue(root.get("active")));
            predicates.add(cb.equal(root.get("verificationStatus"), VerificationStatus.AUTHENTIC_VERIFIED));

            if (q != null && !q.isBlank()) {
                String pattern = "%" + q.toLowerCase().trim() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("brand").get("name")), pattern),
                        cb.like(cb.lower(root.get("model")), pattern),
                        cb.like(cb.lower(root.get("colorway")), pattern),
                        cb.like(cb.lower(root.get("sku")), pattern)
                ));
            }

            if (brand != null && !brand.isBlank()) {
                predicates.add(cb.equal(
                        cb.lower(root.get("brand").get("name")),
                        brand.toLowerCase().trim()
                ));
            }

            if (minPrice != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("basePrice"), minPrice));
            }

            if (maxPrice != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("basePrice"), maxPrice));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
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
                p.getBrand().getName(),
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
                p.getBrand().getName(),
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
