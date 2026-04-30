package com.vaultkicks;

import org.junit.jupiter.api.Disabled;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
@Disabled("Skipped pending resolution of Testcontainers + Docker Desktop on Windows. " +
         "Re-enable before Phase 4 (reservation locking tests require real MySQL).")
class VaultkicksApplicationTests {

    @Test
    void contextLoads() {
        // Will be re-enabled when Testcontainers can detect Docker on this machine.
    }
}
