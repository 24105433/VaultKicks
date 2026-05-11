package com.vaultkicks.catalog.service;

import com.vaultkicks.auth.entity.User;
import com.vaultkicks.auth.repository.UserRepository;
import com.vaultkicks.catalog.dto.CreateVariantInput;
import com.vaultkicks.catalog.dto.admin.*;
import com.vaultkicks.catalog.entity.AuthenticityReview;
import com.vaultkicks.catalog.entity.Brand;
import com.vaultkicks.catalog.entity.Colorway;
import com.vaultkicks.catalog.entity.Product;
import com.vaultkicks.catalog.entity.ProductImage;
import com.vaultkicks.catalog.entity.SizeVariant;
import com.vaultkicks.catalog.repository.AuthenticityReviewRepository;
import com.vaultkicks.catalog.repository.BrandRepository;
import com.vaultkicks.catalog.repository.ColorwayRepository;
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
    private final ColorwayRepository colorwayRepository;
    private final AuthenticityReviewRepository authenticityReviewRepository;
    private final UserRepository userRepository;
    private final BrandRepository brandRepository;

    // ---------- Product CRUD ----------

    public AdminProductResponse createProduct(CreateProductRequest request) {
        CreateColorwayInput cwReq = request.firstColorway();
        if (colorwayRepository.existsBySkuIgnoreCase(cwReq.sku())) {
            throw new BusinessException("SKU_ALREADY_EXISTS", "SKU already exists: " + cwReq.sku());
        }

        Set<String> seenLabels = new HashSet<>();
        for (CreateVariantInput v : cwReq.variants()) {
            String normalized = v.sizeLabel().trim().toLowerCase();
            if (!seenLabels.add(normalized)) {
                throw new BusinessException("DUPLICATE_SIZE_LABEL",
                        "Size labels must be unique within a product: " + v.sizeLabel().trim());
            }
        }

        Product product = Product.builder()
                .brand(loadBrandByName(request.brand()))
                .model(request.model().trim())
                .description(request.description())
                .condition(request.condition())
                .verificationStatus(VerificationStatus.PENDING)  // forced — admin cannot create pre-verified
                .active(true)
                .build();

        Colorway colorway = Colorway.builder()
                .product(product)
                .sku(cwReq.sku().trim())
                .name(cwReq.name().trim())
                .basePrice(cwReq.basePrice())
                .active(true)
                .build();
        product.getColorways().add(colorway);

        for (CreateVariantInput v : cwReq.variants()) {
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

        List<CreateImageInput> imageInputs = cwReq.images() != null ? cwReq.images() : List.of();
        for (CreateImageInput img : imageInputs) {
            ProductImage pi = ProductImage.builder()
                    .colorway(colorway)
                    .imageUrl(img.imageUrl().trim())
                    .sortOrder(img.sortOrder())
                    .build();
            colorway.getImages().add(pi);
        }

        Product saved = productRepository.save(product);
        log.info("Admin created product [id={}, firstSku={}, status=PENDING, variantCount={}]",
                saved.getId(), colorway.getSku(), colorway.getSizeVariants().size());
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

        if (request.brand() != null) {
            product.setBrand(loadBrandByName(request.brand()));
        }
        if (request.model() != null) {
            product.setModel(request.model().trim());
        }
        if (request.description() != null) {
            product.setDescription(request.description());
        }
        if (request.condition() != null) {
            product.setCondition(request.condition());
        }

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

    // ---------- Size variants (per colorway, F10b) ----------

    public AdminProductResponse upsertSizeVariant(UUID productId, UUID colorwayId, UpsertSizeVariantRequest request) {
        Product product = loadProduct(productId);
        Colorway colorway = resolveColorway(product, colorwayId);

        SizeVariant variant = colorway.getSizeVariants().stream()
                .filter(sv -> sv.isActive() && sv.getSizeLabel().equalsIgnoreCase(request.sizeLabel().trim()))
                .findFirst()
                .orElseGet(() -> {
                    SizeVariant sv = SizeVariant.builder()
                            .colorway(colorway)
                            .sizeLabel(request.sizeLabel().trim())
                            .stockOnHand(0)
                            .committedQty(0)
                            .active(true)
                            .build();
                    colorway.getSizeVariants().add(sv);
                    return sv;
                });

        variant.setStockOnHand(request.stockOnHand());
        variant.setPriceOverride(request.priceOverride());

        productRepository.save(product);  // cascade saves the variant
        log.info("Admin upserted size variant [productId={}, colorwayId={}, size={}, stock={}]",
                productId, colorwayId, request.sizeLabel(), request.stockOnHand());
        return toAdminResponse(loadProduct(productId));
    }

    public AdminProductResponse deactivateSizeVariant(UUID productId, UUID colorwayId, UUID variantId) {
        Product product = loadProduct(productId);
        Colorway colorway = resolveColorway(product, colorwayId);

        SizeVariant variant = colorway.getSizeVariants().stream()
                .filter(sv -> sv.getId().equals(variantId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Size variant not found: " + variantId));

        variant.setActive(false);
        productRepository.save(product);
        log.info("Admin deactivated size variant [productId={}, colorwayId={}, variantId={}]",
                productId, colorwayId, variantId);
        return toAdminResponse(loadProduct(productId));
    }

    // ---------- Images (per colorway, F10b) ----------

    public AdminProductResponse addImage(UUID productId, UUID colorwayId, CreateImageRequest request) {
        Product product = loadProduct(productId);
        Colorway colorway = resolveColorway(product, colorwayId);

        int order = request.sortOrder() != null ? request.sortOrder() : colorway.getImages().size();

        ProductImage image = ProductImage.builder()
                .colorway(colorway)
                .imageUrl(request.imageUrl().trim())
                .sortOrder(order)
                .build();
        colorway.getImages().add(image);

        productRepository.save(product);
        log.info("Admin added image [productId={}, colorwayId={}, sortOrder={}]", productId, colorwayId, order);
        return toAdminResponse(loadProduct(productId));
    }

    public AdminProductResponse removeImage(UUID productId, UUID colorwayId, UUID imageId) {
        Product product = loadProduct(productId);
        Colorway colorway = resolveColorway(product, colorwayId);

        boolean removed = colorway.getImages().removeIf(img -> img.getId().equals(imageId));
        if (!removed) {
            throw new ResourceNotFoundException("Image not found: " + imageId);
        }

        productRepository.save(product);  // orphanRemoval=true triggers DELETE on the image
        log.info("Admin removed image [productId={}, colorwayId={}, imageId={}]", productId, colorwayId, imageId);
        return toAdminResponse(loadProduct(productId));
    }

    // ---------- Helpers ----------

    private Product loadProduct(UUID id) {
        return productRepository.findWithDetailsById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + id));
    }

    private Colorway resolveColorway(Product product, UUID colorwayId) {
        return product.getColorways().stream()
                .filter(c -> c.getId().equals(colorwayId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Colorway not found in this product: " + colorwayId));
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
        List<AdminProductResponse.AdminColorwayDetail> colorwayDetails = p.getColorways().stream()
                .sorted(Comparator.comparing(Colorway::getCreatedAt))
                .map(this::toAdminColorwayDetail)
                .toList();

        if (colorwayDetails.isEmpty()) {
            throw new IllegalStateException("Product has no colorways: " + p.getId());
        }

        AdminProductResponse.AdminColorwayDetail flatSource = colorwayDetails.stream()
                .filter(AdminProductResponse.AdminColorwayDetail::active)
                .findFirst()
                .orElse(colorwayDetails.get(0));

        return new AdminProductResponse(
                p.getId(),
                p.getBrand().getName(),
                p.getModel(),
                p.getDescription(),
                p.getCondition(),
                p.getVerificationStatus(),
                p.isActive(),
                p.getCreatedAt(),
                p.getUpdatedAt(),
                colorwayDetails,
                flatSource.sku(),
                flatSource.name(),
                flatSource.basePrice(),
                flatSource.sizeVariants(),
                flatSource.images()
        );
    }

    private AdminProductResponse.AdminColorwayDetail toAdminColorwayDetail(Colorway cw) {
        List<AdminProductResponse.AdminSizeVariantResponse> variants = cw.getSizeVariants().stream()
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

        List<AdminProductResponse.AdminImageResponse> images = cw.getImages().stream()
                .sorted(Comparator.comparingInt(ProductImage::getSortOrder))
                .map(img -> new AdminProductResponse.AdminImageResponse(
                        img.getId(),
                        img.getImageUrl(),
                        img.getSortOrder()
                ))
                .toList();

        return new AdminProductResponse.AdminColorwayDetail(
                cw.getId(),
                cw.getSku(),
                cw.getName(),
                cw.getBasePrice(),
                cw.isActive(),
                variants,
                images
        );
    }
}
