package com.smartdevlab.service;

import com.smartdevlab.domain.QuotaTransaction;
import com.smartdevlab.domain.UserAccount;
import com.smartdevlab.domain.enums.QuotaReason;
import com.smartdevlab.domain.enums.UserRole;
import com.smartdevlab.repository.QuotaTransactionRepository;
import com.smartdevlab.repository.UserAccountRepository;
import com.smartdevlab.security.JwtService;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserAccountRepository userRepo;
    private final QuotaTransactionRepository quotaRepo;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserAccountRepository userRepo, QuotaTransactionRepository quotaRepo,
                       PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepo = userRepo;
        this.quotaRepo = quotaRepo;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public record AuthResult(String token, UserAccount user) {}

    public AuthResult login(String email, String password) {
        UserAccount user = userRepo.findByEmailIgnoreCase(email.trim())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password"));
        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }
        return new AuthResult(jwtService.generateToken(user.getId(), user.getRole()), user);
    }

    @Transactional
    public AuthResult registerStudent(String fullName, String email, String password) {
        if (userRepo.findByEmailIgnoreCase(email.trim()).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "Email already registered");
        }
        UserAccount student = new UserAccount(
                fullName.trim(),
                email.trim().toLowerCase(),
                passwordEncoder.encode(password),
                UserRole.STUDENT,
                20.0
        );
        userRepo.save(student);
        quotaRepo.save(new QuotaTransaction(student, 20.0, QuotaReason.INITIAL, "Initial student semester quota"));
        return new AuthResult(jwtService.generateToken(student.getId(), student.getRole()), student);
    }

    public UserAccount getUser(UUID userId) {
        return userRepo.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
    }
}
