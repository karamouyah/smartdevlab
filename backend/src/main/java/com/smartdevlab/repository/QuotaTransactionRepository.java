package com.smartdevlab.repository;

import com.smartdevlab.domain.QuotaTransaction;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface QuotaTransactionRepository extends JpaRepository<QuotaTransaction, UUID> {
    List<QuotaTransaction> findTop20ByUserIdOrderByCreatedAtDesc(UUID userId);
}
