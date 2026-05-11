package com.vaultkicks.catalog.service;

import com.vaultkicks.catalog.dto.ProductDetailResponse;
import com.vaultkicks.catalog.dto.ProductSummaryResponse;
import com.vaultkicks.catalog.entity.Colorway;
import com.vaultkicks.catalog.entity.Product;
import com.vaultkicks.catalog.entity.ProductImage;
import com.vaultkicks.catalog.entity.SizeVariant;
import com.vaultkicks.catalog.repository.ProductRepository;
import com.vaultkicks.common.enums.VerificationStatus;
import com.vaultkicks.common.exception.ResourceNotFoundException;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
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
        Pageable effectivePageable = remapCatalogSort(pageable);
        return productRepository.findAll(spec, effectivePageable).map(this::toSummary);
    }

    private Pageable remapCatalogSort(Pageable pageable) {
        if (!pageable.getSort().isSorted()) {
            return pageable;
        }
        List<Sort.Order> orders = new ArrayList<>();
        for (Sort.Order o : pageable.getSort()) {
            if ("basePrice".equals(o.getProperty())) {
                orders.add(new Sort.Order(o.getDirection(), "sortBasePrice"));
            } else {
                orders.add(o);
            }
        }
        return PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), Sort.by(orders));
    }

    private Specification<Product> buildSpecification(
            String q, String brand, BigDecimal minPrice, BigDecimal maxPrice) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isTrue(root.get("active")));
            predicates.add(cb.equal(root.get("verificationStatus"), VerificationStatus.AUTHENTIC_VERIFIED));

            Subquery<Colorway> hasSellableColorway = query.subquery(Colorway.class);
            Root<Colorway> sellCwRoot = hasSellableColorway.from(Colorway.class);
            Join<Colorway, SizeVariant> sellSvJoin = sellCwRoot.join("sizeVariants");
            hasSellableColorway.select(sellCwRoot)
                    .where(cb.and(
                            cb.equal(sellCwRoot.get("product").get("id"), root.get("id")),
                            cb.isTrue(sellCwRoot.get("active")),
                            cb.isTrue(sellSvJoin.get("active"))));
            predicates.add(cb.exists(hasSellableColorway));

            if (q != null && !q.isBlank()) {
                String pattern = "%" + q.toLowerCase().trim() + "%";

                Subquery<UUID> cwSub = query.subquery(UUID.class);
                Root<Colorway> cwRoot = cwSub.from(Colorway.class);
                cwSub.select(cwRoot.get("product").get("id"))
                        .where(cb.and(
                                cb.isTrue(cwRoot.get("active")),
                                cb.or(
                                        cb.like(cb.lower(cwRoot.get("name")), pattern),
                                        cb.like(cb.lower(cwRoot.get("sku")), pattern))));

                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("brand").get("name")), pattern),
                        cb.like(cb.lower(root.get("model")), pattern),
                        root.get("id").in(cwSub)));
            }

            if (brand != null && !brand.isBlank()) {
                predicates.add(cb.equal(
                        cb.lower(root.get("brand").get("name")),
                        brand.toLowerCase().trim()));
            }

            if (minPrice != null) {
                Subquery<UUID> sq = query.subquery(UUID.class);
                Root<Colorway> cwRoot = sq.from(Colorway.class);
                sq.select(cwRoot.get("product").get("id"))
                        .where(cb.and(
                                cb.isTrue(cwRoot.get("active")),
                                cb.greaterThanOrEqualTo(cwRoot.get("basePrice"), minPrice)));
                predicates.add(root.get("id").in(sq));
            }

            if (maxPrice != null) {
                Subquery<UUID> sq = query.subquery(UUID.class);
                Root<Colorway> cwRoot = sq.from(Colorway.class);
                sq.select(cwRoot.get("product").get("id"))
                        .where(cb.and(
                                cb.isTrue(cwRoot.get("active")),
                                cb.lessThanOrEqualTo(cwRoot.get("basePrice"), maxPrice)));
                predicates.add(root.get("id").in(sq));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    /**
     * Public product detail — IC-03 enforced (404 for unverified products).
     */
    public ProductDetailResponse getPublicById(UUID id) {
        Product product = productRepository.findWithDetailsById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + id));
        if (!product.isPurchasable()) {
            throw new ResourceNotFoundException("Product not found: " + id);  // hide existence from public
        }
        if (!hasPublicSellableColorway(product)) {
            throw new ResourceNotFoundException("Product not found: " + id);
        }
        return toDetail(product);
    }

    private boolean hasPublicSellableColorway(Product product) {
        return product.getColorways().stream()
                .filter(Colorway::isActive)
                .anyMatch(cw -> cw.getSizeVariants().stream().anyMatch(SizeVariant::isActive));
    }

    private ProductSummaryResponse toSummary(Product p) {
        Colorway firstColorway = p.getColorways().stream()
                .filter(Colorway::isActive)
                .min(Comparator.comparing(Colorway::getCreatedAt))
                .orElseThrow(() -> new IllegalStateException("Product has no active colorways: " + p.getId()));

        String primaryImage = firstColorway.getImages().stream()
                .min(Comparator.comparingInt(ProductImage::getSortOrder))
                .map(ProductImage::getImageUrl)
                .orElse(null);

        boolean inStock = p.getColorways().stream()
                .filter(Colorway::isActive)
                .flatMap(c -> c.getSizeVariants().stream())
                .filter(SizeVariant::isActive)
                .anyMatch(sv -> sv.availableStock() > 0);

        return new ProductSummaryResponse(
                p.getId(),
                firstColorway.getSku(),
                p.getBrand().getName(),
                p.getModel(),
                firstColorway.getName(),
                p.getCondition(),
                firstColorway.getBasePrice(),
                primaryImage,
                inStock
        );
    }

    private ProductDetailResponse toDetail(Product p) {
        List<Colorway> activeColorways = p.getColorways().stream()
                .filter(Colorway::isActive)
                .sorted(Comparator.comparing(Colorway::getCreatedAt))
                .toList();

        Colorway first = activeColorways.stream()
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("Product has no active colorways: " + p.getId()));

        List<String> flatImageUrls = first.getImages().stream()
                .sorted(Comparator.comparingInt(ProductImage::getSortOrder))
                .map(ProductImage::getImageUrl)
                .toList();

        List<ProductDetailResponse.SizeVariantResponse> flatVariants = first.getSizeVariants().stream()
                .filter(SizeVariant::isActive)
                .sorted(Comparator.comparing(SizeVariant::getSizeLabel))
                .map(sv -> new ProductDetailResponse.SizeVariantResponse(
                        sv.getId(),
                        sv.getSizeLabel(),
                        sv.availableStock(),
                        sv.effectivePrice()
                ))
                .toList();

        List<ProductDetailResponse.ColorwayDetail> colorwayDetails = activeColorways.stream()
                .map(this::toColorwayDetail)
                .toList();

        return new ProductDetailResponse(
                p.getId(),
                first.getSku(),
                p.getBrand().getName(),
                p.getModel(),
                first.getName(),
                p.getDescription(),
                p.getCondition(),
                first.getBasePrice(),
                flatImageUrls,
                flatVariants,
                colorwayDetails
        );
    }

    private ProductDetailResponse.ColorwayDetail toColorwayDetail(Colorway cw) {
        List<String> imageUrls = cw.getImages().stream()
                .sorted(Comparator.comparingInt(ProductImage::getSortOrder))
                .map(ProductImage::getImageUrl)
                .toList();
        List<ProductDetailResponse.SizeVariantResponse> variants = cw.getSizeVariants().stream()
                .filter(SizeVariant::isActive)
                .sorted(Comparator.comparing(SizeVariant::getSizeLabel))
                .map(sv -> new ProductDetailResponse.SizeVariantResponse(
                        sv.getId(),
                        sv.getSizeLabel(),
                        sv.availableStock(),
                        sv.effectivePrice()
                ))
                .toList();
        return new ProductDetailResponse.ColorwayDetail(
                cw.getId(),
                cw.getSku(),
                cw.getName(),
                cw.getBasePrice(),
                imageUrls,
                variants
        );
    }
}
