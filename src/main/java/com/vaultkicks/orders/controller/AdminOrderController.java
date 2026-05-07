package com.vaultkicks.orders.controller;

import com.vaultkicks.common.enums.OrderStatus;
import com.vaultkicks.orders.dto.AdminOrderSummaryResponse;
import com.vaultkicks.orders.dto.OrderDetailResponse;
import com.vaultkicks.orders.service.AdminOrderService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/admin/orders")
@RequiredArgsConstructor
public class AdminOrderController {

    private final AdminOrderService adminOrderService;

    @GetMapping
    public ResponseEntity<Page<AdminOrderSummaryResponse>> list(
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(required = false) String email,
            @RequestParam(required = false) String orderIdPrefix,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(
                adminOrderService.listAllOrders(status, email, orderIdPrefix, pageable));
    }

    @GetMapping("/{id}")
    public ResponseEntity<OrderDetailResponse> get(@PathVariable UUID id) {
        return ResponseEntity.ok(adminOrderService.getAnyOrder(id));
    }
}
