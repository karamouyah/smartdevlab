package com.smartdevlab.security;

import com.smartdevlab.domain.enums.UserRole;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.Optional;
import java.util.UUID;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Lightweight HMAC-SHA256 JWT issuer and verifier using standard JDK crypto APIs.
 */
@Service
public class JwtService {

    private static final Base64.Encoder B64_ENC = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder B64_DEC = Base64.getUrlDecoder();

    private final byte[] secretBytes;
    private final long expirationSeconds;

    public JwtService(
            @Value("${smartdevlab.jwt.secret}") String secret,
            @Value("${smartdevlab.jwt.expiration-seconds:86400}") long expirationSeconds) {
        this.secretBytes = secret.getBytes(StandardCharsets.UTF_8);
        this.expirationSeconds = expirationSeconds;
    }

    public record Claims(UUID userId, UserRole role, long exp) {}

    public String generateToken(UUID userId, UserRole role) {
        long exp = Instant.now().getEpochSecond() + expirationSeconds;
        String headerJson = "{\"alg\":\"HS256\",\"typ\":\"JWT\"}";
        String payloadJson = "{\"sub\":\"" + userId + "\",\"role\":\"" + role.name() + "\",\"exp\":" + exp + "}";
        String unsigned = encode(headerJson) + "." + encode(payloadJson);
        return unsigned + "." + sign(unsigned);
    }

    public Optional<Claims> parseAndValidate(String token) {
        try {
            String[] parts = token.split("\\.");
            if (parts.length != 3) {
                return Optional.empty();
            }
            String unsigned = parts[0] + "." + parts[1];
            byte[] expectedSig = signBytes(unsigned);
            byte[] actualSig = B64_DEC.decode(parts[2]);
            if (!MessageDigest.isEqual(expectedSig, actualSig)) {
                return Optional.empty();
            }
            String payload = new String(B64_DEC.decode(parts[1]), StandardCharsets.UTF_8);
            UUID userId = UUID.fromString(extractString(payload, "sub"));
            UserRole role = UserRole.valueOf(extractString(payload, "role"));
            long exp = Long.parseLong(extractNumber(payload, "exp"));
            if (exp < Instant.now().getEpochSecond()) {
                return Optional.empty();
            }
            return Optional.of(new Claims(userId, role, exp));
        } catch (Exception ex) {
            return Optional.empty();
        }
    }

    private String encode(String value) {
        return B64_ENC.encodeToString(value.getBytes(StandardCharsets.UTF_8));
    }

    private String sign(String data) {
        return B64_ENC.encodeToString(signBytes(data));
    }

    private byte[] signBytes(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secretBytes, "HmacSHA256"));
            return mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        } catch (Exception ex) {
            throw new IllegalStateException("JWT signing failed", ex);
        }
    }

    private String extractString(String json, String key) {
        String pattern = "\"" + key + "\":\"";
        int start = json.indexOf(pattern);
        if (start < 0) throw new IllegalArgumentException("Missing key " + key);
        int from = start + pattern.length();
        int end = json.indexOf('"', from);
        return json.substring(from, end);
    }

    private String extractNumber(String json, String key) {
        String pattern = "\"" + key + "\":";
        int start = json.indexOf(pattern);
        if (start < 0) throw new IllegalArgumentException("Missing key " + key);
        int from = start + pattern.length();
        int end = from;
        while (end < json.length() && Character.isDigit(json.charAt(end))) {
            end++;
        }
        return json.substring(from, end);
    }
}
