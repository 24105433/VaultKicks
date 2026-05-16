package com.vaultkicks.auth.service;

import com.vaultkicks.auth.dto.RegisterRequest;
import com.vaultkicks.auth.entity.User;
import com.vaultkicks.auth.mapper.UserMapper;
import com.vaultkicks.auth.repository.UserRepository;
import com.vaultkicks.notification.service.EmailNotificationService;
import com.vaultkicks.common.enums.UserRole;
import com.vaultkicks.common.exception.EmailAlreadyExistsException;
import com.vaultkicks.common.exception.WeakPasswordException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@DisplayName("AuthService.register()")
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private UserMapper userMapper;

    private PasswordEncoder passwordEncoder;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        // Use real BCrypt (not mocked) so we can verify hash format.
        passwordEncoder = new BCryptPasswordEncoder(12);
        EmailNotificationService emailNotificationService = org.mockito.Mockito.mock(EmailNotificationService.class);
        authService = new AuthService(userRepository, passwordEncoder, userMapper, emailNotificationService);
    }

    @Test
    @DisplayName("TC-AUTH-2.1: registers valid customer with all fields")
    void registersValidCustomer() {
        RegisterRequest request = new RegisterRequest(
                "user@vk.com", "MyP@ssw0rd!", "Joe", "User", "+639171234567"
        );
        when(userRepository.existsByEmail("user@vk.com")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        User result = authService.register(request);

        assertThat(result.getEmail()).isEqualTo("user@vk.com");
        assertThat(result.getFirstName()).isEqualTo("Joe");
        assertThat(result.getLastName()).isEqualTo("User");
        assertThat(result.getPhoneNumber()).isEqualTo("+639171234567");
        assertThat(result.getRole()).isEqualTo(UserRole.CUSTOMER);
        assertThat(result.isActive()).isTrue();
    }

    @Test
    @DisplayName("TC-AUTH-2.2: hashes password with BCrypt cost 12")
    void hashesPasswordWithBCryptCost12() {
        RegisterRequest request = new RegisterRequest(
                "user@vk.com", "MyP@ssw0rd!", "Joe", "User", null
        );
        when(userRepository.existsByEmail(anyString())).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        User result = authService.register(request);

        assertThat(result.getPasswordHash()).startsWith("$2a$12$");
        assertThat(passwordEncoder.matches("MyP@ssw0rd!", result.getPasswordHash())).isTrue();
        assertThat(result.getPasswordHash()).isNotEqualTo("MyP@ssw0rd!");
    }

    @Test
    @DisplayName("TC-AUTH-2.3: never stores plaintext password")
    void neverStoresPlaintextPassword() {
        RegisterRequest request = new RegisterRequest(
                "user@vk.com", "MyP@ssw0rd!", "Joe", "User", null
        );
        when(userRepository.existsByEmail(anyString())).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        authService.register(request);

        verify(userRepository).save(userCaptor.capture());
        User savedUser = userCaptor.getValue();
        assertThat(savedUser.getPasswordHash()).isNotEqualTo("MyP@ssw0rd!");
        assertThat(savedUser.getPasswordHash()).hasSize(60);  // BCrypt is always 60 chars
    }

    @Test
    @DisplayName("TC-AUTH-2.4: rejects duplicate email with EmailAlreadyExistsException")
    void rejectsDuplicateEmail() {
        RegisterRequest request = new RegisterRequest(
                "dup@vk.com", "MyP@ssw0rd!", "Dup", "User", null
        );
        when(userRepository.existsByEmail("dup@vk.com")).thenReturn(true);

        assertThatThrownBy(() -> authService.register(request))
                .isInstanceOf(EmailAlreadyExistsException.class)
                .hasMessageContaining("dup@vk.com");

        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    @DisplayName("TC-AUTH-2.6: lowercases email before duplicate check")
    void lowercasesEmailBeforeDuplicateCheck() {
        RegisterRequest request = new RegisterRequest(
                "Foo@VK.COM", "MyP@ssw0rd!", "Foo", "User", null
        );
        when(userRepository.existsByEmail("foo@vk.com")).thenReturn(true);

        assertThatThrownBy(() -> authService.register(request))
                .isInstanceOf(EmailAlreadyExistsException.class);

        verify(userRepository).existsByEmail("foo@vk.com");
        verify(userRepository, never()).existsByEmail("Foo@VK.COM");
    }

    @Test
    @DisplayName("TC-AUTH-2.7: forces role to CUSTOMER (privilege escalation prevention)")
    void forcesRoleToCustomer() {
        RegisterRequest request = new RegisterRequest(
                "user@vk.com", "MyP@ssw0rd!", "Joe", "User", null
        );
        when(userRepository.existsByEmail(anyString())).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        authService.register(request);

        verify(userRepository).save(userCaptor.capture());
        assertThat(userCaptor.getValue().getRole()).isEqualTo(UserRole.CUSTOMER);
    }

    @Test
    @DisplayName("TC-AUTH-2.8: defaults active = true")
    void defaultsActiveTrue() {
        RegisterRequest request = new RegisterRequest(
                "user@vk.com", "MyP@ssw0rd!", "Joe", "User", null
        );
        when(userRepository.existsByEmail(anyString())).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        User result = authService.register(request);

        assertThat(result.isActive()).isTrue();
    }

    @Test
    @DisplayName("TC-AUTH-2.10: rejects passwords shorter than 8 characters")
    void rejectsShortPasswords() {
        RegisterRequest request = new RegisterRequest(
                "user@vk.com", "short", "Joe", "User", null
        );

        assertThatThrownBy(() -> authService.register(request))
                .isInstanceOf(WeakPasswordException.class);

        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    @DisplayName("TC-AUTH-2.11: trims whitespace from name fields")
    void trimsWhitespaceFromNames() {
        RegisterRequest request = new RegisterRequest(
                "user@vk.com", "MyP@ssw0rd!", "  Joe  ", "  User  ", "  +639171234567  "
        );
        when(userRepository.existsByEmail(anyString())).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        User result = authService.register(request);

        assertThat(result.getFirstName()).isEqualTo("Joe");
        assertThat(result.getLastName()).isEqualTo("User");
        assertThat(result.getPhoneNumber()).isEqualTo("+639171234567");
    }
}
