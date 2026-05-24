package com.vaultkicks.support.controller;

import com.vaultkicks.auth.entity.User;
import com.vaultkicks.auth.repository.UserRepository;
import com.vaultkicks.support.dto.ProblemReportRequest;
import com.vaultkicks.support.service.SupportEmailService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/support")
@RequiredArgsConstructor
@PreAuthorize("isAuthenticated()")
public class SupportController {

    private final SupportEmailService supportEmailService;
    private final UserRepository userRepository;

    @PostMapping("/problem-report")
    public ResponseEntity<Void> submitProblemReport(
            @Valid @RequestBody ProblemReportRequest request,
            Authentication authentication) {
        User user = userRepository
                .findByEmail(authentication.getName())
                .orElseThrow(() -> new IllegalStateException(
                        "Authenticated user not found: " + authentication.getName()));

        String userName = user.getFirstName() + " " + user.getLastName();
        supportEmailService.sendProblemReport(userName, user.getEmail(), request);
        return ResponseEntity.noContent().build();
    }
}
