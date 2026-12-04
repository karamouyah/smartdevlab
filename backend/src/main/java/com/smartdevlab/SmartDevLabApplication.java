package com.smartdevlab;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class SmartDevLabApplication {

    public static void main(String[] args) {
        SpringApplication.run(SmartDevLabApplication.class, args);
    }
}
