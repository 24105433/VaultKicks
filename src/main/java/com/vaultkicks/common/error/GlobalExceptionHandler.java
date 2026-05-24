package com.vaultkicks.common.error;

import com.vaultkicks.common.exception.EmailAlreadyExistsException;
import com.vaultkicks.common.exception.BusinessException;
import com.vaultkicks.common.exception.EmptyCartException;
import com.vaultkicks.common.exception.InvalidCurrentPasswordException;
import com.vaultkicks.common.exception.IdempotencyConflictException;
import com.vaultkicks.common.exception.InsufficientStockException;
import com.vaultkicks.common.exception.OrderNotCancellableException;
import com.vaultkicks.common.exception.OrderNotPayableException;
import com.vaultkicks.common.exception.ResourceNotFoundException;
import com.vaultkicks.common.exception.WeakPasswordException;
import com.vaultkicks.support.exception.EmailSendFailedException;
import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.bind.MissingRequestHeaderException;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestControllerAdvice
@Slf4j
public class GlobalExceptionHandler {

    @ExceptionHandler(EmailAlreadyExistsException.class)
    public ResponseEntity<ErrorResponse> handleEmailExists(
            EmailAlreadyExistsException ex, HttpServletRequest request) {
        return build(HttpStatus.CONFLICT, "EMAIL_ALREADY_EXISTS", ex.getMessage(), request, null);
    }

    @ExceptionHandler(WeakPasswordException.class)
    public ResponseEntity<ErrorResponse> handleWeakPassword(
            WeakPasswordException ex, HttpServletRequest request) {
        return build(HttpStatus.BAD_REQUEST, "WEAK_PASSWORD", ex.getMessage(), request, null);
    }

    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<ErrorResponse> handleBusinessException(
            BusinessException ex, HttpServletRequest request) {
        return build(HttpStatus.BAD_REQUEST, ex.getErrorCode(), ex.getMessage(), request, null);
    }

    @ExceptionHandler(InvalidCurrentPasswordException.class)
    public ResponseEntity<ErrorResponse> handleInvalidCurrentPassword(
            InvalidCurrentPasswordException ex, HttpServletRequest request) {
        log.warn("Invalid current password supplied during change-password [path={}]",
                request.getRequestURI());
        return build(HttpStatus.BAD_REQUEST, "INVALID_CURRENT_PASSWORD",
                "Current password is incorrect", request, null);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidation(
            MethodArgumentNotValidException ex, HttpServletRequest request) {
        List<ErrorResponse.FieldError> errors = ex.getBindingResult().getFieldErrors().stream()
                .map(fe -> new ErrorResponse.FieldError(fe.getField(), fe.getDefaultMessage()))
                .toList();
        return build(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED",
                "Request validation failed", request, errors);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponse> handleNotReadable(
            HttpMessageNotReadableException ex, HttpServletRequest request) {
        log.warn("Malformed request body at {}: {}",
                request.getRequestURI(), ex.getMostSpecificCause().getMessage());
        return build(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED",
                "Request body could not be parsed", request, null);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ErrorResponse> handleIllegalArgument(
            IllegalArgumentException ex, HttpServletRequest request) {
        return build(HttpStatus.BAD_REQUEST, "INVALID_INPUT", ex.getMessage(), request, null);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ErrorResponse> handleAccessDenied(
            AccessDeniedException ex, HttpServletRequest request) {
        return build(HttpStatus.FORBIDDEN, "ACCESS_DENIED",
                "You do not have permission to access this resource", request, null);
    }

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleNotFound(
            ResourceNotFoundException ex, HttpServletRequest request) {
        return build(HttpStatus.NOT_FOUND, "RESOURCE_NOT_FOUND", ex.getMessage(), request, null);
    }
    @ExceptionHandler(EmptyCartException.class)
    public ResponseEntity<ErrorResponse> handleEmptyCart(
            EmptyCartException ex, HttpServletRequest request) {
        log.warn("Checkout attempted with empty cart [path={}]", request.getRequestURI());
        return build(HttpStatus.BAD_REQUEST, "EMPTY_CART", ex.getMessage(), request, null);
    }
    @ExceptionHandler(MissingRequestHeaderException.class)
    public ResponseEntity<ErrorResponse> handleMissingHeader(
            MissingRequestHeaderException ex, HttpServletRequest request) {
        log.warn("Missing required header [path={}, header={}]",
            request.getRequestURI(), ex.getHeaderName());
        return build(HttpStatus.BAD_REQUEST, "MISSING_HEADER",
            "Required header is missing: " + ex.getHeaderName(), request, null);
    }   
    @ExceptionHandler(InsufficientStockException.class)
    public ResponseEntity<Map<String, Object>> handleInsufficientStock(
            InsufficientStockException ex, HttpServletRequest request) {
        log.warn("Insufficient stock at checkout [path={}, problemCount={}]",
                request.getRequestURI(), ex.getProblems().size());
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("timestamp", LocalDateTime.now());
        body.put("status", HttpStatus.CONFLICT.value());
        body.put("errorCode", "INSUFFICIENT_STOCK");
        body.put("message", ex.getMessage());
        body.put("path", request.getRequestURI());
        body.put("problems", ex.getProblems());
        return ResponseEntity.status(HttpStatus.CONFLICT).body(body);
    }

    @ExceptionHandler(IdempotencyConflictException.class)
    public ResponseEntity<ErrorResponse> handleIdempotencyConflict(
            IdempotencyConflictException ex, HttpServletRequest request) {
        log.warn("Idempotency conflict [path={}, message={}]", request.getRequestURI(), ex.getMessage());
        return build(HttpStatus.CONFLICT, "IDEMPOTENCY_CONFLICT", ex.getMessage(), request, null);
    }

    @ExceptionHandler(OrderNotPayableException.class)
    public ResponseEntity<ErrorResponse> handleOrderNotPayable(
            OrderNotPayableException ex, HttpServletRequest request) {
        log.warn("Order not payable [path={}, message={}]", request.getRequestURI(), ex.getMessage());
        return build(HttpStatus.CONFLICT, "ORDER_NOT_PAYABLE", ex.getMessage(), request, null);
    }

    @ExceptionHandler(OrderNotCancellableException.class)
    public ResponseEntity<Map<String, Object>> handleOrderNotCancellable(
            OrderNotCancellableException ex, HttpServletRequest request) {
        log.warn("Order not cancellable [path={}, currentStatus={}]",
                request.getRequestURI(), ex.getCurrentStatus());
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("timestamp", LocalDateTime.now());
        body.put("status", HttpStatus.CONFLICT.value());
        body.put("errorCode", "ORDER_NOT_CANCELLABLE");
        body.put("message", ex.getMessage());
        body.put("currentStatus", ex.getCurrentStatus().name());
        body.put("path", request.getRequestURI());
        return ResponseEntity.status(HttpStatus.CONFLICT).body(body);
    }

    @ExceptionHandler(EmailSendFailedException.class)
    public ResponseEntity<ErrorResponse> handleEmailSendFailed(
            EmailSendFailedException ex, HttpServletRequest request) {
        log.warn("Email send failed at {}: {}", request.getRequestURI(), ex.getMessage());
        return build(HttpStatus.BAD_GATEWAY, "EMAIL_SEND_FAILED",
                ex.getMessage(), request, null);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleGeneric(
            Exception ex, HttpServletRequest request) {
        log.error("Unhandled exception at {}", request.getRequestURI(), ex);
        return build(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR",
                "An unexpected error occurred", request, null);
    }

    private ResponseEntity<ErrorResponse> build(HttpStatus status, String code, String message,
                                                HttpServletRequest request,
                                                List<ErrorResponse.FieldError> fieldErrors) {
        ErrorResponse body = new ErrorResponse(
                Instant.now(),
                status.value(),
                code,
                message,
                request.getRequestURI(),
                fieldErrors
        );
        return ResponseEntity.status(status).body(body);
    }
}
