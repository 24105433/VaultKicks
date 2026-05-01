package com.vaultkicks.common.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class SecurityConfig {

    /**
     * PHASE 3 MINIMAL CONFIG — to be expanded in Phase 4.
     *
     * Currently:
     * - Permits POST /api/auth/register (registration is open to unauthenticated users)
     * - Denies everything else (we have no other endpoints yet)
     * - Disables CSRF for /api/auth/** since we're not yet using sessions or CSRF tokens
     * - Disables form login and HTTP Basic to prevent Spring Security defaults from interfering
     *
     * Phase 4 will add: login endpoint, session management, CSRF token endpoint, role-based authorization.
     */
    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.ignoringRequestMatchers("/api/auth/**"))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/api/auth/register").permitAll()
                        .anyRequest().authenticated()
                )
                .formLogin(form -> form.disable())
                .httpBasic(Customizer.withDefaults());

        return http.build();
    }
}
