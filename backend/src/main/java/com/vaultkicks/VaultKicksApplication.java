package com.vaultkicks;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Vault Kicks Spring Boot entry point (customer DFD Level 1 processes 3.x / 4.x, Level 2 checkout).
 */
@SpringBootApplication
public class VaultKicksApplication {

    public static void main(String[] args) {
        SpringApplication.run(VaultKicksApplication.class, args);
    }
}
