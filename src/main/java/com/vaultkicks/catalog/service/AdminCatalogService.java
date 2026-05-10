package com.vaultkicks.catalog.service;

import com.vaultkicks.auth.entity.User;
import com.vaultkicks.auth.repository.UserRepository;
import com.vaultkicks.catalog.dto.CreateVariantInput;
import com.vaultkicks.catalog.dto.admin.*;
import com.vaultkicks.catalog.entity.AuthenticityReview;
import com.vaultkicks.catalog.entity.Brand;
import com.vaultkicks.catalog.entity.Product;
import com.vaultkicks.catalog.entity.ProductImage;
import com.vaultkicks.catalog.entity.SizeVariant;
import com.vaultkicks.catalog.repository.AuthenticityReviewRepository;
import com.vaultkicks.catalog.repository.BrandRepository;
import com.vaultkicks.catalog.repository.ProductRepository;
import com.vaultkicks.common.enums.VerificationStatus;
import com.vaultkicks.common.exception.BusinessException;
import com.vaultkicks.common.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
@PreAuthorize("hasRole('ADMIN')")
public class AdminCatalogService {

    private final ProductRepository productRepository;
    private final AuthenticityReviewRepository authenticityReviewRepository;
    private final UserRepository userRepository;
    private final BrandRepository brandRepository;

    // ---------- Product CRUD ----------

    public AdminProductResponse createProduct(CreateProductRequest request) {
        if (productRepository.findBySku(request.sku()).isPresent()) {
            throw new IllegalArgumentException("SKU already exists: " + request.sku());
        }

        Set<String> seenLabels = new HashSet<>();
        for (CreateVariantInput v : request.variants()) {
            String normalized = v.sizeLabel().trim().toLowerCase();
            if (!seenLabels.add(normalized)) {
                throw new BusinessException("DUPLICATE_SIZE_LABEL",
                    "Size labels must be unique within a product: " + v.sizeLabel().trim());
            }
        }

        Product product = Product.builder()
            .sku(request.sku().trim())
            .brand(loadBrandByName(request.brand()))
            .model(request.model().trim())
            .colorway(request.colorway() != null ? request.colorway().trim() : null)
            .description(request.description())
            .condition(request.condition())
            .basePrice(request.basePrice())
            .verificationStatus(VerificationStatus.PENDING)  // forced — admin cannot create pre-verified
            .active(true)
            .build();

        for (CreateVariantInput v : request.variants()) {
            SizeVariant sv = SizeVariant.builder()
                .product(product)
                .sizeLabel(v.sizeLabel().trim())
                .stockOnHand(v.stockOnHand())
                .committedQty(0)
                .priceOverride(v.priceOverride())
                .active(true)
                .build();
            product.getSizeVariants().add(sv);
        }

        Product saved = productRepository.save(product);
        log.info("Admin created product [id={}, sku={}, status=PENDING, variantCount={}]",
            saved.getId(), saved.getSku(), saved.getSizeVariants().size());
        return toAdminResponse(saved);
    }

    @Transactional(readOnly = true)
    public Page<AdminProductResponse> listAllProducts(Pageable pageable) {
        return productRepository.findAll(pageable).map(this::toAdminResponse);
    }

    @Transactional(readOnly = true)
    public AdminProductResponse getProduct(UUID id) {
        return toAdminResponse(loadProduct(id));
    }

    public AdminProductResponse updateProduct(UUID id, UpdateProductRequest request) {
        Product product = loadProduct(id);

        if (request.brand() != null) product.setBrand(loadBrandByName(request.brand()));
        if (request.model() != null) product.setModel(request.model().trim());
        if (request.colorway() != null) product.setColorway(request.colorway().trim());
        if (request.description() != null) product.setDescription(request.description());
        if (request.condition() != null) product.setCondition(request.condition());
        if (request.basePrice() != null) product.setBasePrice(request.basePrice());

        Product saved = productRepository.save(product);
        log.info("Admin updated product [id={}]", saved.getId());
        return toAdminResponse(saved);
    }

    public void deactivateProduct(UUID id) {
        Product product = loadProduct(id);
        product.setActive(false);
        productRepository.save(product);
        log.info("Admin deactivated product [id={}]", id);
    }

    // ---------- Verification workflow ----------

    public AdminProductResponse verifyProduct(UUID productId, VerifyProductRequest request, String adminEmail) {
        Product product = loadProduct(productId);
        User reviewer = loadReviewer(adminEmail);

        product.setVerificationStatus(VerificationStatus.AUTHENTIC_VERIFIED);
        productRepository.save(product);

        AuthenticityReview review = AuthenticityReview.builder()
            .product(product)
            .reviewer(reviewer)
            .decision(VerificationStatus.AUTHENTIC_VERIFIED)
            .notes(request.notes())
            .reviewedAt(LocalDateTime.now())
            .build();
        authenticityReviewRepository.save(review);

        log.info("Admin verified product [id={}, reviewer={}]", productId, adminEmail);
        return toAdminResponse(product);
    }

    public AdminProductResponse rejectProduct(UUID productId, RejectProductRequest request, String adminEmail) {
        Product product = loadProduct(productId);
        User reviewer = loadReviewer(adminEmail);

        product.setVerificationStatus(VerificationStatus.REJECTED);
        productRepository.save(product);

        AuthenticityReview review = AuthenticityReview.builder()
            .product(product)
            .reviewer(reviewer)
            .decision(VerificationStatus.REJECTED)
            .notes(request.notes())
            .reviewedAt(LocalDateTime.now())
            .build();
        authenticityReviewRepository.save(review);

        log.info("Admin rejected product [id={}, reviewer={}]", productId, adminEmail);
        return toAdminResponse(product);
    }

    // ---------- Size variants ----------

    public AdminProductResponse upsertSizeVariant(UUID productId, UpsertSizeVariantRequest request) {
        Product product = loadProduct(productId);

        // Find existing active variant with same size label, or create new
        SizeVariant variant = product.getSizeVariants().stream()
            .filter(sv -> sv.isActive() && sv.getSizeLabel().equalsIgnoreCase(request.sizeLabel().trim()))
            .findFirst()
            .orElseGet(() -> {
                SizeVariant sv = SizeVariant.builder()
                    .product(product)
                    .sizeLabel(request.sizeLabel().trim())
                    .stockOnHand(0)
                    .committedQty(0)
                    .active(true)
                    .build();
                product.getSizeVariants().add(sv);
                return sv;
            });

        variant.setStockOnHand(request.stockOnHand());
        variant.setPriceOverride(request.priceOverride());

        productRepository.save(product);  // cascade saves the variant
        log.info("Admin upserted size variant [productId={}, size={}, stock={}]",
            productId, request.sizeLabel(), request.stockOnHand());
        return toAdminResponse(product);
    }

    public AdminProductResponse deactivateSizeVariant(UUID productId, UUID variantId) {
        Product product = loadProduct(productId);

        SizeVariant variant = product.getSizeVariants().stream()
            .filter(sv -> sv.getId().equals(variantId))
            .findFirst()
            .orElseThrow(() -> new ResourceNotFoundException("Size variant not found: " + variantId));

        variant.setActive(false);
        productRepository.save(product);
        log.info("Admin deactivated size variant [productId={}, variantId={}]", productId, variantId);
        return toAdminResponse(product);
    }

    // ---------- Images ----------

    public AdminProductResponse addImage(UUID productId, CreateImageRequest request) {
        Product product = loadProduct(productId);

        int order = request.sortOrder() != null ? request.sortOrder() : product.getImages().size();

        ProductImage image = ProductImage.builder()
            .product(product)
            .imageUrl(request.imageUrl().trim())
            .sortOrder(order)
            .build();
        product.getImages().add(image);

        productRepository.save(product);
        log.info("Admin added image [productId={}, sortOrder={}]", productId, order);
        return toAdminResponse(product);
    }

    public AdminProductResponse removeImage(UUID productId, UUID imageId) {
        Product product = loadProduct(productId);

        boolean removed = product.getImages().removeIf(img -> img.getId().equals(imageId));
        if (!removed) {
            throw new ResourceNotFoundException("Image not found: " + imageId);
        }

        productRepository.save(product);  // orphanRemoval=true triggers DELETE on the image
        log.info("Admin removed image [productId={}, imageId={}]", productId, imageId);
        return toAdminResponse(product);
    }

    // ---------- Helpers ----------

    private Product loadProduct(UUID id) {
        return productRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + id));
    }

    private User loadReviewer(String email) {
        return userRepository.findByEmail(email)
            .orElseThrow(() -> new IllegalStateException("Authenticated reviewer not found: " + email));
    }

    private Brand loadBrandByName(String brandName) {
        String trimmed = brandName == null ? "" : brandName.trim();
        return brandRepository.findByNameIgnoreCase(trimmed)
            .orElseThrow(() -> new BusinessException("BRAND_NOT_FOUND", "Brand not found: " + trimmed));
    }

    private AdminProductResponse toAdminResponse(Product p) {
        List<AdminProductResponse.AdminSizeVariantResponse> variants = p.getSizeVariants().stream()
            .sorted(Comparator.comparing(SizeVariant::getSizeLabel))
            .map(sv -> new AdminProductResponse.AdminSizeVariantResponse(
                sv.getId(),
                sv.getSizeLabel(),
                sv.getStockOnHand(),
                sv.getCommittedQty(),
                sv.availableStock(),
                sv.getPriceOverride(),
                sv.effectivePrice(),
                sv.isActive()
            ))
            .toList();

        List<AdminProductResponse.AdminImageResponse> images = p.getImages().stream()
            .sorted(Comparator.comparingInt(ProductImage::getSortOrder))
            .map(img -> new AdminProductResponse.AdminImageResponse(
                img.getId(),
                img.getImageUrl(),
                img.getSortOrder()
            ))
            .toList();

        return new AdminProductResponse(
            p.getId(),
            p.getSku(),
            p.getBrand().getName(),
            p.getModel(),
            p.getColorway(),
            p.getDescription(),
            p.getCondition(),
            p.getBasePrice(),
            p.getVerificationStatus(),
            p.isActive(),
            p.getCreatedAt(),
            p.getUpdatedAt(),
            variants,
            images
        );
    }
}
