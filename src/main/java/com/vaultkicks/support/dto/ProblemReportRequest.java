package com.vaultkicks.support.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ProblemReportRequest(
        @NotBlank @Size(max = 200) String subject,
        @NotNull ProblemReportCategory category,
        @NotBlank @Size(max = 2000) String description
) {}
