package com.decisionhub.service;

import com.decisionhub.entity.AuditLog;
import com.decisionhub.repository.AuditLogRepository;
import org.springframework.stereotype.Service;

/** Writes one row to audit_logs for every important moderation or admin action. */
@Service
public class AuditService {

    private final AuditLogRepository auditLogRepository;

    public AuditService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    public void log(String actorId, String action, String entityType, String entityId, String details) {
        AuditLog entry = new AuditLog();
        entry.setActorId(actorId);
        entry.setAction(action);
        entry.setEntityType(entityType);
        entry.setEntityId(entityId);
        if (details != null && details.length() > 1000) {
            details = details.substring(0, 1000);
        }
        entry.setDetails(details);
        auditLogRepository.save(entry);
    }
}
