package com.vaultkicks.cart.service;

import com.vaultkicks.auth.entity.User;
import com.vaultkicks.auth.repository.UserRepository;
import com.vaultkicks.cart.dto.AddCartItemRequest;
import com.vaultkicks.cart.dto.CartResponse;
import com.vaultkicks.cart.dto.UpdateCartItemRequest;
import com.vaultkicks.cart.entity.Cart;
import com.vaultkicks.cart.entity.CartItem;
import com.vaultkicks.cart.repository.CartRepository;
import com.vaultkicks.catalog.entity.Product;
import com.vaultkicks.catalog.entity.ProductImage;
import com.vaultkicks.catalog.entity.SizeVariant;
import com.vaultkicks.catalog.repository.SizeVariantRepository;
import com.vaultkicks.common.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class CartService {

    private static final int MAX_QUANTITY_PER_ITEM = 10;

    private final CartRepository cartRepository;
    private final SizeVariantRepository sizeVariantRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public CartResponse getCart(String userEmail) {
        UUID userId = loadUserId(userEmail);
        Cart cart = cartRepository.findByUserId(userId).orElse(null);
        if (cart == null) {
            return new CartResponse(null, List.of(), 0, BigDecimal.ZERO);
        }
        return toResponse(cart);
    }

    public CartResponse addItem(String userEmail, AddCartItemRequest request) {
        User user = loadUser(userEmail);
        Cart cart = cartRepository.findByUserId(user.getId())
            .orElseGet(() -> createNewCart(user));

        SizeVariant variant = sizeVariantRepository.findById(request.sizeVariantId())
            .orElseThrow(() -> new ResourceNotFoundException("Size variant not found: " + request.sizeVariantId()));

        if (!variant.isActive() || !variant.getColorway().getProduct().isPurchasable()) {
            throw new IllegalArgumentException("This product is not available for purchase");
        }

        CartItem existing = cart.getItems().stream()
            .filter(item -> item.getSizeVariant().getId().equals(variant.getId()))
            .findFirst()
            .orElse(null);

        int newQuantity;
        if (existing != null) {
            newQuantity = existing.getQuantity() + request.quantity();
        } else {
            newQuantity = request.quantity();
        }

        if (newQuantity > MAX_QUANTITY_PER_ITEM) {
            throw new IllegalArgumentException(
                "Cannot add: would exceed max quantity per item (" + MAX_QUANTITY_PER_ITEM + ")");
        }

        if (!variant.hasOnHandFor(newQuantity)) {
            throw new IllegalArgumentException(
                "Insufficient stock for requested quantity. Available: " + variant.availableStock());
        }

        if (existing != null) {
            existing.setQuantity(newQuantity);
        } else {
            CartItem newItem = CartItem.builder()
                .cart(cart)
                .sizeVariant(variant)
                .quantity(newQuantity)
                .build();
            cart.getItems().add(newItem);
        }

        cartRepository.save(cart);
        log.info("Added to cart [user={}, variant={}, quantity={}]",
            userEmail, variant.getId(), newQuantity);
        return toResponse(cart);
    }

    public CartResponse updateItem(String userEmail, UUID itemId, UpdateCartItemRequest request) {
        Cart cart = loadUserCart(userEmail);

        CartItem item = cart.getItems().stream()
            .filter(it -> it.getId().equals(itemId))
            .findFirst()
            .orElseThrow(() -> new ResourceNotFoundException("Cart item not found: " + itemId));

        if (request.quantity() == 0) {
            cart.getItems().remove(item);
            log.info("Removed cart item via quantity=0 [user={}, itemId={}]", userEmail, itemId);
        } else {
            if (!item.getSizeVariant().hasOnHandFor(request.quantity())) {
                throw new IllegalArgumentException(
                    "Insufficient stock for requested quantity. Available: "
                        + item.getSizeVariant().availableStock());
            }
            item.setQuantity(request.quantity());
            log.info("Updated cart item [user={}, itemId={}, quantity={}]",
                userEmail, itemId, request.quantity());
        }

        cartRepository.save(cart);
        return toResponse(cart);
    }

    public CartResponse removeItem(String userEmail, UUID itemId) {
        Cart cart = loadUserCart(userEmail);

        boolean removed = cart.getItems().removeIf(it -> it.getId().equals(itemId));
        if (!removed) {
            throw new ResourceNotFoundException("Cart item not found: " + itemId);
        }

        cartRepository.save(cart);
        log.info("Removed cart item [user={}, itemId={}]", userEmail, itemId);
        return toResponse(cart);
    }

    public CartResponse clearCart(String userEmail) {
        Cart cart = loadUserCart(userEmail);
        cart.getItems().clear();
        cartRepository.save(cart);
        log.info("Cleared cart [user={}]", userEmail);
        return toResponse(cart);
    }

    private Cart createNewCart(User user) {
        Cart cart = Cart.builder()
            .user(user)
            .build();
        return cartRepository.save(cart);
    }

    private Cart loadUserCart(String email) {
        UUID userId = loadUserId(email);
        return cartRepository.findByUserId(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Cart is empty"));
    }

    private User loadUser(String email) {
        return userRepository.findByEmail(email)
            .orElseThrow(() -> new IllegalStateException("Authenticated user not found: " + email));
    }

    private UUID loadUserId(String email) {
        return loadUser(email).getId();
    }

    private CartResponse toResponse(Cart cart) {
        List<CartResponse.CartItemResponse> items = cart.getItems().stream()
            .sorted(Comparator.comparing(it -> it.getCreatedAt() != null
                ? it.getCreatedAt() : java.time.LocalDateTime.MIN))
            .map(this::toItemResponse)
            .toList();

        BigDecimal totalPrice = items.stream()
            .map(CartResponse.CartItemResponse::lineTotal)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        int totalItemCount = items.stream()
            .mapToInt(CartResponse.CartItemResponse::quantity)
            .sum();

        return new CartResponse(cart.getId(), items, totalItemCount, totalPrice);
    }

    private CartResponse.CartItemResponse toItemResponse(CartItem item) {
        SizeVariant variant = item.getSizeVariant();
        var colorway = variant.getColorway();
        Product product = colorway.getProduct();
        BigDecimal unitPrice = variant.effectivePrice();
        BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(item.getQuantity()));

        String primaryImage = colorway.getImages().stream()
                .min(Comparator.comparingInt(ProductImage::getSortOrder))
                .map(ProductImage::getImageUrl)
                .orElse(null);

        return new CartResponse.CartItemResponse(
            item.getId(),
            variant.getId(),
            product.getId(),
            colorway.getSku(),
            product.getBrand().getName(),
            product.getModel(),
            colorway.getName(),
            product.getCondition(),
            variant.getSizeLabel(),
            primaryImage,
            unitPrice,
            item.getQuantity(),
            lineTotal,
            variant.availableStock(),
            variant.isActive() && product.isPurchasable()
        );
    }
}
