package com.vaultkicks.notification.entity;

import com.vaultkicks.auth.entity.User;
import com.vaultkicks.common.BaseEntity;
import com.vaultkicks.common.enums.NotificationChannel;
import com.vaultkicks.common.enums.NotificationSendStatus;
import com.vaultkicks.common.enums.NotificationTemplateCode;
import com.vaultkicks.orders.entity.Order;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.AttributeOverrides;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "notification_logs")
@AttributeOverrides({
        @AttributeOverride(
                name = "createdAt",
                column =
                        @Column(
                                name = "created_at",
                                nullable = false,
                                updatable = false,
                                columnDefinition = "DATETIME(6)")),
        @AttributeOverride(
                name = "updatedAt",
                column = @Column(name = "updated_at", nullable = false, columnDefinition = "DATETIME(6)"))
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NotificationLog extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id")
    private Order order;

    @Enumerated(EnumType.STRING)
    @Column(name = "channel", nullable = false, length = 20)
    private NotificationChannel channel;

    @Enumerated(EnumType.STRING)
    @Column(name = "template_code", nullable = false, length = 40)
    private NotificationTemplateCode templateCode;

    @Column(name = "recipient", nullable = false, length = 255)
    private String recipient;

    @Column(name = "subject", nullable = false, length = 255)
    private String subject;

    @Enumerated(EnumType.STRING)
    @Column(name = "send_status", nullable = false, length = 20)
    private NotificationSendStatus sendStatus;

    @Column(name = "attempt_count", nullable = false)
    private int attemptCount;

    @Column(name = "last_error", columnDefinition = "TEXT")
    private String lastError;

    @Column(name = "sent_at", columnDefinition = "DATETIME(6)")
    private LocalDateTime sentAt;
}
