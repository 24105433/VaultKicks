package com.vaultkicks.auth.controller;

import com.vaultkicks.auth.dto.RegisterRequest;
import com.vaultkicks.auth.dto.UserResponse;
import com.vaultkicks.auth.entity.User;
import com.vaultkicks.auth.mapper.UserMapper;
import com.vaultkicks.auth.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Slf4j
public class AuthController {

    private final AuthService authService;
    private final UserMapper userMapper;

    /**
     * Register a new customer account.
     *
     * Implements FR-002.
     *
     * @param request validated registration data
     * @return 201 Created with user details (NEVER includes password)
     */
    @PostMapping("/register")
    public ResponseEntity<UserResponse> register(@Valid @RequestBody RegisterRequest request) {
        User user = authService.register(request);
        UserResponse response = userMapper.toResponse(user);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}
