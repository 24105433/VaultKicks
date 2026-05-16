package com.vaultkicks.notification.service;

import com.vaultkicks.auth.entity.User;
import com.vaultkicks.auth.repository.UserRepository;
import com.vaultkicks.catalog.entity.Brand;
import com.vaultkicks.catalog.entity.Colorway;
import com.vaultkicks.catalog.entity.Product;
import com.vaultkicks.catalog.entity.SizeVariant;
import com.vaultkicks.common.enums.NotificationSendStatus;
import com.vaultkicks.common.enums.UserRole;
import com.vaultkicks.notification.entity.NotificationLog;
import com.vaultkicks.notification.repository.NotificationLogRepository;
import com.vaultkicks.orders.entity.Order;
import com.vaultkicks.orders.entity.OrderItem;
import com.vaultkicks.orders.repository.OrderRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.TransactionStatus;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.function.Consumer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * {@code @Async} is inactive without a Spring proxy — direct calls run synchronously.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("EmailNotificationService")
class EmailNotificationServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private NotificationLogRepository notificationLogRepository;

    @Mock
    private JavaMailSender javaMailSender;

    @Mock
    private TransactionTemplate transactionTemplate;

    private EmailNotificationService service;

    @BeforeEach
    void setUp() {
        doAnswer(
                        invocation -> {
                            @SuppressWarnings("unchecked")
                            Consumer<TransactionStatus> action = invocation.getArgument(0);
                            action.accept(mock(TransactionStatus.class));
                            return null;
                        })
                .when(transactionTemplate)
                .executeWithoutResult(any());

        service =
                new EmailNotificationService(
                        userRepository, orderRepository, notificationLogRepository, javaMailSender, transactionTemplate);

        ReflectionTestUtils.setField(service, "mailFrom", "noreply@test.local");
        ReflectionTestUtils.setField(service, "appBaseUrl", "http://localhost:5173");

        when(notificationLogRepository.save(any(NotificationLog.class)))
                .thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    @DisplayName("sendWelcomeEmail when mail disabled: no JavaMailSender, log row SENT (logged-only success)")
    void sendWelcomeEmail_whenMailDisabled_logsAndReturns() {
        ReflectionTestUtils.setField(service, "mailEnabled", false);

        UUID uid = UUID.randomUUID();
        User u =
                User.builder()
                        .email("a@vk.com")
                        .passwordHash("x")
                        .role(UserRole.CUSTOMER)
                        .firstName("Ann")
                        .lastName("Doe")
                        .active(true)
                        .build();
        ReflectionTestUtils.setField(u, "id", uid);
        when(userRepository.findById(uid)).thenReturn(Optional.of(u));

        service.sendWelcomeEmail(uid);

        verify(javaMailSender, never()).send(any(SimpleMailMessage.class));
        ArgumentCaptor<NotificationLog> cap = ArgumentCaptor.forClass(NotificationLog.class);
        verify(notificationLogRepository, times(2)).save(cap.capture());
        assertThat(cap.getAllValues().get(1).getSendStatus()).isEqualTo(NotificationSendStatus.SENT);
    }

    @Test
    @DisplayName("sendOrderConfirmationEmail includes subtotal, shipping, total, and same-day sentence")
    void sendOrderConfirmationEmail_includesSubtotalShippingAndTotal() {
        ReflectionTestUtils.setField(service, "mailEnabled", true);

        UUID oid = UUID.randomUUID();
        Order order = mock(Order.class);
        User buyer = mock(User.class);
        when(order.getUser()).thenReturn(buyer);
        when(buyer.getFirstName()).thenReturn("Ben");
        when(buyer.getEmail()).thenReturn("buyer@vk.com");
        when(order.getId()).thenReturn(oid);
        when(order.getSubtotalAmount()).thenReturn(new BigDecimal("2000.00"));
        when(order.getShippingFee()).thenReturn(new BigDecimal("100.00"));
        when(order.getTotalAmount()).thenReturn(new BigDecimal("2100.00"));
        when(order.getShippingAddressSnapshot()).thenReturn("1 Test St\nCebu City");

        OrderItem oi = mock(OrderItem.class);
        SizeVariant sv = mock(SizeVariant.class);
        Colorway cw = mock(Colorway.class);
        Product p = mock(Product.class);
        Brand b = mock(Brand.class);
        when(order.getItems()).thenReturn(Set.of(oi));
        when(oi.getSizeVariant()).thenReturn(sv);
        when(oi.getQuantity()).thenReturn(1);
        when(oi.getLineTotal()).thenReturn(new BigDecimal("2000.00"));
        when(sv.getColorway()).thenReturn(cw);
        when(cw.getName()).thenReturn("Chicago");
        when(cw.getProduct()).thenReturn(p);
        when(p.getBrand()).thenReturn(b);
        when(b.getName()).thenReturn("Nike");
        when(p.getModel()).thenReturn("AJ1");
        when(sv.getSizeLabel()).thenReturn("US 9");

        when(orderRepository.findWithDetailsById(oid)).thenReturn(Optional.of(order));

        service.sendOrderConfirmationEmail(oid);

        ArgumentCaptor<SimpleMailMessage> msg = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(javaMailSender).send(msg.capture());
        String body = msg.getValue().getText();
        assertThat(body).contains("PHP 2000.00", "PHP 100.00", "PHP 2100.00");
        assertThat(body).contains("Expect your order within the day");
    }

    @Test
    @DisplayName("when sender throws, exception is swallowed and log row is FAILED with lastError")
    void sendOrderConfirmationEmail_whenSenderThrows_logsFailureWithoutRethrow() {
        ReflectionTestUtils.setField(service, "mailEnabled", true);

        UUID oid = UUID.randomUUID();
        Order order = mock(Order.class);
        User buyer = mock(User.class);
        when(order.getUser()).thenReturn(buyer);
        when(buyer.getFirstName()).thenReturn("Ben");
        when(buyer.getEmail()).thenReturn("buyer@vk.com");
        when(order.getId()).thenReturn(oid);
        when(order.getSubtotalAmount()).thenReturn(BigDecimal.ONE);
        when(order.getShippingFee()).thenReturn(BigDecimal.ZERO);
        when(order.getTotalAmount()).thenReturn(BigDecimal.ONE);
        when(order.getShippingAddressSnapshot()).thenReturn("Addr");
        OrderItem oi = mock(OrderItem.class);
        SizeVariant sv = mock(SizeVariant.class);
        Colorway cw = mock(Colorway.class);
        Product p = mock(Product.class);
        Brand b = mock(Brand.class);
        when(order.getItems()).thenReturn(Set.of(oi));
        when(oi.getSizeVariant()).thenReturn(sv);
        when(oi.getQuantity()).thenReturn(1);
        when(oi.getLineTotal()).thenReturn(BigDecimal.ONE);
        when(sv.getColorway()).thenReturn(cw);
        when(cw.getName()).thenReturn("C");
        when(cw.getProduct()).thenReturn(p);
        when(p.getBrand()).thenReturn(b);
        when(b.getName()).thenReturn("N");
        when(p.getModel()).thenReturn("M");
        when(sv.getSizeLabel()).thenReturn("9");
        when(orderRepository.findWithDetailsById(oid)).thenReturn(Optional.of(order));

        doThrow(new org.springframework.mail.MailSendException("SMTP down"))
                .when(javaMailSender)
                .send(any(SimpleMailMessage.class));

        service.sendOrderConfirmationEmail(oid);

        ArgumentCaptor<NotificationLog> cap = ArgumentCaptor.forClass(NotificationLog.class);
        verify(notificationLogRepository, times(2)).save(cap.capture());
        NotificationLog failed = cap.getAllValues().get(1);
        assertThat(failed.getSendStatus()).isEqualTo(NotificationSendStatus.FAILED);
        assertThat(failed.getLastError()).contains("SMTP down");
    }
}
