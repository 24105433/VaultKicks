package com.vaultkicks.notification.service;

import com.vaultkicks.auth.entity.User;
import com.vaultkicks.auth.repository.UserRepository;
import com.vaultkicks.catalog.entity.Product;
import com.vaultkicks.catalog.entity.SizeVariant;
import com.vaultkicks.common.enums.NotificationChannel;
import com.vaultkicks.common.enums.NotificationSendStatus;
import com.vaultkicks.common.enums.NotificationTemplateCode;
import com.vaultkicks.notification.entity.NotificationLog;
import com.vaultkicks.notification.repository.NotificationLogRepository;
import com.vaultkicks.orders.entity.Order;
import com.vaultkicks.orders.entity.OrderItem;
import com.vaultkicks.orders.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.stream.Collectors;

/**
 * FR-060 / FR-062: welcome and order-confirmation email. FR-065: async with swallow-on-failure.
 *
 * <p>When {@code vaultkicks.mail.enabled=false}, outbound SMTP is skipped; {@link NotificationLog}
 * still ends in {@link NotificationSendStatus#SENT} because the capstone treats “logged only” as a
 * successful simulated delivery for tests and local dev.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class EmailNotificationService {

    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final NotificationLogRepository notificationLogRepository;
    private final JavaMailSender javaMailSender;
    private final TransactionTemplate transactionTemplate;

    @Value("${vaultkicks.mail.enabled:false}")
    private boolean mailEnabled;

    @Value("${vaultkicks.mail.from:noreply@vaultkicks.local}")
    private String mailFrom;

    @Value("${vaultkicks.app.base-url:http://localhost:5173}")
    private String appBaseUrl;

    @Async
    public void sendWelcomeEmail(java.util.UUID userId) {
        try {
            transactionTemplate.executeWithoutResult(status -> sendWelcomeInTransaction(userId));
        } catch (Exception e) {
            log.error("[EmailNotificationService] WELCOME async failed [userId={}]", userId, e);
        }
    }

    @Async
    public void sendOrderConfirmationEmail(java.util.UUID orderId) {
        try {
            transactionTemplate.executeWithoutResult(status -> sendOrderConfirmationInTransaction(orderId));
        } catch (Exception e) {
            log.error("[EmailNotificationService] ORDER_CONFIRMATION async failed [orderId={}]", orderId, e);
        }
    }

    private void sendWelcomeInTransaction(java.util.UUID userId) {
        User user =
                userRepository.findById(userId).orElseThrow(() -> new IllegalStateException("User missing: " + userId));

        String subject = "Welcome to VaultKicks";
        String catalogUrl = joinUrl(appBaseUrl, "/catalog");
        String body =
                "Hi "
                        + user.getFirstName()
                        + ",\n\n"
                        + "Thanks for registering with VaultKicks. Your account is ready — you can browse the catalog and shop verified sneakers.\n"
                        + "Start here: "
                        + catalogUrl
                        + "\n\n"
                        + "VaultKicks · USC Computer Engineering Capstone (mock payment / academic demo)\n";

        NotificationLog logRow =
                startLog(user, null, NotificationTemplateCode.WELCOME, user.getEmail(), subject);
        log.info("[EmailNotificationService] WELCOME → {} | subject={}\n{}", user.getEmail(), subject, body);

        if (!mailEnabled) {
            markSent(logRow);
            return;
        }

        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setFrom(mailFrom);
            msg.setTo(user.getEmail());
            msg.setSubject(subject);
            msg.setText(body);
            javaMailSender.send(msg);
            markSent(logRow);
            log.info("[EmailNotificationService] WELCOME sent to {}", user.getEmail());
        } catch (Exception e) {
            markFailed(logRow, e);
            log.warn("[EmailNotificationService] WELCOME send failed: {}", e.getMessage());
        }
    }

    private void sendOrderConfirmationInTransaction(java.util.UUID orderId) {
        Order order = orderRepository
                .findWithDetailsById(orderId)
                .orElseThrow(() -> new IllegalStateException("Order missing: " + orderId));
        User user = order.getUser();

        String shortId = shortOrderId(order.getId());
        String subject = "Order confirmation — #" + shortId;

        BigDecimal subtotal = order.getSubtotalAmount();
        BigDecimal shipping = order.getShippingFee();
        BigDecimal total = order.getTotalAmount();
        String shippingLabel = shipping.compareTo(BigDecimal.ZERO) == 0 ? "Free" : formatMoney(shipping);

        StringBuilder body = new StringBuilder();
        body.append("Hi ")
                .append(user.getFirstName())
                .append(",\n\n")
                .append("Thank you for your order. Here is your receipt.\n\n")
                .append("Order ID: ")
                .append(shortId)
                .append("\n\n");

        for (OrderItem item :
                order.getItems().stream()
                        .sorted(Comparator.comparing(oi -> {
                            SizeVariant v = oi.getSizeVariant();
                            Product p = v.getColorway().getProduct();
                            return p.getModel();
                        }))
                        .collect(Collectors.toList())) {
            SizeVariant v = item.getSizeVariant();
            Product p = v.getColorway().getProduct();
            body.append("- ")
                    .append(p.getBrand().getName())
                    .append(" ")
                    .append(p.getModel())
                    .append(" — ")
                    .append(v.getColorway().getName())
                    .append(" — ")
                    .append(v.getSizeLabel())
                    .append(" — Qty ")
                    .append(item.getQuantity())
                    .append(" — ")
                    .append(formatMoney(item.getLineTotal()))
                    .append("\n");
        }

        body.append("\nSubtotal: ")
                .append(formatMoney(subtotal))
                .append("\nShipping: ")
                .append(shippingLabel)
                .append("\nTotal: ")
                .append(formatMoney(total))
                .append("\n\nShip to:\n")
                .append(order.getShippingAddressSnapshot())
                .append("\n\nExpect your order within the day — VaultKicks operates within Cebu only and dispatches same-day to the supported cities listed at ")
                .append(joinUrl(appBaseUrl, "/how-it-works"))
                .append("\n\nThis message relates to the mock payment demo only — no real charge was made.\n\n")
                .append("VaultKicks · USC Computer Engineering Capstone\n");

        String text = body.toString();

        NotificationLog logRow =
                startLog(user, order, NotificationTemplateCode.ORDER_CONFIRMATION, user.getEmail(), subject);
        log.info(
                "[EmailNotificationService] ORDER_CONFIRMATION → {} | order={} | subject={}\n{}",
                user.getEmail(),
                orderId,
                subject,
                text);

        if (!mailEnabled) {
            markSent(logRow);
            return;
        }

        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setFrom(mailFrom);
            msg.setTo(user.getEmail());
            msg.setSubject(subject);
            msg.setText(text);
            javaMailSender.send(msg);
            markSent(logRow);
            log.info("[EmailNotificationService] ORDER_CONFIRMATION sent to {}", user.getEmail());
        } catch (Exception e) {
            markFailed(logRow, e);
            log.warn("[EmailNotificationService] ORDER_CONFIRMATION send failed: {}", e.getMessage());
        }
    }

    private NotificationLog startLog(
            User user,
            Order order,
            NotificationTemplateCode template,
            String recipient,
            String subject) {
        NotificationLog row =
                NotificationLog.builder()
                        .user(user)
                        .order(order)
                        .channel(NotificationChannel.EMAIL)
                        .templateCode(template)
                        .recipient(recipient)
                        .subject(subject)
                        .sendStatus(NotificationSendStatus.PENDING)
                        .attemptCount(0)
                        .build();
        row.setAttemptCount(1);
        return notificationLogRepository.save(row);
    }

    private void markSent(NotificationLog row) {
        row.setSendStatus(NotificationSendStatus.SENT);
        row.setSentAt(LocalDateTime.now());
        row.setLastError(null);
        notificationLogRepository.save(row);
    }

    private void markFailed(NotificationLog row, Exception e) {
        row.setSendStatus(NotificationSendStatus.FAILED);
        row.setLastError(e.getMessage());
        notificationLogRepository.save(row);
    }

    private static String shortOrderId(java.util.UUID id) {
        String s = id.toString();
        return s.substring(s.length() - 8);
    }

    private static String formatMoney(BigDecimal amount) {
        return "PHP "
                + amount.setScale(2, RoundingMode.HALF_UP).toPlainString();
    }

    private static String joinUrl(String base, String path) {
        if (base.endsWith("/")) {
            base = base.substring(0, base.length() - 1);
        }
        if (!path.startsWith("/")) {
            path = "/" + path;
        }
        return base + path;
    }
}
