package com.vaultkicks.auth.service;

import com.vaultkicks.auth.dto.ChangePasswordRequest;
import com.vaultkicks.auth.dto.RegisterRequest;
import com.vaultkicks.auth.dto.UpdateProfileRequest;
import com.vaultkicks.auth.dto.UserResponse;
import com.vaultkicks.auth.entity.User;
import com.vaultkicks.auth.mapper.UserMapper;
import com.vaultkicks.auth.repository.UserRepository;
import com.vaultkicks.common.enums.UserRole;
import com.vaultkicks.common.exception.EmailAlreadyExistsException;
import com.vaultkicks.common.exception.InvalidCurrentPasswordException;
import com.vaultkicks.common.exception.ResourceNotFoundException;
import com.vaultkicks.common.exception.WeakPasswordException;
import com.vaultkicks.notification.service.EmailNotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final UserMapper userMapper;
    private final EmailNotificationService emailNotificationService;

    /**
     * Registers a new customer account.
     *
     * Implements FR-002 (registration) and NFR-SEC-001 (BCrypt password hashing).
     * Privilege escalation prevention: role is forced to CUSTOMER regardless of input.
     *
     * @param request validated registration data
     * @return the persisted User
     * @throws EmailAlreadyExistsException if email is already registered
     * @throws WeakPasswordException       if password fails service-layer policy
     */
    @Transactional
    public User register(RegisterRequest request) {
        String normalizedEmail = normalizeEmail(request.email());
        validatePassword(request.password());

        if (userRepository.existsByEmail(normalizedEmail)) {
            log.info("Registration rejected: email already exists [{}]", normalizedEmail);
            throw new EmailAlreadyExistsException(normalizedEmail);
        }

        String hashedPassword = passwordEncoder.encode(request.password());

        User user = User.builder()
                .email(normalizedEmail)
                .passwordHash(hashedPassword)
                .role(UserRole.CUSTOMER)  // privilege escalation prevention
                .firstName(request.firstName().trim())
                .lastName(request.lastName().trim())
                .phoneNumber(request.phoneNumber() != null ? request.phoneNumber().trim() : null)
                .active(true)
                .build();

        User saved = userRepository.save(user);
        log.info("User registered successfully [id={}, email={}]", saved.getId(), saved.getEmail());
        scheduleWelcomeEmailAfterCommit(saved.getId());
        return saved;
    }

    private void scheduleWelcomeEmailAfterCommit(UUID userId) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            try {
                emailNotificationService.sendWelcomeEmail(userId);
            } catch (Exception e) {
                log.warn("Welcome email scheduling failed: {}", e.getMessage());
            }
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {
                    @Override
                    public void afterCommit() {
                        try {
                            emailNotificationService.sendWelcomeEmail(userId);
                        } catch (Exception e) {
                            log.warn("Welcome email scheduling failed: {}", e.getMessage());
                        }
                    }
                });
    }

    @Transactional
    public UserResponse updateProfile(String currentEmail, UpdateProfileRequest request) {
        User user = userRepository.findByEmail(currentEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        user.setFirstName(request.firstName().trim());
        user.setLastName(request.lastName().trim());
        user.setPhoneNumber(request.phone().trim());
        user = userRepository.save(user);
        log.info("Profile updated [userId={}]", user.getId());
        return userMapper.toResponse(user);
    }

    @Transactional
    public void changePassword(String currentEmail, ChangePasswordRequest request) {
        User user = userRepository.findByEmail(currentEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new InvalidCurrentPasswordException();
        }
        validatePassword(request.newPassword());
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
        log.info("Password changed [userId={}]", user.getId());
    }

    private String normalizeEmail(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new IllegalArgumentException("Email cannot be blank");
        }
        return raw.trim().toLowerCase();
    }

    private void validatePassword(String password) {
        if (password == null || password.length() < 8) {
            throw new WeakPasswordException("Password must be at least 8 characters");
        }
    }
}
