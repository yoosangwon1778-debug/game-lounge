package com.gamelounge.common;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

// application.properties의 lounge.turn-time, lounge.absent-limit
@ConfigurationProperties("lounge")
public record LoungeProperties(Duration turnTime, Duration absentLimit) {
}
