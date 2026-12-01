package com.ledgerline.portal;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cache.annotation.EnableCaching;

@SpringBootApplication
@EnableCaching
public class StatutoryPortalApplication {
    public static void main(String[] args) {
        SpringApplication.run(StatutoryPortalApplication.class, args);
    }
}
